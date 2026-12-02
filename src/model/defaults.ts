import type {
  BalloonPlacements,
  BlueprintConfig,
  PartGroup,
  PartOverridesMap,
  Placements,
  ReferenceImageState,
  Variants,
  VisibilityMap,
} from '../types/blueprint.types';

import { ALL_PART_IDS } from './partRegistry';

export { ALL_PART_IDS };

const allVisible = ALL_PART_IDS.reduce((acc, id) => {
  acc[id] = true;
  return acc;
}, {} as VisibilityMap);
// La copia por defecto de la oreja de izaje también nace visible; su presencia
// real la sigue decidiendo `visibility` como en cualquier otra copia.
allVisible['liftingLug#2'] = true;

/** Configuración calibrada para un tanque industrial de proceso. */
export const DEFAULT_CONFIG: BlueprintConfig = {
  tank: {
    orientation: 'upright',
    diameter: 650,
    cylinderHeight: 1450,
    domeRatio: 0.28,
    wallThickness: 2.5,
    flatHeadThickness: 161.56,
    basePlateWidth: 120,
    basePlateDepthRatio: 1,
    prismaticDepthRatio: 1,
    ellipsoidRatio: 0.5,
    coneRatio: 0.6,
    cornerRatio: 0.12,
    polygonSides: 6,
    taperRatio: 0.7,
  },
  upperNozzle: {
    elevationFromBase: 1350,
    angleDeg: 35,
    neckLength: 180,
    flangeDiameter: 220,
    boltCount: 8,
  },
  lowerLoop: {
    lowerElevation: 300,
    pipeDiameter: 60,
    horizontalOffset: 260,
  },
  structure: {
    railSpacing: 180,
  },
  liftingLug: {
    size: 160,
    holeDiameter: 40,
    plateThickness: 10,
    elevationFromBase: 1330,
    angleDeg: 0,
    face: 'radial',
    cornerRatio: 0.12,
    polygonSides: 6,
    crescentRatio: 0.55,
  },
  drainPlug: {
    threadSize: '3/4',
    threadStandard: 'NPT',
    angleDeg: 0,
    elevationFromBase: 140,
    bossLength: 25,
  },
  metadata: {
    title: 'TANQUE DE PROCESO',
    drawingNumber: 'TK-650-1450-01',
    scaleLabel: '1:4',
    designedBy: 'DEPARTAMENTO DE DISEÑO',
    date: '2026-11-27',
    revision: 'A',
    company: 'Tapicerías Pacífico S. de R.L. de C.V.',
    address: 'Camino vecinal #11202, Col. El refugio, C.P. 22253, Tijuana, Baja California.',
    location: 'Cuarto de compresores',
    equipmentId: 'RSP-025',
    engineer: 'Ing. Isaías García',
    material: 'SA-455',
    manufacturer: 'ZKPV. CO., LTD',
    sheetOrientation: 'portrait',
    sheetMode: 'iso',
    showGrid: true,
    showDimensions: true,
    showBalloons: true,
  },
  visibility: allVisible,
  variants: {
    tank: { body: 'cylindrical', topHead: 'torispherical', bottomHead: 'torispherical', base: 'plates' },
    upperNozzle: { connection: 'flanged' },
    actuator: { drive: 'pneumatic' },
    liftingLug: { shape: 'triangular' },
  },
  placements: {},
  groups: [],
  // El tanque de referencia lleva dos orejas enfrentadas. La copia conserva la
  // forma y sólo cambia su ángulo, como cualquier override de pieza.
  extraParts: ['liftingLug#2'],
  overrides: { 'liftingLug#2': { liftingLug: { angleDeg: 180 } } },
  labels: {},
  hiddenLabels: {},
  balloonPlacements: {},
};

/** Estado inicial de la capa de referencia; se copia, nunca se comparte. */
export const DEFAULT_REFERENCE_IMAGE: ReferenceImageState = {
  src: null,
  name: '',
  naturalWidth: 0,
  naturalHeight: 0,
  view: 'front',
  visible: false,
  opacity: 0.45,
  rotation: 0,
  scale: 1,
  x: 0,
  y: 0,
  flipX: false,
  flipY: false,
};

export const cloneReferenceImage = (): ReferenceImageState => ({ ...DEFAULT_REFERENCE_IMAGE });

/** Clon profundo simple: los presets y el JSON importado nunca comparten referencias. */
export function cloneConfig(config: BlueprintConfig): BlueprintConfig {
  return {
    tank: { ...config.tank },
    upperNozzle: { ...config.upperNozzle },
    lowerLoop: { ...config.lowerLoop },
    structure: { ...config.structure },
    liftingLug: { ...config.liftingLug },
    drainPlug: { ...config.drainPlug },
    metadata: { ...config.metadata },
    visibility: { ...config.visibility },
    variants: JSON.parse(JSON.stringify(config.variants)) as Variants,
    placements: JSON.parse(JSON.stringify(config.placements)) as Placements,
    groups: (config.groups ?? []).map((group) => ({ ...group, parts: [...group.parts] })) as PartGroup[],
    extraParts: [...(config.extraParts ?? [])],
    overrides: JSON.parse(JSON.stringify(config.overrides ?? {})) as PartOverridesMap,
    labels: { ...(config.labels ?? {}) },
    hiddenLabels: { ...(config.hiddenLabels ?? {}) },
    balloonPlacements: JSON.parse(
      JSON.stringify(config.balloonPlacements ?? {}),
    ) as BalloonPlacements,
  };
}
