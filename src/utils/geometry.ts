import { basePartOf } from '../model/partIds';
import {
  bodyOutline,
  bodySilhouette,
  headCurve,
  headHeight,
  type ShapeParams,
} from './shapes';
import type {
  BaseStyle,
  BlueprintConfig,
  PartId,
  Placements,
  Pt,
  SheetMode,
  SheetOrientation,
  TankOrientation,
  ViewKind,
  ViewPlacement,
} from '../types/blueprint.types';

export type { Pt } from '../types/blueprint.types';

import { buildLiftingLug, type LiftingLugGeometry } from './liftingLug';
import { buildDrainPlug, type DrainPlugGeometry } from './drainPlug';

/** `buildScene` no necesita hoja, visibilidad ni placements: sólo geometría. */
export type SceneConfig = Pick<
  BlueprintConfig,
  'tank' | 'upperNozzle' | 'lowerLoop' | 'structure' | 'liftingLug' | 'drainPlug' | 'variants'
>;

/** 1 mm = 0.25 px en el espacio del plano. Único punto de conversión del sistema. */
export const SCALE_FACTOR = 0.25;

export interface SheetLayout {
  width: number;
  height: number;
  outerMargin: number;
  innerMargin: number;
  titleBlock: { x: number; y: number; width: number; height: number };
  /** Anclajes de cada proyección en coordenadas de la hoja. */
  anchors: Record<ViewKind, { x: number; baseY: number }>;
  /** Zonas de soltado de la paleta, derivadas de los anclajes. */
  regions: Record<ViewKind, { x0: number; y0: number; x1: number; y1: number }>;
  captions: Record<ViewKind, { x: number; y: number }>;
}

/**
 * Dos plantillas ISO A sobre la MISMA geometría en milímetros. Sólo cambia
 * dónde se coloca cada vista, el cajetín y las zonas de soltado.
 */
export const SHEET_LAYOUTS: Record<SheetOrientation, SheetLayout> = {
  portrait: {
    width: 1000,
    height: 1414,
    outerMargin: 24,
    innerMargin: 36,
    titleBlock: { x: 564, y: 1188, width: 400, height: 190 },
    anchors: {
      front: { x: 320, baseY: 720 },
      side: { x: 700, baseY: 720 },
      top: { x: 320, baseY: 980 },
    },
    regions: {
      front: { x0: 70, y0: 170, x1: 520, y1: 800 },
      side: { x0: 540, y0: 170, x1: 950, y1: 800 },
      top: { x0: 60, y0: 830, x1: 580, y1: 1160 },
    },
    captions: {
      front: { x: 320, y: 150 },
      side: { x: 700, y: 150 },
      top: { x: 320, y: 1140 },
    },
  },
  landscape: {
    width: 1414,
    height: 1000,
    outerMargin: 24,
    innerMargin: 36,
    titleBlock: { x: 964, y: 770, width: 400, height: 190 },
    anchors: {
      front: { x: 360, baseY: 640 },
      side: { x: 900, baseY: 640 },
      // La superior va en una banda ancha: un tanque acostado es largo.
      top: { x: 360, baseY: 845 },
    },
    regions: {
      front: { x0: 60, y0: 170, x1: 650, y1: 680 },
      side: { x0: 670, y0: 170, x1: 1100, y1: 680 },
      top: { x0: 60, y0: 700, x1: 650, y1: 964 },
    },
    captions: {
      front: { x: 360, y: 150 },
      side: { x: 900, y: 150 },
      top: { x: 360, y: 700 },
    },
  },
};

/**
 * Un tanque acostado ocupa mucho más ancho en la frontal que en la lateral:
 * se separan las dos zonas para que las cotas y los accesorios no se pisen.
 * No es una segunda plantilla, sólo un ajuste de anclajes sobre la misma hoja.
 */
const HORIZONTAL_LAYOUTS: Record<SheetOrientation, Pick<SheetLayout, 'anchors' | 'regions' | 'captions'>> = {
  portrait: {
    anchors: {
      front: { x: 300, baseY: 720 },
      side: { x: 760, baseY: 720 },
      top: { x: 320, baseY: 980 },
    },
    regions: {
      front: { x0: 50, y0: 170, x1: 520, y1: 800 },
      side: { x0: 560, y0: 170, x1: 960, y1: 800 },
      top: { x0: 60, y0: 830, x1: 580, y1: 1160 },
    },
    captions: {
      front: { x: 300, y: 150 },
      side: { x: 760, y: 150 },
      top: { x: 320, y: 1140 },
    },
  },
  landscape: {
    anchors: {
      front: { x: 330, baseY: 640 },
      side: { x: 960, baseY: 640 },
      top: { x: 360, baseY: 845 },
    },
    regions: {
      front: { x0: 50, y0: 170, x1: 660, y1: 680 },
      side: { x0: 700, y0: 170, x1: 1260, y1: 680 },
      top: { x0: 60, y0: 700, x1: 650, y1: 964 },
    },
    captions: {
      front: { x: 330, y: 150 },
      side: { x: 960, y: 150 },
      top: { x: 360, y: 700 },
    },
  },
};

/**
 * Zonas de la plantilla técnica de ejemplo. Sólo mueven las zonas de soltado y
 * los rótulos: la geometría sigue calculándose con los anclajes ISO y se
 * desplaza en el ensamblado, sin crear un segundo motor de proyección.
 */
export const TEMPLATE_LAYOUTS: Record<SheetOrientation, Pick<SheetLayout, 'anchors' | 'regions' | 'captions'>> = {
  portrait: {
    anchors: {
      // Sin tabla de datos a la izquierda, el contenido usa el ancho útil.
      front: { x: 380, baseY: 580 },
      side: { x: 680, baseY: 620 },
      top: { x: 400, baseY: 970 },
    },
    regions: {
      front: { x0: 140, y0: 110, x1: 560, y1: 720 },
      side: { x0: 560, y0: 180, x1: 850, y1: 730 },
      top: { x0: 140, y0: 760, x1: 700, y1: 1110 },
    },
    captions: {
      front: { x: 380, y: 90 },
      side: { x: 680, y: 170 },
      top: { x: 400, y: 1140 },
    },
  },
  landscape: {
    anchors: {
      front: { x: 450, baseY: 560 },
      side: { x: 870, baseY: 600 },
      // La superior va abajo a la izquierda para no chocar con el bloque de títulos.
      top: { x: 580, baseY: 820 },
    },
    regions: {
      front: { x0: 180, y0: 60, x1: 630, y1: 620 },
      side: { x0: 630, y0: 140, x1: 940, y1: 650 },
      top: { x0: 430, y0: 690, x1: 750, y1: 964 },
    },
    captions: {
      front: { x: 450, y: 100 },
      side: { x: 870, y: 150 },
      top: { x: 580, y: 672 },
    },
  },
};

export function sheetLayout(
  orientation: SheetOrientation = 'portrait',
  tankOrientation: TankOrientation = 'upright',
  mode: SheetMode = 'iso',
): SheetLayout {
  let layout: SheetLayout = SHEET_LAYOUTS[orientation];
  if (mode === 'template') {
    const over = TEMPLATE_LAYOUTS[orientation];
    layout = {
      ...layout,
      anchors: { ...layout.anchors, ...over.anchors },
      regions: { ...layout.regions, ...over.regions },
      captions: { ...layout.captions, ...over.captions },
    };
  }
  if (tankOrientation !== 'horizontal') return layout;
  const over = HORIZONTAL_LAYOUTS[orientation];
  return {
    ...layout,
    anchors: { ...layout.anchors, ...over.anchors },
    regions: { ...layout.regions, ...over.regions },
    captions: { ...layout.captions, ...over.captions },
  };
}

/** Plantilla por defecto, conservada como compatibilidad para exportadores. */
export const SHEET = SHEET_LAYOUTS.portrait;

export function viewAtSheetPoint(
  point: Pt,
  orientation: SheetOrientation = 'portrait',
  tankOrientation: TankOrientation = 'upright',
  mode: SheetMode = 'iso',
): ViewKind | null {
  const regions = sheetLayout(orientation, tankOrientation, mode).regions;
  for (const view of ['top', 'side', 'front'] as ViewKind[]) {
    const region = regions[view];
    if (
      point.x >= region.x0 && point.x <= region.x1 &&
      point.y >= region.y0 && point.y <= region.y1
    ) return view;
  }
  return null;
}

export const px = (mm: number) => mm * SCALE_FACTOR;
export const round = (value: number, decimals = 1) =>
  Number(value.toFixed(decimals));

/** Convierte coordenadas de pantalla a coordenadas de la hoja (respeta zoom/pan). */
export function sheetPointFromClient(
  svg: SVGSVGElement | null,
  clientX: number,
  clientY: number,
): Pt | null {
  const matrix = svg?.getScreenCTM();
  if (!svg || !matrix) return null;
  const point = svg.createSVGPoint();
  point.x = clientX;
  point.y = clientY;
  const local = point.matrixTransform(matrix.inverse());
  return { x: local.x, y: local.y };
}

/* ------------------------------------------------------------------ */
/* Geometría derivada                                                   */
/* ------------------------------------------------------------------ */

/** Geometría de apoyo ya derivada: la consumen SVG y DXF sin recalcularla. */
export interface BaseLine {
  a: Pt;
  b: Pt;
  center?: boolean;
}

export interface BaseCircle {
  center: Pt;
  radius: number;
}

export interface BaseViewGeometry {
  lines: BaseLine[];
  /** Rectángulos dados por sus cuatro esquinas canónicas en orden. */
  rects: Pt[][];
  circles: BaseCircle[];
}

export interface BaseGeometry {
  style: BaseStyle;
  width: number;
  depth: number;
  front: BaseViewGeometry;
  side: BaseViewGeometry;
  top: BaseViewGeometry;
}

export interface Scene {
  tank: {
    /** Eje vertical (parado) u horizontal (acostado). */
    orientation: TankOrientation;
    /** Longitud total del tanque medida sobre su eje (mm). */
    axisLength: number;
    axisCenter: number;
    /** Altura del eje sobre el piso cuando está acostado (mm). */
    radialOffset: number;
    /** Apoyo inferior derivado del estilo elegido. */
    base: BaseGeometry;
    radius: number;
    depth: number;
    bottomRadius: number;
    topRadius: number;
    sideBottomRadius: number;
    sideTopRadius: number;
    /** Semiancho lateral de referencia para anclajes y cotas. */
    sideRadius: number;
    topDomeHeight: number;
    bottomDomeHeight: number;
    totalHeight: number;
    bodyBottom: number;
    bodyTop: number;
    domeTop: number;
    /** Centro canónico y semiejes de la vista superior. */
    topCenter: Pt;
    topHalfX: number;
    topHalfY: number;
    /** Perfiles en milímetros; una sola copia alimenta SVG y DXF. */
    frontBody: Pt[];
    frontBodyInner: Pt[];
    sideBody: Pt[];
    sideBodyInner: Pt[];
    topOutline: Pt[];
    topOutlineInner: Pt[];
    topRimOutline: Pt[];
    topHead: Pt[];
    bottomHead: Pt[];
    topHeadSide: Pt[];
    bottomHeadSide: Pt[];
  };
  nozzle: {
    root: Pt;
    dir: Pt;
    neckEnd: Pt;
    flangeCenter: Pt;
    /** Centro de la brida en la vista superior (coordenada canónica). */
    topCenter: Pt;
    flangeRadius: number;
    flangeThickness: number;
    angleDeg: number;
  };
  actuator: {
    center: Pt;
    topCenter: Pt;
    length: number;
    radius: number;
  };
  loop: {
    outlet: Pt;
    dropX: number;
    topElbow: Pt;
    /** Codo inferior: la bajada termina aquí y nace el tramo horizontal bajo. */
    lowerElbow: Pt;
    lowerTap: Pt;
    topOutlet: Pt;
    topDrop: Pt;
    pipeRadius: number;
  };
  structure: {
    railX: number;
    railTop: Pt[];
    railFront: { top: Pt; bottom: Pt }[];
    /** Punto de giro compartido por los tres perfiles de soporte. */
    anchor: Pt;
  };
  /** Oreja de izaje derivada de `liftingLug` y de la variante de forma. */
  lug: LiftingLugGeometry;
  /** Tapón de drenaje anclado a la base del casco. */
  drainPlug: DrainPlugGeometry;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function shapeParams(tank: BlueprintConfig['tank']): ShapeParams {
  return {
    domeRatio: tank.domeRatio,
    ellipsoidRatio: tank.ellipsoidRatio,
    coneRatio: tank.coneRatio,
    cornerRatio: tank.cornerRatio,
    polygonSides: tank.polygonSides,
    flatHeadThickness: tank.flatHeadThickness,
  };
}

/** Contorno de planta del tanque parado: x = radial, y = 0, z = profundidad. */
const topCanonical = (points: Pt[]): Pt[] =>
  points.map((point) => ({ x: point.x, y: 0, z: point.y }));

/**
 * Curva de tapa en la planta de un tanque acostado. `headCurve` trabaja en
 * (ancho, eje); aquí se invierten para guardar (eje, profundidad) sin dibujar
 * una segunda familia de curvas.
 */
const planCurve = (
  style: Parameters<typeof headCurve>[0],
  halfDepth: number,
  axialBase: number,
  sign: 1 | -1,
  sp: ShapeParams,
  height: number,
): Pt[] =>
  headCurve(style, halfDepth, axialBase, sign, sp, 16, height).map((point) => ({
    x: 0,
    y: point.y,
    z: point.x,
  }));

const baseLine = (a: Pt, b: Pt, center = false): BaseLine => ({ a, b, center });
const emptyBaseView = (): BaseViewGeometry => ({ lines: [], rects: [], circles: [] });

function rectXY(x0: number, x1: number, y0: number, y1: number, z = 0): Pt[] {
  return [
    { x: x0, y: y0, z },
    { x: x1, y: y0, z },
    { x: x1, y: y1, z },
    { x: x0, y: y1, z },
  ];
}

function rectXZ(x0: number, x1: number, z0: number, z1: number, y = 0): Pt[] {
  return [
    { x: x0, y, z: z0 },
    { x: x1, y, z: z0 },
    { x: x1, y, z: z1 },
    { x: x0, y, z: z1 },
  ];
}

function rectYZ(y0: number, y1: number, z0: number, z1: number, x = 0): Pt[] {
  return [
    { x, y: y0, z: z0 },
    { x, y: y1, z: z0 },
    { x, y: y1, z: z1 },
    { x, y: y0, z: z1 },
  ];
}

interface BaseArgs {
  style: BaseStyle;
  horizontal: boolean;
  bottomRadius: number;
  sideBottomRadius: number;
  bodyBottom: number;
  basePlateWidth: number;
  basePlateDepthRatio: number;
  radialOffset: number;
  axisCenter: number;
  axisLength: number;
  cylinderHeight: number;
}

/** Deriva las líneas, placas y patitas del apoyo en las tres proyecciones. */
function buildBaseGeometry(args: BaseArgs): BaseGeometry {
  const width = Math.max(40, args.basePlateWidth);
  const depth = width * Math.max(0.4, args.basePlateDepthRatio);
  const halfW = width / 2;
  const halfD = depth / 2;
  const thickness = Math.max(16, Math.min(40, width * 0.18));
  const footSize = Math.max(22, Math.min(48, width * 0.25));
  const front = emptyBaseView();
  const side = emptyBaseView();
  const top = emptyBaseView();

  if (!args.horizontal) {
    const legX = Math.max(args.bottomRadius * 0.6, 1);
    const sideLegX = Math.max(args.sideBottomRadius * 0.6, 1);
    const footX = Math.max(legX, halfW - footSize / 2);
    const footZ = Math.max(sideLegX, halfD - footSize / 2);
    const skirtR = Math.max(args.bottomRadius, halfW);
    const sideSkirtR = Math.max(args.sideBottomRadius, halfW);

    if (args.style === 'cylindrical') {
      front.lines.push(
        baseLine({ x: -skirtR, y: args.bodyBottom, z: 0 }, { x: -skirtR, y: 0, z: 0 }),
        baseLine({ x: skirtR, y: args.bodyBottom, z: 0 }, { x: skirtR, y: 0, z: 0 }),
        baseLine({ x: -skirtR, y: 0, z: 0 }, { x: skirtR, y: 0, z: 0 }),
      );
      side.lines.push(
        baseLine({ x: -sideSkirtR, y: args.bodyBottom, z: 0 }, { x: -sideSkirtR, y: 0, z: 0 }),
        baseLine({ x: sideSkirtR, y: args.bodyBottom, z: 0 }, { x: sideSkirtR, y: 0, z: 0 }),
        baseLine({ x: -sideSkirtR, y: 0, z: 0 }, { x: sideSkirtR, y: 0, z: 0 }),
      );
      top.circles.push({ center: { x: 0, y: 0, z: 0 }, radius: Math.max(skirtR, sideSkirtR) });
    } else if (args.style === 'plates') {
      front.rects.push(rectXY(-halfW, halfW, 0, thickness));
      side.rects.push(rectXY(-halfD, halfD, 0, thickness));
      for (const sign of [-1, 1]) {
        front.lines.push(baseLine(
          { x: sign * legX, y: args.bodyBottom, z: 0 },
          { x: sign * legX, y: thickness, z: 0 },
        ));
        side.lines.push(baseLine(
          { x: sign * sideLegX, y: args.bodyBottom, z: 0 },
          { x: sign * sideLegX, y: thickness, z: 0 },
        ));
        top.rects.push(rectXZ(sign * legX - footSize / 2, sign * legX + footSize / 2, -halfD, halfD));
      }
    } else if (args.style === 'rectangular') {
      front.rects.push(rectXY(-halfW, halfW, 0, thickness));
      side.rects.push(rectXY(-halfD, halfD, 0, thickness));
      top.rects.push(rectXZ(-halfW, halfW, -halfD, halfD));
    } else {
      for (const sx of [-1, 1]) {
        front.lines.push(baseLine(
          { x: sx * footX, y: args.bodyBottom, z: 0 },
          { x: sx * footX, y: footSize, z: 0 },
        ));
        front.rects.push(rectXY(sx * footX - footSize / 2, sx * footX + footSize / 2, 0, footSize));
        side.lines.push(baseLine(
          { x: sx * footZ, y: args.bodyBottom, z: 0 },
          { x: sx * footZ, y: footSize, z: 0 },
        ));
        side.rects.push(rectXY(sx * footZ - footSize / 2, sx * footZ + footSize / 2, 0, footSize));
        for (const sz of [-1, 1]) {
          top.rects.push(rectXZ(
            sx * footX - footSize / 2,
            sx * footX + footSize / 2,
            sz * footZ - footSize / 2,
            sz * footZ + footSize / 2,
          ));
        }
      }
    }
  } else {
    const station = Math.max(args.cylinderHeight * 0.28, 60);
    const stations = [args.axisCenter - station, args.axisCenter + station];
    const pad = Math.max(40, width * 0.35);
    const supportDepth = Math.max(footSize, halfD * 0.45);

    if (args.style === 'rectangular') {
      const y0 = args.axisCenter - args.axisLength * 0.35;
      const y1 = args.axisCenter + args.axisLength * 0.35;
      front.rects.push(rectXY(args.bottomRadius, args.radialOffset, y0, y1));
      side.rects.push(rectXZ(args.bottomRadius, args.radialOffset, -halfD, halfD, args.axisCenter));
      top.rects.push(rectYZ(y0, y1, -halfD, halfD, args.radialOffset));
    } else if (args.style === 'feet') {
      for (const y of stations) {
        for (const z of [-supportDepth, supportDepth]) {
          front.rects.push(rectXY(args.radialOffset - footSize, args.radialOffset, y - footSize / 2, y + footSize / 2));
          side.rects.push(rectXZ(
            args.radialOffset - footSize,
            args.radialOffset,
            z - footSize / 2,
            z + footSize / 2,
            args.axisCenter,
          ));
          top.rects.push(rectYZ(y - footSize / 2, y + footSize / 2, z - footSize / 2, z + footSize / 2, args.radialOffset));
        }
      }
    } else {
      for (const y of stations) {
        front.rects.push(rectXY(args.bottomRadius, args.radialOffset, y - pad / 2, y + pad / 2));
        top.rects.push(rectYZ(y - pad / 2, y + pad / 2, -supportDepth, supportDepth, args.radialOffset));
      }
      side.rects.push(rectXZ(args.bottomRadius, args.radialOffset, -supportDepth, supportDepth, args.axisCenter));
    }
  }

  return { style: args.style, width, depth, front, side, top };
}

/**
 * Compone toda la geometría del modelo. Es la ÚNICA fuente de puntos:
 * las tres vistas, las cotas y los exportadores DXF leen de aquí.
 * Ninguna altura de tapa ni perfil se guarda en la configuración: todo deriva
 * del radio disponible y de las relaciones de forma.
 */
export function buildScene(config: SceneConfig): Scene {
  const { tank, upperNozzle, lowerLoop, structure, liftingLug, drainPlug } = config;
  const sp = shapeParams(tank);
  const variants = config.variants.tank ?? {};
  const body = variants.body ?? 'cylindrical';
  const topHead = variants.topHead ?? 'torispherical';
  const bottomHead = variants.bottomHead ?? 'torispherical';

  const horizontal = tank.orientation === 'horizontal';
  const radius = tank.diameter / 2;
  const bottomRadius = radius;
  const topRadius = body === 'conical' ? radius * tank.taperRatio : radius;
  const depth = tank.diameter * tank.prismaticDepthRatio;
  const wideBody = body === 'prismatic' || body === 'elliptical' || body === 'polygonal';
  const sideBottomRadius = wideBody ? depth / 2 : bottomRadius;
  const sideTopRadius = body === 'conical' ? topRadius : sideBottomRadius;
  const sideRadius = sideBottomRadius;

  // La elevación de la tapa es común en frontal y lateral: se toma el semiancho
  // menor, como corresponde a una tapa abombada sobre una sección no circular.
  const topDomeHeight = headHeight(topHead, Math.min(topRadius, sideTopRadius), sp);
  const bottomDomeHeight = headHeight(bottomHead, Math.min(bottomRadius, sideBottomRadius), sp);
  const bodyBottom = bottomDomeHeight;
  const bodyTop = tank.cylinderHeight + bottomDomeHeight;
  const domeTop = bodyTop + topDomeHeight;
  const axisLength = domeTop;
  const axisCenter = axisLength / 2;
  /** Separa el fondo del tanque del piso para que los rieles tengan altura. */
  const radialOffset = radius + Math.max(60, tank.basePlateWidth * 0.6);
  const wall = Math.min(tank.wallThickness, radius * 0.4);
  const base = buildBaseGeometry({
    style: variants.base ?? 'plates',
    horizontal,
    bottomRadius,
    sideBottomRadius,
    bodyBottom,
    basePlateWidth: tank.basePlateWidth,
    basePlateDepthRatio: tank.basePlateDepthRatio,
    radialOffset,
    axisCenter,
    axisLength,
    cylinderHeight: tank.cylinderHeight,
  });

  const frontBody = bodySilhouette(bottomRadius, topRadius, bodyBottom, bodyTop);
  const frontBodyInner = bodySilhouette(
    Math.max(1, bottomRadius - wall),
    Math.max(1, topRadius - wall),
    bodyBottom,
    bodyTop,
  );

  // Acostado: la lateral es la sección transversal (profundidad × altura),
  // no otra copia de la siluetа axial.
  const sideBody = horizontal
    ? bodyOutline(body, sideBottomRadius, bottomRadius, sp).map((point) => ({
        x: point.y,
        y: 0,
        z: point.x,
      }))
    : bodySilhouette(sideBottomRadius, sideTopRadius, bodyBottom, bodyTop);
  const sideBodyInner = horizontal
    ? bodyOutline(
        body,
        Math.max(1, sideBottomRadius - wall),
        Math.max(1, bottomRadius - wall),
        sp,
      ).map((point) => ({ x: point.y, y: 0, z: point.x }))
    : bodySilhouette(
        Math.max(1, sideBottomRadius - wall),
        Math.max(1, sideTopRadius - wall),
        bodyBottom,
        bodyTop,
      );

  let topOutline: Pt[];
  let topOutlineInner: Pt[];
  let topRimOutline: Pt[];

  if (horizontal) {
    // La planta del tanque acostado es longitud × profundidad: se reutilizan
    // las mismas curvas de tapa, con los ejes intercambiados.
    const left = planCurve(
      bottomHead,
      sideBottomRadius,
      bodyBottom,
      -1,
      sp,
      bottomDomeHeight,
    );
    const right = planCurve(topHead, sideTopRadius, bodyTop, 1, sp, topDomeHeight);
    const leftInner = planCurve(
      bottomHead,
      Math.max(1, sideBottomRadius - wall),
      bodyBottom,
      -1,
      sp,
      bottomDomeHeight,
    );
    const rightInner = planCurve(
      topHead,
      Math.max(1, sideTopRadius - wall),
      bodyTop,
      1,
      sp,
      topDomeHeight,
    );
    topOutline = [...left, ...[...right].reverse()];
    topOutlineInner = [...leftInner, ...[...rightInner].reverse()];
    topRimOutline = bodyOutline(body, sideTopRadius, topRadius, sp).map((point) => ({
      x: 0,
      y: bodyTop,
      z: point.x,
    }));
  } else {
    topOutline = topCanonical(bodyOutline(body, bottomRadius, sideBottomRadius, sp));
    topOutlineInner = topCanonical(bodyOutline(
      body,
      Math.max(1, bottomRadius - wall),
      Math.max(1, sideBottomRadius - wall),
      sp,
    ));
    topRimOutline = topCanonical(bodyOutline(body, topRadius, sideTopRadius, sp));
  }

  const topHeadCurve = (halfWidth: number) =>
    headCurve(topHead, halfWidth, bodyTop, 1, sp, 16, topDomeHeight);
  const bottomHeadCurve = (halfWidth: number) =>
    headCurve(bottomHead, halfWidth, bodyBottom, -1, sp, 16, bottomDomeHeight);

  // Radio de la sección recta a una elevación dada (importante si hay conicidad).
  const radiusAt = (y: number) => {
    const t = clamp((y - bodyBottom) / Math.max(1, bodyTop - bodyBottom), 0, 1);
    return bottomRadius + (topRadius - bottomRadius) * t;
  };

  // Radio del casco en una elevación, interpolando la curva de la tapa cuando
  // el accesorio cae por debajo del cuerpo recto. `sideProfileAt` permite que
  // un cuerpo prismático o elíptico tenga un radio distinto en profundidad.
  const profileRadiusAt = (curve: Pt[], y: number) => {
    const points = [...curve].sort((a, b) => a.y - b.y);
    if (points.length === 0) return 1;
    if (y <= points[0].y) return Math.max(1, Math.abs(points[0].x));
    if (y >= points[points.length - 1].y) {
      return Math.max(1, Math.abs(points[points.length - 1].x));
    }
    for (let index = 1; index < points.length; index += 1) {
      const a = points[index - 1];
      const b = points[index];
      if (y >= a.y && y <= b.y) {
        const t = (y - a.y) / Math.max(1e-9, b.y - a.y);
        return Math.max(1, Math.abs(a.x + (b.x - a.x) * t));
      }
    }
    return Math.max(1, Math.abs(points[0].x));
  };

  const axialRadiusAt = (y: number) => {
    if (y <= bodyBottom) return profileRadiusAt(bottomHeadCurve(bottomRadius), y);
    if (y >= bodyTop) return profileRadiusAt(topHeadCurve(topRadius), y);
    return radiusAt(y);
  };

  const sideProfileAt = (y: number) => {
    if (y <= bodyBottom) return profileRadiusAt(bottomHeadCurve(sideBottomRadius), y);
    if (y >= bodyTop) return profileRadiusAt(topHeadCurve(sideTopRadius), y);
    const t = clamp((y - bodyBottom) / Math.max(1, bodyTop - bodyBottom), 0, 1);
    return sideBottomRadius + (sideTopRadius - sideBottomRadius) * t;
  };

  /** Radio de la elipse de la sección en la dirección angular del accesorio. */
  const shellRadiusAt = (y: number, angle: number) => {
    const radial = axialRadiusAt(y);
    const side = sideProfileAt(y);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return 1 / Math.sqrt((cos / radial) ** 2 + (sin / side) ** 2);
  };

  const angleRad = (upperNozzle.angleDeg * Math.PI) / 180;
  const dir: Pt = { x: -Math.cos(angleRad), y: Math.sin(angleRad) };
  const root: Pt = { x: -radiusAt(upperNozzle.elevationFromBase), y: upperNozzle.elevationFromBase };
  const neckEnd: Pt = {
    x: root.x + dir.x * upperNozzle.neckLength,
    y: root.y + dir.y * upperNozzle.neckLength,
  };
  const flangeThickness = Math.min(40, Math.max(14, lowerLoop.pipeDiameter * 0.6));
  const nozzleTopCenter: Pt = horizontal
    ? { x: 0, y: neckEnd.y, z: 0 }
    : { x: -radiusAt(upperNozzle.elevationFromBase) - upperNozzle.neckLength * 0.65, y: 0, z: 0 };

  const dropX = -radiusAt(lowerLoop.lowerElevation) - lowerLoop.horizontalOffset;
  const topElbow: Pt = { x: dropX, y: neckEnd.y };
  // Sin filtro, la bajada cubre todo el tramo entre el codo superior y la
  // conexión inferior del tanque.
  const lowerElbow: Pt = { x: dropX, y: lowerLoop.lowerElevation };

  const actuatorCenter: Pt = {
    x: neckEnd.x + dir.x * (flangeThickness + upperNozzle.flangeDiameter * 0.62),
    y: neckEnd.y + dir.y * (flangeThickness + upperNozzle.flangeDiameter * 0.62),
  };
  const actuatorTopCenter: Pt = horizontal
    ? { x: 0, y: actuatorCenter.y, z: 0 }
    : {
        x: -radiusAt(upperNozzle.elevationFromBase) - upperNozzle.flangeDiameter * 0.8,
        y: 0,
        z: 0,
      };

  const railX = structure.railSpacing / 2;
  const supportStation = tank.cylinderHeight * 0.28;
  const railFront = horizontal
    ? [-1, 1].map((side) => {
        const y = axisCenter + side * supportStation;
        return { top: { x: radius, y }, bottom: { x: radialOffset, y } };
      })
    : [-1, 1].map((side) => ({
        top: { x: side * railX, y: domeTop - 60 },
        bottom: { x: side * railX, y: 0 },
      }));
  const railTop: Pt[] = horizontal
    ? [
        { x: 0, y: axisCenter - supportStation, z: -railX },
        { x: 0, y: axisCenter + supportStation, z: railX },
      ]
    : [
        { x: -railX, y: 0, z: 0 },
        { x: railX, y: 0, z: 0 },
      ];
  const structureAnchor: Pt = horizontal
    ? { x: (radius + radialOffset) / 2, y: axisCenter, z: 0 }
    : { x: 0, y: (domeTop - 60) / 2, z: 0 };

  // La oreja se ancla al casco en su elevación; en un tanque acostado el eje
  // axial no cambia el radio de la sección transversal.
  const lugShellRadius = horizontal ? radius : radiusAt(liftingLug.elevationFromBase);
  const lug = buildLiftingLug(liftingLug, {
    horizontal,
    shellRadius: lugShellRadius,
    shape: config.variants.liftingLug?.shape,
  });

  const plugAngle = (drainPlug.angleDeg * Math.PI) / 180;
  const plug = buildDrainPlug(drainPlug, {
    shellRadius: shellRadiusAt(drainPlug.elevationFromBase, plugAngle),
  });

  return {
    tank: {
      orientation: tank.orientation,
      axisLength,
      axisCenter,
      radialOffset,
      base,
      radius,
      depth,
      bottomRadius,
      topRadius,
      sideBottomRadius,
      sideTopRadius,
      sideRadius,
      topDomeHeight,
      bottomDomeHeight,
      totalHeight: tank.cylinderHeight + topDomeHeight + bottomDomeHeight,
      bodyBottom,
      bodyTop,
      domeTop,
      topCenter: { x: 0, y: horizontal ? axisCenter : 0, z: 0 },
      topHalfX: horizontal ? axisLength / 2 : Math.max(bottomRadius, topRadius),
      topHalfY: Math.max(sideBottomRadius, sideTopRadius),
      frontBody,
      frontBodyInner,
      sideBody,
      sideBodyInner,
      topOutline,
      topOutlineInner,
      topRimOutline,
      topHead: topHeadCurve(topRadius),
      bottomHead: bottomHeadCurve(bottomRadius),
      topHeadSide: horizontal ? [] : topHeadCurve(sideTopRadius),
      bottomHeadSide: horizontal ? [] : bottomHeadCurve(sideBottomRadius),
    },
    nozzle: {
      root,
      dir,
      neckEnd,
      flangeCenter: neckEnd,
      topCenter: nozzleTopCenter,
      flangeRadius: upperNozzle.flangeDiameter / 2,
      flangeThickness,
      angleDeg: upperNozzle.angleDeg,
    },
    actuator: {
      center: actuatorCenter,
      topCenter: actuatorTopCenter,
      length: upperNozzle.flangeDiameter * 1.24,
      radius: upperNozzle.flangeDiameter * 0.22,
    },
    loop: {
      outlet: neckEnd,
      dropX,
      topElbow,
      lowerElbow,
      lowerTap: { x: -radiusAt(lowerLoop.lowerElevation), y: lowerLoop.lowerElevation, z: 0 },
      topOutlet: horizontal ? { x: 0, y: neckEnd.y, z: 0 } : { x: neckEnd.x, y: 0, z: 0 },
      topDrop: horizontal
        ? { x: 0, y: lowerLoop.lowerElevation, z: 0 }
        : { x: dropX, y: 0, z: 0 },
      pipeRadius: lowerLoop.pipeDiameter / 2,
    },
    structure: {
      railX,
      railTop,
      railFront,
      anchor: structureAnchor,
    },
    lug,
    drainPlug: plug,
  };
}

/* ------------------------------------------------------------------ */
/* Transformaciones a la hoja                                          */
/* ------------------------------------------------------------------ */

/**
 * Coordenada canónica del modelo -> coordenada de la proyección, en mm.
 * El modelo siempre se guarda igual (x radial, y axial, z profundidad); sólo
 * cambia la proyección según la orientación física del tanque.
 */
export function projectToView(point: Pt, view: ViewKind, scene: Scene): Pt {
  const { orientation, axisCenter, radialOffset } = scene.tank;
  if (orientation === 'horizontal') {
    if (view === 'side') return { x: -(point.z ?? 0), y: radialOffset - point.x };
    if (view === 'top') return { x: point.y - axisCenter, y: point.z ?? 0 };
    return { x: point.y - axisCenter, y: radialOffset - point.x };
  }
  if (view === 'side') return { x: -point.x, y: point.y };
  if (view === 'top') return { x: point.x, y: point.z ?? point.y };
  return { x: point.x, y: point.y };
}

/** Punto canónico (mm) -> px SVG de la vista y plantilla indicadas. */
export function viewPoint(
  point: Pt,
  view: ViewKind,
  scene: Scene,
  sheetOrientation: SheetOrientation = 'portrait',
): Pt {
  const projected = projectToView(point, view, scene);
  const anchor = sheetLayout(sheetOrientation, scene.tank.orientation).anchors[view];
  return {
    x: anchor.x + projected.x * SCALE_FACTOR,
    y: anchor.baseY - projected.y * SCALE_FACTOR,
  };
}

export const pt = (p: Pt) => `${round(p.x)},${round(p.y)}`;

export function polylinePath(points: Pt[], close = false): string {
  if (points.length === 0) return '';
  const body = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${pt(p)}`).join(' ');
  return close ? `${body} Z` : body;
}

/** Perfil en milímetros -> path SVG de la vista y plantilla indicadas. */
export const shapePath = (
  points: Pt[],
  view: ViewKind,
  scene: Scene,
  sheetOrientation: SheetOrientation = 'portrait',
  close = false,
): string => polylinePath(points.map((point) => viewPoint(point, view, scene, sheetOrientation)), close);

/** Vértices de un rectángulo centrado y girado (grados horarios en pantalla). */
export function rectCorners(
  center: Pt,
  width: number,
  height: number,
  angleDeg = 0,
): Pt[] {
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return [
    { x: -width / 2, y: -height / 2 },
    { x: width / 2, y: -height / 2 },
    { x: width / 2, y: height / 2 },
    { x: -width / 2, y: height / 2 },
  ].map((p) => ({
    x: center.x + p.x * cos - p.y * sin,
    y: center.y + p.x * sin + p.y * cos,
  }));
}

export function rotatedRect(
  center: Pt,
  width: number,
  height: number,
  angleDeg = 0,
): string {
  return polylinePath(rectCorners(center, width, height, angleDeg), true);
}

/* ------------------------------------------------------------------ */
/* Anclajes y transformación de componentes (Fase 6-7)                  */
/* ------------------------------------------------------------------ */

/** Punto medio canónico: se usa como anclaje de los tramos de tubería. */
function midpoint(a: Pt, b: Pt): Pt {
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    z: ((a.z ?? 0) + (b.z ?? 0)) / 2,
  };
}

/**
 * Punto natural de cada pieza en cada vista, en coordenadas canónicas (mm).
 * Sólo se guarda la geometría de la pieza: el centro de la proyección se deriva
 * en `projectToView`, así que el mismo anclaje sirve al SVG y al DXF.
 */
export function partAnchor(
  part: PartId,
  view: ViewKind,
  scene: Scene,
  _config: BlueprintConfig,
): Pt {
  switch (basePartOf(part)) {
    case 'tank':
      return scene.tank.orientation === 'horizontal'
        ? { x: 0, y: scene.tank.axisCenter, z: 0 }
        : { x: 0, y: 0, z: 0 };
    case 'metadata':
      return { x: 0, y: 0, z: 0 };
    case 'upperNozzle':
      return view === 'top' ? scene.nozzle.topCenter : scene.nozzle.flangeCenter;
    case 'actuator':
      return view === 'top' ? scene.actuator.topCenter : scene.actuator.center;
    case 'upperPipe':
      return view === 'top'
        ? midpoint(scene.loop.topOutlet, scene.loop.topDrop)
        : midpoint(scene.loop.outlet, scene.loop.topElbow);
    case 'verticalPipe':
      return view === 'top'
        ? scene.loop.topDrop
        : midpoint(scene.loop.topElbow, scene.loop.lowerElbow);
    case 'lowerPipe':
      return view === 'top'
        ? midpoint(scene.loop.topDrop, scene.loop.lowerTap)
        : midpoint(scene.loop.lowerElbow, scene.loop.lowerTap);
    case 'unistrut':
      return scene.structure.anchor;
    case 'liftingLug':
      return scene.lug.eyeCenter;
    case 'drainPlug':
      return scene.drainPlug.anchor;
  }
}

/**
 * Punto de apoyo del globo de identificación, en coordenadas canónicas.
 * Es el mismo anclaje de la pieza salvo para el tanque: su globo se apoya en
 * la esquina exterior del cuerpo para no quedar dibujado encima del tanque.
 */
export function balloonAnchor(
  part: PartId,
  view: ViewKind,
  scene: Scene,
  config: BlueprintConfig,
): Pt {
  if (basePartOf(part) !== 'tank') return partAnchor(part, view, scene, config);

  const { tank } = scene;
  if (tank.orientation === 'horizontal') {
    if (view === 'top') return { x: 0, y: 0, z: tank.radius };
    if (view === 'side') return { x: tank.radius, y: 0, z: tank.radius };
    return { x: tank.radius, y: 0, z: 0 };
  }
  if (view === 'top') return { x: -tank.radius, y: 0, z: tank.radius };
  if (view === 'side') return { x: tank.radius, y: tank.domeTop, z: 0 };
  return { x: -tank.radius, y: tank.domeTop, z: 0 };
}

/**
 * Transform SVG de un componente alrededor de su anclaje.
 * `rotation` es positiva en sentido horario en pantalla.
 */
export function placementTransform(
  anchorPx: Pt,
  placement?: ViewPlacement,
): string | undefined {
  if (!placement) return undefined;
  const dx = px(placement.dx ?? 0);
  const dy = -px(placement.dy ?? 0);
  const rotation = placement.rotation ?? 0;
  const scale = placement.scale ?? 1;
  if (dx === 0 && dy === 0 && rotation === 0 && scale === 1) return undefined;
  const ax = round(anchorPx.x);
  const ay = round(anchorPx.y);
  return `translate(${round(ax + dx)} ${round(ay + dy)}) rotate(${round(rotation)}) scale(${round(scale, 3)}) translate(${-ax} ${-ay})`;
}

/**
 * Misma transform del SVG, pero en milímetros de la proyección (Y hacia arriba).
 * La rotación se aplica DESPUÉS de proyectar para que el DXF coincida con el
 * `<g transform>` de la vista, también en tanques acostados y en la planta.
 */
export function transformPointMm(
  view: ViewKind,
  part: PartId,
  point: Pt,
  scene: Scene,
  config: BlueprintConfig,
  placements: Placements = config.placements,
): Pt {
  const projected = projectToView(point, view, scene);
  const placement = placements[view]?.[part];
  if (!placement) return projected;
  const anchor = projectToView(partAnchor(part, view, scene, config), view, scene);
  const scale = placement.scale ?? 1;
  const rad = (-(placement.rotation ?? 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const rx = projected.x - anchor.x;
  const ry = projected.y - anchor.y;
  return {
    x: anchor.x + (placement.dx ?? 0) + (rx * cos - ry * sin) * scale,
    y: anchor.y + (placement.dy ?? 0) + (rx * sin + ry * cos) * scale,
  };
}
