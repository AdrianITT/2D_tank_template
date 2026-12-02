import type { BlueprintConfig, Pt, ViewKind } from '../types/blueprint.types';
import type { Scene } from './geometry';

export type TemplateDimensionId = 'Bint' | 'Dext' | 'Ti' | 'tt' | 'h' | 'L';

export interface TemplateDimension {
  id: TemplateDimensionId;
  view: ViewKind;
  a: Pt;
  b: Pt;
  label: string;
  offset: number;
  /** La pared es demasiado fina para una cota lineal legible: se anota con líder. */
  kind: 'linear' | 'leader';
  leader?: { dx: number; dy: number; shoulder: number };
}

/**
 * Cotas de la plantilla técnica en milímetros canónicos. La línea y el rótulo
 * salen de la misma fuente: no se permite que midan magnitudes distintas.
 *
 * - `Bint`/`Ti`: diámetro interior entre caras internas.
 * - `Dext`: diámetro exterior.
 * - `tt`: espesor de pared; se usa un líder porque a 1:4 mide ~1 px.
 * - `h`: profundidad de tapa o espesor de placa plana.
 * - `L`: longitud total, sólo para el tanque acostado.
 */
export function buildTemplateDimensions(
  config: BlueprintConfig,
  scene: Scene,
): TemplateDimension[] {
  const { tank } = scene;
  const radius = tank.radius;
  const wall = Math.min(config.tank.wallThickness, radius * 0.4);
  const innerRadius = Math.max(1, radius - wall);
  const innerDiameter = Math.max(0, config.tank.diameter - wall * 2);
  const outerDiameter = config.tank.diameter;
  const midBody = (tank.bodyBottom + tank.bodyTop) / 2;
  const horizontal = tank.orientation === 'horizontal';
  const headDepth = Math.max(0, tank.domeTop - tank.bodyTop);
  const dimensions: TemplateDimension[] = [];

  if (horizontal) {
    // Longitud total en planta.
    dimensions.push({
      id: 'L',
      view: 'top',
      a: { x: 0, y: 0, z: 0 },
      b: { x: 0, y: tank.axisLength, z: 0 },
      label: `L = ${tank.axisLength.toFixed(2)} mm`,
      offset: -48,
      kind: 'linear',
    });

    // Diámetro exterior en la sección transversal.
    dimensions.push({
      id: 'Dext',
      view: 'side',
      a: { x: -radius, y: tank.axisCenter, z: 0 },
      b: { x: radius, y: tank.axisCenter, z: 0 },
      label: `Dext = ${outerDiameter.toFixed(2)} mm`,
      offset: 48,
      kind: 'linear',
    });

    // Diámetro interior en la sección frontal y en la lateral.
    dimensions.push({
      id: 'Bint',
      view: 'front',
      a: { x: -innerRadius, y: tank.axisCenter, z: 0 },
      b: { x: innerRadius, y: tank.axisCenter, z: 0 },
      label: `Bint = ${innerDiameter.toFixed(2)} mm`,
      offset: -48,
      kind: 'linear',
    });
    dimensions.push({
      id: 'Ti',
      view: 'side',
      a: { x: -innerRadius, y: tank.axisCenter, z: 0 },
      b: { x: innerRadius, y: tank.axisCenter, z: 0 },
      label: `Ti = ${innerDiameter.toFixed(2)} mm`,
      offset: -48,
      kind: 'linear',
    });

    // Espesor de pared: líder desde la pared exterior hacia el exterior del dibujo.
    dimensions.push({
      id: 'tt',
      view: 'side',
      a: { x: radius, y: tank.axisCenter, z: 0 },
      b: { x: radius - wall, y: tank.axisCenter, z: 0 },
      label: `tt = ${wall.toFixed(2)} mm`,
      offset: 0,
      kind: 'leader',
      leader: { dx: 42, dy: -10, shoulder: 18 },
    });

    // Profundidad de la tapa (o espesor de placa plana) en el eje.
    if (headDepth >= 2) {
      dimensions.push({
        id: 'h',
        view: 'front',
        a: { x: 0, y: tank.bodyTop, z: 0 },
        b: { x: 0, y: tank.domeTop, z: 0 },
        label: `h = ${headDepth.toFixed(2)} mm`,
        offset: -58,
        kind: 'linear',
      });
    }
  } else {
    dimensions.push({
      id: 'Bint',
      view: 'front',
      a: { x: -innerRadius, y: midBody, z: 0 },
      b: { x: innerRadius, y: midBody, z: 0 },
      label: `Bint = ${innerDiameter.toFixed(2)} mm`,
      offset: -48,
      kind: 'linear',
    });
    dimensions.push({
      id: 'Dext',
      view: 'top',
      a: { x: -radius, y: 0, z: 0 },
      b: { x: radius, y: 0, z: 0 },
      label: `Dext = ${outerDiameter.toFixed(2)} mm`,
      offset: -48,
      kind: 'linear',
    });
    dimensions.push({
      id: 'Ti',
      view: 'side',
      a: { x: -innerRadius, y: midBody, z: 0 },
      b: { x: innerRadius, y: midBody, z: 0 },
      label: `Ti = ${innerDiameter.toFixed(2)} mm`,
      offset: -48,
      kind: 'linear',
    });
    dimensions.push({
      id: 'tt',
      view: 'top',
      a: { x: radius, y: 0, z: 0 },
      b: { x: radius - wall, y: 0, z: 0 },
      label: `tt = ${wall.toFixed(2)} mm`,
      offset: 0,
      kind: 'leader',
      leader: { dx: 38, dy: -16, shoulder: 18 },
    });

    if (headDepth >= 2) {
      dimensions.push({
        id: 'h',
        view: 'front',
        a: { x: -radius, y: tank.bodyTop, z: 0 },
        b: { x: -radius, y: tank.domeTop, z: 0 },
        label: `h = ${headDepth.toFixed(2)} mm`,
        offset: 58,
        kind: 'linear',
      });
    }
  }

  // La etiqueta de la tapa plana es su espesor real; para el resto es la
  // profundidad derivada. En ambos casos la línea mide exactamente `headDepth`.
  return dimensions;
}
