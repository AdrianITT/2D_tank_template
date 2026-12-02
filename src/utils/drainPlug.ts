import type {
  DrainPlugConfig,
  DrainThreadSize,
  DrainThreadStandard,
  Pt,
} from '../types/blueprint.types';

/**
 * Tapón de drenaje roscado en la base del casco.
 *
 * La rosca se dibuja como un cuerpo cilíndrico con una cabeza hexagonal y
 * líneas esquemáticas de rosca. Toda la geometría se calcula en coordenadas
 * canónicas (mm) para compartir la misma proyección que el resto de las piezas.
 */
export interface DrainPlugGeometry {
  threadSize: DrainThreadSize;
  threadStandard: DrainThreadStandard;
  /** Diámetro nominal de la rosca (mm). */
  threadDiameter: number;
  /** Etiqueta legible, por ejemplo `3/4" NPT`. */
  threadLabel: string;
  angleDeg: number;
  elevation: number;
  bossLength: number;
  headAcrossFlats: number;
  headThickness: number;
  /** Punto sobre el casco donde apoya el tapón. */
  baseCenter: Pt;
  /** Extremo de la porción roscada. */
  bossEnd: Pt;
  /** Cara exterior de la cabeza. */
  headEnd: Pt;
  /** Anillo cuadrado del cuerpo roscado en la base y en el extremo. */
  bossRingBase: Pt[];
  bossRingEnd: Pt[];
  /** Hexágono interior (junto al cuerpo) y exterior (cara de la cabeza). */
  headRingInner: Pt[];
  headRingOuter: Pt[];
  /** Eje del tapón, para la línea de centros. */
  centerLine: [Pt, Pt];
  /** Trazos esquemáticos de la rosca. */
  threadLines: Array<[Pt, Pt]>;
  /** Punto de referencia para globos y etiquetas. */
  anchor: Pt;
}

interface ThreadOption {
  value: DrainThreadSize;
  label: string;
  diameter: number;
}

/** Diámetros exteriores aproximados de rosca NPT/BSPP (mm). */
export const DRAIN_THREAD_OPTIONS: ThreadOption[] = [
  { value: '1/2', label: '1/2"', diameter: 21.3 },
  { value: '3/4', label: '3/4"', diameter: 26.7 },
  { value: '1', label: '1"', diameter: 33.4 },
  { value: '1-1/4', label: '1-1/4"', diameter: 42.2 },
  { value: '1-1/2', label: '1-1/2"', diameter: 48.3 },
  { value: '2', label: '2"', diameter: 60.3 },
];

export function drainThreadOption(size: DrainThreadSize): ThreadOption {
  return DRAIN_THREAD_OPTIONS.find((option) => option.value === size) ?? DRAIN_THREAD_OPTIONS[1];
}

const vec = (x: number, y: number, z: number): Pt => ({ x, y, z });

const add = (origin: Pt, direction: Pt, scale: number): Pt => ({
  x: origin.x + direction.x * scale,
  y: origin.y + direction.y * scale,
  z: (origin.z ?? 0) + (direction.z ?? 0) * scale,
});

const combine = (origin: Pt, a: Pt, sa: number, b: Pt, sb: number): Pt => ({
  x: origin.x + a.x * sa + b.x * sb,
  y: origin.y + a.y * sa + b.y * sb,
  z: (origin.z ?? 0) + (a.z ?? 0) * sa + (b.z ?? 0) * sb,
});

function squareRing(center: Pt, tangent: Pt, vertical: Pt, radius: number): Pt[] {
  return [
    combine(center, tangent, -radius, vertical, -radius),
    combine(center, tangent, radius, vertical, -radius),
    combine(center, tangent, radius, vertical, radius),
    combine(center, tangent, -radius, vertical, radius),
  ];
}

function hexRing(center: Pt, tangent: Pt, vertical: Pt, radius: number): Pt[] {
  return Array.from({ length: 6 }, (_, index) => {
    const angle = Math.PI / 6 + (index * Math.PI) / 3;
    return combine(
      center,
      tangent,
      Math.cos(angle) * radius,
      vertical,
      Math.sin(angle) * radius,
    );
  });
}

export interface BuildDrainPlugOptions {
  /** Radio del casco en la elevación del tapón (mm). */
  shellRadius: number;
}

/**
 * Construye el tapón completo. El cuerpo roscado sale radialmente del casco y
 * la cabeza queda hacia fuera, de modo que el espesor y la rosca se lean en las
 * tres vistas con la misma proyección que el tanque.
 */
export function buildDrainPlug(
  config: DrainPlugConfig,
  options: BuildDrainPlugOptions,
): DrainPlugGeometry {
  const thread = drainThreadOption(config.threadSize);
  const angle = (config.angleDeg * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const shellRadius = Math.max(1, options.shellRadius);

  const radial = vec(cos, 0, sin);
  const tangent = vec(-sin, 0, cos);
  const vertical = vec(0, 1, 0);

  const baseCenter = vec(shellRadius * cos, config.elevationFromBase, shellRadius * sin);
  const bossLength = Math.max(2, config.bossLength);
  const bossEnd = add(baseCenter, radial, bossLength);

  const threadDiameter = thread.diameter;
  const headAcrossFlats = threadDiameter * 1.65;
  const headThickness = Math.max(6, threadDiameter * 0.6);
  const headEnd = add(bossEnd, radial, headThickness);

  const bodyRadius = threadDiameter / 2;
  const headRadius = headAcrossFlats / Math.sqrt(3);

  const bossRingBase = squareRing(baseCenter, tangent, vertical, bodyRadius);
  const bossRingEnd = squareRing(bossEnd, tangent, vertical, bodyRadius);
  const headRingInner = hexRing(bossEnd, tangent, vertical, headRadius);
  const headRingOuter = hexRing(headEnd, tangent, vertical, headRadius);

  const threadLines: Array<[Pt, Pt]> = [];
  for (const fraction of [0.2, 0.45, 0.7]) {
    const center = add(baseCenter, radial, bossLength * fraction);
    threadLines.push([
      combine(center, vertical, -bodyRadius, vertical, 0),
      combine(center, vertical, bodyRadius, vertical, 0),
    ]);
    threadLines.push([
      combine(center, tangent, -bodyRadius, tangent, 0),
      combine(center, tangent, bodyRadius, tangent, 0),
    ]);
  }

  return {
    threadSize: config.threadSize,
    threadStandard: config.threadStandard,
    threadDiameter,
    threadLabel: `${thread.label} ${config.threadStandard}`,
    angleDeg: config.angleDeg,
    elevation: config.elevationFromBase,
    bossLength,
    headAcrossFlats,
    headThickness,
    baseCenter,
    bossEnd,
    headEnd,
    bossRingBase,
    bossRingEnd,
    headRingInner,
    headRingOuter,
    centerLine: [add(baseCenter, radial, -6), add(headEnd, radial, 8)],
    threadLines,
    anchor: headEnd,
  };
}
