import { BODY_OPTIONS, HEAD_OPTIONS } from '../utils/shapes';
import type { BasePartId, ParamSection } from '../types/blueprint.types';
import type {
  FieldDef,
  NumberField,
  ParamGroup,
  VariantFieldDef,
} from './fieldTypes';

/**
 * Registro único de piezas. Es la fuente de la paleta, el árbol, el inspector,
 * las copias y los offsets. Para añadir una pieza nueva se agrega aquí su
 * definición, su componente en `components/parts` y su dibujante DXF.
 */
export interface PartDefinition {
  id: BasePartId;
  label: string;
  instanceable: boolean;
  /** Separación inicial de una copia respecto de su pieza base, en mm. */
  offset: number;
  fields: FieldDef[];
  variants: VariantFieldDef[];
}

const n = (
  section: ParamSection,
  key: string,
  label: string,
  unit: string,
  min: number,
  max: number,
  step = 1,
): NumberField => ({ kind: 'number', section, key, label, unit, min, max, step });

// Un mismo parámetro puede editarse desde varias piezas; la definición vive una sola vez.
const pipeDiameterField = n('lowerLoop', 'pipeDiameter', 'Diámetro de tubería', 'mm', 30, 120, 5);
const lowerElevationField = n('lowerLoop', 'lowerElevation', 'Conexión inferior', 'mm', 150, 700, 10);
const horizontalOffsetField = n('lowerLoop', 'horizontalOffset', 'Separación lateral', 'mm', 120, 420, 10);

const tankFields: FieldDef[] = [
  {
    kind: 'select',
    section: 'tank',
    key: 'orientation',
    label: 'Posición del tanque',
    options: [
      { value: 'upright', label: 'Parado (eje vertical)' },
      { value: 'horizontal', label: 'Acostado (eje horizontal)' },
    ],
  },
  n('tank', 'diameter', 'Diámetro exterior', 'mm', 300, 1000, 10),
  n('tank', 'cylinderHeight', 'Altura del cilindro', 'mm', 600, 2200, 10),
  n('tank', 'domeRatio', 'Relación tapa toriesférica/parabólica', '', 0.15, 0.5, 0.01),
  n('tank', 'wallThickness', 'Espesor de pared', 'mm', 1, 8, 0.5),
  n('tank', 'flatHeadThickness', 'Espesor de tapa plana', 'mm', 10, 300, 0.5),
  n('tank', 'basePlateWidth', 'Ancho de placa base', 'mm', 60, 220, 10),
  n('tank', 'basePlateDepthRatio', 'Profundidad de la base / ancho', '×ancho', 0.6, 2, 0.05),
  n('tank', 'prismaticDepthRatio', 'Profundidad cuerpo prismático', '×Ø', 0.6, 1.4, 0.05),
  n('tank', 'ellipsoidRatio', 'Relación tapa elipsoidal', '', 0.3, 0.7, 0.05),
  n('tank', 'coneRatio', 'Relación tapa cónica', '', 0.3, 1.2, 0.05),
  n('tank', 'taperRatio', 'Conicidad del cuerpo', '×r', 0.4, 1, 0.05),
  n('tank', 'cornerRatio', 'Radio esquina prismática', '×r', 0.02, 0.4, 0.02),
  n('tank', 'polygonSides', 'Lados del cuerpo poligonal', '', 3, 12, 1),
];

const metadataFields: FieldDef[] = [
  {
    kind: 'select',
    section: 'metadata',
    key: 'sheetOrientation',
    label: 'Plantilla de hoja',
    options: [
      { value: 'portrait', label: 'Vertical (1000 × 1414)' },
      { value: 'landscape', label: 'Apaisada (1414 × 1000)' },
    ],
  },
  {
    kind: 'select',
    section: 'metadata',
    key: 'sheetMode',
    label: 'Estilo de hoja',
    options: [
      { value: 'iso', label: 'ISO A completa' },
      { value: 'simple', label: 'Hoja simple de muestreo' },
      { value: 'template', label: 'Plantilla técnica (hoja clara)' },
    ],
  },
  { kind: 'text', section: 'metadata', key: 'title', label: 'Título del plano' },
  { kind: 'text', section: 'metadata', key: 'drawingNumber', label: 'Número de dibujo' },
  { kind: 'text', section: 'metadata', key: 'scaleLabel', label: 'Escala' },
  { kind: 'text', section: 'metadata', key: 'designedBy', label: 'Diseñado por' },
  { kind: 'text', section: 'metadata', key: 'date', label: 'Fecha' },
  { kind: 'text', section: 'metadata', key: 'revision', label: 'Revisión' },
  { kind: 'text', section: 'metadata', key: 'company', label: 'Centro de trabajo' },
  { kind: 'text', section: 'metadata', key: 'address', label: 'Dirección' },
  { kind: 'text', section: 'metadata', key: 'location', label: 'Ubicación del equipo' },
  { kind: 'text', section: 'metadata', key: 'equipmentId', label: 'Identificación del equipo' },
  { kind: 'text', section: 'metadata', key: 'engineer', label: 'Ingeniero' },
  { kind: 'text', section: 'metadata', key: 'material', label: 'Material' },
  { kind: 'text', section: 'metadata', key: 'manufacturer', label: 'Fabricante del equipo' },
  { kind: 'boolean', section: 'metadata', key: 'showGrid', label: 'Mostrar cuadrícula' },
  { kind: 'boolean', section: 'metadata', key: 'showDimensions', label: 'Mostrar cotas' },
  { kind: 'boolean', section: 'metadata', key: 'showBalloons', label: 'Mostrar globos de identificación' },
];

export const PART_DEFINITIONS: PartDefinition[] = [
  {
    id: 'tank',
    label: 'Cuerpo del tanque',
    instanceable: true,
    offset: 180,
    fields: tankFields,
    variants: [
      { part: 'tank', key: 'body', label: 'Sección del cuerpo', options: BODY_OPTIONS },
      {
        part: 'tank',
        key: 'base',
        label: 'Tipo de base',
        options: [
          { value: 'cylindrical', label: 'Cilíndrica / falda' },
          { value: 'plates', label: 'Placas de anclaje' },
          { value: 'rectangular', label: 'Plancha rectangular o cuadrada' },
          { value: 'feet', label: 'Con patitas' },
        ],
      },
      { part: 'tank', key: 'topHead', label: 'Tapa superior', options: HEAD_OPTIONS },
      { part: 'tank', key: 'bottomHead', label: 'Tapa inferior', options: HEAD_OPTIONS },
    ],
  },
  {
    id: 'upperNozzle',
    label: 'Boquilla superior',
    instanceable: true,
    offset: 90,
    fields: [
      n('upperNozzle', 'elevationFromBase', 'Elevación desde piso', 'mm', 800, 2000, 10),
      n('upperNozzle', 'angleDeg', 'Ángulo de brida', '°', 0, 80, 1),
      n('upperNozzle', 'neckLength', 'Longitud de cuello', 'mm', 80, 320, 10),
      n('upperNozzle', 'flangeDiameter', 'Diámetro de brida', 'mm', 120, 320, 10),
      n('upperNozzle', 'boltCount', 'Número de pernos', '', 4, 16, 1),
    ],
    variants: [
      {
        part: 'upperNozzle',
        key: 'connection',
        label: 'Unión',
        options: [
          { value: 'flanged', label: 'Brida' },
          { value: 'threaded', label: 'Roscada' },
        ],
      },
    ],
  },
  {
    id: 'actuator',
    label: 'Actuador neumático',
    instanceable: true,
    offset: 90,
    fields: [],
    variants: [
      {
        part: 'actuator',
        key: 'drive',
        label: 'Accionamiento',
        options: [
          { value: 'pneumatic', label: 'Neumático' },
          { value: 'manual', label: 'Manual' },
        ],
      },
    ],
  },
  {
    id: 'upperPipe',
    label: 'Tubo horizontal alto',
    instanceable: true,
    offset: 50,
    fields: [pipeDiameterField, horizontalOffsetField],
    variants: [],
  },
  {
    id: 'verticalPipe',
    label: 'Bajada vertical',
    instanceable: true,
    offset: 70,
    fields: [pipeDiameterField, lowerElevationField],
    variants: [],
  },
  {
    id: 'lowerPipe',
    label: 'Tubo horizontal bajo',
    instanceable: true,
    offset: 50,
    fields: [pipeDiameterField, lowerElevationField],
    variants: [],
  },
  {
    id: 'unistrut',
    label: 'Rieles Unistrut',
    instanceable: true,
    offset: 80,
    fields: [n('structure', 'railSpacing', 'Separación de rieles', 'mm', 100, 400, 10)],
    variants: [],
  },
  {
    id: 'liftingLug',
    label: 'Oreja de izaje',
    instanceable: true,
    offset: 40,
    fields: [
      n('liftingLug', 'size', 'Tamaño exterior', 'mm', 60, 400, 5),
      n('liftingLug', 'holeDiameter', 'Diámetro del ojo', 'mm', 10, 140, 2),
      n('liftingLug', 'plateThickness', 'Espesor de placa', 'mm', 3, 40, 1),
      n('liftingLug', 'elevationFromBase', 'Elevación del ojo', 'mm', 100, 2400, 10),
      n('liftingLug', 'angleDeg', 'Ángulo alrededor', '°', 0, 360, 5),
      {
        kind: 'select',
        section: 'liftingLug',
        key: 'face',
        label: 'Cara de la placa',
        options: [
          { value: 'radial', label: 'Radial (fin soldado)' },
          { value: 'tangential', label: 'Tangencial al casco' },
        ],
      },
      n('liftingLug', 'cornerRatio', 'Radio de esquina', '×tamaño', 0, 0.4, 0.02),
      n('liftingLug', 'polygonSides', 'Lados de la forma poligonal', '', 3, 12, 1),
      n('liftingLug', 'crescentRatio', 'Relación media luna / elipse', '', 0.3, 0.9, 0.05),
    ],
    variants: [
      {
        part: 'liftingLug',
        key: 'shape',
        label: 'Forma exterior',
        options: [
          { value: 'triangular', label: 'Triangular' },
          { value: 'circular', label: 'Circular' },
          { value: 'square', label: 'Cuadrada / rectangular' },
          { value: 'crescent', label: 'Media luna' },
          { value: 'openRing', label: 'Aro abierto (C)' },
          { value: 'elliptical', label: 'Elíptica' },
          { value: 'polygonal', label: 'Poligonal' },
        ],
      },
    ],
  },
  {
    id: 'drainPlug',
    label: 'Tapón de drenaje',
    instanceable: true,
    offset: 35,
    fields: [
      {
        kind: 'select',
        section: 'drainPlug',
        key: 'threadSize',
        label: 'Medida de rosca',
        options: [
          { value: '1/2', label: '1/2"' },
          { value: '3/4', label: '3/4"' },
          { value: '1', label: '1"' },
          { value: '1-1/4', label: '1-1/4"' },
          { value: '1-1/2', label: '1-1/2"' },
          { value: '2', label: '2"' },
        ],
      },
      {
        kind: 'select',
        section: 'drainPlug',
        key: 'threadStandard',
        label: 'Norma de rosca',
        options: [
          { value: 'NPT', label: 'NPT (cónica)' },
          { value: 'BSPP', label: 'BSPP (cilíndrica)' },
        ],
      },
      n('drainPlug', 'angleDeg', 'Ángulo alrededor', '°', 0, 360, 5),
      n('drainPlug', 'elevationFromBase', 'Elevación de la base', 'mm', 20, 2400, 10),
      n('drainPlug', 'bossLength', 'Longitud roscada', 'mm', 10, 120, 2),
    ],
    variants: [],
  },
  {
    id: 'metadata',
    label: 'Datos de la hoja',
    instanceable: false,
    offset: 0,
    fields: metadataFields,
    variants: [],
  },
];

export const ALL_PART_IDS: BasePartId[] = PART_DEFINITIONS.map((definition) => definition.id);
export const PART_ORDER = ALL_PART_IDS;

export const PART_LABELS: Record<BasePartId, string> = Object.fromEntries(
  PART_DEFINITIONS.map((definition) => [definition.id, definition.label]),
) as Record<BasePartId, string>;

export const INSTANCE_OFFSET_MM: Record<BasePartId, number> = Object.fromEntries(
  PART_DEFINITIONS.map((definition) => [definition.id, definition.offset]),
) as Record<BasePartId, number>;

export const PARAM_GROUPS: ParamGroup[] = PART_DEFINITIONS.map((definition) => ({
  part: definition.id,
  fields: definition.fields,
}));

export const VARIANT_FIELDS: VariantFieldDef[] = PART_DEFINITIONS.flatMap(
  (definition) => definition.variants,
);

const BY_ID = new Map<BasePartId, PartDefinition>(
  PART_DEFINITIONS.map((definition) => [definition.id, definition]),
);

export function partDefinition(part: BasePartId): PartDefinition {
  return BY_ID.get(part) ?? PART_DEFINITIONS[0];
}

export function isInstanceablePart(part: BasePartId): boolean {
  return partDefinition(part).instanceable;
}
