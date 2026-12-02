import { describe, expect, it } from 'vitest';
import { nextRotation, normalizeRotation, unwrapAngleDelta } from './placementRotation';

describe('normalizeRotation', () => {
  it('mantiene el rango (-180, 180]', () => {
    expect(normalizeRotation(0)).toBe(0);
    expect(normalizeRotation(180)).toBe(180);
    expect(normalizeRotation(-180)).toBe(180);
    expect(normalizeRotation(190)).toBe(-170);
    expect(normalizeRotation(-190)).toBe(170);
    expect(normalizeRotation(360)).toBe(0);
    expect(normalizeRotation(-360)).toBe(0);
  });

  it('redondea a un decimal y descarta valores no finitos', () => {
    expect(normalizeRotation(12.345)).toBe(12.3);
    expect(normalizeRotation(-12.36)).toBe(-12.4);
    expect(normalizeRotation(Number.NaN)).toBe(0);
    expect(normalizeRotation(Number.POSITIVE_INFINITY)).toBe(0);
  });
});

describe('unwrapAngleDelta', () => {
  it('conserva deltas pequeños y cruza el límite de 180 sin saltos', () => {
    expect(unwrapAngleDelta(0)).toBe(0);
    expect(unwrapAngleDelta(12)).toBe(12);
    expect(unwrapAngleDelta(-12)).toBe(-12);
    expect(unwrapAngleDelta(359)).toBe(-1);
    expect(unwrapAngleDelta(-359)).toBe(1);
    expect(unwrapAngleDelta(180)).toBe(180);
    expect(unwrapAngleDelta(-180)).toBe(180);
  });
});

describe('nextRotation', () => {
  it('suma y normaliza sin acumular vueltas', () => {
    expect(nextRotation(170, 20)).toBe(-170);
    expect(nextRotation(-170, -20)).toBe(170);
    expect(nextRotation(5, 355)).toBe(0);
  });

  it('ajusta a pasos cuando se pide snap', () => {
    expect(nextRotation(0, 17, 15)).toBe(15);
    expect(nextRotation(0, 23, 15)).toBe(30);
    expect(nextRotation(0, -23, 15)).toBe(-30);
    expect(nextRotation(175, 20, 15)).toBe(-165);
  });

  it('tolera un valor actual inválido', () => {
    expect(nextRotation(Number.NaN, 10)).toBe(10);
  });
});
