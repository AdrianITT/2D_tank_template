import { px, shapePath, viewPoint, type Pt } from '../../utils/geometry';
import { SelectableGroup } from './SelectableGroup';
import type { PartProps } from './types';

const shift = (point: Pt, direction: Pt, distance: number): Pt => ({
  x: point.x + direction.x * distance,
  y: point.y + direction.y * distance,
  z: (point.z ?? 0) + (direction.z ?? 0) * distance,
});

/**
 * Oreja de izaje: dibuja el contorno de la placa, su espesor y el ojo pasante.
 * Toda la geometría viene de `scene.lug`, calculada en `buildScene`; aquí sólo
 * se proyectan puntos, igual que en el resto de las piezas.
 */
export function LiftingLug({ view, scene, config, part = 'liftingLug' }: PartProps) {
  const lug = scene.lug;
  const sheet = config.metadata.sheetOrientation;
  const convert = (point: Pt) => viewPoint(point, view, scene, sheet);

  const halfThickness = lug.thickness / 2;
  const front = shift(lug.baseCenter, lug.normal, halfThickness);
  const back = shift(lug.baseCenter, lug.normal, -halfThickness);
  const frontPx = convert(front);
  const backPx = convert(back);
  const faceSeparation = Math.hypot(frontPx.x - backPx.x, frontPx.y - backPx.y);
  const showThickness = faceSeparation > 0.5;
  // Si las dos caras coinciden en la proyección, el ojo se ve de frente; si el
  // espesor se abre, la placa está de canto y el ojo pasa a línea oculta.
  const holeVisible = lug.hole.length > 0 && faceSeparation <= Math.max(0.6, px(lug.thickness) * 0.28);

  const baseA = convert(shift(lug.baseLine[0], lug.normal, halfThickness));
  const baseB = convert(shift(lug.baseLine[1], lug.normal, halfThickness));
  const baseC = convert(shift(lug.baseLine[0], lug.normal, -halfThickness));
  const baseD = convert(shift(lug.baseLine[1], lug.normal, -halfThickness));

  return (
    <SelectableGroup part={part}>
      <path className="bp-line" d={shapePath(lug.frontFace, view, scene, sheet, true)} />
      {showThickness && (
        <path className="bp-thin bp-line" d={shapePath(lug.backFace, view, scene, sheet, true)} />
      )}
      {lug.hole.length > 0 && (
        <path
          className={holeVisible ? 'bp-line' : 'bp-hidden'}
          d={shapePath(lug.hole, view, scene, sheet, true)}
        />
      )}
      {/* Línea de soldadura y canto de la placa sobre el casco. */}
      <line className="bp-thin bp-line" x1={baseA.x} y1={baseA.y} x2={baseB.x} y2={baseB.y} />
      {showThickness && (
        <>
          <line className="bp-thin bp-line" x1={baseC.x} y1={baseC.y} x2={baseD.x} y2={baseD.y} />
          <line className="bp-thin bp-line" x1={baseA.x} y1={baseA.y} x2={baseC.x} y2={baseC.y} />
          <line className="bp-thin bp-line" x1={baseB.x} y1={baseB.y} x2={baseD.x} y2={baseD.y} />
        </>
      )}
    </SelectableGroup>
  );
}
