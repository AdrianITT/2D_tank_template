import { describe, expect, it } from 'vitest';
import { syncViewDelta } from './viewSync';

const near = (value: number, expected: number) => expect(value).toBeCloseTo(expected, 10);

describe('syncViewDelta · tanque parado', () => {
  it('frontal: +x a la derecha y +y arriba', () => {
    const result = syncViewDelta('front', 'upright', { dx: 10, dy: 4 });
    near(result.front.dx, 10);
    near(result.front.dy, 4);
    // La lateral dibuja -x: el mismo movimiento se ve al otro lado.
    near(result.side.dx, -10);
    near(result.side.dy, 4);
    // La planta comparte x y no ve el movimiento axial.
    near(result.top.dx, 10);
    near(result.top.dy, 0);
  });

  it('lateral: el desplazamiento horizontal es -x', () => {
    const result = syncViewDelta('side', 'upright', { dx: 10, dy: 4 });
    near(result.front.dx, -10);
    near(result.front.dy, 4);
    near(result.side.dx, 10);
    near(result.side.dy, 4);
    near(result.top.dx, -10);
    near(result.top.dy, 0);
  });

  it('planta: el alto de la hoja es profundidad', () => {
    const result = syncViewDelta('top', 'upright', { dx: 10, dy: 4 });
    near(result.front.dx, 10);
    near(result.front.dy, 0);
    near(result.side.dx, -10);
    near(result.side.dy, 0);
    near(result.top.dx, 10);
    near(result.top.dy, 4);
  });
});

describe('syncViewDelta · tanque acostado', () => {
  it('frontal: horizontal es el eje del tanque', () => {
    const result = syncViewDelta('front', 'horizontal', { dx: 10, dy: 4 });
    near(result.front.dx, 10);
    near(result.front.dy, 4);
    // La lateral no ve el eje axial; el movimiento radial se vuelve vertical.
    near(result.side.dx, 0);
    near(result.side.dy, 4);
    near(result.top.dx, 10);
    near(result.top.dy, 0);
  });

  it('lateral: horizontal es profundidad', () => {
    const result = syncViewDelta('side', 'horizontal', { dx: 10, dy: 4 });
    near(result.front.dx, 0);
    near(result.front.dy, 4);
    near(result.side.dx, 10);
    near(result.side.dy, 4);
    near(result.top.dx, 0);
    near(result.top.dy, -10);
  });

  it('planta: horizontal es el eje y vertical la profundidad', () => {
    const result = syncViewDelta('top', 'horizontal', { dx: 10, dy: 4 });
    near(result.front.dx, 10);
    near(result.front.dy, 0);
    near(result.side.dx, -4);
    near(result.side.dy, 0);
    near(result.top.dx, 10);
    near(result.top.dy, 4);
  });
});

describe('syncViewDelta · propiedades', () => {
  it('la vista de origen conserva exactamente su delta', () => {
    for (const orientation of ['upright', 'horizontal'] as const) {
      for (const view of ['front', 'side', 'top'] as const) {
        const result = syncViewDelta(view, orientation, { dx: 12.3, dy: -7.8 });
        near(result[view].dx, 12.3);
        near(result[view].dy, -7.8);
      }
    }
  });

  it('un delta nulo no mueve ninguna vista', () => {
    for (const orientation of ['upright', 'horizontal'] as const) {
      for (const view of ['front', 'side', 'top'] as const) {
        const result = syncViewDelta(view, orientation, { dx: 0, dy: 0 });
        expect(result).toEqual({
          front: { dx: 0, dy: 0 },
          side: { dx: 0, dy: 0 },
          top: { dx: 0, dy: 0 },
        });
      }
    }
  });

  it('descarta valores no finitos sin romper la geometría', () => {
    const result = syncViewDelta('front', 'upright', { dx: Number.NaN, dy: 5 });
    near(result.front.dx, 0);
    near(result.front.dy, 5);
    near(result.side.dx, 0);
    near(result.side.dy, 5);
    near(result.top.dx, 0);
    near(result.top.dy, 0);
  });
});
