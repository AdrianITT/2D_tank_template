import { px, viewPoint, type Pt } from '../../utils/geometry';
import { SelectableGroup } from './SelectableGroup';
import type { PartProps } from './types';

const add = (a: Pt, b: Pt, scale = 1): Pt => ({
  x: a.x + b.x * scale,
  y: a.y + b.y * scale,
});

export function FlangedNozzle({ view, scene, config, part = 'upperNozzle' }: PartProps) {
  const { nozzle } = scene;
  const orientation = config.metadata.sheetOrientation;
  const fr = px(nozzle.flangeRadius);
  const threaded = config.variants.upperNozzle?.connection === 'threaded';

  if (view === 'top') {
    const center = viewPoint(nozzle.topCenter, 'top', scene, orientation);
    return (
      <SelectableGroup part={part}>
        <circle className="bp-fill" cx={center.x} cy={center.y} r={fr} />
        <circle className="bp-thin bp-line" cx={center.x} cy={center.y} r={fr * 0.62} />
        {!threaded && Array.from({ length: config.upperNozzle.boltCount }, (_, i) => {
          const angle = (i / config.upperNozzle.boltCount) * Math.PI * 2;
          return (
            <circle
              key={i}
              className="bp-line bp-thin"
              cx={center.x + Math.cos(angle) * fr * 0.82}
              cy={center.y + Math.sin(angle) * fr * 0.82}
              r="2.2"
            />
          );
        })}
      </SelectableGroup>
    );
  }

  const root = viewPoint(nozzle.root, view, scene, orientation);
  const end = viewPoint(nozzle.flangeCenter, view, scene, orientation);
  const dx = end.x - root.x;
  const dy = end.y - root.y;
  const len = Math.hypot(dx, dy) || 1;
  const along: Pt = { x: dx / len, y: dy / len };
  const normal: Pt = { x: -along.y, y: along.x };
  const pipeR = px(scene.loop.pipeRadius);
  const thickness = px(nozzle.flangeThickness);

  const faceA = add(end, normal, fr);
  const faceB = add(end, normal, -fr);
  const backA = add(faceA, along, thickness);
  const backB = add(faceB, along, thickness);

  return (
    <SelectableGroup part={part}>
      <line className="bp-line" x1={add(root, normal, pipeR).x} y1={add(root, normal, pipeR).y} x2={add(end, normal, pipeR).x} y2={add(end, normal, pipeR).y} />
      <line className="bp-line" x1={add(root, normal, -pipeR).x} y1={add(root, normal, -pipeR).y} x2={add(end, normal, -pipeR).x} y2={add(end, normal, -pipeR).y} />
      <line className="bp-center" x1={root.x} y1={root.y} x2={add(end, along, thickness + 10).x} y2={add(end, along, thickness + 10).y} />

      {threaded ? (
        <>
          <line className="bp-medium bp-line" x1={add(end, normal, pipeR * 1.5).x} y1={add(end, normal, pipeR * 1.5).y} x2={add(end, normal, -pipeR * 1.5).x} y2={add(end, normal, -pipeR * 1.5).y} />
          <line className="bp-line bp-thin" x1={add(backA, normal, -fr * 0.2).x} y1={add(backA, normal, -fr * 0.2).y} x2={add(backB, normal, fr * 0.2).x} y2={add(backB, normal, fr * 0.2).y} />
        </>
      ) : (
        <>
          <line className="bp-medium bp-line" x1={faceA.x} y1={faceA.y} x2={faceB.x} y2={faceB.y} />
          <line className="bp-line bp-thin" x1={backA.x} y1={backA.y} x2={backB.x} y2={backB.y} />
          <line className="bp-line bp-thin" x1={faceA.x} y1={faceA.y} x2={backA.x} y2={backA.y} />
          <line className="bp-line bp-thin" x1={faceB.x} y1={faceB.y} x2={backB.x} y2={backB.y} />
          <line className="bp-hidden" x1={add(end, normal, fr * 1.04).x} y1={add(end, normal, fr * 1.04).y} x2={add(end, normal, -fr * 1.04).x} y2={add(end, normal, -fr * 1.04).y} />
        </>
      )}

      {!threaded && Array.from({ length: config.upperNozzle.boltCount }, (_, i) => {
        const count = config.upperNozzle.boltCount;
        const t = count === 1 ? 0 : -fr * 0.82 + (i / (count - 1)) * fr * 1.64;
        const bolt = add(add(end, normal, t), along, thickness * 0.5);
        return <circle key={i} className="bp-line bp-thin" cx={bolt.x} cy={bolt.y} r="2.2" />;
      })}
    </SelectableGroup>
  );
}
