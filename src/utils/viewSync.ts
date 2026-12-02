import type { TankOrientation, ViewKind } from '../types/blueprint.types';

export interface ViewDelta {
  /** Desplazamiento horizontal en la vista, en mm (+ = derecha). */
  dx: number;
  /** Desplazamiento vertical en la vista, en mm (+ = arriba). */
  dy: number;
}

/**
 * Un movimiento en una vista es la proyección 2D de un movimiento 3D. Al
 * enlazar las vistas se elige el movimiento canónico que produce el delta de
 * origen y se deja intacto el eje que esa vista no puede ver.
 *
 * Las fórmulas son la inversa de `projectToView()`: mover a la derecha en
 * frontal cambia +x, y por eso en lateral —que se dibuja con -x— la pieza se
 * mueve a la izquierda. Ese cambio de signo es el "espejo" correcto, no un
 * error: es la misma posición física vista desde el otro lado.
 */
export function syncViewDelta(
  source: ViewKind,
  orientation: TankOrientation,
  delta: ViewDelta,
): Record<ViewKind, ViewDelta> {
  const dx = Number.isFinite(delta.dx) ? delta.dx : 0;
  const dy = Number.isFinite(delta.dy) ? delta.dy : 0;

  // Desplazamiento canónico (x radial, y axial, z profundidad) en mm.
  let cx = 0;
  let cy = 0;
  let cz = 0;

  if (orientation === 'upright') {
    if (source === 'front') {
      cx = dx;
      cy = dy;
    } else if (source === 'side') {
      // La lateral dibuja -x en horizontal.
      cx = -dx;
      cy = dy;
    } else {
      // La planta dibuja (x, z): el alto de la hoja es profundidad.
      cx = dx;
      cz = dy;
    }
  } else if (source === 'front') {
    // Acostado, frontal dibuja (y - eje, radio - x).
    cy = dx;
    cx = -dy;
  } else if (source === 'side') {
    // Acostado, lateral dibuja (-z, radio - x).
    cz = -dx;
    cx = -dy;
  } else {
    // Acostado, planta dibuja (y - eje, z).
    cy = dx;
    cz = dy;
  }

  if (orientation === 'upright') {
    return {
      front: { dx: clean(cx), dy: clean(cy) },
      side: { dx: clean(-cx), dy: clean(cy) },
      top: { dx: clean(cx), dy: clean(cz) },
    };
  }

  return {
    front: { dx: clean(cy), dy: clean(-cx) },
    side: { dx: clean(-cz), dy: clean(-cx) },
    top: { dx: clean(cy), dy: clean(cz) },
  };
}

/** Evita guardar -0, que no aporta nada y complica las comparaciones. */
const clean = (value: number) => (value === 0 ? 0 : value);
