import { describe, expect, it } from 'vitest';
import { buildPreset, PRESETS } from '../model/presets';
import { circleTouchesRect, effectiveLabels, layoutBalloons, orderedParts } from './partLabels';
import type { BlueprintConfig } from '../types/blueprint.types';

const standard = () => buildPreset(PRESETS.find((preset) => preset.id === 'standard')!);

describe('identificación de piezas', () => {
  it('numera las piezas visibles en el orden estable del plano', () => {
    const labels = effectiveLabels(standard());
    expect(labels.tank).toBe('1');
    expect(labels.upperNozzle).toBe('2');
    expect(labels.actuator).toBe('3');
    expect(labels.unistrut).toBe('7');
    expect(labels.metadata).toBeUndefined();
  });

  it('omite las piezas ocultas al numerar automáticamente', () => {
    const config: BlueprintConfig = {
      ...standard(),
      visibility: { ...standard().visibility, upperNozzle: false },
    };
    const labels = effectiveLabels(config);
    expect(labels.tank).toBe('1');
    expect(labels.upperNozzle).toBeUndefined();
    expect(labels.actuator).toBe('2');
  });

  it('respeta la etiqueta escrita por el usuario', () => {
    const config: BlueprintConfig = { ...standard(), labels: { tank: 'T-01', actuator: 'A-9' } };
    const labels = effectiveLabels(config);
    expect(labels.tank).toBe('T-01');
    expect(labels.actuator).toBe('A-9');
    expect(labels.upperNozzle).toBe('2');
  });

  it('omite por completo los globos ocultos por el usuario', () => {
    const config: BlueprintConfig = {
      ...standard(),
      hiddenLabels: { upperNozzle: true },
    };
    const labels = effectiveLabels(config);
    expect(labels.upperNozzle).toBeUndefined();
    expect(labels.actuator).toBe('2');
    expect(labels.unistrut).toBe('6');
  });

  it('coloca las copias después de su pieza base', () => {
    const config: BlueprintConfig = {
      ...standard(),
      extraParts: ['tank#2'],
      visibility: { ...standard().visibility, 'tank#2': true },
    };
    expect(orderedParts(config).slice(0, 3)).toEqual(['tank', 'tank#2', 'upperNozzle']);
    const labels = effectiveLabels(config);
    expect(labels.tank).toBe('1');
    expect(labels['tank#2']).toBe('2');
    expect(labels.upperNozzle).toBe('3');
  });

  it('separa los globos que comparten anclaje', () => {
    const balloons = layoutBalloons([
      { part: 'tank', anchor: { x: 100, y: 100 }, label: '1' },
      { part: 'upperNozzle', anchor: { x: 100, y: 100 }, label: '2' },
      { part: 'actuator', anchor: { x: 100, y: 100 }, label: '3' },
    ]);
    expect(balloons).toHaveLength(3);
    for (let i = 0; i < balloons.length; i += 1) {
      for (let j = i + 1; j < balloons.length; j += 1) {
        const a = balloons[i];
        const b = balloons[j];
        expect(Math.hypot(a.center.x - b.center.x, a.center.y - b.center.y)).toBeGreaterThanOrEqual(
          a.radius + b.radius,
        );
      }
    }
  });

  it('respeta el globo colocado y el tamaño elegidos por el usuario', () => {
    const balloons = layoutBalloons([
      { part: 'tank', anchor: { x: 0, y: 0 }, label: '1', center: { x: 200, y: -100 }, scale: 2 },
      { part: 'upperNozzle', anchor: { x: 0, y: 0 }, label: '2' },
    ]);
    const tank = balloons.find((balloon) => balloon.part === 'tank')!;
    const nozzle = balloons.find((balloon) => balloon.part === 'upperNozzle')!;
    expect(tank.center).toEqual({ x: 200, y: -100 });
    expect(tank.radius).toBeCloseTo(18, 5);
    expect(
      Math.hypot(tank.center.x - nozzle.center.x, tank.center.y - nozzle.center.y),
    ).toBeGreaterThanOrEqual(tank.radius + nozzle.radius);
  });

  it('saca los globos automáticos del cuerpo del tanque', () => {
    const body = { x: -150, y: -50, w: 300, h: 100 };
    const balloons = layoutBalloons(
      [
        { part: 'upperNozzle', anchor: { x: 0, y: 0 }, label: '2' },
        { part: 'lowerPipe', anchor: { x: 20, y: 10 }, label: '3' },
      ],
      { keepOut: body },
    );

    expect(balloons).toHaveLength(2);
    for (const balloon of balloons) {
      expect(circleTouchesRect(balloon.center, balloon.radius, body)).toBe(false);
    }
    expect(circleTouchesRect(balloons[0].center, balloons[0].radius, body)).toBe(false);
    expect(circleTouchesRect(balloons[1].center, balloons[1].radius, body)).toBe(false);
  });
});
