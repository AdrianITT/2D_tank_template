import { describe, expect, it } from 'vitest';
import { bodyOutline, headCurve, headHeight, type ShapeParams } from './shapes';
import type { HeadStyle } from '../types/blueprint.types';

const params: ShapeParams = {
  domeRatio: 0.28,
  ellipsoidRatio: 0.5,
  coneRatio: 0.6,
  cornerRatio: 0.12,
  polygonSides: 6,
  flatHeadThickness: 161.56,
};

const heads: HeadStyle[] = [
  'flat',
  'torispherical',
  'semiRound',
  'ellipsoidal',
  'parabolic',
  'conical',
  'open',
];

describe('headHeight', () => {
  it('deriva cada estilo desde el semiancho y los ratios', () => {
    expect(headHeight('flat', 300, params)).toBe(161.56);
    expect(headHeight('open', 300, params)).toBe(0);
    expect(headHeight('semiRound', 300, params)).toBe(300);
    expect(headHeight('ellipsoidal', 300, params)).toBe(150);
    expect(headHeight('conical', 300, params)).toBe(180);
    expect(headHeight('torispherical', 300, params)).toBeCloseTo(84, 5);
    expect(headHeight('parabolic', 300, params)).toBeCloseTo(84, 5);
  });
});

describe('headCurve', () => {
  it.each(heads)('genera puntos finitos para %s', (style) => {
    const points = headCurve(style, 300, 100, 1, params);
    expect(points.length).toBeGreaterThanOrEqual(2);
    expect(points.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y))).toBe(true);
    expect(points[0].x).toBeCloseTo(-300, 5);
    expect(points[0].y).toBeCloseTo(100, 5);
    expect(points.at(-1)?.x).toBeCloseTo(300, 5);
    expect(points.at(-1)?.y).toBeCloseTo(100, 5);
  });

  it('cierra la tapa plana con una placa de espesor real', () => {
    const points = headCurve('flat', 300, 100, 1, params);
    expect(points).toEqual([
      { x: -300, y: 100 },
      { x: -300, y: 261.56 },
      { x: 300, y: 261.56 },
      { x: 300, y: 100 },
    ]);
  });
});

describe('bodyOutline', () => {
  it('respeta el número de lados del cuerpo poligonal', () => {
    expect(bodyOutline('polygonal', 300, 200, { ...params, polygonSides: 3 })).toHaveLength(3);
    expect(bodyOutline('polygonal', 300, 200, { ...params, polygonSides: 12 })).toHaveLength(12);
  });

  it('genera un contorno cerrado y finito para cada sección', () => {
    for (const style of ['cylindrical', 'prismatic', 'elliptical', 'conical', 'polygonal'] as const) {
      const points = bodyOutline(style, 300, 200, params);
      expect(points.length).toBeGreaterThanOrEqual(3);
      expect(points.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y))).toBe(true);
    }
  });
});
