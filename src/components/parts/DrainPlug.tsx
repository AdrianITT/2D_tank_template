import { shapePath, viewPoint, type Pt } from '../../utils/geometry';
import { SelectableGroup } from './SelectableGroup';
import type { PartProps } from './types';

/**
 * Tapón de drenaje roscado: cuerpo, cabeza hexagonal y trazos de rosca.
 * La geometría viene de `scene.drainPlug`; aquí sólo se proyecta y se dibuja.
 */
export function DrainPlug({ view, scene, config, part = 'drainPlug' }: PartProps) {
  const plug = scene.drainPlug;
  const sheet = config.metadata.sheetOrientation;
  const convert = (point: Pt) => viewPoint(point, view, scene, sheet);
  const line = (key: string, a: Pt, b: Pt, className = 'bp-line bp-thin') => {
    const pa = convert(a);
    const pb = convert(b);
    return <line key={key} className={className} x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} />;
  };

  const connect = (key: string, from: Pt[], to: Pt[]) =>
    from.map((point, index) => line(`${key}-${index}`, point, to[index]));

  return (
    <SelectableGroup part={part}>
      <path className="bp-line bp-thin" d={shapePath(plug.bossRingBase, view, scene, sheet, true)} />
      <path className="bp-line" d={shapePath(plug.bossRingEnd, view, scene, sheet, true)} />
      <path className="bp-line" d={shapePath(plug.headRingInner, view, scene, sheet, true)} />
      <path className="bp-line" d={shapePath(plug.headRingOuter, view, scene, sheet, true)} />
      {connect('boss', plug.bossRingBase, plug.bossRingEnd)}
      {connect('head', plug.headRingInner, plug.headRingOuter)}
      {plug.threadLines.map(([a, b], index) => line(`thread-${index}`, a, b))}
      {line('centerline', plug.centerLine[0], plug.centerLine[1], 'bp-center')}
    </SelectableGroup>
  );
}
