import { describe, expect, it } from 'vitest';
import { buildPreset, PRESETS } from '../model/presets';
import { ALL_PART_IDS } from '../model/defaults';
import { buildDxf } from './dxf';
import { balloonAnchor, buildScene, viewPoint, type Scene } from './geometry';
import { layoutBalloons } from './partLabels';
import type { BlueprintConfig } from '../types/blueprint.types';

const activePresets = PRESETS.filter((preset) => preset.id !== 'blank');

function numbersOf(value: unknown, out: number[] = []): number[] {
  if (typeof value === 'number') out.push(value);
  else if (Array.isArray(value)) value.forEach((item) => numbersOf(item, out));
  else if (value && typeof value === 'object') {
    Object.values(value).forEach((item) => numbersOf(item, out));
  }
  return out;
}

function expectFiniteScene(scene: Scene) {
  const numbers = numbersOf(scene);
  expect(numbers.length).toBeGreaterThan(100);
  expect(numbers.every(Number.isFinite)).toBe(true);
}

describe('buildScene · presets', () => {
  it.each(activePresets)('$label genera geometría finita', (preset) => {
    const config = buildPreset(preset);
    const scene = buildScene(config);
    expectFiniteScene(scene);
    expect(scene.tank.radius).toBeGreaterThan(0);
    expect(scene.tank.totalHeight).toBeGreaterThan(0);
    expect(scene.tank.axisLength).toBeGreaterThan(0);
  });

  it('conserva las medidas clave del preset estándar', () => {
    const config = buildPreset(PRESETS.find((preset) => preset.id === 'standard')!);
    const scene = buildScene(config);
    expect(scene.tank.radius).toBe(325);
    expect(scene.tank.bottomRadius).toBe(325);
    expect(scene.tank.topRadius).toBe(325);
    expect(scene.tank.topDomeHeight).toBeCloseTo(91, 5);
    expect(scene.tank.bottomDomeHeight).toBeCloseTo(91, 5);
    expect(scene.tank.totalHeight).toBeCloseTo(1632, 5);
  });

  it('conserva la tapa plana del preset de plantilla', () => {
    const config = buildPreset(PRESETS.find((preset) => preset.id === 'template-new')!);
    const scene = buildScene(config);
    expect(config.tank.diameter).toBe(654.89);
    expect(scene.tank.radius).toBeCloseTo(327.445, 5);
    expect(scene.tank.topDomeHeight).toBeCloseTo(161.56, 5);
    expect(scene.tank.bottomDomeHeight).toBeCloseTo(91.6846, 4);
    expect(scene.tank.totalHeight).toBeCloseTo(1703.2446, 4);
  });

  it('deriva la longitud axial del tanque horizontal poligonal', () => {
    const config = buildPreset(PRESETS.find((preset) => preset.id === 'horizontal-poly')!);
    const scene = buildScene(config);
    expect(scene.tank.orientation).toBe('horizontal');
    expect(scene.tank.axisLength).toBeCloseTo(2081.56, 4);
    expect(scene.tank.topDomeHeight).toBeCloseTo(320, 5);
    expect(scene.tank.bottomDomeHeight).toBeCloseTo(161.56, 5);
  });

  it('retiró el filtro y conecta la bajada directo con la conexión inferior', () => {
    expect(ALL_PART_IDS).not.toContain('filter');
    const config = buildPreset(PRESETS.find((preset) => preset.id === 'standard')!);
    const scene = buildScene(config);
    expect(scene.loop.lowerElbow).toEqual({
      x: scene.loop.dropX,
      y: config.lowerLoop.lowerElevation,
    });
    expect(scene.loop.topElbow.y).toBeGreaterThan(scene.loop.lowerElbow.y);
  });

  it('apoya el globo del tanque en la esquina exterior del cuerpo', () => {
    const config = buildPreset(PRESETS.find((preset) => preset.id === 'standard')!);
    const scene = buildScene(config);
    const { tank } = scene;

    expect(balloonAnchor('tank', 'front', scene, config)).toEqual({
      x: -tank.radius,
      y: tank.domeTop,
      z: 0,
    });
    expect(balloonAnchor('tank', 'side', scene, config)).toEqual({
      x: tank.radius,
      y: tank.domeTop,
      z: 0,
    });

    // En pantalla el globo queda arriba y a la izquierda del cuerpo.
    const anchor = viewPoint(
      balloonAnchor('tank', 'front', scene, config),
      'front',
      scene,
      'portrait',
    );
    const corner = viewPoint(
      { x: -tank.radius, y: tank.domeTop, z: 0 },
      'front',
      scene,
      'portrait',
    );
    const [balloon] = layoutBalloons([{ part: 'tank', anchor, label: '1' }]);
    expect(balloon.center.x).toBeLessThan(corner.x);
    expect(balloon.center.y).toBeLessThan(corner.y);
  });
});

describe('buildDxf · línea base', () => {
  it.each(['standard', 'template-new', 'horizontal-poly'])(
    'exporta el preset %s de forma estable',
    (id) => {
      const config: BlueprintConfig = buildPreset(PRESETS.find((preset) => preset.id === id)!);
      const scene = buildScene(config);
      expect(buildDxf(config, scene)).toMatchSnapshot();
    },
  );
});
