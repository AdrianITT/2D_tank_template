/**
 * Modelo de datos del generador de planos CAD 2D.
 *
 * Regla de oro del archivo: TODO se mide en milímetros. La conversión a px del
 * SVG ocurre una sola vez, en `utils/geometry.ts` (SCALE_FACTOR).
 * Los valores derivados (altura total, altura de cúpula, puntos de anclaje...)
 * NO se almacenan: se calculan cuando se necesitan.
 */

export type ViewKind = 'front' | 'side' | 'top';

/** Orientación de la plantilla ISO A: vertical (retrato) o apaisada (horizontal). */
export type SheetOrientation = 'portrait' | 'landscape';

/** Estilo de hoja: ISO A para entrega, simple para muestreo, plantilla para dibujo técnico claro. */
export type SheetMode = 'iso' | 'simple' | 'template';

/** Orientación física del tanque: parado (eje vertical) o acostado (eje horizontal). */
export type TankOrientation = 'upright' | 'horizontal';

export type HeadStyle =
  | 'flat'
  | 'torispherical'
  | 'semiRound'
  | 'ellipsoidal'
  | 'parabolic'
  | 'conical'
  | 'open';

export type BodyStyle = 'cylindrical' | 'prismatic' | 'elliptical' | 'conical' | 'polygonal';

/** Tipo de apoyo inferior del tanque. */
export type BaseStyle = 'cylindrical' | 'plates' | 'rectangular' | 'feet';

/** Contorno exterior de una oreja de izaje (lifting lug / padeye). */
export type LiftingLugShape =
  | 'triangular'
  | 'circular'
  | 'square'
  | 'crescent'
  | 'openRing'
  | 'elliptical'
  | 'polygonal';

/** Orientación de la placa: plana radial (fin) o tangencial al casco. */
export type LiftingLugFace = 'radial' | 'tangential';

/** Medidas comerciales de la rosca del tapón de drenaje. */
export type DrainThreadSize = '1/2' | '3/4' | '1' | '1-1/4' | '1-1/2' | '2';

/** Norma de la rosca; sólo cambia la etiqueta, no la huella del dibujo. */
export type DrainThreadStandard = 'NPT' | 'BSPP';

/** Transform relativo al anclaje derivado, aplicado en una única vista. */
export interface ViewPlacement {
  dx?: number;
  dy?: number;
  rotation?: number;
  scale?: number;
}

/** Posición y tamaño propios del globo de una pieza en una vista. */
export interface BalloonPlacement {
  /** Desplazamiento del globo respecto al anclaje, en mm. */
  dx?: number;
  dy?: number;
  /** Tamaño del círculo y del número (1 = tamaño base). */
  scale?: number;
}

export type BalloonPlacements = Partial<
  Record<ViewKind, Partial<Record<PartId, BalloonPlacement>>>
>;

/** Mapas dispersos: una entrada ausente significa "usar el anclaje calculado". */
export type Placements = Partial<Record<ViewKind, Partial<Record<PartId, ViewPlacement>>>>;

/**
 * Grupo de componentes: sólo guarda la relación entre piezas. Cada miembro
 * conserva su `placement` por vista, así que mover el grupo no duplica
 * coordenadas ni crea un transform paralelo.
 */
export interface PartGroup {
  id: string;
  name: string;
  parts: PartId[];
}

/** Piezas fijas del modelo. Una sola lista alimenta árbol, inspector y visibilidad. */
export type BasePartId =
  | 'tank'
  | 'upperNozzle'
  | 'actuator'
  | 'upperPipe'
  | 'verticalPipe'
  | 'lowerPipe'
  | 'unistrut'
  | 'liftingLug'
  | 'drainPlug'
  | 'metadata';

/** Piezas que admiten copias; los datos de hoja son únicos. */
export type InstanceablePartId = Exclude<BasePartId, 'metadata'>;

/**
 * Identificador de una copia adicional (`tank#2`, `upperPipe#3`...).
 * No es una pieza nueva: comparte la geometría de su tipo base y sólo guarda
 * visibilidad y transform propio en los mapas ya existentes.
 */
export type PartInstanceId = `${InstanceablePartId}#${number}`;

export type PartId = BasePartId | PartInstanceId;

export interface Pt {
  x: number;
  y: number;
  /** Profundidad (eje Z). Opcional: las piezas están en el plano central por defecto. */
  z?: number;
}

export interface TankConfig {
  /** Eje del tanque: vertical (parado) u horizontal (acostado). */
  orientation: TankOrientation;
  /** Diámetro exterior del cuerpo cilíndrico (mm). */
  diameter: number;
  /** Altura de la sección recta (mm). */
  cylinderHeight: number;
  /** Relación de la altura de tapa respecto al radio (0.2 – 0.35). */
  domeRatio: number;
  /** Espesor visual de la pared en el plano (mm). */
  wallThickness: number;
  /** Espesor de una tapa plana (mm). Aplica a `topHead`/`bottomHead = flat`. */
  flatHeadThickness: number;
  /** Ancho de la base o placa de anclaje al piso (mm). */
  basePlateWidth: number;
  /** Profundidad de la base como múltiplo del ancho (1 = cuadrada). */
  basePlateDepthRatio: number;
  /** Profundidad del cuerpo prismático/elíptico como múltiplo del diámetro. */
  prismaticDepthRatio: number;
  /** Altura de tapa elipsoidal como fracción del semiancho. */
  ellipsoidRatio: number;
  /** Altura de tapa cónica como fracción del semiancho. */
  coneRatio: number;
  /** Radio de esquina del cuerpo prismático como fracción del semiancho. */
  cornerRatio: number;
  /** Número de lados del cuerpo poligonal. */
  polygonSides: number;
  /** Semiancho superior / semiancho inferior del cuerpo cónico. */
  taperRatio: number;
}

export interface UpperNozzleConfig {
  /** Altura del centro de conexión medida desde el piso (mm). */
  elevationFromBase: number;
  /** Ángulo de salida de la brida sobre la horizontal (grados). */
  angleDeg: number;
  /** Longitud del cuello soldado (mm). */
  neckLength: number;
  /** Diámetro exterior de la brida (mm). */
  flangeDiameter: number;
  /** Cantidad de pernos representados en el plano. */
  boltCount: number;
}

export interface LowerLoopConfig {
  /** Altura de la conexión inferior al tanque (mm). */
  lowerElevation: number;
  /** Diámetro nominal de la tubería (mm). */
  pipeDiameter: number;
  /** Separación lateral de la bajada respecto al borde del tanque (mm). */
  horizontalOffset: number;
}

export interface StructureConfig {
  /** Separación entre los perfiles Unistrut (mm). */
  railSpacing: number;
}

/**
 * Tapón roscado de drenaje en la base del casco. La rosca se identifica con
 * una medida comercial y su norma; el dibujo deriva el diámetro nominal.
 */
export interface DrainPlugConfig {
  /** Medida comercial de la rosca, por ejemplo 3/4. */
  threadSize: DrainThreadSize;
  /** Norma de la rosca: NPT o BSPP. */
  threadStandard: DrainThreadStandard;
  /** Posición alrededor del casco (0° = +X, 90° = +Z). */
  angleDeg: number;
  /** Elevación del eje del tapón sobre la base (mm). */
  elevationFromBase: number;
  /** Longitud de la porción roscada que sobresale del casco (mm). */
  bossLength: number;
}

/**
 * Oreja de izaje soldada al casco: placa plana con ojo pasante.
 * Todas las medidas en mm y el ángulo en grados alrededor del eje del tanque.
 */
export interface LiftingLugConfig {
  /** Tamaño exterior de la placa (mm). */
  size: number;
  /** Diámetro del ojo pasante (mm). */
  holeDiameter: number;
  /** Espesor de la placa (mm). */
  plateThickness: number;
  /** Elevación del ojo medida desde la base, sobre el eje del tanque (mm). */
  elevationFromBase: number;
  /** Posición alrededor del casco: 0° = +X, 90° = +Z (grados). */
  angleDeg: number;
  /** Placa radial (fin) o tangencial al casco. */
  face: LiftingLugFace;
  /** Radio de esquina como fracción del tamaño (formas rectangulares). */
  cornerRatio: number;
  /** Lados de la forma poligonal. */
  polygonSides: number;
  /** Relación de la media luna/elipse (0.3 – 0.9). */
  crescentRatio: number;
}

export interface SheetMetadata {
  title: string;
  drawingNumber: string;
  scaleLabel: string;
  designedBy: string;
  date: string;
  revision: string;
  /** Rotulado de la plantilla técnica (centro de trabajo, dirección, ubicación...). */
  company: string;
  address: string;
  location: string;
  equipmentId: string;
  engineer: string;
  material: string;
  manufacturer: string;
  /** Orientación de la hoja. Sólo cambia la plantilla; la geometría sigue en mm. */
  sheetOrientation: SheetOrientation;
  /** Hoja ISO completa u hoja simple de muestreo. No altera la geometría. */
  sheetMode: SheetMode;
  showGrid: boolean;
  showDimensions: boolean;
  /** Globos de identificación junto a cada pieza visible. */
  showBalloons: boolean;
}

/**
 * Capa de referencia (foto o boceto). Es estado de edición, no del plano:
 * la imagen se mantiene fuera del JSON para no inflar el archivo ni guardar
 * blob URLs que dejarían de existir al recargar.
 */
export interface ReferenceImageState {
  src: string | null;
  name: string;
  naturalWidth: number;
  naturalHeight: number;
  view: ViewKind;
  visible: boolean;
  opacity: number;
  rotation: number;
  scale: number;
  /** Desplazamiento respecto al centro de la vista elegida, en unidades de hoja. */
  x: number;
  y: number;
  flipX: boolean;
  flipY: boolean;
}

/** Un único lugar para la visibilidad: piezas fijas y copias. */
export type VisibilityMap = Record<BasePartId, boolean> & Partial<Record<PartInstanceId, boolean>>;

/** Opciones de forma disponibles por tipo de pieza. */
export interface VariantOptions {
  tank: { body: BodyStyle; topHead: HeadStyle; bottomHead: HeadStyle; base: BaseStyle };
  upperNozzle: { connection: 'flanged' | 'threaded' };
  actuator: { drive: 'pneumatic' | 'manual' };
  unistrut: { profile: 'perforated' | 'solid' };
  liftingLug: { shape: LiftingLugShape };
  metadata: { layout: 'iso' | 'ansi' };
}

export type Variants = {
  [K in BasePartId]?: K extends keyof VariantOptions ? Partial<VariantOptions[K]> : Record<string, never>;
};

/** Secciones numéricas que una copia puede sobrescribir. La hoja nunca. */
export type OverridableSection =
  | 'tank'
  | 'upperNozzle'
  | 'lowerLoop'
  | 'structure'
  | 'liftingLug'
  | 'drainPlug';

/**
 * Deltas de una copia. Un campo ausente significa "heredado" de la configuración
 * global: nunca se guarda aquí una copia completa de los parámetros base.
 */
export interface PartOverrides {
  tank?: Partial<Omit<TankConfig, 'orientation'>>;
  upperNozzle?: Partial<UpperNozzleConfig>;
  lowerLoop?: Partial<LowerLoopConfig>;
  structure?: Partial<StructureConfig>;
  liftingLug?: Partial<LiftingLugConfig>;
  drainPlug?: Partial<DrainPlugConfig>;
  /** Sólo variantes del tipo base de la copia; `metadata` queda fuera. */
  variants?: Variants;
}

export type PartOverridesMap = Partial<Record<PartInstanceId, PartOverrides>>;

/** Todo dato serialized del proyecto. El estado de UI (selección) queda fuera. */
export interface BlueprintConfig {
  tank: TankConfig;
  upperNozzle: UpperNozzleConfig;
  lowerLoop: LowerLoopConfig;
  structure: StructureConfig;
  liftingLug: LiftingLugConfig;
  drainPlug: DrainPlugConfig;
  metadata: SheetMetadata;
  visibility: VisibilityMap;
  variants: Variants;
  placements: Placements;
  groups: PartGroup[];
  /** Registro de copias creadas; la presencia real la decide `visibility`. */
  extraParts: PartInstanceId[];
  /** Parámetros propios de cada copia; las piezas base usan las secciones globales. */
  overrides: PartOverridesMap;
  /** Etiqueta visible por pieza; si falta, se usa su número de orden. */
  labels: Partial<Record<PartId, string>>;
  /** Globos ocultos por pieza; se aplica a las tres vistas y al DXF. */
  hiddenLabels: Partial<Record<PartId, boolean>>;
  /** Posición y tamaño del globo por vista; ausente = colocación automática. */
  balloonPlacements: BalloonPlacements;
}

export type ParamSection =
  | 'tank'
  | 'upperNozzle'
  | 'lowerLoop'
  | 'structure'
  | 'liftingLug'
  | 'drainPlug'
  | 'metadata';
export type FieldValue = number | string | boolean;
