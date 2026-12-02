import type { BlueprintConfig, InstanceablePartId, PartId, Pt } from '../types/blueprint.types';
import type { Scene } from './geometry';

export interface DxfPartContext {
  part: PartId;
  config: BlueprintConfig;
  scene: Scene;
  line: (layer: string, a: Pt, b: Pt) => void;
  circle: (layer: string, center: Pt, radius: number) => void;
  polyline: (layer: string, points: Pt[]) => void;
  fp: (p: Pt) => Pt;
  tp: (p: Pt) => Pt;
  lineFront: (a: Pt, b: Pt) => void;
  polyFront: (points: Pt[], layer?: string) => void;
  polyFrontClosed: (points: Pt[], layer?: string) => void;
  rectFront: (center: Pt, width: number, height: number, angle?: number) => void;
  topPoint: (p: Pt) => Pt;
  topLine: (a: Pt, b: Pt) => void;
  topPolyClosed: (points: Pt[], layer?: string) => void;
  drawBaseView: (
    data: Scene['tank']['base']['front'],
    project: (p: Pt) => Pt,
  ) => void;
  isTapered: () => boolean;
  scaleTop: () => number;
}

export interface DxfPartDrawer {
  front?: (ctx: DxfPartContext) => void;
  top?: (ctx: DxfPartContext) => void;
}

/**
 * Dibujantes DXF por pieza base. Consumen exactamente la misma escena que el
 * SVG: aquí no se recalcula ninguna geometría. `top` puede incluir trazos
 * frontales para conservar el orden histórico de entidades del archivo.
 */
export const DXF_DRAWERS: Record<InstanceablePartId, DxfPartDrawer> = {
  tank: {
    front: ({ scene, config, polyFrontClosed, polyFront, line, fp, lineFront, drawBaseView }) => {
      const tank = scene.tank;
      polyFrontClosed(tank.frontBody);
      polyFrontClosed(tank.frontBodyInner, 'CENTER');
      polyFront(tank.topHead, config.variants.tank?.topHead === 'open' ? 'CENTER' : 'GEOMETRY');
      polyFront(tank.bottomHead, config.variants.tank?.bottomHead === 'open' ? 'CENTER' : 'GEOMETRY');
      line('CENTER', fp({ x: 0, y: -40 }), fp({ x: 0, y: tank.domeTop + 80 }));
      if (tank.orientation === 'horizontal') {
        for (const rail of scene.structure.railFront) {
          lineFront(rail.top, rail.bottom);
        }
      }
      drawBaseView(tank.base.front, fp);
    },
    top: ({ scene, topPolyClosed, drawBaseView, topPoint, isTapered }) => {
      const tank = scene.tank;
      topPolyClosed(tank.topOutline);
      topPolyClosed(tank.topOutlineInner, 'CENTER');
      if (isTapered()) topPolyClosed(tank.topRimOutline, 'CENTER');
      drawBaseView(tank.base.top, topPoint);
    },
  },
  upperNozzle: {
    front: ({ scene, config, line, fp, lineFront }) => {
      const nozzle = scene.nozzle;
      line('CENTER', fp(nozzle.root), fp(nozzle.flangeCenter));
      const nx = -nozzle.dir.y;
      const ny = nozzle.dir.x;
      const fr = nozzle.flangeRadius;
      if (config.variants.upperNozzle?.connection !== 'threaded') {
        lineFront(
          { x: nozzle.flangeCenter.x + nx * fr, y: nozzle.flangeCenter.y + ny * fr },
          { x: nozzle.flangeCenter.x - nx * fr, y: nozzle.flangeCenter.y - ny * fr },
        );
      }
    },
  },
  actuator: {
    front: ({ scene, config, circle, fp, rectFront }) => {
      const { actuator, nozzle } = scene;
      if (config.variants.actuator?.drive === 'manual') {
        circle('GEOMETRY', fp(actuator.center), actuator.radius * 0.7);
      } else {
        rectFront(actuator.center, actuator.length, actuator.radius * 2, nozzle.angleDeg - 180);
      }
    },
  },
  upperPipe: {
    top: ({ scene, lineFront, topLine }) => {
      const { loop } = scene;
      lineFront(loop.outlet, loop.topElbow);
      topLine(loop.topOutlet, loop.topDrop);
    },
  },
  verticalPipe: {
    front: ({ scene, lineFront }) => {
      const { loop } = scene;
      lineFront(loop.topElbow, loop.lowerElbow);
    },
    top: ({ scene, circle, topPoint, scaleTop }) => {
      circle('GEOMETRY', topPoint(scene.loop.topDrop), scene.loop.pipeRadius * scaleTop());
    },
  },
  lowerPipe: {
    top: ({ scene, lineFront, topLine }) => {
      const { loop } = scene;
      lineFront(loop.lowerElbow, loop.lowerTap);
      topLine(loop.topDrop, loop.lowerTap);
    },
  },
  unistrut: {
    front: ({ scene, lineFront }) => {
      for (const rail of scene.structure.railFront) lineFront(rail.top, rail.bottom);
    },
  },
  liftingLug: {
    // Las dos caras separadas por el espesor: en la vista de canto el DXF
    // muestra la placa con grosor, y de frente ambas coinciden.
    front: ({ scene, polyFrontClosed, lineFront }) => {
      const lug = scene.lug;
      polyFrontClosed(lug.frontFace);
      polyFrontClosed(lug.backFace);
      if (lug.hole.length > 0) polyFrontClosed(lug.hole);
      lineFront(lug.baseLine[0], lug.baseLine[1]);
    },
    top: ({ scene, topPolyClosed }) => {
      const lug = scene.lug;
      topPolyClosed(lug.frontFace);
      topPolyClosed(lug.backFace);
      if (lug.hole.length > 0) topPolyClosed(lug.hole, 'CENTER');
    },
  },
  drainPlug: {
    front: ({ scene, polyFrontClosed, lineFront, line, fp }) => {
      const plug = scene.drainPlug;
      polyFrontClosed(plug.bossRingBase);
      polyFrontClosed(plug.bossRingEnd);
      polyFrontClosed(plug.headRingInner);
      polyFrontClosed(plug.headRingOuter);
      for (const [a, b] of plug.threadLines) lineFront(a, b);
      line('CENTER', fp(plug.centerLine[0]), fp(plug.centerLine[1]));
    },
    top: ({ scene, topPolyClosed, topLine }) => {
      const plug = scene.drainPlug;
      topPolyClosed(plug.bossRingBase);
      topPolyClosed(plug.bossRingEnd);
      topPolyClosed(plug.headRingInner);
      topPolyClosed(plug.headRingOuter);
      topLine(plug.centerLine[0], plug.centerLine[1]);
    },
  },
};
