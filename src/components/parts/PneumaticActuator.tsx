import { px, rotatedRect, viewPoint } from '../../utils/geometry';
import { SelectableGroup } from './SelectableGroup';
import type { PartProps } from './types';

export function PneumaticActuator({ view, scene, config, part = 'actuator' }: PartProps) {
  const { actuator, nozzle } = scene;
  const orientation = config.metadata.sheetOrientation;
  const manual = config.variants.actuator?.drive === 'manual';

  if (view === 'top') {
    const center = viewPoint(actuator.topCenter, 'top', scene, orientation);
    const radius = px(actuator.radius);
    return (
      <SelectableGroup part={part}>
        <circle className="bp-fill" cx={center.x} cy={center.y} r={radius} />
        {manual ? (
          <>
            <circle className="bp-line" cx={center.x} cy={center.y} r={radius * 1.15} />
            <line className="bp-line bp-thin" x1={center.x - radius} y1={center.y} x2={center.x + radius} y2={center.y} />
            <line className="bp-line bp-thin" x1={center.x} y1={center.y - radius} x2={center.x} y2={center.y + radius} />
          </>
        ) : (
          <circle className="bp-line bp-thin" cx={center.x} cy={center.y} r={radius * 0.6} />
        )}
      </SelectableGroup>
    );
  }

  const root = viewPoint(nozzle.root, view, scene, orientation);
  const end = viewPoint(nozzle.flangeCenter, view, scene, orientation);
  const angle = (Math.atan2(end.y - root.y, end.x - root.x) * 180) / Math.PI;
  const center = viewPoint(actuator.center, view, scene, orientation);
  const lengthPx = px(actuator.length);
  const widthPx = px(actuator.radius * 2);
  const rodEnd = {
    x: center.x + Math.cos((angle * Math.PI) / 180) * lengthPx * 0.82,
    y: center.y + Math.sin((angle * Math.PI) / 180) * lengthPx * 0.82,
  };

  return (
    <SelectableGroup part={part}>
      {manual ? (
        <>
          <line className="bp-line" x1={center.x} y1={center.y} x2={rodEnd.x} y2={rodEnd.y} />
          <circle className="bp-fill" cx={rodEnd.x} cy={rodEnd.y} r={widthPx * 0.62} />
          <circle className="bp-line" cx={rodEnd.x} cy={rodEnd.y} r={widthPx * 0.44} />
          <line className="bp-line bp-thin" x1={rodEnd.x - widthPx * 0.62} y1={rodEnd.y} x2={rodEnd.x + widthPx * 0.62} y2={rodEnd.y} />
          <line className="bp-line bp-thin" x1={rodEnd.x} y1={rodEnd.y - widthPx * 0.62} x2={rodEnd.x} y2={rodEnd.y + widthPx * 0.62} />
        </>
      ) : (
        <>
          <path className="bp-fill" d={rotatedRect(center, lengthPx, widthPx, angle)} />
          <line className="bp-line bp-thin" x1={center.x} y1={center.y} x2={rodEnd.x} y2={rodEnd.y} />
          <circle className="bp-line bp-thin" cx={rodEnd.x} cy={rodEnd.y} r="3.5" />
          <path className="bp-line bp-thin" d={rotatedRect(center, lengthPx * 0.14, widthPx, angle)} />
        </>
      )}
    </SelectableGroup>
  );
}
