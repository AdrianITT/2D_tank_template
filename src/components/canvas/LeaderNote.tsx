import type { Pt } from '../../utils/geometry';

interface LeaderNoteProps {
  a: Pt;
  text: string;
  dx: number;
  dy: number;
  shoulder: number;
  dimensionId?: string;
}

/**
 * Nota con línea de líder. Se usa para magnitudes que a la escala de la hoja
 * miden menos de 2 px (por ejemplo, el espesor de pared a 1:4) y no admiten
 * una cota lineal legible.
 */
export function LeaderNote({ a, text, dx, dy, shoulder, dimensionId }: LeaderNoteProps) {
  const direction = dx >= 0 ? 1 : -1;
  const elbow = { x: a.x + dx, y: a.y + dy };
  const end = { x: elbow.x + shoulder * direction, y: elbow.y };
  const textPos = { x: end.x + 4 * direction, y: end.y - 4 };

  return (
    <g
      className="bp-part"
      data-dimension="true"
      data-dimension-id={dimensionId}
      data-dimension-kind="leader"
      onClick={(event) => event.stopPropagation()}
    >
      <line className="bp-dim" x1={a.x} y1={a.y} x2={elbow.x} y2={elbow.y} />
      <line className="bp-dim" x1={elbow.x} y1={elbow.y} x2={end.x} y2={end.y} />
      <text
        className="bp-dim-text"
        x={textPos.x}
        y={textPos.y}
        textAnchor={direction > 0 ? 'start' : 'end'}
      >
        {text}
      </text>
    </g>
  );
}
