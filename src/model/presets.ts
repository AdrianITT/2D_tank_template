import { ALL_PART_IDS, cloneConfig, DEFAULT_CONFIG } from './defaults';
import type { BlueprintConfig, VisibilityMap } from '../types/blueprint.types';

/**
 * Los presets guardan SOLO lo que difiere del default.
 * Así no hay que mantener tres copias completas de los mismos parámetros.
 */
type Overrides = {
  [K in keyof BlueprintConfig]?: Partial<BlueprintConfig[K]>;
};

export interface Preset {
  id: string;
  label: string;
  overrides: Overrides;
}

const hiddenParts = ALL_PART_IDS.reduce((acc, id) => {
  acc[id] = false;
  return acc;
}, {} as VisibilityMap);

/** Punto de partida para muestrear: hoja simple, sin piezas y sin ayuda de dibujo. */
export const BLANK_PRESET: Preset = {
  id: 'blank',
  label: 'Lienzo en blanco',
  overrides: {
    metadata: {
      sheetMode: 'simple',
      showGrid: false,
      showDimensions: false,
      title: 'LIENZO EN BLANCO',
      drawingNumber: 'SIN DATOS',
    },
    visibility: hiddenParts,
    placements: {},
    groups: [],
    extraParts: [],
    overrides: {},
  },
};

export const PRESETS: Preset[] = [
  {
    id: 'standard',
    label: 'Estándar · Ø650 × 1450',
    overrides: {},
  },
  BLANK_PRESET,
  {
    id: 'quick',
    label: 'Muestreo rápido · hoja simple',
    overrides: {
      tank: { diameter: 600, cylinderHeight: 1200 },
      metadata: {
        sheetMode: 'simple',
        showGrid: false,
        title: 'PLANTILLA DE MUESTREO',
        drawingNumber: 'MUESTRA-01',
      },
      visibility: { unistrut: false },
    },
  },
  {
    id: 'compact',
    label: 'Compacto · Ø500 × 1050',
    overrides: {
      tank: { diameter: 500, cylinderHeight: 1050, domeRatio: 0.3, basePlateWidth: 100 },
      upperNozzle: { elevationFromBase: 960, neckLength: 150, flangeDiameter: 180 },
      lowerLoop: {
        lowerElevation: 240,
        horizontalOffset: 210,
      },
      structure: { railSpacing: 150 },
      metadata: { drawingNumber: 'TK-500-1050-01', title: 'TANQUE COMPACTO' },
    },
  },
  {
    id: 'tall',
    label: 'Alto · Ø800 × 1900',
    overrides: {
      tank: { diameter: 800, cylinderHeight: 1900, domeRatio: 0.25, basePlateWidth: 140 },
      upperNozzle: { elevationFromBase: 1780, neckLength: 210, flangeDiameter: 260, boltCount: 12 },
      lowerLoop: {
        lowerElevation: 360,
        horizontalOffset: 320,
      },
      structure: { railSpacing: 230 },
      metadata: { drawingNumber: 'TK-800-1900-01', title: 'TANQUE ALTO' },
    },
  },
  {
    id: 'horizontal',
    label: 'Acostado · Ø650 × 1450',
    overrides: {
      tank: { orientation: 'horizontal' },
      metadata: {
        sheetOrientation: 'landscape',
        drawingNumber: 'TK-650-1450-H',
        title: 'TANQUE HORIZONTAL',
      },
    },
  },
  {
    id: 'template-new',
    label: 'Plantilla nueva · Ø646/655 × 1450',
    overrides: {
      tank: { diameter: 654.89, wallThickness: 4.32, flatHeadThickness: 161.56, cylinderHeight: 1450 },
      variants: { tank: { body: 'cylindrical', topHead: 'flat', bottomHead: 'torispherical', base: 'plates' } },
      metadata: {
        sheetMode: 'template',
        sheetOrientation: 'landscape',
        showGrid: false,
        title: 'TANQUE DE PROCESO',
        drawingNumber: 'RSP-025',
        scaleLabel: '1:4',
        revision: '1',
      },
    },
  },
  {
    id: 'horizontal-poly',
    label: 'Acostado poligonal · Ø800',
    overrides: {
      tank: {
        orientation: 'horizontal',
        diameter: 800,
        cylinderHeight: 1600,
        polygonSides: 5,
        prismaticDepthRatio: 1.15,
        coneRatio: 0.8,
      },
      upperNozzle: { elevationFromBase: 1180, neckLength: 220, flangeDiameter: 260 },
      lowerLoop: { lowerElevation: 340, horizontalOffset: 320 },
      variants: { tank: { body: 'polygonal', topHead: 'conical', bottomHead: 'flat' } },
      metadata: {
        sheetOrientation: 'landscape',
        drawingNumber: 'TK-800-1600-H',
        title: 'TANQUE ACOSTADO POLIGONAL',
      },
    },
  },
];

export function buildPreset(preset: Preset): BlueprintConfig {
  const config = cloneConfig(DEFAULT_CONFIG);
  for (const section of Object.keys(preset.overrides) as (keyof BlueprintConfig)[]) {
    const patch = preset.overrides[section];
    if (patch && typeof patch === 'object') {
      Object.assign(config[section], patch);
    }
  }
  return config;
}
