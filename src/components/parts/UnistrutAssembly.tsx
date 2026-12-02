import { px, viewPoint } from '../../utils/geometry';
import { SelectableGroup } from './SelectableGroup';
import type { PartProps } from './types';

function railHoles(x: number, top: number, bottom: number) {
  const holes = [];
  for (let y = bottom + 18; y < top - 10; y += 34) {
    holes.push(<circle key={y} className="bp-line bp-thin" cx={x} cy={y} r="2.4" />);
  }
  return holes;
}

export function UnistrutRails({ view, scene, config, part = 'unistrut' }: PartProps) {
  const orientation = config.metadata.sheetOrientation;

  if (view === 'top') {
    const [a, b] = scene.structure.railTop;
    const left = viewPoint(a, 'top', scene, orientation);
    const right = viewPoint(b, 'top', scene, orientation);
    return (
      <SelectableGroup part={part}>
        <rect className="bp-line bp-thin" x={left.x - 5} y={left.y - 7} width="10" height="14" />
        <rect className="bp-line bp-thin" x={right.x - 5} y={right.y - 7} width="10" height="14" />
      </SelectableGroup>
    );
  }

  const rails = view === 'front' ? scene.structure.railFront : [scene.structure.railFront[0]];

  return (
    <SelectableGroup part={part}>
      {rails.map((rail, i) => {
        const topPoint = viewPoint(rail.top, view, scene, orientation);
        const bottomPoint = viewPoint(rail.bottom, view, scene, orientation);
        const center = topPoint.x;
        const top = topPoint.y;
        const bottom = bottomPoint.y;
        const half = px(26);
        return (
          <g key={i}>
            <line className="bp-line" x1={center - half} y1={top} x2={center - half} y2={bottom} />
            <line className="bp-line" x1={center + half} y1={top} x2={center + half} y2={bottom} />
            <line className="bp-line bp-thin" x1={center - half} y1={top} x2={center + half} y2={top} />
            <line className="bp-line bp-thin" x1={center - half} y1={bottom} x2={center + half} y2={bottom} />
            {railHoles(center, top, bottom)}
          </g>
        );
      })}
    </SelectableGroup>
  );
}
