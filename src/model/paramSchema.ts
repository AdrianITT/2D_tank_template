import { basePartOf } from './partIds';
import {
  PARAM_GROUPS,
  PART_LABELS,
  PART_ORDER,
  VARIANT_FIELDS,
} from './partRegistry';
import type { FieldDef, VariantFieldDef } from './fieldTypes';
import type { PartId, ViewPlacement, BalloonPlacement } from '../types/blueprint.types';

export type {
  BooleanField,
  FieldDef,
  NumberField,
  ParamGroup,
  SelectField,
  TextField,
  VariantFieldDef,
} from './fieldTypes';

export { PARAM_GROUPS, PART_LABELS, PART_ORDER, VARIANT_FIELDS };

/** Una copia comparte la etiqueta del tramo y añade su número de instancia. */
export function partLabel(part: PartId): string {
  const label = PART_LABELS[basePartOf(part)];
  const match = /#(\d+)$/.exec(part);
  return match ? `${label} #${match[1]}` : label;
}

export function fieldsForPart(part: PartId | null): FieldDef[] {
  if (!part) return [];
  const base = basePartOf(part);
  return PARAM_GROUPS.find((group) => group.part === base)?.fields ?? [];
}

export function variantsForPart(part: PartId | null): VariantFieldDef[] {
  if (!part) return [];
  const base = basePartOf(part);
  return VARIANT_FIELDS.filter((field) => field.part === base);
}

export interface TransformFieldDef {
  key: keyof ViewPlacement;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
}

export const TRANSFORM_FIELDS: TransformFieldDef[] = [
  { key: 'dx', label: 'Desplazamiento X', unit: 'mm', min: -900, max: 900, step: 5, defaultValue: 0 },
  { key: 'dy', label: 'Desplazamiento Y', unit: 'mm', min: -900, max: 900, step: 5, defaultValue: 0 },
  { key: 'rotation', label: 'Rotación', unit: '°', min: -180, max: 180, step: 5, defaultValue: 0 },
  { key: 'scale', label: 'Escala', unit: '×', min: 0.4, max: 2.5, step: 0.1, defaultValue: 1 },
];

export interface BalloonFieldDef {
  key: keyof BalloonPlacement;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
}

/** Campos editables del globo: posición libre y tamaño del número. */
export const BALLOON_FIELDS: BalloonFieldDef[] = [
  { key: 'dx', label: 'Posición X', unit: 'mm', min: -3000, max: 3000, step: 5, defaultValue: 0 },
  { key: 'dy', label: 'Posición Y', unit: 'mm', min: -3000, max: 3000, step: 5, defaultValue: 0 },
  { key: 'scale', label: 'Tamaño', unit: '×', min: 0.5, max: 2.5, step: 0.05, defaultValue: 1 },
];
