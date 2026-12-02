import type {
  LiftingLugConfig,
  LiftingLugFace,
  LiftingLugShape,
  Pt,
} from '../types/blueprint.types';

/**
 * Geometría de una oreja de izaje (lifting lug / padeye).
 *
 * La placa vive en un plano 3D anclado al casco: `u` crece desde la superficie
 * del tanque hacia fuera y `v` corre sobre el eje del tanque. El contorno se
 * guarda en coordenadas canónicas (mm) para que SVG y DXF compartan la misma
 * proyección, tal como el resto de las piezas.
 */
export interface LiftingLugGeometry {
  shape: LiftingLugShape;
  face: LiftingLugFace;
  angleDeg: number;
  elevation: number;
  size: number;
  thickness: number;
  holeDiameter: number;
  /** Punto de la superficie del casco en el centro de la placa. */
  baseCenter: Pt;
  /** Centro del ojo pasante (o del anillo abierto). */
  eyeCenter: Pt;
  /** Normal de la placa (dirección del espesor). */
  normal: Pt;
  /** Contorno de la placa en su plano medio. */
  outline: Pt[];
  /** Las dos caras de la placa, desplazadas ±t/2 sobre la normal. */
  frontFace: Pt[];
  backFace: Pt[];
  /** Ojo pasante; vacío en el aro abierto (el hueco forma parte del contorno). */
  hole: Pt[];
  /** Línea de soldadura sobre el casco. */
  baseLine: [Pt, Pt];
}

/** Valores de respaldo si una variante llega incompleta. */
export const DEFAULT_LIFTING_LUG_SHAPE: LiftingLugShape = 'triangular';

const TAU = Math.PI * 2;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const vec = (x: number, y: number, z: number): Pt => ({ x, y, z });

const addScaled = (origin: Pt, direction: Pt, scale: number): Pt => ({
  x: origin.x + direction.x * scale,
  y: origin.y + direction.y * scale,
  z: (origin.z ?? 0) + (direction.z ?? 0) * scale,
});

type LocalPoint = readonly [number, number];

function circle(cx: number, cy: number, rx: number, ry: number, segments = 40): LocalPoint[] {
  return Array.from({ length: segments }, (_, index) => {
    const angle = (index / segments) * TAU;
    return [cx + rx * Math.cos(angle), cy + ry * Math.sin(angle)] as LocalPoint;
  });
}

function arc(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  from: number,
  to: number,
  segments = 32,
): LocalPoint[] {
  return Array.from({ length: segments + 1 }, (_, index) => {
    const angle = from + ((to - from) * index) / segments;
    return [cx + rx * Math.cos(angle), cy + ry * Math.sin(angle)] as LocalPoint;
  });
}

function roundedRect(width: number, height: number, radius: number): LocalPoint[] {
  const r = clamp(radius, 0, Math.min(width, height) / 2);
  if (r <= 0.01) {
    return [
      [0, -height / 2],
      [width, -height / 2],
      [width, height / 2],
      [0, height / 2],
    ];
  }
  const points: LocalPoint[] = [];
  const corners: Array<[number, number, number]> = [
    [width - r, -height / 2 + r, -Math.PI / 2],
    [width - r, height / 2 - r, 0],
    [r, height / 2 - r, Math.PI / 2],
    [r, -height / 2 + r, Math.PI],
  ];
  for (const [cornerX, cornerY, start] of corners) {
    const samples = arc(cornerX, cornerY, r, r, start, start + Math.PI / 2, 8);
    points.push(...samples);
  }
  return points;
}

function polygon(sides: number, radius: number): LocalPoint[] {
  const count = Math.max(3, Math.round(sides));
  return Array.from({ length: count }, (_, index) => {
    const angle = -Math.PI / 2 + (index / count) * TAU;
    return [
      radius + radius * Math.cos(angle),
      radius * Math.sin(angle),
    ] as LocalPoint;
  });
}

/** Contorno exterior en coordenadas locales (u radial, v axial). */
function outlineLocal(shape: LiftingLugShape, config: LiftingLugConfig): LocalPoint[] {
  const size = config.size;
  const half = size / 2;
  switch (shape) {
    case 'circular':
      return circle(half, 0, half, half);
    case 'square':
      return roundedRect(size, size, size * config.cornerRatio);
    case 'elliptical':
      return circle(half, 0, half, half * clamp(config.crescentRatio, 0.3, 0.9));
    case 'polygonal':
      return polygon(config.polygonSides, half);
    case 'crescent': {
      const ratio = clamp(config.crescentRatio, 0.3, 0.9);
      const outer = arc(0, 0, size, half, -Math.PI / 2, Math.PI / 2, 24);
      const inner = arc(0, 0, size * ratio, half, Math.PI / 2, -Math.PI / 2, 24);
      return [...outer, ...inner];
    }
    case 'openRing': {
      const outerRadius = half;
      const innerRadius = clamp(config.holeDiameter / 2, size * 0.12, size * 0.38);
      const gap = (70 * Math.PI) / 180;
      const from = Math.PI + gap / 2;
      const to = Math.PI - gap / 2 + TAU;
      const outer = arc(half, 0, outerRadius, outerRadius, from, to, 40);
      const inner = arc(half, 0, innerRadius, innerRadius, to, from, 40);
      return [...outer, ...inner];
    }
    case 'triangular':
    default:
      return [
        [0, -half],
        [0, half],
        [size, 0],
      ];
  }
}

/** Centro y radio visual del ojo; `null` cuando el hueco ya está en el contorno. */
function holeLocal(
  shape: LiftingLugShape,
  config: LiftingLugConfig,
): { center: LocalPoint; radius: number } | null {
  const size = config.size;
  const half = config.holeDiameter / 2;

  if (shape === 'openRing') return null;

  switch (shape) {
    case 'circular':
      return { center: [size / 2, 0], radius: Math.min(half, size * 0.32) };
    case 'elliptical':
      return {
        center: [size / 2, 0],
        radius: Math.min(half, size * 0.5 * clamp(config.crescentRatio, 0.3, 0.9) * 0.6),
      };
    case 'polygonal':
      return { center: [size / 2, 0], radius: Math.min(half, size * 0.28) };
    case 'square':
      return { center: [size * 0.6, 0], radius: Math.min(half, size * 0.3) };
    case 'crescent': {
      const ratio = clamp(config.crescentRatio, 0.3, 0.9);
      return {
        center: [(1 + ratio) * size * 0.5, 0],
        radius: Math.min(half, (1 - ratio) * size * 0.4),
      };
    }
    case 'triangular':
    default:
      return { center: [size * 0.62, 0], radius: Math.min(half, size * 0.16) };
  }
}

function halfHeightAtBase(outline: LocalPoint[]): number {
  const basePoints = outline.filter(([u]) => u <= 0.06 * Math.max(...outline.map(([x]) => x)));
  if (basePoints.length === 0) return 0;
  return basePoints.reduce((max, [, v]) => Math.max(max, Math.abs(v)), 0);
}

export interface BuildLiftingLugOptions {
  /** Orientación física del tanque: sólo afecta a la lectura del ángulo. */
  horizontal: boolean;
  /** Radio del casco a la elevación del ojo (mm). */
  shellRadius: number;
  shape?: LiftingLugShape;
}

/**
 * Construye la oreja completa. El ángulo se mide desde +X hacia +Z, de modo
 * que 0°/180° quedan a los costados y 90°/270° al frente y al fondo.
 */
export function buildLiftingLug(
  config: LiftingLugConfig,
  options: BuildLiftingLugOptions,
): LiftingLugGeometry {
  const shape = options.shape ?? DEFAULT_LIFTING_LUG_SHAPE;
  const angle = (config.angleDeg * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const radius = Math.max(1, options.shellRadius);

  // Base ortonormal: radial (R), tangencial (T) y eje del tanque (A).
  const radial = vec(cos, 0, sin);
  const tangent = vec(-sin, 0, cos);
  const axis = vec(0, 1, 0);

  const uDirection = config.face === 'tangential' ? tangent : radial;
  const normal = config.face === 'tangential' ? radial : tangent;
  const baseCenter = vec(radius * cos, config.elevationFromBase, radius * sin);

  const local = outlineLocal(shape, config);
  const toModel = ([u, v]: LocalPoint): Pt => ({
    x: baseCenter.x + uDirection.x * u + axis.x * v,
    y: baseCenter.y + uDirection.y * u + axis.y * v,
    z: (baseCenter.z ?? 0) + (uDirection.z ?? 0) * u + (axis.z ?? 0) * v,
  });

  const outline = local.map(toModel);
  const halfThickness = config.plateThickness / 2;
  const frontFace = outline.map((point) => addScaled(point, normal, halfThickness));
  const backFace = outline.map((point) => addScaled(point, normal, -halfThickness));

  const hole = holeLocal(shape, config);
  const eyeCenter = hole
    ? toModel(hole.center)
    : toModel([config.size / 2, 0]);
  const holePoints = hole
    ? circle(hole.center[0], hole.center[1], hole.radius, hole.radius, 32).map(toModel)
    : [];

  const halfHeight = halfHeightAtBase(local);
  const baseLine: [Pt, Pt] = [
    toModel([0, -halfHeight]),
    toModel([0, halfHeight]),
  ];

  return {
    shape,
    face: config.face,
    angleDeg: config.angleDeg,
    elevation: config.elevationFromBase,
    size: config.size,
    thickness: config.plateThickness,
    holeDiameter: config.holeDiameter,
    baseCenter,
    eyeCenter,
    normal,
    outline,
    frontFace,
    backFace,
    hole: holePoints,
    baseLine,
  };
}
