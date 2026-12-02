import { partIds } from '../model/partIds';
import { PART_ORDER } from '../model/paramSchema';
import type { BlueprintConfig, PartId, Pt } from '../types/blueprint.types';

type LabelSource = Pick<
  BlueprintConfig,
  'visibility' | 'extraParts' | 'labels' | 'hiddenLabels'
>;

/**
 * Piezas en el orden estable del plano: cada base seguida de sus copias.
 * La hoja (`metadata`) queda fuera porque no lleva globo.
 */
export function orderedParts(config: Pick<BlueprintConfig, 'extraParts'>): PartId[] {
  return PART_ORDER.flatMap((base) =>
    base === 'metadata'
      ? []
      : partIds(config as BlueprintConfig, base),
  );
}

/**
 * Etiqueta efectiva por pieza. Si el usuario no escribió una, se usa el
 * número de orden entre las piezas visibles: así el globo siempre existe y
 * el usuario puede renumerar cualquier pieza escribiendo su propia etiqueta.
 */
export function effectiveLabels(source: LabelSource): Partial<Record<PartId, string>> {
  const labels: Partial<Record<PartId, string>> = {};
  let auto = 0;
  for (const part of orderedParts(source)) {
    if (!source.visibility[part]) continue;
    if (source.hiddenLabels?.[part]) continue;
    auto += 1;
    const custom = source.labels?.[part]?.trim();
    labels[part] = custom || String(auto);
  }
  return labels;
}

export interface BalloonAnchor {
  part: PartId;
  /** Punto al que apunta el globo, ya con el desplazamiento de la vista. */
  anchor: Pt;
  label: string;
  /** Centro fijo cuando el usuario ya colocó el globo; si falta, se calcula. */
  center?: Pt;
  /** Multiplicador del tamaño base del globo y del número. */
  scale?: number;
}

export interface Balloon extends BalloonAnchor {
  center: Pt;
  radius: number;
}

export interface BalloonLayoutOptions {
  /** Radio base del globo. */
  base?: number;
  /** Radio adicional por carácter de la etiqueta. */
  perChar?: number;
  /** Radio mínimo. */
  minRadius?: number;
  /** Separación entre el globo y su anclaje. */
  gap?: number;
  /** Margen libre entre globos. */
  clearance?: number;
  /** Caja que los globos automáticos deben evitar (cuerpo del tanque). */
  keepOut?: BalloonRect | BalloonRect[];
}

/** Rectángulo en coordenadas del dibujo (px de hoja o mm del plano). */
export interface BalloonRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const rectList = (value?: BalloonRect | BalloonRect[]): BalloonRect[] =>
  value ? (Array.isArray(value) ? value : [value]) : [];

/** ¿El círculo toca el rectángulo? Los globos deben quedar fuera del cuerpo. */
export function circleTouchesRect(center: Pt, radius: number, rect: BalloonRect): boolean {
  const nearestX = Math.min(Math.max(center.x, rect.x), rect.x + rect.w);
  const nearestY = Math.min(Math.max(center.y, rect.y), rect.y + rect.h);
  return Math.hypot(center.x - nearestX, center.y - nearestY) < radius;
}

const DIRECTIONS = [-135, -45, 135, 45, -90, 0, 90, 180];

/** Radio de un globo según el largo de su etiqueta. Compartido por SVG y DXF. */
export function balloonRadius(
  label: string,
  options: BalloonLayoutOptions = {},
): number {
  const { base = 6, perChar = 2.4, minRadius = 9 } = options;
  return Math.max(minRadius, base + label.length * perChar);
}

/**
 * Coloca globos alrededor de sus anclajes sin superponerlos. Es una función
 * pura: la usan el SVG (px de hoja) y el DXF (mm del plano) con otra escala.
 */
export function layoutBalloons(
  items: BalloonAnchor[],
  options: BalloonLayoutOptions = {},
): Balloon[] {
  const {
    base = 6,
    perChar = 2.4,
    minRadius = 9,
    gap = 12,
    clearance = 3,
  } = options;
  const placed: Balloon[] = [];
  const obstacles = rectList(options.keepOut);
  // Con cuerpo que evitar, el globo necesita más anillos para salir de un
  // tanque acostado sin terminar encima de la planta.
  const maxRing = obstacles.length > 0 ? 14 : 5;
  // Los globos ya colocados por el usuario son obstáculos fijos: se procesan
  // primero para que los automáticos busquen un hueco a su alrededor.
  const queue = [...items].sort(
    (a, b) => Number(Boolean(b.center)) - Number(Boolean(a.center)),
  );

  for (const item of queue) {
    const scale = item.scale ?? 1;
    const radius = balloonRadius(item.label, { base, perChar, minRadius }) * scale;

    if (item.center) {
      placed.push({ ...item, center: item.center, radius });
      continue;
    }

    const distance = radius + gap;
    let center: Pt | null = null;

    for (let ring = 0; ring < maxRing && !center; ring += 1) {
      for (const degrees of DIRECTIONS) {
        const radians = (degrees * Math.PI) / 180;
        const reach = distance + ring * (radius + 6);
        const candidate = {
          x: item.anchor.x + Math.cos(radians) * reach,
          y: item.anchor.y + Math.sin(radians) * reach,
        };
        const freeFromBalloons = placed.every(
          (other) =>
            Math.hypot(other.center.x - candidate.x, other.center.y - candidate.y) >=
            radius + other.radius + clearance,
        );
        const freeFromBody = obstacles.every(
          (rect) => !circleTouchesRect(candidate, radius + clearance, rect),
        );
        if (freeFromBalloons && freeFromBody) {
          center = candidate;
          break;
        }
      }
    }

    // Último recurso: una columna hacia arriba, siempre libre de la anterior.
    // Si hay cuerpo, se sale por su lado derecho para no quedar encima.
    if (!center) {
      const rect = obstacles[0];
      center = rect
        ? {
            x: rect.x + rect.w + distance + placed.length * (radius * 2 + clearance),
            y: item.anchor.y,
          }
        : {
            x: item.anchor.x - distance,
            y: item.anchor.y - distance - placed.length * (radius * 2 + clearance),
          };
    }

    placed.push({ ...item, center, radius });
  }

  return placed;
}
