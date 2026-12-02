import { PARAM_GROUPS, VARIANT_FIELDS } from './paramSchema';
import { basePartOf, isPartInstanceId } from './partIds';
import type {
  BlueprintConfig,
  FieldValue,
  OverridableSection,
  PartId,
  PartInstanceId,
  PartOverrides,
  PartOverridesMap,
  Variants,
} from '../types/blueprint.types';

export type OverrideTarget = OverridableSection | 'variants';

export const EMPTY_OVERRIDES: PartOverridesMap = Object.freeze({});

const OVERRIDABLE = new Set<OverridableSection>([
  'tank',
  'upperNozzle',
  'lowerLoop',
  'structure',
  'liftingLug',
  'drainPlug',
]);

/** Sólo las copias pueden tener overrides; la pieza base usa las secciones globales. */
export function getPartOverrides(
  config: Pick<BlueprintConfig, 'overrides'>,
  part: PartId,
): PartOverrides | undefined {
  if (!isPartInstanceId(part)) return undefined;
  const found = config.overrides?.[part];
  if (!found || typeof found !== 'object' || Array.isArray(found)) return undefined;
  return Object.keys(found).length > 0 ? found : undefined;
}

/** Firma estable del delta: cambia sólo cuando cambia la geometría propia de esa copia. */
export function overrideSignature(config: BlueprintConfig, part: PartId): string {
  const overrides = getPartOverrides(config, part);
  return overrides ? JSON.stringify(overrides) : '';
}

function mergeVariants(config: BlueprintConfig, overrides: PartOverrides, part: PartInstanceId): Variants {
  const own = (overrides.variants as Record<string, unknown> | undefined)?.[basePartOf(part)];
  if (!own || typeof own !== 'object' || Array.isArray(own)) return config.variants;
  const base = config.variants[basePartOf(part)] as Record<string, unknown> | undefined;
  return {
    ...config.variants,
    [basePartOf(part)]: { ...(base ?? {}), ...(own as Record<string, unknown>) },
  } as Variants;
}

/**
 * Configuración efectiva de una pieza. Sin overrides devuelve LA MISMA config:
 * la base y las copias heredadas no crean objetos ni reconstruyen escenas.
 */
export function applyOverrides(config: BlueprintConfig, part: PartId): BlueprintConfig {
  const overrides = getPartOverrides(config, part);
  if (!overrides) return config;
  return {
    ...config,
    tank: { ...config.tank, ...(overrides.tank ?? {}) },
    upperNozzle: { ...config.upperNozzle, ...(overrides.upperNozzle ?? {}) },
    lowerLoop: { ...config.lowerLoop, ...(overrides.lowerLoop ?? {}) },
    structure: { ...config.structure, ...(overrides.structure ?? {}) },
    liftingLug: { ...config.liftingLug, ...(overrides.liftingLug ?? {}) },
    drainPlug: { ...config.drainPlug, ...(overrides.drainPlug ?? {}) },
    variants: mergeVariants(config, overrides, part as PartInstanceId),
  };
}

/** Escribe (o borra, con `value === undefined`) un campo propio de una copia. */
export function setOverride(
  config: BlueprintConfig,
  part: PartInstanceId,
  target: OverrideTarget,
  key: string,
  value: FieldValue | undefined,
): PartOverridesMap {
  const current = config.overrides ?? {};
  const entry = { ...((current[part] ?? {}) as Record<string, unknown>) };

  if (target === 'variants') {
    const base = basePartOf(part);
    const variants = { ...((entry.variants ?? {}) as Record<string, Record<string, FieldValue>>) };
    const own = { ...(variants[base] ?? {}) };
    if (value === undefined) delete own[key];
    else own[key] = value;
    if (Object.keys(own).length > 0) variants[base] = own;
    else delete variants[base];
    if (Object.keys(variants).length > 0) entry.variants = variants;
    else delete entry.variants;
  } else {
    const slice = { ...((entry[target] ?? {}) as Record<string, FieldValue>) };
    if (value === undefined) delete slice[key];
    else slice[key] = value;
    if (Object.keys(slice).length > 0) entry[target] = slice;
    else delete entry[target];
  }

  return Object.keys(entry).length > 0
    ? { ...current, [part]: entry as PartOverrides }
    : pruneEntry(current, part);
}

function pruneEntry(map: PartOverridesMap, part: PartInstanceId): PartOverridesMap {
  const next = { ...map };
  delete next[part];
  return next;
}

/** Quita un campo o un bloque completo; sin argumentos limpia toda la copia. */
export function clearOverride(
  config: BlueprintConfig,
  part: PartInstanceId,
  target?: OverrideTarget,
  key?: string,
): PartOverridesMap {
  const current = config.overrides ?? {};
  const entry = current[part];
  if (!entry) return current;
  if (!target) return pruneEntry(current, part);

  const copy = { ...(entry as Record<string, unknown>) };
  if (target === 'variants') {
    if (key) {
      const base = basePartOf(part);
      const variants = { ...((copy.variants ?? {}) as Record<string, Record<string, FieldValue>>) };
      const own = { ...(variants[base] ?? {}) };
      delete own[key];
      if (Object.keys(own).length > 0) variants[base] = own;
      else delete variants[base];
      if (Object.keys(variants).length > 0) copy.variants = variants;
      else delete copy.variants;
    } else {
      delete copy.variants;
    }
  } else if (key) {
    const slice = { ...((copy[target] ?? {}) as Record<string, FieldValue>) };
    delete slice[key];
    if (Object.keys(slice).length > 0) copy[target] = slice;
    else delete copy[target];
  } else {
    delete copy[target];
  }

  return Object.keys(copy).length > 0
    ? { ...current, [part]: copy as PartOverrides }
    : pruneEntry(current, part);
}

export function hasOverride(
  config: Pick<BlueprintConfig, 'overrides'>,
  part: PartId,
  target?: OverrideTarget,
  key?: string,
): boolean {
  const entry = getPartOverrides(config, part);
  if (!entry) return false;
  if (!target) return true;
  if (target === 'variants') {
    if (!key) return Boolean(entry.variants && Object.keys(entry.variants).length > 0);
    const own = entry.variants?.[basePartOf(part)] as Record<string, FieldValue> | undefined;
    return own !== undefined && Object.prototype.hasOwnProperty.call(own, key);
  }
  const slice = entry[target] as Record<string, FieldValue> | undefined;
  if (!slice) return false;
  return key ? Object.prototype.hasOwnProperty.call(slice, key) : Object.keys(slice).length > 0;
}

/**
 * Import tolerante en estructura, estricto en claves: un JSON antiguo o dañado
 * no introduce overrides de piezas inexistentes, de hoja ni de orientación.
 */
export function sanitizeOverrides(source: unknown, extraParts: PartInstanceId[]): PartOverridesMap {
  if (!source || typeof source !== 'object' || Array.isArray(source)) return {};
  const declared = new Set<string>(extraParts);
  const result: Record<string, Record<string, unknown>> = {};

  for (const [id, raw] of Object.entries(source as Record<string, unknown>)) {
    if (!declared.has(id) || !isPartInstanceId(id)) continue;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const base = basePartOf(id);
    const fields = PARAM_GROUPS.find((group) => group.part === base)?.fields ?? [];
    const cleaned: Record<string, unknown> = {};

    for (const [section, sliceRaw] of Object.entries(raw as Record<string, unknown>)) {
      if (section === 'variants') {
        if (!sliceRaw || typeof sliceRaw !== 'object' || Array.isArray(sliceRaw)) continue;
        const allowed = VARIANT_FIELDS.filter((field) => field.part === base);
        const ownRaw = (sliceRaw as Record<string, unknown>)[base];
        if (!ownRaw || typeof ownRaw !== 'object' || Array.isArray(ownRaw)) continue;
        const own: Record<string, string> = {};
        for (const [key, value] of Object.entries(ownRaw as Record<string, unknown>)) {
          const def = allowed.find((field) => field.key === key);
          if (def && typeof value === 'string' && def.options.some((option) => option.value === value)) {
            own[key] = value;
          }
        }
        if (Object.keys(own).length > 0) cleaned.variants = { [base]: own };
        continue;
      }

      if (!OVERRIDABLE.has(section as OverridableSection)) continue;
      if (!sliceRaw || typeof sliceRaw !== 'object' || Array.isArray(sliceRaw)) continue;
      const allowed = fields.filter(
        (field) => field.section === section && !(field.section === 'tank' && field.key === 'orientation'),
      );
      const slice: Record<string, FieldValue> = {};
      for (const [key, value] of Object.entries(sliceRaw as Record<string, unknown>)) {
        const def = allowed.find((field) => field.key === key);
        if (!def) continue;
        if (def.kind === 'number') {
          if (typeof value !== 'number' || !Number.isFinite(value)) continue;
          slice[key] = Math.min(def.max, Math.max(def.min, value));
        } else if (def.kind === 'select') {
          if (typeof value === 'string' && def.options.some((option) => option.value === value)) {
            slice[key] = value;
          }
        }
      }
      if (Object.keys(slice).length > 0) cleaned[section] = slice;
    }

    if (Object.keys(cleaned).length > 0) result[id] = cleaned;
  }

  return result as PartOverridesMap;
}
