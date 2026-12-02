import { px, shapePath, viewPoint, type Pt } from '../../utils/geometry';
import type { BaseViewGeometry } from '../../utils/geometry';
import { SelectableGroup } from './SelectableGroup';
import type { PartProps } from './types';

function BaseDrawing({ geometry, convert }: { geometry: BaseViewGeometry; convert: (p: Pt) => Pt }) {
  return (
    <g>
      {geometry.lines.map((line, i) => {
        const a = convert(line.a);
        const b = convert(line.b);
        return <line key={`l${i}`} className={line.center ? 'bp-center' : 'bp-line'} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
      })}
      {geometry.rects.map((rect, i) => (
        <polygon
          key={`r${i}`}
          className="bp-line"
          points={rect.map((p, j) => {
            const q = convert(p);
            return `${j ? ',' : ''}${q.x},${q.y}`;
          }).join(' ')}
        />
      ))}
      {geometry.circles.map((circle, i) => {
        const c = convert(circle.center);
        return <circle key={`c${i}`} className="bp-line" cx={c.x} cy={c.y} r={px(circle.radius)} />;
      })}
    </g>
  );
}

/**
 * Dibuja el cuerpo y las tapas leyendo SIEMPRE los perfiles derivados en
 * `buildScene`. El apoyo también es geometría derivada: este componente sólo
 * proyecta líneas, rectángulos y círculos, sin decidir forma ni dimensión.
 */
export function TankVessel({ view, scene, config, part = 'tank' }: PartProps) {
  const { tank } = scene;
  const sheet = config.metadata.sheetOrientation;
  const horizontal = tank.orientation === 'horizontal';
  const convert = (point: Parameters<typeof viewPoint>[0]) =>
    viewPoint(point, view, scene, sheet);

  if (view === 'top') {
    const center = convert(tank.topCenter);
    const halfX = px(tank.topHalfX);
    const halfY = px(tank.topHalfY);
    const tapered =
      Math.abs(tank.topRadius - tank.bottomRadius) > 0.5 ||
      Math.abs(tank.sideTopRadius - tank.sideBottomRadius) > 0.5;

    return (
      <SelectableGroup part={part}>
        <path className="bp-fill" d={shapePath(tank.topOutline, 'top', scene, sheet, true)} />
        <path className="bp-thin bp-line" d={shapePath(tank.topOutlineInner, 'top', scene, sheet, true)} />
        {tapered && (
          <path className="bp-hidden bp-line" d={shapePath(tank.topRimOutline, 'top', scene, sheet, true)} />
        )}
        <line className="bp-center" x1={center.x - halfX - 22} y1={center.y} x2={center.x + halfX + 22} y2={center.y} />
        <line className="bp-center" x1={center.x} y1={center.y - halfY - 22} x2={center.x} y2={center.y + halfY + 22} />
        <BaseDrawing geometry={tank.base.top} convert={convert} />
      </SelectableGroup>
    );
  }

  const front = view === 'front';
  const body = front ? tank.frontBody : tank.sideBody;
  const inner = front ? tank.frontBodyInner : tank.sideBodyInner;
  const topCurve = front ? tank.topHead : tank.topHeadSide;
  const bottomCurve = front ? tank.bottomHead : tank.bottomHeadSide;
  const openTop = config.variants.tank?.topHead === 'open';
  const openBottom = config.variants.tank?.bottomHead === 'open';
  const flatTop = config.variants.tank?.topHead === 'flat';
  const flatBottom = config.variants.tank?.bottomHead === 'flat';

  const floorPoint = horizontal
    ? { x: tank.radialOffset, y: tank.axisCenter }
    : { x: 0, y: 0 };
  const yFloor = convert(floorPoint).y;
  const cx = convert({ x: 0, y: tank.axisCenter }).x;

  return (
    <SelectableGroup part={part}>
      <path className="bp-fill" d={shapePath(body, view, scene, sheet, true)} />
      {flatTop ? (
        <path className="bp-fill bp-line" d={shapePath(topCurve, view, scene, sheet, true)} />
      ) : (
        <path className={openTop ? 'bp-hidden' : 'bp-line'} d={shapePath(topCurve, view, scene, sheet)} />
      )}
      {flatBottom ? (
        <path className="bp-fill bp-line" d={shapePath(bottomCurve, view, scene, sheet, true)} />
      ) : (
        <path className={openBottom ? 'bp-hidden' : 'bp-line'} d={shapePath(bottomCurve, view, scene, sheet)} />
      )}
      <path className="bp-thin bp-line" d={shapePath(inner, view, scene, sheet, true)} />
      <line
        className="bp-center"
        x1={front && horizontal ? cx - px(tank.axisLength / 2 + 90) : cx}
        y1={front && horizontal
          ? convert({ x: 0, y: tank.axisCenter }).y
          : convert(horizontal
              ? { x: -(tank.radius + 90), y: tank.axisCenter }
              : { x: 0, y: tank.domeTop + 90 }).y}
        x2={front && horizontal ? cx + px(tank.axisLength / 2 + 90) : cx}
        y2={front && horizontal
          ? convert({ x: 0, y: tank.axisCenter }).y
          : yFloor + 22}
      />
      <BaseDrawing geometry={view === 'front' ? tank.base.front : tank.base.side} convert={convert} />
    </SelectableGroup>
  );
}
