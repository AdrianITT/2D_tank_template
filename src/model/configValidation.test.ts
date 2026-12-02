import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cloneConfig, DEFAULT_CONFIG } from './defaults';
import { validateConfig } from './configValidation';
import { importJson } from '../utils/exportBlueprint';

function fixture(name: string): unknown {
  return JSON.parse(
    readFileSync(new URL(`../../tests/fixtures/${name}`, import.meta.url), 'utf8'),
  ) as unknown;
}

function fileWith(value: unknown): File {
  return {
    text: async () => JSON.stringify(value),
  } as File;
}

describe('validateConfig', () => {
  it('acepta la configuración actual sin advertencias', () => {
    const result = validateConfig(cloneConfig(DEFAULT_CONFIG));
    expect(result.errors).toEqual([]);
    expect(result.warnings).toEqual([]);
    expect(result.config).toEqual(DEFAULT_CONFIG);
  });

  it('completa un JSON antiguo sin sección de orejas de izaje', () => {
    const legacy = cloneConfig(DEFAULT_CONFIG) as unknown as Record<string, unknown>;
    delete legacy.liftingLug;
    legacy.extraParts = [];
    legacy.visibility = { ...DEFAULT_CONFIG.visibility };
    delete (legacy.visibility as Record<string, boolean>)['liftingLug#2'];
    const result = validateConfig(legacy);
    expect(result.errors).toEqual([]);
    expect(result.config.liftingLug).toEqual(DEFAULT_CONFIG.liftingLug);
    expect(result.config.visibility.liftingLug).toBe(true);
  });

  it('completa un JSON antiguo sin sección de tapón de drenaje', () => {
    const legacy = cloneConfig(DEFAULT_CONFIG) as unknown as Record<string, unknown>;
    delete legacy.drainPlug;
    const result = validateConfig(legacy);
    expect(result.errors).toEqual([]);
    expect(result.config.drainPlug).toEqual(DEFAULT_CONFIG.drainPlug);
    expect(result.config.visibility.drainPlug).toBe(true);
  });

  it('acepta el sobre format/version actual', () => {
    const result = validateConfig({
      format: 'tank-blueprint-cad',
      version: 1,
      config: cloneConfig(DEFAULT_CONFIG),
    });
    expect(result.errors).toEqual([]);
    expect(result.warnings).toEqual([]);
  });

  it('rechaza una versión futura', () => {
    const result = validateConfig({
      format: 'tank-blueprint-cad',
      version: 2,
      config: cloneConfig(DEFAULT_CONFIG),
    });
    expect(result.errors[0]).toContain('versión 2');
  });

  it('rechaza objetos sin secciones reconocibles', () => {
    expect(validateConfig({ foo: 1 }).errors).toHaveLength(1);
    expect(validateConfig(null).errors).toHaveLength(1);
    expect(validateConfig('texto').errors).toHaveLength(1);
  });

  it('migra el título heredado del filtro neumático', () => {
    const legacy = cloneConfig(DEFAULT_CONFIG);
    legacy.metadata.title = 'TANQUE DE FILTRACIÓN NEUMÁTICA';
    const result = validateConfig(legacy);
    expect(result.errors).toEqual([]);
    expect(result.config.metadata.title).toBe(DEFAULT_CONFIG.metadata.title);
    expect(result.warnings.some((warning) => warning.includes('metadata.title'))).toBe(true);
  });

  it('ignora las piezas retiradas filter, controlBox y sideCabinet en archivos antiguos', () => {
    const result = validateConfig({
      ...cloneConfig(DEFAULT_CONFIG),
      structure: { ...DEFAULT_CONFIG.structure, switchBoxElevation: 900 },
      visibility: {
        ...DEFAULT_CONFIG.visibility,
        filter: false,
        controlBox: false,
        sideCabinet: false,
      },
      extraParts: ['filter#2', 'controlBox#2', 'sideCabinet#2'],
      variants: { ...DEFAULT_CONFIG.variants, filter: { cage: 'solid' } },
      overrides: {
        'filter#2': { lowerLoop: { filterHeight: 400 } },
        'controlBox#2': { structure: { railSpacing: 120 } },
      },
    });
    expect(result.errors).toEqual([]);
    expect(result.config.extraParts).toEqual([]);
    const visibility = result.config.visibility as Record<string, boolean>;
    expect(visibility.filter).toBeUndefined();
    expect(visibility.controlBox).toBeUndefined();
    expect(visibility.sideCabinet).toBeUndefined();
    expect((result.config.overrides as Record<string, unknown>)['filter#2']).toBeUndefined();
    expect((result.config.overrides as Record<string, unknown>)['controlBox#2']).toBeUndefined();
    expect((result.config.structure as unknown as Record<string, unknown>).switchBoxElevation).toBeUndefined();
  });

  it('sanea las etiquetas de globo y descarta piezas inexistentes', () => {
    const result = validateConfig({
      ...cloneConfig(DEFAULT_CONFIG),
      labels: {
        tank: '  T-01  ',
        upperNozzle: 42,
        actuator: 'A'.repeat(20),
        'nope#9': 'X',
        'tank#2': '   ',
      },
    });
    expect(result.errors).toEqual([]);
    expect(result.config.labels.tank).toBe('T-01');
    expect(result.config.labels.upperNozzle).toBeUndefined();
    expect(result.config.labels.actuator).toBe('A'.repeat(12));
    expect((result.config.labels as Record<string, string>)['nope#9']).toBeUndefined();
    expect(result.warnings.some((warning) => warning.includes('labels.upperNozzle'))).toBe(true);
    expect(result.warnings.some((warning) => warning.includes('labels.nope#9'))).toBe(true);
  });

  it('valida los globos ocultos por pieza', () => {
    const result = validateConfig({
      ...cloneConfig(DEFAULT_CONFIG),
      hiddenLabels: { tank: true, actuator: false, upperNozzle: 'sí', 'nope#9': true },
    });
    expect(result.errors).toEqual([]);
    expect(result.config.hiddenLabels.tank).toBe(true);
    expect(result.config.hiddenLabels.actuator).toBeUndefined();
    expect(result.config.hiddenLabels.upperNozzle).toBeUndefined();
    expect((result.config.hiddenLabels as Record<string, unknown>)['nope#9']).toBeUndefined();
    expect(result.warnings.some((warning) => warning.includes('hiddenLabels.upperNozzle'))).toBe(true);
    expect(result.warnings.some((warning) => warning.includes('hiddenLabels.nope#9'))).toBe(true);
  });

  it('valida la posición y el tamaño del globo', () => {
    const result = validateConfig({
      ...cloneConfig(DEFAULT_CONFIG),
      balloonPlacements: {
        front: {
          tank: { dx: 120, dy: -80, scale: 1.6 },
          upperNozzle: { scale: 9 },
          'nope#9': { dx: 1 },
        },
        top: { tank: { dx: 'arriba' } },
        side: { tank: 'mal' },
      },
    });
    expect(result.errors).toEqual([]);
    expect(result.config.balloonPlacements.front?.tank).toEqual({ dx: 120, dy: -80, scale: 1.6 });
    expect(result.config.balloonPlacements.front?.upperNozzle?.scale).toBe(2.5);
    expect((result.config.balloonPlacements.front as Record<string, unknown>)['nope#9']).toBeUndefined();
    expect(result.config.balloonPlacements.top?.tank).toBeUndefined();
    expect(result.warnings.some((warning) => warning.includes('balloonPlacements.top.tank.dx'))).toBe(true);
    expect(result.warnings.some((warning) => warning.includes('balloonPlacements.side.tank'))).toBe(true);
  });

  it('repara tipos, rangos y variantes inválidas', () => {
    const result = validateConfig(fixture('invalid-types.json'));
    expect(result.errors).toEqual([]);
    expect(result.warnings.length).toBeGreaterThan(5);
    expect(result.config.tank.diameter).toBe(DEFAULT_CONFIG.tank.diameter);
    expect(result.config.tank.cylinderHeight).toBe(2200);
    expect(result.config.tank.orientation).toBe('upright');
    expect(result.config.metadata.showGrid).toBe(true);
    expect(result.config.variants.tank?.body).toBe('cylindrical');
    expect(result.config.extraParts).toEqual(['tank#2']);
    expect(result.config.placements.front?.tank?.dx).toBeUndefined();
    expect(result.config.placements.front?.tank?.scale).toBe(2.5);
  });
});

describe('importJson', () => {
  it('migra el JSON de la fase 21 con extraPipes y lowerLoop', async () => {
    const result = await importJson(fileWith(fixture('legacy-phase21.json')));
    expect(result.config.extraParts).toEqual(['upperPipe#2']);
    expect(result.config.visibility.upperPipe).toBe(false);
    expect(result.config.visibility.verticalPipe).toBe(false);
    expect(result.config.visibility.lowerPipe).toBe(false);
    expect(result.config.placements.front?.upperPipe).toEqual({ dx: 40, dy: -20 });
    expect(result.config.placements.front?.verticalPipe).toEqual({ dx: 40, dy: -20 });
    expect(result.warnings.some((warning) => warning.includes('extraPipes'))).toBe(true);
  });

  it('importa un archivo actual sin advertencias', async () => {
    const result = await importJson(fileWith({
      format: 'tank-blueprint-cad',
      version: 1,
      config: cloneConfig(DEFAULT_CONFIG),
    }));
    expect(result.warnings).toEqual([]);
    expect(result.config).toEqual(DEFAULT_CONFIG);
  });

  it('rechaza JSON malformado', async () => {
    const file = { text: async () => '{' } as File;
    await expect(importJson(file)).rejects.toThrow();
  });

  it('rechaza un archivo con versión futura', async () => {
    const file = fileWith({
      format: 'tank-blueprint-cad',
      version: 2,
      config: cloneConfig(DEFAULT_CONFIG),
    });
    await expect(importJson(file)).rejects.toThrow(/versión 2/);
  });
});
