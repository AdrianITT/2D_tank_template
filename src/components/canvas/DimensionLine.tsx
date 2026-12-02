import { round, SCALE_FACTOR, type Pt } from '../../utils/geometry';

interface DimensionLineProps {
  a: Pt;
  b: Pt;
  /** Si se omite, se calcula desde la distancia real en mm (no se duplica el valor). */
  label?: string;
  /** Desplazamiento en px respecto a la línea medida; signo invierte el lado. */
  offset?: number;
  /** Identificador estable para pruebas y revisión del SVG exportado. */
  dimensionId?: string;
}

/**
 * Cota técnica reutilizable. Los puntos llegan en px SVG, convertidos por
 * `viewPoint()` en geometry.ts: aquí no existe ninguna lógica de escala propia.
 */
export function DimensionLine({ a, b, label, offset = 26, dimensionId }: DimensionLineProps) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy);
  if (length < 2) return null;

  const horizontal = Math.abs(dx) >= Math.abs(dy);
  const sign = offset >= 0 ? 1 : -1;
  const normal: Pt = horizontal ? { x: 0, y: -sign } : { x: -sign, y: 0 };
  const shift = Math.abs(offset);
  const ext = 6;

  const p1: Pt = { x: a.x + normal.x * shift, y: a.y + normal.y * shift };
  const p2: Pt = { x: b.x + normal.x * shift, y: b.y + normal.y * shift };
  const endA: Pt = { x: a.x + normal.x * (shift + ext), y: a.y + normal.y * (shift + ext) };
  const endB: Pt = { x: b.x + normal.x * (shift + ext), y: b.y + normal.y * (shift + ext) };

  const mid: Pt = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
  const textPos: Pt = { x: mid.x + normal.x * 13, y: mid.y + normal.y * 13 };
  const text = label ?? `${round(length / SCALE_FACTOR, 0)} mm`;

  return (
    <g
      className="bp-part"
      data-dimension="true"
      data-dimension-id={dimensionId}
      data-measured-mm={round(length / SCALE_FACTOR, 2)}
      onClick={(event) => event.stopPropagation()}
    >
      <line className="bp-dim" x1={a.x + normal.x * 3} y1={a.y + normal.y * 3} x2={endA.x} y2={endA.y} />
      <line className="bp-dim" x1={b.x + normal.x * 3} y1={b.y + normal.y * 3} x2={endB.x} y2={endB.y} />
      <line
        className="bp-dim"
        x1={p1.x}
        y1={p1.y}
        x2={p2.x}
        y2={p2.y}
        markerStart="url(#bp-arrow)"
        markerEnd="url(#bp-arrow)"
      />
      <text
        className="bp-dim-text"
        x={textPos.x}
        y={textPos.y}
        transform={horizontal ? undefined : `rotate(-90 ${textPos.x} ${textPos.y})`}
      >
        {text}
      </text>
    </g>
  );
}
