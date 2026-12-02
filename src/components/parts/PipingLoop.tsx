import type { PartId } from '../../types/blueprint.types';
import { px, viewPoint, type Pt } from '../../utils/geometry';
import { SelectableGroup } from './SelectableGroup';
import type { PartProps } from './types';

type HorizontalPipeProps = PartProps & { part?: PartId };

/**
 * La tubería inferior se divide en tres piezas seleccionables: tramo alto,
 * bajada vertical y tramo bajo. Todos los puntos siguen viniendo de
 * `scene.loop`: aquí no se guarda geometría.
 */

type Segment = { a: Pt; b: Pt };

function segmentFor(view: PartProps['view'], top: Segment, side: Segment): Segment {
  return view === 'top' ? top : side;
}

function drawStraightPipe(
  a: { x: number; y: number },
  b: { x: number; y: number },
  r: number,
  key: string,
) {
  return (
    <g key={key}>
      <line className="bp-line" x1={a.x} y1={a.y - r} x2={b.x} y2={b.y - r} />
      <line className="bp-line" x1={a.x} y1={a.y + r} x2={b.x} y2={b.y + r} />
      <line className="bp-center" x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
    </g>
  );
}

export function UpperPipe({ view, scene, config, part = 'upperPipe' }: HorizontalPipeProps) {
  const { loop } = scene;
  const orientation = config.metadata.sheetOrientation;
  const { a, b } = segmentFor(
    view,
    { a: loop.topOutlet, b: loop.topDrop },
    { a: loop.outlet, b: loop.topElbow },
  );
  const pa = viewPoint(a, view, scene, orientation);
  const pb = viewPoint(b, view, scene, orientation);
  const r = px(loop.pipeRadius);

  return (
    <SelectableGroup part={part}>
      {drawStraightPipe(pa, pb, r, 'upper')}
      <circle className="bp-fill bp-thin" cx={pa.x} cy={pa.y} r={r * 1.3} />
    </SelectableGroup>
  );
}

export function VerticalPipe({ view, scene, config, part = 'verticalPipe' }: PartProps) {
  const { loop } = scene;
  const orientation = config.metadata.sheetOrientation;
  const r = px(loop.pipeRadius);

  if (view === 'top') {
    const drop = viewPoint(loop.topDrop, 'top', scene, orientation);
    return (
      <SelectableGroup part={part}>
        <circle className="bp-fill bp-thin" cx={drop.x} cy={drop.y} r={r * 1.3} />
        <line className="bp-center" x1={drop.x - r * 2} y1={drop.y} x2={drop.x + r * 2} y2={drop.y} />
      </SelectableGroup>
    );
  }

  const topElbow = viewPoint(loop.topElbow, view, scene, orientation);
  const lowerElbow = viewPoint(loop.lowerElbow, view, scene, orientation);
  const outlet = viewPoint(loop.outlet, view, scene, orientation);
  const down = Math.sign(lowerElbow.y - topElbow.y) || 1;
  const outward = Math.sign(outlet.x - topElbow.x) || 1;

  return (
    <SelectableGroup part={part}>
      <path
        className="bp-line"
        d={`M ${topElbow.x + outward * r} ${topElbow.y - r} Q ${topElbow.x} ${topElbow.y - r} ${topElbow.x + outward * r * 0.4} ${topElbow.y - r + down * r * 0.6}`}
      />
      <line className="bp-line" x1={topElbow.x - r} y1={topElbow.y} x2={lowerElbow.x - r} y2={lowerElbow.y} />
      <line className="bp-line" x1={topElbow.x + r} y1={topElbow.y} x2={lowerElbow.x + r} y2={lowerElbow.y} />
      <line className="bp-center" x1={topElbow.x} y1={topElbow.y - 14} x2={lowerElbow.x} y2={lowerElbow.y} />
    </SelectableGroup>
  );
}

export function LowerPipe({ view, scene, config, part = 'lowerPipe' }: HorizontalPipeProps) {
  const { loop } = scene;
  const orientation = config.metadata.sheetOrientation;
  const { a, b } = segmentFor(
    view,
    { a: loop.topDrop, b: loop.lowerTap },
    { a: loop.lowerElbow, b: loop.lowerTap },
  );
  const pa = viewPoint(a, view, scene, orientation);
  const pb = viewPoint(b, view, scene, orientation);
  const r = px(loop.pipeRadius);

  return (
    <SelectableGroup part={part}>
      {drawStraightPipe(pa, pb, r, 'lower')}
      <circle className="bp-fill bp-thin" cx={pb.x} cy={pb.y} r={r * 1.3} />
      <text className="bp-view-sub" x={(pa.x + pb.x) / 2} y={pb.y - r - 8}>
        Ø{config.lowerLoop.pipeDiameter}
      </text>
    </SelectableGroup>
  );
}

