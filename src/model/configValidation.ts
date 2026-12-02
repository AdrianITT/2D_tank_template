import { ALL_PART_IDS, cloneConfig, DEFAULT_CONFIG } from './defaults';
import { isPartInstanceId } from './partIds';
import { sanitizeOverrides } from './overrides';
import { PARAM_GROUPS, TRANSFORM_FIELDS, VARIANT_FIELDS, BALLOON_FIELDS, type FieldDef } from './paramSchema';
import type {
  BalloonPlacement,
  BalloonPlacements,
  BlueprintConfig,
  PartGroup,
  PartId,
  PartInstanceId,
  ParamSection,
  Placements,
  ViewKind,
  ViewPlacement,
} from '../types/blueprint.types';

export const CURRENT_CONFIG_VERSION = 1;

export interface ConfigValidationResult {
  config: BlueprintConfig;
  warnings: string[];
  errors: string[];
}

const VIEWS: ViewKind[] = ['front', 'side', 'top'];
const VALID_BASE_PARTS = new Set<string>(ALL_PART_IDS.filter((part) => part !== 'metadata'));
/** Título por defecto de la etapa del filtro neumático, ya fuera de alcance. */
const LEGACY_FILTER_TITLE = 'TANQUE DE FILTRACIÓN NEUMÁTICA';

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function validateField(
  field: FieldDef,
  value: unknown,
  fallback: unknown,
  path: string,
  warnings: string[],
): unknown {
  if (field.kind === 'number') {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      warnings.push(`${path}: se esperaba un número; se usa el valor por defecto.`);
      return fallback;
    }
    const next = clamp(value, field.min, field.max);
    if (next !== value) {
      warnings.push(`${path}: ${value} fuera de rango; se ajusta a ${next}.`);
    }
    return next;
  }

  if (field.kind === 'select') {
    if (typeof value !== 'string' || !field.options.some((option) => option.value === value)) {
      warnings.push(`${path}: opción no válida; se usa el valor por defecto.`);
      return fallback;
    }
    return value;
  }

  if (field.kind === 'boolean') {
    if (typeof value !== 'boolean') {
      warnings.push(`${path}: se esperaba verdadero/falso; se usa el valor por defecto.`);
      return fallback;
    }
    return value;
  }

  if (typeof value !== 'string') {
    warnings.push(`${path}: se esperaba texto; se usa el valor por defecto.`);
    return fallback;
  }
  return value;
}

function validateSections(
  source: Record<string, unknown>,
  config: BlueprintConfig,
  warnings: string[],
): void {
  // Varias piezas comparten sección (la tubería vive en `lowerLoop`): se
  // agrupa por sección real del campo para no validar dos veces la misma clave.
  const sections = new Map<ParamSection, Map<string, FieldDef>>();
  for (const group of PARAM_GROUPS) {
    for (const field of group.fields) {
      const fields = sections.get(field.section) ?? new Map<string, FieldDef>();
      fields.set(String(field.key), field);
      sections.set(field.section, fields);
    }
  }

  for (const [section, fields] of sections) {
    const rawSection = source[section];
    if (rawSection === undefined) continue;
    if (!isRecord(rawSection)) {
      warnings.push(`${section}: la sección no es un objeto; se usan los valores por defecto.`);
      continue;
    }

    const target = config[section] as unknown as Record<string, unknown>;
    for (const [key, field] of fields) {
      if (!Object.prototype.hasOwnProperty.call(rawSection, key)) continue;
      target[key] = validateField(
        field,
        rawSection[key],
        target[key],
        `${section}.${key}`,
        warnings,
      );
    }
  }
}

function validateExtraParts(source: Record<string, unknown>, warnings: string[]): PartInstanceId[] {
  const declared = Array.isArray(source.extraParts)
    ? source.extraParts
    : Array.isArray(source.extraPipes)
      ? source.extraPipes
      : [];
  if (Array.isArray(source.extraPipes)) {
    warnings.push('extraPipes: formato antiguo migrado a extraParts.');
  }

  const result: PartInstanceId[] = [];
  for (const value of declared) {
    if (typeof value !== 'string' || !isPartInstanceId(value)) {
      warnings.push(`extraParts: se descarta la copia no válida ${String(value)}.`);
      continue;
    }
    if (result.includes(value)) {
      warnings.push(`extraParts: se elimina la copia duplicada ${value}.`);
      continue;
    }
    result.push(value);
  }
  return result;
}

function validateVisibility(
  source: Record<string, unknown>,
  config: BlueprintConfig,
  warnings: string[],
): void {
  const raw = source.visibility;
  if (raw !== undefined && !isRecord(raw)) {
    warnings.push('visibility: no es un objeto; se usa la visibilidad por defecto.');
    return;
  }
  const visibility = config.visibility as Record<string, boolean>;
  if (isRecord(raw)) {
    for (const part of ALL_PART_IDS) {
      if (!Object.prototype.hasOwnProperty.call(raw, part)) continue;
      const value = raw[part];
      if (typeof value !== 'boolean') {
        warnings.push(`visibility.${part}: se esperaba verdadero/falso; se usa el valor por defecto.`);
        continue;
      }
      visibility[part] = value;
    }
    for (const [part, value] of Object.entries(raw)) {
      if (ALL_PART_IDS.includes(part as (typeof ALL_PART_IDS)[number])) continue;
      if (typeof value !== 'boolean') {
        warnings.push(`visibility.${part}: valor no booleano descartado.`);
      }
    }
  }

  for (const part of config.extraParts) {
    if (visibility[part] === undefined) visibility[part] = true;
  }
}

function validateVariants(
  source: Record<string, unknown>,
  config: BlueprintConfig,
  warnings: string[],
): void {
  const raw = source.variants;
  if (raw === undefined) return;
  if (!isRecord(raw)) {
    warnings.push('variants: no es un objeto; se usan las variantes por defecto.');
    return;
  }

  for (const field of VARIANT_FIELDS) {
    const rawPart = raw[field.part];
    if (rawPart === undefined) continue;
    if (!isRecord(rawPart)) {
      warnings.push(`variants.${field.part}: no es un objeto; se usan las variantes por defecto.`);
      continue;
    }
    if (!Object.prototype.hasOwnProperty.call(rawPart, field.key)) continue;
    const value = rawPart[field.key];
    const path = `variants.${field.part}.${field.key}`;
    if (typeof value !== 'string' || !field.options.some((option) => option.value === value)) {
      warnings.push(`${path}: opción no válida; se usa la variante por defecto.`);
      continue;
    }

    const byPart = config.variants as Record<string, Record<string, string>>;
    byPart[field.part] = { ...(byPart[field.part] ?? {}), [field.key]: value };
  }
}

function validatePlacements(
  source: Record<string, unknown>,
  config: BlueprintConfig,
  warnings: string[],
): void {
  const raw = source.placements;
  if (raw === undefined) return;
  if (!isRecord(raw)) {
    warnings.push('placements: no es un objeto; se usan los anclajes calculados.');
    return;
  }

  const validParts = new Set<string>([...VALID_BASE_PARTS, ...config.extraParts]);
  const placements: Placements = {};

  for (const [view, rawByPart] of Object.entries(raw)) {
    if (!VIEWS.includes(view as ViewKind)) {
      warnings.push(`placements.${view}: vista desconocida; se descarta.`);
      continue;
    }
    if (!isRecord(rawByPart)) {
      warnings.push(`placements.${view}: no es un objeto; se descarta.`);
      continue;
    }

    const byPart: Partial<Record<PartId, ViewPlacement>> = {};
    for (const [part, rawPlacement] of Object.entries(rawByPart)) {
      if (!validParts.has(part)) {
        warnings.push(`placements.${view}.${part}: pieza inexistente; se descarta.`);
        continue;
      }
      if (!isRecord(rawPlacement)) {
        warnings.push(`placements.${view}.${part}: transform inválido; se descarta.`);
        continue;
      }

      const placement: ViewPlacement = {};
      for (const field of TRANSFORM_FIELDS) {
        const value = rawPlacement[field.key];
        if (value === undefined) continue;
        if (typeof value !== 'number' || !Number.isFinite(value)) {
          warnings.push(`placements.${view}.${part}.${field.key}: se esperaba un número; se descarta.`);
          continue;
        }
        const next = clamp(value, field.min, field.max);
        if (next !== value) {
          warnings.push(
            `placements.${view}.${part}.${field.key}: ${value} fuera de rango; se ajusta a ${next}.`,
          );
        }
        placement[field.key] = next;
      }

      if (Object.keys(placement).length > 0) {
        byPart[part as PartId] = placement;
      }
    }

    if (Object.keys(byPart).length > 0) {
      placements[view as ViewKind] = byPart;
    }
  }

  config.placements = placements;
}

function validateGroups(
  source: Record<string, unknown>,
  config: BlueprintConfig,
  warnings: string[],
): void {
  const raw = source.groups;
  if (raw === undefined) return;
  if (!Array.isArray(raw)) {
    warnings.push('groups: no es una lista; se descartan los grupos.');
    return;
  }

  const validParts = new Set<string>([...VALID_BASE_PARTS, ...config.extraParts]);
  const groups: PartGroup[] = [];

  raw.forEach((value, index) => {
    if (!isRecord(value)) {
      warnings.push(`groups[${index}]: no es un objeto; se descarta.`);
      return;
    }
    const parts = Array.isArray(value.parts)
      ? [...new Set(value.parts.filter(
        (part): part is PartId => typeof part === 'string' && validParts.has(part),
      ))]
      : [];
    if (parts.length < 2) {
      warnings.push(`groups[${index}]: necesita al menos dos piezas válidas; se descarta.`);
      return;
    }
    groups.push({
      id: typeof value.id === 'string' ? value.id : `group-import-${index}`,
      name: typeof value.name === 'string' ? value.name : `Grupo ${index + 1}`,
      parts,
    });
  });

  config.groups = groups;
}

function validateHiddenLabels(
  source: Record<string, unknown>,
  config: BlueprintConfig,
  warnings: string[],
): void {
  const raw = source.hiddenLabels;
  if (raw === undefined) return;
  if (!isRecord(raw)) {
    warnings.push('hiddenLabels: no es un objeto; se muestran todos los globos.');
    return;
  }

  const validParts = new Set<string>([...VALID_BASE_PARTS, ...config.extraParts]);
  const hidden: Partial<Record<PartId, boolean>> = {};
  for (const [part, value] of Object.entries(raw)) {
    if (!validParts.has(part)) {
      warnings.push(`hiddenLabels.${part}: pieza inexistente; se descarta.`);
      continue;
    }
    if (typeof value !== 'boolean') {
      warnings.push(`hiddenLabels.${part}: se esperaba verdadero/falso; se descarta.`);
      continue;
    }
    if (value) hidden[part as PartId] = true;
  }
  config.hiddenLabels = hidden;
}

function validateBalloonPlacements(
  source: Record<string, unknown>,
  config: BlueprintConfig,
  warnings: string[],
): void {
  const raw = source.balloonPlacements;
  if (raw === undefined) return;
  if (!isRecord(raw)) {
    warnings.push('balloonPlacements: no es un objeto; se usa la colocación automática.');
    return;
  }

  const validParts = new Set<string>([...VALID_BASE_PARTS, ...config.extraParts]);
  const result: BalloonPlacements = {};

  for (const [view, rawByPart] of Object.entries(raw)) {
    if (!VIEWS.includes(view as ViewKind)) {
      warnings.push(`balloonPlacements.${view}: vista desconocida; se descarta.`);
      continue;
    }
    if (!isRecord(rawByPart)) {
      warnings.push(`balloonPlacements.${view}: no es un objeto; se descarta.`);
      continue;
    }

    const byPart: Partial<Record<PartId, BalloonPlacement>> = {};
    for (const [part, rawPlacement] of Object.entries(rawByPart)) {
      if (!validParts.has(part)) {
        warnings.push(`balloonPlacements.${view}.${part}: pieza inexistente; se descarta.`);
        continue;
      }
      if (!isRecord(rawPlacement)) {
        warnings.push(`balloonPlacements.${view}.${part}: valor inválido; se descarta.`);
        continue;
      }

      const placement: BalloonPlacement = {};
      for (const field of BALLOON_FIELDS) {
        const value = rawPlacement[field.key];
        if (value === undefined) continue;
        if (typeof value !== 'number' || !Number.isFinite(value)) {
          warnings.push(
            `balloonPlacements.${view}.${part}.${field.key}: se esperaba un número; se descarta.`,
          );
          continue;
        }
        const next = clamp(value, field.min, field.max);
        if (next !== value) {
          warnings.push(
            `balloonPlacements.${view}.${part}.${field.key}: ${value} fuera de rango; se ajusta a ${next}.`,
          );
        }
        placement[field.key] = next;
      }

      if (Object.keys(placement).length > 0) byPart[part as PartId] = placement;
    }

    if (Object.keys(byPart).length > 0) result[view as ViewKind] = byPart;
  }

  config.balloonPlacements = result;
}

function validateLabels(
  source: Record<string, unknown>,
  config: BlueprintConfig,
  warnings: string[],
): void {
  const raw = source.labels;
  if (raw === undefined) return;
  if (!isRecord(raw)) {
    warnings.push('labels: no es un objeto; se usan los números automáticos.');
    return;
  }

  const validParts = new Set<string>([...VALID_BASE_PARTS, ...config.extraParts]);
  const labels: Partial<Record<PartId, string>> = {};
  for (const [part, value] of Object.entries(raw)) {
    if (!validParts.has(part)) {
      warnings.push(`labels.${part}: pieza inexistente; se descarta.`);
      continue;
    }
    if (typeof value !== 'string') {
      warnings.push(`labels.${part}: se esperaba texto; se descarta.`);
      continue;
    }
    const trimmed = value.trim().slice(0, 12);
    if (!trimmed) continue;
    labels[part as PartId] = trimmed;
  }
  config.labels = labels;
}

/**
 * Valida y repara una configuración importada. Las secciones desconocidas se
 * ignoran; los valores recuperables se corrigen con advertencia y los errores
 * estructurales se devuelven para que el llamador decida si aborta.
 */
export function validateConfig(raw: unknown): ConfigValidationResult {
  const warnings: string[] = [];
  const errors: string[] = [];
  const config = cloneConfig(DEFAULT_CONFIG);

  if (!isRecord(raw)) {
    errors.push('El archivo no contiene un objeto de configuración.');
    return { config, warnings, errors };
  }

  const wrapper = isRecord(raw.config) ? raw : null;
  const source = wrapper ? raw.config as Record<string, unknown> : raw;

  if (wrapper) {
    if (typeof wrapper.format === 'string' && wrapper.format !== 'tank-blueprint-cad') {
      warnings.push(`format: se esperaba "tank-blueprint-cad"; se intenta importar de todos modos.`);
    }
    if (typeof wrapper.version === 'number') {
      if (wrapper.version > CURRENT_CONFIG_VERSION) {
        errors.push(
          `version: el archivo usa la versión ${wrapper.version}; esta app admite hasta ${CURRENT_CONFIG_VERSION}.`,
        );
        return { config, warnings, errors };
      }
      if (wrapper.version < CURRENT_CONFIG_VERSION) {
        warnings.push(`version: archivo antiguo (${wrapper.version}); se migra a la versión actual.`);
      }
    }
  }

  const recognized = [
    'tank',
    'upperNozzle',
    'lowerLoop',
    'structure',
    'liftingLug',
    'drainPlug',
    'metadata',
    'visibility',
    'variants',
    'placements',
    'groups',
    'extraParts',
    'extraPipes',
    'overrides',
    'labels',
    'hiddenLabels',
    'balloonPlacements',
  ];
  if (!recognized.some((key) => key in source)) {
    errors.push('No se reconoce ninguna sección de la configuración.');
    return { config, warnings, errors };
  }

  config.extraParts = validateExtraParts(source, warnings);
  validateSections(source, config, warnings);
  // El filtro neumático salió del alcance (P1-02a): el título heredado se
  // reemplaza por el nombre genérico para no rotular un equipo que ya no existe.
  if (config.metadata.title === LEGACY_FILTER_TITLE) {
    config.metadata.title = DEFAULT_CONFIG.metadata.title;
    warnings.push('metadata.title: se reemplaza el título heredado del filtro por "TANQUE DE PROCESO".');
  }
  validateVisibility(source, config, warnings);
  validateVariants(source, config, warnings);
  validatePlacements(source, config, warnings);
  validateGroups(source, config, warnings);
  validateLabels(source, config, warnings);
  validateHiddenLabels(source, config, warnings);
  validateBalloonPlacements(source, config, warnings);

  if (source.overrides !== undefined) {
    config.overrides = sanitizeOverrides(source.overrides, config.extraParts);
    if (
      isRecord(source.overrides) &&
      Object.keys(config.overrides).length < Object.keys(source.overrides).length
    ) {
      warnings.push('overrides: se descartaron entradas inválidas o de piezas inexistentes.');
    }
  }

  return { config, warnings, errors };
}

/** Tipado auxiliar para migraciones futuras; hoy sólo existe la versión 1. */
export type ConfigMigration = (raw: Record<string, unknown>) => Record<string, unknown>;

export const CONFIG_MIGRATIONS: Record<number, ConfigMigration> = {
  1: (raw) => raw,
};

/** Reexportado para que los tests puedan comprobar la base de partes válidas. */
export { VALID_BASE_PARTS };
