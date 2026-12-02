import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from '../model/defaults';
import { applyOverrides } from '../model/overrides';
import { buildScene } from './geometry';
import { buildLiftingLug } from './liftingLug';
import type { LiftingLugShape } from '../types/blueprint.types';

const SHAPES: LiftingLugShape[] = [
  'triangular',
  'circular',
  'square',
  'crescent',
  'openRing',
  'elliptical',
  'polygonal',
];

const lugConfig = DEFAULT_CONFIG.liftingLug;

describe('buildLiftingLug', () => {
  it.each(SHAPES)('genera el contorno %s con puntos finitos', (shape) => {
    const lug = buildLiftingLug(lugConfig, { horizontal: false, shellRadius: 325, shape });
    expect(lug.outline.length).toBeGreaterThan(2);
    expect(lug.frontFace).toHaveLength(lug.outline.length);
    expect(lug.backFace).toHaveLength(lug.outline.length);
    const points = [...lug.outline, ...lug.frontFace, ...lug.backFace, ...lug.hole];
    expect(points.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y) && Number.isFinite(point.z))).toBe(true);
    if (shape === 'openRing') expect(lug.hole).toHaveLength(0);
    else expect(lug.hole.length).toBeGreaterThan(8);
  });

  it('ancla el ojo sobre el casco y separa las caras por el espesor', () => {
    const lug = buildLiftingLug(lugConfig, { horizontal: false, shellRadius: 325 });
    expect(lug.eyeCenter.x).toBeCloseTo(325 + lugConfig.size * 0.62, 6);
    expect(lug.eyeCenter.y).toBe(lugConfig.elevationFromBase);
    expect(lug.eyeCenter.z).toBeCloseTo(0, 6);
    expect((lug.frontFace[0].z ?? 0) - (lug.outline[0].z ?? 0)).toBeCloseTo(lugConfig.plateThickness / 2, 6);
    expect((lug.backFace[0].z ?? 0) - (lug.outline[0].z ?? 0)).toBeCloseTo(-lugConfig.plateThickness / 2, 6);
  });

  it('gira la oreja 180° al otro costado del tanque', () => {
    const lug = buildLiftingLug({ ...lugConfig, angleDeg: 180 }, { horizontal: false, shellRadius: 325 });
    expect(lug.eyeCenter.x).toBeLessThan(0);
    expect(lug.eyeCenter.x).toBeCloseTo(-(325 + lugConfig.size * 0.62), 6);
    expect(lug.eyeCenter.z).toBeCloseTo(0, 6);
  });

  it('usa la cara tangencial para cambiar el plano de la placa', () => {
    const radial = buildLiftingLug(lugConfig, { horizontal: false, shellRadius: 325 });
    const tangential = buildLiftingLug(
      { ...lugConfig, face: 'tangential' },
      { horizontal: false, shellRadius: 325 },
    );
    expect(Math.abs(radial.normal.x)).toBeLessThan(1e-6);
    expect(Math.abs(tangential.normal.x)).toBeCloseTo(1, 6);
  });
});

describe('buildScene · orejas de izaje', () => {
  it('deriva la oreja base desde la configuración global', () => {
    const scene = buildScene(DEFAULT_CONFIG);
    expect(scene.lug.shape).toBe('triangular');
    expect(scene.lug.eyeCenter.x).toBeGreaterThan(scene.tank.radius);
    expect(scene.lug.eyeCenter.y).toBe(DEFAULT_CONFIG.liftingLug.elevationFromBase);
  });

  it('respeta el ángulo propio de una copia', () => {
    const copy = applyOverrides(DEFAULT_CONFIG, 'liftingLug#2');
    const scene = buildScene(copy);
    expect(scene.lug.eyeCenter.x).toBeLessThan(0);
    expect(scene.lug.eyeCenter.x).toBeCloseTo(-(scene.tank.radius + DEFAULT_CONFIG.liftingLug.size * 0.62), 6);
  });
});
