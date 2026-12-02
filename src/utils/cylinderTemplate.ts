import type { HeadStyle, TankConfig } from '../types/blueprint.types';
import type { Scene } from './geometry';

/** Ángulos de la plantilla en grados: tapas cónicas, cuerpo cónico y sector. */
export interface CylinderAngles {
  /** Ángulo de apertura de la tapa cónica superior (incl. radio), en grados. */
  topHeadAngleDeg: number;
  /** Ángulo de apertura de la tapa cónica inferior (incl. radio), en grados. */
  bottomHeadAngleDeg: number;
  /** Ángulo de conicidad del cuerpo (incl. radio), en grados. */
  bodyTaperAngleDeg: number;
  /** Sector del desarrollo (0 – 360), en grados. */
  sectorAngleDeg: number;
}

const rad = (degrees: number): number => (degrees * Math.PI) / 180;
const deg = (radians: number): number => (radians * 180) / Math.PI;

/** Altura de una tapa cónica a partir del ángulo de apertura en grados. */
export const coneHeightForAngle = (halfWidth: number, angleDeg: number): number =>
  halfWidth / Math.tan(rad(angleDeg / 2));

/** Relación de altura de tapa cónica respecto al semiancho (h / r). */
export const coneRatioForAngle = (angleDeg: number): number => 1 / Math.tan(rad(angleDeg / 2));

/** Ángulo de apertura de una tapa cónica a partir de la relación h / r. */
export const coneAngleDegFromRatio = (coneRatio: number): number => deg(Math.atan(1 / Math.max(1e-6, coneRatio)) * 2);

/** Ángulo de conicidad del cuerpo (incl. radio) a partir de (h, radio inferior, conicidad). */
export const bodyTaperAngleDeg = (
  cylinderHeight: number,
  bottomRadius: number,
  taperRatio: number,
): number => {
  const topRadius = bottomRadius * taperRatio;
  const slope = (bottomRadius - topRadius) / Math.max(1e-6, cylinderHeight);
  return deg(Math.atan(slope) * 2);
};

/** Relación de conicidad del cuerpo a partir del ángulo (incl. radio) y la geometría. */
export const bodyTaperRatioFromAngle = (
  angleDeg: number,
  bottomRadius: number,
): number => {
  const topRadius = bottomRadius - bottomRadius * Math.tan(rad(angleDeg / 2));
  const ratio = topRadius / bottomRadius;
  return Math.min(1, Math.max(0, ratio));
};

/** Longitud de arco (desarrollo) de un círculo de diámetro `diameter` y ángulo en grados. */
export const arcLength = (diameter: number, angleDeg: number): number => (Math.PI * diameter * angleDeg) / 360;

/** Medida a la línea neutra de una lámina: diámetro interior (exterior − espesor). */
export const neutralDiameter = (outerDiameter: number, wallThickness: number): number =>
  outerDiameter - wallThickness;

export interface CylinderTemplateMetrics {
  /** Diámetro exterior del cilindro (mm). */
  outerDiameter: number;
  /** Diámetro interior del cilindro (exterior − espesor; línea neutra). */
  innerDiameter: number;
  /** Espesor de pared usado en la línea neutra (mm). */
  wallThickness: number;
  /** Altura de la tapa superior (plana, cónica, elipsoidal…; mm). */
  topHeadHeight: number;
  /** Altura de la tapa inferior (mm). */
  bottomHeadHeight: number;
  /** Altura total del cilindro (cilindro + tapas). */
  totalHeight: number;
  /** Sector del desarrollo (grados). */
  sectorAngleDeg: number;
  /** Longitud de arco del desarrollo (mm). */
  sectorLength: number;
  /** Desarrollo con la línea neutra (mm): π · diámetro interior. */
  neutralDevelopedLength: number;
}

/**
 * Métricas del cilindro para plantilla profesional, leidas de la escena ya
 * construida (única fuente de geometría) y del tanque configurado.
 */
export function buildCylinderTemplate(
  scene: Scene,
  tank: TankConfig,
  sectorAngleDeg: number,
): CylinderTemplateMetrics {
  const outerDiameter = scene.tank.radius * 2;
  const innerDiameter = neutralDiameter(outerDiameter, tank.wallThickness);
  return {
    outerDiameter,
    innerDiameter,
    wallThickness: tank.wallThickness,
    topHeadHeight: scene.tank.topDomeHeight,
    bottomHeadHeight: scene.tank.bottomDomeHeight,
    totalHeight: scene.tank.totalHeight,
    sectorAngleDeg,
    sectorLength: arcLength(outerDiameter, sectorAngleDeg),
    neutralDevelopedLength: arcLength(innerDiameter, sectorAngleDeg),
  };
}

/** Ángulos derivados del cilindro actual para rellenar el panel paramétrico. */
export function cylinderAnglesFromScene(
  scene: Scene,
  tank: TankConfig,
  topHead: HeadStyle,
  bottomHead: HeadStyle,
  sectorAngleDeg: number,
): CylinderAngles {
  return {
    topHeadAngleDeg: topHead === 'conical' ? coneAngleDegFromRatio(tank.coneRatio) : 0,
    bottomHeadAngleDeg: bottomHead === 'conical' ? coneAngleDegFromRatio(tank.coneRatio) : 0,
    bodyTaperAngleDeg: bodyTaperAngleDeg(tank.cylinderHeight, scene.tank.radius, tank.taperRatio),
    sectorAngleDeg,
  };
}
