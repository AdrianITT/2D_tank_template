import { applyOverrides } from '../model/overrides';
import { basePartOf, partIds } from '../model/partIds';
import { PART_ORDER } from '../model/paramSchema';
import { sceneForPart } from './partScene';
import type {
  BlueprintConfig,
  InstanceablePartId,
  PartId,
  Pt,
} from '../types/blueprint.types';
import { balloonAnchor, rectCorners, transformPointMm } from './geometry';
import type { Scene } from './geometry';
import { balloonRadius, effectiveLabels, layoutBalloons } from './partLabels';
import { DXF_DRAWERS, type DxfPartContext } from './dxfPartDrawers';

/** DXF R12 en milímetros: entidades generadas desde el mismo `Scene` que el SVG. */
const fmt = (value: number) => value.toFixed(3);

/** Misma proporción de globo en mm que usa el resto del DXF. */
const DXF_BALLOON_OPTIONS = {
  base: 18,
  perChar: 8,
  minRadius: 26,
  gap: 26,
  clearance: 6,
} as const;

export function buildDxf(config: BlueprintConfig, scene: Scene): string {
  const out: string[] = [];

  const line = (layer: string, a: Pt, b: Pt) => {
    out.push(
      '0', 'LINE', '8', layer,
      '10', fmt(a.x), '20', fmt(a.y), '30', '0',
      '11', fmt(b.x), '21', fmt(b.y), '31', '0',
    );
  };
  const circle = (layer: string, center: Pt, radius: number) => {
    out.push('0', 'CIRCLE', '8', layer, '10', fmt(center.x), '20', fmt(center.y), '30', '0', '40', fmt(radius));
  };
  const polyline = (layer: string, points: Pt[]) => {
    for (let i = 1; i < points.length; i += 1) line(layer, points[i - 1], points[i]);
  };
  const text = (layer: string, center: Pt, height: number, value: string) => {
    out.push(
      '0', 'TEXT', '8', layer,
      '10', fmt(center.x), '20', fmt(center.y), '30', '0',
      '40', fmt(height), '1', value,
      '72', '1', '73', '2',
      '11', fmt(center.x), '21', fmt(center.y), '31', '0',
    );
  };

  // Vista superior desplazada hacia abajo para no solaparse con la frontal.
  const topOffset = -(scene.tank.totalHeight + 700);

  const contextFor = (part: PartId) => ({
    config: applyOverrides(config, part),
    scene: sceneForPart(config, part, scene),
  });

  const drawBaseView = (
    data: Scene['tank']['base']['front'],
    project: (p: Pt) => Pt,
  ) => {
    for (const segment of data.lines) {
      line(segment.center ? 'CENTER' : 'GEOMETRY', project(segment.a), project(segment.b));
    }
    for (const rect of data.rects) polyline('GEOMETRY', [...rect, rect[0]].map(project));
    for (const circleData of data.circles) {
      circle('GEOMETRY', project(circleData.center), circleData.radius);
    }
  };

  const context = (part: PartId): DxfPartContext => {
    const { config: partConfig, scene: partScene } = contextFor(part);
    const fp = (p: Pt) => transformPointMm('front', part, p, partScene, partConfig);
    const tp = (p: Pt) => transformPointMm('top', part, p, partScene, partConfig);
    const topPoint = (p: Pt): Pt => {
      const projected = tp(p);
      return { x: projected.x, y: projected.y + topOffset };
    };
    const lineFront = (a: Pt, b: Pt) => line('GEOMETRY', fp(a), fp(b));
    const topLine = (a: Pt, b: Pt) => line('GEOMETRY', topPoint(a), topPoint(b));
    const scaleTop = () => partConfig.placements.top?.[part]?.scale ?? 1;

    return {
      part,
      config: partConfig,
      scene: partScene,
      line,
      circle,
      polyline,
      fp,
      tp,
      lineFront,
      polyFront: (points, layer = 'GEOMETRY') =>
        polyline(layer, points.map((p) => fp(p))),
      polyFrontClosed: (points, layer = 'GEOMETRY') =>
        polyline(layer, [...points, points[0]].map((p) => fp(p))),
      rectFront: (center, width, height, angle = 0) => {
        const corners = rectCorners(center, width, height, angle).map((p) => fp(p));
        polyline('GEOMETRY', [...corners, corners[0]]);
      },
      topPoint,
      topLine,
      topPolyClosed: (points, layer = 'GEOMETRY') =>
        polyline(layer, [...points, points[0]].map((p) => topPoint(p))),
      drawBaseView,
      isTapered: () =>
        Math.abs(partScene.tank.topRadius - partScene.tank.bottomRadius) > 0.5 ||
        Math.abs(partScene.tank.sideTopRadius - partScene.tank.sideBottomRadius) > 0.5,
      scaleTop,
    };
  };

  const instances = PART_ORDER.filter(
    (part): part is InstanceablePartId => part !== 'metadata',
  );

  // Fase frontal. Los tramos que históricamente se dibujaban después de la
  // vista superior no declaran `front` y conservan su orden en la fase `top`.
  for (const base of instances) {
    for (const id of partIds(config, base)) {
      if (!config.visibility[id]) continue;
      DXF_DRAWERS[base].front?.(context(id));
    }
  }

  // Fase superior: misma escena derivada por pieza y copia.
  for (const base of instances) {
    for (const id of partIds(config, base)) {
      if (!config.visibility[id]) continue;
      DXF_DRAWERS[base].top?.(context(id));
    }
  }

  // Globos de identificación: mismos números que el SVG, en mm del plano.
  if (config.metadata.showBalloons) {
    const labels = effectiveLabels(config);
    const tankBoxMm = (view: 'front' | 'top') => {
      if (!config.visibility.tank) return undefined;
      const profile = view === 'front' ? scene.tank.frontBody : scene.tank.topOutline;
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const point of profile) {
        const projected = transformPointMm(view, 'tank', point, scene, config);
        const y = view === 'top' ? projected.y + topOffset : projected.y;
        minX = Math.min(minX, projected.x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, projected.x);
        maxY = Math.max(maxY, y);
      }
      return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
    };
    const drawBalloons = (view: 'front' | 'top') => {
      const items = instances.flatMap((base) =>
        partIds(config, base).flatMap((id) => {
          if (!config.visibility[id]) return [];
          const label = labels[id];
          if (!label) return [];
          const { config: partConfig, scene: partScene } = contextFor(id);
          const anchor = transformPointMm(
            view,
            id,
            balloonAnchor(id, view, partScene, partConfig),
            partScene,
            partConfig,
          );
          const placedAnchor = view === 'top'
            ? { x: anchor.x, y: anchor.y + topOffset }
            : anchor;
          const manual = partConfig.balloonPlacements?.[view]?.[id];
          const scale = manual?.scale ?? 1;
          const center =
            manual && (manual.dx !== undefined || manual.dy !== undefined)
              ? {
                  x: placedAnchor.x + (manual.dx ?? 0),
                  y: placedAnchor.y + (manual.dy ?? 0),
                }
              : basePartOf(id) === 'tank'
                ? (() => {
                    const distance =
                      balloonRadius(label, DXF_BALLOON_OPTIONS) * scale +
                      DXF_BALLOON_OPTIONS.gap;
                    return { x: placedAnchor.x - distance, y: placedAnchor.y + distance };
                  })()
                : undefined;
          return [{
            part: id,
            label,
            anchor: placedAnchor,
            center,
            scale,
          }];
        }),
      );
      const balloons = layoutBalloons(items, {
        ...DXF_BALLOON_OPTIONS,
        keepOut: tankBoxMm(view),
      });
      for (const balloon of balloons) {
        circle('BALLOON', balloon.center, balloon.radius);
        line('BALLOON', balloon.center, balloon.anchor);
        text('BALLOON', balloon.center, balloon.radius * 1.1, balloon.label);
      }
    };
    drawBalloons('front');
    drawBalloons('top');
  }

  const header = [
    '0', 'SECTION', '2', 'HEADER',
    '9', '$ACADVER', '1', 'AC1009',
    '9', '$INSUNITS', '70', '4',
    '0', 'ENDSEC',
  ];

  const layers = ['GEOMETRY', 'CENTER', 'BALLOON'].flatMap((name, index) => [
    '0', 'LAYER', '2', name, '70', '0',
    '62', String(index === 0 ? 7 : index === 1 ? 8 : 2),
    '6', 'CONTINUOUS',
  ]);

  return [
    ...header,
    '0', 'SECTION', '2', 'TABLES',
    '0', 'TABLE', '2', 'LAYER', '70', '3',
    ...layers,
    '0', 'ENDTAB', '0', 'ENDSEC',
    '0', 'SECTION', '2', 'ENTITIES',
    ...out,
    '0', 'ENDSEC',
    '0', 'EOF',
    '',
  ].join('\n');
}

export function exportDxf(config: BlueprintConfig, scene: Scene, filename: string) {
  const blob = new Blob([buildDxf(config, scene)], { type: 'application/dxf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
