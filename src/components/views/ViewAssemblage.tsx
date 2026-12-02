import { memo, useMemo, type ReactNode } from 'react';
import { DimensionLine } from '../canvas/DimensionLine';
import { LeaderNote } from '../canvas/LeaderNote';
import { MovablePart } from '../canvas/MovablePart';
import { PartBalloon } from '../canvas/PartBalloon';
import { PART_RENDERERS } from '../parts/partRenderers';
import { applyOverrides, overrideSignature } from '../../model/overrides';
import { basePartOf, partIds } from '../../model/partIds';
import { PART_ORDER } from '../../model/paramSchema';
import { useBlueprintStore } from '../../store/useBlueprintStore';
import { balloonAnchor, partAnchor, px, sheetLayout, viewPoint, type Scene } from '../../utils/geometry';
import { buildTemplateDimensions } from '../../utils/dimensions';
import { effectiveLabels, layoutBalloons, balloonRadius } from '../../utils/partLabels';
import { sceneForPart } from '../../utils/partScene';
import type {
  BlueprintConfig,
  InstanceablePartId,
  PartId,
  ViewKind,
} from '../../types/blueprint.types';

export interface ViewAssemblageProps {
  view: ViewKind;
  scene: Scene;
  config: BlueprintConfig;
}

interface RenderedPart {
  part: PartId;
  node: ReactNode;
  config: BlueprintConfig;
  scene: Scene;
}

const CAPTION_LABELS: Record<ViewKind, string> = {
  front: 'VISTA FRONTAL',
  side: 'VISTA LATERAL',
  top: 'VISTA SUPERIOR',
};

/** Rotulado de la plantilla técnica de ejemplo (cortes longitudinal y transversal). */
const TEMPLATE_CAPTION_LABELS: Record<ViewKind, string> = {
  front: 'VISTA FRONTAL · CORTE LONGITUDINAL',
  side: 'CORTE TRANSVERSAL',
  top: 'VISTA SUPERIOR · CORTE TRANSVERSAL',
};

/**
 * Ensamblado común de las tres proyecciones. Cada pieza se envuelve en un único
 * `<g transform>` calculado desde su anclaje y el placement de ESTA vista.
 */
export const ViewAssemblage = memo(function ViewAssemblage({ view, scene, config }: ViewAssemblageProps) {
  const { visibility } = config;
  const orientation = config.metadata.sheetOrientation;
  const template = config.metadata.sheetMode === 'template';
  const captionLabels = template ? TEMPLATE_CAPTION_LABELS : CAPTION_LABELS;
  const caption = sheetLayout(orientation, scene.tank.orientation, config.metadata.sheetMode).captions[view];
  const showDimensions = config.metadata.showDimensions && (template || view !== 'side');
  // `viewPoint` siempre usa el anclaje base (ISO / acostado). La plantilla sólo
  // desplaza el contenido hasta su propio anclaje, calculado desde la MISMA
  // tabla de layout para que posición y rótulo no se desincronicen.
  const baseAnchor = sheetLayout(orientation, scene.tank.orientation).anchors[view];
  const targetAnchor = sheetLayout(orientation, scene.tank.orientation, config.metadata.sheetMode).anchors[view];
  const offset = template
    ? { x: targetAnchor.x - baseAnchor.x, y: targetAnchor.baseY - baseAnchor.baseY }
    : { x: 0, y: 0 };
  const contentTransform = template ? `translate(${offset.x} ${offset.y})` : undefined;
  const hasParts = (Object.keys(visibility) as PartId[]).some(
    (part) => part !== 'metadata' && visibility[part],
  );
  const setActiveView = useBlueprintStore((state) => state.setActiveView);
  const { tank } = scene;
  const horizontal = tank.orientation === 'horizontal';
  const measureKey = useMemo(
    () => JSON.stringify([
      view,
      orientation,
      config.tank,
      config.upperNozzle,
      config.lowerLoop,
      config.structure,
      config.liftingLug,
      config.drainPlug,
      config.variants,
      config.extraParts,
    ]),
    [view, orientation, config.tank, config.upperNozzle, config.lowerLoop, config.structure, config.liftingLug, config.drainPlug, config.variants, config.extraParts],
  );
  const templateDimensions = useMemo(
    () => (template ? buildTemplateDimensions(config, scene) : []),
    [template, config, scene],
  );

  const renderPart = (base: InstanceablePartId, part: PartId): RenderedPart => {
    // Una copia sin overrides recibe LA MISMA config y LA MISMA escena que la base.
    const effectiveConfig = applyOverrides(config, part);
    const effectiveScene = sceneForPart(config, part, scene);
    const props = { view, scene: effectiveScene, config: effectiveConfig, part };
    const Renderer = PART_RENDERERS[base];
    const node = <Renderer {...props} />;
    return { part, node, config: effectiveConfig, scene: effectiveScene };
  };

  // Una sola tabla de piezas: la base y sus copias usan el mismo componente y
  // sólo cambian su `PartId` y su contexto efectivo.
  const parts = PART_ORDER
    .filter((base): base is InstanceablePartId => base !== 'metadata')
    .flatMap((base) => partIds(config, base).map((id) => renderPart(base, id)));

  const visibleParts = parts.filter(({ part }) => visibility[part]);
  const labels = config.metadata.showBalloons ? effectiveLabels(config) : {};
  // Caja del cuerpo del tanque en ESTA vista: los globos automáticos no deben
  // caer sobre él (p. ej. las boquillas en la planta del tanque acostado).
  const tankBox = useMemo(() => {
    if (!visibility.tank) return undefined;
    const profile =
      view === 'front' ? tank.frontBody : view === 'side' ? tank.sideBody : tank.topOutline;
    if (profile.length === 0) return undefined;
    const anchor = viewPoint(partAnchor('tank', view, scene, config), view, scene, orientation);
    const placement = config.placements[view]?.tank;
    const scale = placement?.scale ?? 1;
    const rad = (-(placement?.rotation ?? 0) * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const point of profile) {
      const projected = viewPoint(point, view, scene, orientation);
      const rx = projected.x - anchor.x;
      const ry = projected.y - anchor.y;
      const x = anchor.x + px(placement?.dx ?? 0) + (rx * cos - ry * sin) * scale;
      const y = anchor.y - px(placement?.dy ?? 0) + (rx * sin + ry * cos) * scale;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
    return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
  }, [view, scene, config, orientation, tank, visibility.tank]);
  const balloons = config.metadata.showBalloons
    ? layoutBalloons(
        visibleParts.flatMap(({ part, config: partConfig, scene: partScene }) => {
          const label = labels[part];
          if (!label) return [];
          const base = viewPoint(
            balloonAnchor(part, view, partScene, partConfig),
            view,
            partScene,
            orientation,
          );
          const placement = partConfig.placements[view]?.[part];
          const anchor = {
            x: base.x + px(placement?.dx ?? 0),
            y: base.y - px(placement?.dy ?? 0),
          };
          const manual = partConfig.balloonPlacements?.[view]?.[part];
          const scale = manual?.scale ?? 1;
          const center =
            manual && (manual.dx !== undefined || manual.dy !== undefined)
              ? {
                  x: anchor.x + px(manual.dx ?? 0),
                  y: anchor.y - px(manual.dy ?? 0),
                }
              : basePartOf(part) === 'tank'
                ? (() => {
                    // El tanque es la única pieza con un cuerpo grande: su globo
                    // nace fuera de la esquina para no quedar sobre el dibujo.
                    const distance = balloonRadius(label) * scale + 12;
                    return { x: anchor.x - distance, y: anchor.y - distance };
                  })()
                : undefined;
          return [{
            part,
            label,
            anchor,
            center,
            scale,
          }];
        }),
        tankBox ? { keepOut: tankBox } : {},
      )
    : [];

  return (
    <g data-view={view} onClickCapture={() => setActiveView(view)}>
      <g transform={contentTransform}>
      {visibleParts
        .map(({ part, node, config: partConfig, scene: partScene }) => {
          const anchor = viewPoint(partAnchor(part, view, partScene, partConfig), view, partScene, orientation);
          return (
            <MovablePart
              key={part}
              part={part}
              view={view}
              anchorPx={anchor}
              placement={partConfig.placements[view]?.[part]}
              measureKey={`${measureKey}|${overrideSignature(config, part)}`}
            >
              {node}
            </MovablePart>
          );
        })}

      {showDimensions && hasParts && template && (
        <g>
          {templateDimensions
            .filter((dimension) => dimension.view === view)
            .map((dimension) => {
              const a = viewPoint(dimension.a, view, scene, orientation);
              const b = viewPoint(dimension.b, view, scene, orientation);
              return dimension.kind === 'leader' && dimension.leader ? (
                <LeaderNote
                  key={dimension.id}
                  a={a}
                  text={dimension.label}
                  dx={dimension.leader.dx}
                  dy={dimension.leader.dy}
                  shoulder={dimension.leader.shoulder}
                  dimensionId={dimension.id}
                />
              ) : (
                <DimensionLine
                  key={dimension.id}
                  a={a}
                  b={b}
                  label={dimension.label}
                  offset={dimension.offset}
                  dimensionId={dimension.id}
                />
              );
            })}
        </g>
      )}

      {showDimensions && hasParts && !template && (
        <g>
          {view === 'front' && (
            <>
              <DimensionLine
                a={viewPoint(
                  { x: -tank.radius, y: horizontal ? tank.axisCenter : 0, z: 0 },
                  view,
                  scene,
                  orientation,
                )}
                b={viewPoint(
                  { x: tank.radius, y: horizontal ? tank.axisCenter : 0, z: 0 },
                  view,
                  scene,
                  orientation,
                )}
                offset={horizontal ? 58 : -48}
              />
              <DimensionLine
                a={viewPoint(
                  horizontal
                    ? { x: tank.radialOffset, y: 0, z: 0 }
                    : { x: -tank.radius, y: 0, z: 0 },
                  view,
                  scene,
                  orientation,
                )}
                b={viewPoint(
                  horizontal
                    ? { x: tank.radialOffset, y: tank.axisLength, z: 0 }
                    : { x: -tank.radius, y: tank.domeTop, z: 0 },
                  view,
                  scene,
                  orientation,
                )}
                offset={horizontal ? -48 : 58}
              />
            </>
          )}
          {view === 'top' && (
            <>
              <DimensionLine
                a={viewPoint(
                  horizontal
                    ? { x: 0, y: 0, z: 0 }
                    : { x: -tank.radius, y: 0, z: 0 },
                  view,
                  scene,
                  orientation,
                )}
                b={viewPoint(
                  horizontal
                    ? { x: 0, y: tank.axisLength, z: 0 }
                    : { x: tank.radius, y: 0, z: 0 },
                  view,
                  scene,
                  orientation,
                )}
                offset={-48}
              />
              <DimensionLine
                a={viewPoint(
                  { x: 0, y: horizontal ? tank.axisCenter : 0, z: -tank.sideRadius },
                  view,
                  scene,
                  orientation,
                )}
                b={viewPoint(
                  { x: 0, y: horizontal ? tank.axisCenter : 0, z: tank.sideRadius },
                  view,
                  scene,
                  orientation,
                )}
                offset={58}
              />
            </>
          )}
        </g>
      )}
      {hasParts && balloons.map((balloon) => (
        <PartBalloon key={balloon.part} balloon={balloon} view={view} />
      ))}
      </g>

      {hasParts && (
        <>
          <text className="bp-view-label" x={caption.x} y={caption.y} textAnchor="middle">
            {captionLabels[view]}
          </text>
          <text className="bp-view-sub" x={caption.x} y={caption.y + 18} textAnchor="middle">
            ESCALA {config.metadata.scaleLabel.toUpperCase()}
          </text>
        </>
      )}
    </g>
  );
}, areEqual);

/** Sólo se redibuja una vista si cambia su geometría, su visibilidad o SU placement. */
function areEqual(a: ViewAssemblageProps, b: ViewAssemblageProps) {
  return (
    a.view === b.view &&
    a.scene === b.scene &&
    a.config.tank === b.config.tank &&
    a.config.upperNozzle === b.config.upperNozzle &&
    a.config.lowerLoop === b.config.lowerLoop &&
    a.config.structure === b.config.structure &&
    a.config.liftingLug === b.config.liftingLug &&
    a.config.drainPlug === b.config.drainPlug &&
    a.config.variants === b.config.variants &&
    a.config.metadata === b.config.metadata &&
    a.config.visibility === b.config.visibility &&
    a.config.overrides === b.config.overrides &&
    a.config.labels === b.config.labels &&
    a.config.hiddenLabels === b.config.hiddenLabels &&
    a.config.balloonPlacements === b.config.balloonPlacements &&
    a.config.extraParts === b.config.extraParts &&
    a.config.placements[a.view] === b.config.placements[b.view]
  );
}
