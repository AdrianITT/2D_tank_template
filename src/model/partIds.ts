import { ALL_PART_IDS } from './defaults';
import { INSTANCE_OFFSET_MM, isInstanceablePart } from './partRegistry';
import type {
  BasePartId,
  BlueprintConfig,
  InstanceablePartId,
  PartId,
  PartInstanceId,
  ViewPlacement,
} from '../types/blueprint.types';

const INSTANCE_PATTERN = /^([a-zA-Z]+)#(\d+)$/;
const INSTANCEABLE = new Set<BasePartId>(ALL_PART_IDS.filter(isInstanceablePart));

/** Cada copia nace en un punto distinto, sin duplicar la geometría de su tipo. */
export function offsetPlacement(
  source: ViewPlacement | undefined,
  step: number,
  base: BasePartId,
): ViewPlacement {
  const offset = INSTANCE_OFFSET_MM[base] * step;
  return {
    ...source,
    dx: Math.round(((source?.dx ?? 0) + offset) * 10) / 10,
    dy: Math.round(((source?.dy ?? 0) - offset) * 10) / 10,
  };
}

export function isInstanceable(part: BasePartId): part is InstanceablePartId {
  return INSTANCEABLE.has(part);
}

export function isPartInstanceId(part: string): part is PartInstanceId {
  const match = INSTANCE_PATTERN.exec(part);
  return Boolean(match && INSTANCEABLE.has(match[1] as BasePartId) && Number(match[2]) >= 2);
}

/** Tipo base del que deriva una pieza, incluso si es una copia. */
export function basePartOf(part: PartId): BasePartId {
  const match = INSTANCE_PATTERN.exec(part);
  return match && INSTANCEABLE.has(match[1] as BasePartId)
    ? (match[1] as BasePartId)
    : (part as BasePartId);
}

export function partInstanceNumber(part: PartInstanceId): number {
  return Number(INSTANCE_PATTERN.exec(part)?.[2] ?? 0);
}

/** Siguiente número libre, empezando por 2 porque la pieza base ya existe. */
export function nextPartInstanceId(
  existing: PartInstanceId[],
  base: InstanceablePartId,
): PartInstanceId {
  const last = existing.reduce((max, id) => {
    if (basePartOf(id) !== base) return max;
    return Math.max(max, partInstanceNumber(id));
  }, 1);
  return `${base}#${last + 1}` as PartInstanceId;
}

/** Base + copias registradas de una pieza, en orden estable. */
export function partIds(config: BlueprintConfig, base: InstanceablePartId): PartId[] {
  return [
    base,
    ...config.extraParts.filter((id) => basePartOf(id) === base),
  ] as PartId[];
}
