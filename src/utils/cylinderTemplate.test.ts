import { describe, expect, it } from 'vitest';
import { buildPreset, PRESETS } from '../model/presets';
import { buildScene } from './geometry';
import { buildCylinderTemplate, coneHeightForAngle, coneRatioForAngle, coneAngleDegFromRatio, bodyTaperAngleDeg, bodyTaperRatioFromAngle, arcLength } from './cylinderTemplate';
import { DEFAULT_CONFIG } from '../model/defaults';

const templatePreset = () => buildPreset(PRESETS.find((preset) => preset.id === 'template-new')!);

describe('cilindro paramétrico · ángulos y desarrollos', () => {
  it('convierte el ángulo de tapa cónica en relación de altura', () => {
    expect(coneRatioForAngle(90)).toBeCloseTo(1, 6);
    expect(coneRatioForAngle(120)).toBeCloseTo(0.57735, 6);
    expect(coneHeightForAngle(327.445, 90)).toBeCloseTo(327.445, 6);
    expect(coneAngleDegFromRatio(1)).toBeCloseTo(90, 6);
  });

  it('convierte la conicidad del cuerpo a ángulos en grados y revierte', () => {
    const config = templatePreset();
    const scene = buildScene(config);
    const angle = bodyTaperAngleDeg(config.tank.cylinderHeight, scene.tank.radius, config.tank.taperRatio);
    expect(Number.isFinite(angle)).toBe(true);
    const ratio = bodyTaperRatioFromAngle(angle, scene.tank.radius);
    expect(ratio).toBeGreaterThan(0);
    expect(ratio).toBeLessThanOrEqual(1);
  });

  it('calcula el desarrollo del cilindro por sector con ángulos en grados', () => {
    const diameter = DEFAULT_CONFIG.tank.diameter;
    expect(arcLength(diameter, 360)).toBeCloseTo(Math.PI * diameter, 6);
    expect(arcLength(diameter, 90)).toBeCloseTo((Math.PI * diameter) / 4, 6);
  });

  it('deriva las métricas profesionales del preset plantilla nueva', () => {
    const config = templatePreset();
    const scene = buildScene(config);
    const metrics = buildCylinderTemplate(scene, config.tank, 360);

    expect(metrics.outerDiameter).toBeCloseTo(config.tank.diameter, 6);
    expect(metrics.innerDiameter).toBeCloseTo(config.tank.diameter - config.tank.wallThickness, 6);
    expect(metrics.topHeadHeight).toBeGreaterThan(0);
    expect(metrics.bottomHeadHeight).toBeGreaterThan(0);
    expect(metrics.totalHeight).toBeGreaterThan(0);
    expect(metrics.sectorAngleDeg).toBe(360);
    expect(metrics.sectorLength).toBeCloseTo(Math.PI * config.tank.diameter, 6);
    expect(metrics.neutralDevelopedLength).toBeCloseTo(Math.PI * (config.tank.diameter - config.tank.wallThickness), 6);
  });
});
