import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from '../model/defaults';
import { applyOverrides } from '../model/overrides';
import { buildScene, partAnchor } from './geometry';
import { buildDrainPlug, drainThreadOption } from './drainPlug';
import type { DrainThreadSize } from '../types/blueprint.types';

const plugConfig = DEFAULT_CONFIG.drainPlug;
const SIZES: DrainThreadSize[] = ['1/2', '3/4', '1', '1-1/4', '1-1/2', '2'];

describe('buildDrainPlug', () => {
  it('apoya el cuerpo sobre el casco y lo extiende hacia fuera', () => {
    const plug = buildDrainPlug(plugConfig, { shellRadius: 325 });
    expect(plug.baseCenter.x).toBeCloseTo(325, 6);
    expect(plug.baseCenter.y).toBe(plugConfig.elevationFromBase);
    expect(plug.baseCenter.z).toBeCloseTo(0, 6);
    expect(plug.headEnd.x).toBeGreaterThan(plug.bossEnd.x);
    expect(plug.bossEnd.x).toBeCloseTo(325 + plugConfig.bossLength, 6);
    expect(plug.threadDiameter).toBeCloseTo(drainThreadOption(plugConfig.threadSize).diameter, 6);
  });

  it.each(SIZES)('genera la rosca %s con puntos finitos', (size) => {
    const plug = buildDrainPlug({ ...plugConfig, threadSize: size }, { shellRadius: 325 });
    const points = [
      plug.baseCenter,
      plug.bossEnd,
      plug.headEnd,
      ...plug.bossRingBase,
      ...plug.bossRingEnd,
      ...plug.headRingInner,
      ...plug.headRingOuter,
      ...plug.centerLine,
      ...plug.threadLines.flat(),
    ];
    expect(points.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y) && Number.isFinite(point.z ?? 0))).toBe(true);
    expect(plug.headAcrossFlats).toBeGreaterThan(plug.threadDiameter);
  });

  it('crece con la medida de rosca y conserva la longitud roscada', () => {
    const small = buildDrainPlug({ ...plugConfig, threadSize: '1/2' }, { shellRadius: 325 });
    const large = buildDrainPlug({ ...plugConfig, threadSize: '2' }, { shellRadius: 325 });
    expect(large.threadDiameter).toBeGreaterThan(small.threadDiameter);
    expect(large.headAcrossFlats).toBeGreaterThan(small.headAcrossFlats);
    expect(large.bossLength).toBe(small.bossLength);
  });

  it('gira el tapón 180° al otro costado del casco', () => {
    const plug = buildDrainPlug({ ...plugConfig, angleDeg: 180 }, { shellRadius: 325 });
    expect(plug.baseCenter.x).toBeCloseTo(-325, 6);
    expect(plug.headEnd.x).toBeLessThan(plug.baseCenter.x);
    expect(plug.baseCenter.z).toBeCloseTo(0, 6);
  });

  it('gira el tapón 90° hacia la profundidad del tanque', () => {
    const plug = buildDrainPlug({ ...plugConfig, angleDeg: 90 }, { shellRadius: 325 });
    expect(plug.baseCenter.x).toBeCloseTo(0, 6);
    expect(plug.baseCenter.z).toBeCloseTo(325, 6);
    expect(plug.headEnd.z ?? 0).toBeGreaterThan(plug.baseCenter.z ?? 0);
  });
});

describe('buildScene · tapón de drenaje', () => {
  it('deriva el tapón base desde la configuración global', () => {
    const scene = buildScene(DEFAULT_CONFIG);
    expect(scene.drainPlug.threadSize).toBe(DEFAULT_CONFIG.drainPlug.threadSize);
    expect(scene.drainPlug.baseCenter.x).toBeCloseTo(scene.tank.radius, 6);
    expect(scene.drainPlug.baseCenter.y).toBe(DEFAULT_CONFIG.drainPlug.elevationFromBase);
    expect(partAnchor('drainPlug', 'front', scene, DEFAULT_CONFIG)).toEqual(scene.drainPlug.anchor);
  });

  it('mantiene el tapón finito en un tanque acostado', () => {
    const scene = buildScene({
      ...DEFAULT_CONFIG,
      tank: { ...DEFAULT_CONFIG.tank, orientation: 'horizontal' },
    });
    const points = [
      scene.drainPlug.baseCenter,
      scene.drainPlug.bossEnd,
      scene.drainPlug.headEnd,
      ...scene.drainPlug.bossRingBase,
      ...scene.drainPlug.headRingOuter,
    ];
    expect(points.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y) && Number.isFinite(point.z ?? 0))).toBe(true);
  });

  it('respeta la rosca propia de una copia sin tocar la base', () => {
    const config = {
      ...DEFAULT_CONFIG,
      extraParts: [...DEFAULT_CONFIG.extraParts, 'drainPlug#2' as const],
      visibility: { ...DEFAULT_CONFIG.visibility, 'drainPlug#2': true },
      overrides: {
        ...DEFAULT_CONFIG.overrides,
        'drainPlug#2': { drainPlug: { threadSize: '2' as const, angleDeg: 180 } },
      },
    };
    const copy = applyOverrides(config, 'drainPlug#2');
    expect(copy.drainPlug.threadSize).toBe('2');
    expect(copy.drainPlug.angleDeg).toBe(180);
    expect(config.drainPlug.threadSize).toBe(DEFAULT_CONFIG.drainPlug.threadSize);
    expect(buildScene(copy).drainPlug.baseCenter.x).toBeLessThan(0);
  });
});
