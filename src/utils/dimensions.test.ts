import { describe, expect, it } from 'vitest';
import { buildPreset, PRESETS } from '../model/presets';
import { buildScene } from './geometry';
import { buildTemplateDimensions, type TemplateDimension } from './dimensions';

function labeledMm(dimension: TemplateDimension): number {
  const match = /=\s*([\d.]+)\s*mm/.exec(dimension.label);
  if (!match) throw new Error(`Cota sin valor numérico: ${dimension.label}`);
  return Number(match[1]);
}

function measuredMm(dimension: TemplateDimension): number {
  return Math.hypot(dimension.b.x - dimension.a.x, dimension.b.y - dimension.a.y);
}

function preset(id: string) {
  const found = PRESETS.find((item) => item.id === id);
  if (!found) throw new Error(`Preset no encontrado: ${id}`);
  return buildPreset(found);
}

describe('buildTemplateDimensions', () => {
  it('hace coincidir línea y rótulo en la plantilla vertical', () => {
    const config = preset('template-new');
    const scene = buildScene(config);
    const dimensions = buildTemplateDimensions(config, scene);

    const byId = new Map(dimensions.map((dimension) => [dimension.id, dimension]));
    expect(byId.get('Bint')?.label).toBe('Bint = 646.25 mm');
    expect(byId.get('Dext')?.label).toBe('Dext = 654.89 mm');
    expect(byId.get('Ti')?.label).toBe('Ti = 646.25 mm');
    expect(byId.get('h')?.label).toBe('h = 161.56 mm');
    expect(byId.get('tt')?.kind).toBe('leader');
    expect(byId.get('tt')?.label).toBe('tt = 4.32 mm');

    for (const dimension of dimensions.filter((item) => item.kind === 'linear')) {
      expect(measuredMm(dimension)).toBeCloseTo(labeledMm(dimension), 2);
    }
  });

  it('mide el diámetro interior, no el exterior, en Bint y Ti', () => {
    const config = preset('standard');
    const scene = buildScene(config);
    const dimensions = buildTemplateDimensions(config, scene);
    const bint = dimensions.find((dimension) => dimension.id === 'Bint')!;
    const ti = dimensions.find((dimension) => dimension.id === 'Ti')!;

    expect(measuredMm(bint)).toBeCloseTo(645, 5);
    expect(measuredMm(ti)).toBeCloseTo(645, 5);
    expect(measuredMm(bint)).not.toBeCloseTo(config.tank.diameter, 1);
  });

  it('acota la profundidad de tapa y no la altura total', () => {
    const config = preset('standard');
    const scene = buildScene(config);
    const dimensions = buildTemplateDimensions(config, scene);
    const h = dimensions.find((dimension) => dimension.id === 'h')!;

    expect(measuredMm(h)).toBeCloseTo(scene.tank.topDomeHeight, 5);
    expect(measuredMm(h)).not.toBeCloseTo(scene.tank.totalHeight, 1);
  });

  it('usa longitud, diámetro y tapa correctos en horizontal', () => {
    const config = preset('horizontal-poly');
    const scene = buildScene(config);
    const dimensions = buildTemplateDimensions(config, scene);
    const byId = new Map(dimensions.map((dimension) => [dimension.id, dimension]));

    expect(byId.get('L')?.label).toBe(`L = ${scene.tank.axisLength.toFixed(2)} mm`);
    expect(measuredMm(byId.get('L')!)).toBeCloseTo(scene.tank.axisLength, 5);
    expect(measuredMm(byId.get('Dext')!)).toBeCloseTo(config.tank.diameter, 5);
    expect(measuredMm(byId.get('h')!)).toBeCloseTo(scene.tank.topDomeHeight, 5);
    expect(byId.get('tt')?.kind).toBe('leader');

    for (const dimension of dimensions.filter((item) => item.kind === 'linear')) {
      expect(measuredMm(dimension)).toBeCloseTo(labeledMm(dimension), 2);
    }
  });

  it('omite h cuando la tapa está abierta', () => {
    const config = preset('standard');
    config.variants = {
      ...config.variants,
      tank: { ...(config.variants.tank ?? {}), topHead: 'open' },
    };
    const scene = buildScene(config);
    const dimensions = buildTemplateDimensions(config, scene);
    expect(dimensions.some((dimension) => dimension.id === 'h')).toBe(false);
  });
});
