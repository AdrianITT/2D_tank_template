import type {
  BasePartId,
  ParamSection,
  SheetMetadata,
  ViewPlacement,
} from '../types/blueprint.types';

/** Tipos de campo compartidos por el registro de piezas y el inspector. */
export interface NumberField {
  kind: 'number';
  section: ParamSection;
  key: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
}

export interface TextField {
  kind: 'text';
  section: 'metadata';
  key: keyof SheetMetadata;
  label: string;
}

export interface BooleanField {
  kind: 'boolean';
  section: 'metadata';
  key: keyof SheetMetadata;
  label: string;
}

export interface SelectField {
  kind: 'select';
  section: ParamSection;
  key: string;
  label: string;
  options: { value: string; label: string }[];
}

export type FieldDef = NumberField | TextField | BooleanField | SelectField;

export interface ParamGroup {
  part: BasePartId;
  fields: FieldDef[];
}

export interface VariantFieldDef {
  part: BasePartId;
  key: string;
  label: string;
  options: { value: string; label: string }[];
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
