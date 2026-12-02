/**
 * Aritmética del ángulo de una pieza en una vista.
 *
 * El `placement.rotation` se guarda normalizado a (-180, 180] para no acumular
 * vueltas y para que el inspector, el DXF y el SVG lean siempre el mismo valor.
 * Al arrastrar, el ángulo del puntero salta de 180 a -180: se desenvuelve el
 * delta antes de sumarlo para que el giro sea continuo.
 */

export const normalizeRotation = (degrees: number): number => {
  if (!Number.isFinite(degrees)) return 0;
  let angle = degrees % 360;
  if (angle > 180) angle -= 360;
  if (angle <= -180) angle += 360;
  // Un decimal coincide con la precisión del inspector y evita ruido flotante.
  const rounded = Math.round(angle * 10) / 10;
  return rounded === 0 ? 0 : rounded;
};

/** Lleva un delta de ángulo al intervalo (-180, 180] sin perder el sentido. */
export const unwrapAngleDelta = (delta: number): number => {
  if (!Number.isFinite(delta)) return 0;
  const wrapped = ((delta + 180) % 360 + 360) % 360 - 180;
  // El intervalo matemático es [-180, 180); el modelo usa (-180, 180].
  return wrapped === -180 ? 180 : wrapped;
};

/**
 * Ángulo final de un giro. `snapStep` (p. ej. 15°) se usa cuando el usuario
 * mantiene Alt: el resultado cae en múltiplos exactos y sigue normalizado.
 */
export const nextRotation = (current: number, delta: number, snapStep = 0): number => {
  const raw = (Number.isFinite(current) ? current : 0) + unwrapAngleDelta(delta);
  const snapped = snapStep > 0 ? Math.round(raw / snapStep) * snapStep : raw;
  return normalizeRotation(snapped);
};
