import type { BodyStyle, HeadStyle, Pt } from '../types/blueprint.types';

/**
 * Única fábrica de perfiles del tanque. Ninguna forma guarda su altura:
 * se deriva del radio y de las relaciones del modelo.
 */
export interface ShapeParams {
  domeRatio: number;
  ellipsoidRatio: number;
  coneRatio: number;
  cornerRatio: number;
  polygonSides: number;
  /** Grosor real de las tapas planas; se mide en mm, no en px. */
  flatHeadThickness: number;
}

export const HEAD_OPTIONS: { value: HeadStyle; label: string }[] = [
  { value: 'flat', label: 'Plana' },
  { value: 'torispherical', label: 'Toriesférica' },
  { value: 'semiRound', label: 'Semiesférica' },
  { value: 'ellipsoidal', label: 'Elipsoidal 2:1' },
  { value: 'parabolic', label: 'Parabólica' },
  { value: 'conical', label: 'Cónica' },
  { value: 'open', label: 'Abierta (sin tapa)' },
];

export const BODY_OPTIONS: { value: BodyStyle; label: string }[] = [
  { value: 'cylindrical', label: 'Cilíndrica' },
  { value: 'prismatic', label: 'Prismática' },
  { value: 'elliptical', label: 'Elíptica' },
  { value: 'conical', label: 'Cónica (taper)' },
  { value: 'polygonal', label: 'Poligonal' },
];

export function headHeight(style: HeadStyle, halfWidth: number, params: ShapeParams): number {
  switch (style) {
    case 'flat':
      return params.flatHeadThickness;
    case 'open':
      return 0;
    case 'semiRound':
      return halfWidth;
    case 'ellipsoidal':
      return halfWidth * params.ellipsoidRatio;
    case 'conical':
      return halfWidth * params.coneRatio;
    case 'parabolic':
    case 'torispherical':
    default:
      return halfWidth * params.domeRatio;
  }
}

const sampleBisegment = (start: Pt, c1: Pt, mid: Pt, c2: Pt, end: Pt, segments: number): Pt[] => {
  const quadratic = (a: Pt, b: Pt, c: Pt, t: number): Pt => {
    const u = 1 - t;
    return {
      x: u * u * a.x + 2 * u * t * b.x + t * t * c.x,
      y: u * u * a.y + 2 * u * t * b.y + t * t * c.y,
    };
  };
  const first: Pt[] = [];
  const second: Pt[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    first.push(quadratic(start, c1, mid, t));
    second.push(quadratic(mid, c2, end, t));
  }
  return [...first, ...second.slice(1)];
};

/** Curva de tapa de izquierda a derecha, en milímetros (Y hacia arriba). */
export function headCurve(
  style: HeadStyle,
  halfWidth: number,
  baseY: number,
  sign: 1 | -1,
  params: ShapeParams,
  segments = 16,
  height = headHeight(style, halfWidth, params),
): Pt[] {
  const w = halfWidth;
  const h = height * sign;
  const left = { x: -w, y: baseY };
  const right = { x: w, y: baseY };

  if (style === 'open') return [left, right];
  if (style === 'flat') {
    // Perfil de una placa: cara inferior, cantos y cara superior. Al cerrarse
    // en el ensamblado, la cara inferior coincide con el borde de la sección
    // recta que ya deriva `buildScene`.
    const outer = baseY + h;
    return [
      left,
      { x: -w, y: outer },
      { x: w, y: outer },
      right,
    ];
  }
  if (style === 'conical') return [left, { x: 0, y: baseY + h }, right];

  if (style === 'torispherical') {
    return sampleBisegment(
      left,
      { x: -w, y: baseY + h * 0.78 },
      { x: 0, y: baseY + h },
      { x: w, y: baseY + h * 0.78 },
      right,
      segments,
    );
  }

  if (style === 'semiRound' || style === 'ellipsoidal') {
    return Array.from({ length: segments + 1 }, (_, i) => {
      const angle = Math.PI - (i / segments) * Math.PI;
      return { x: w * Math.cos(angle), y: baseY + h * Math.sin(angle) };
    });
  }

  // Parabólica.
  return Array.from({ length: segments * 2 + 1 }, (_, i) => {
    const x = -w + (i / (segments * 2)) * w * 2;
    return { x, y: baseY + h * (1 - (x / w) ** 2) };
  });
}

/** Siluetas frontal/lateral: polígono cerrado de la sección recta. */
export function bodySilhouette(
  bottomHalf: number,
  topHalf: number,
  yBottom: number,
  yTop: number,
): Pt[] {
  return [
    { x: -bottomHalf, y: yBottom },
    { x: -topHalf, y: yTop },
    { x: topHalf, y: yTop },
    { x: bottomHalf, y: yBottom },
  ];
}

function ellipsePoints(halfX: number, halfY: number, segments: number): Pt[] {
  return Array.from({ length: segments }, (_, i) => {
    const angle = (i / segments) * Math.PI * 2;
    return { x: halfX * Math.cos(angle), y: halfY * Math.sin(angle) };
  });
}

function roundedRectPoints(halfX: number, halfY: number, radius: number): Pt[] {
  const r = Math.max(0, Math.min(radius, halfX * 0.9, halfY * 0.9));
  const corners = [
    { cx: halfX - r, cy: halfY - r, from: 0 },
    { cx: -halfX + r, cy: halfY - r, from: Math.PI / 2 },
    { cx: -halfX + r, cy: -halfY + r, from: Math.PI },
    { cx: halfX - r, cy: -halfY + r, from: (3 * Math.PI) / 2 },
  ];
  return corners.flatMap(({ cx, cy, from }) =>
    Array.from({ length: 5 }, (_, i) => {
      const angle = from + (i / 4) * (Math.PI / 2);
      return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
    }),
  );
}

/** Sección transversal en planta (contorno exterior). */
export function bodyOutline(
  style: BodyStyle,
  halfX: number,
  halfY: number,
  params: ShapeParams,
  segments = 32,
): Pt[] {
  switch (style) {
    case 'prismatic':
      return roundedRectPoints(halfX, halfY, Math.min(halfX, halfY) * params.cornerRatio);
    case 'elliptical':
      return ellipsePoints(halfX, halfY, segments);
    case 'polygonal':
      return Array.from({ length: Math.max(3, Math.round(params.polygonSides)) }, (_, i) => {
        const angle = (i / Math.max(3, Math.round(params.polygonSides))) * Math.PI * 2;
        return { x: halfX * Math.cos(angle), y: halfY * Math.sin(angle) };
      });
    case 'conical':
    case 'cylindrical':
    default:
      return ellipsePoints(halfX, halfY, segments);
  }
}

export function scaleOutline(points: Pt[], factor: number): Pt[] {
  return points.map((point) => ({ x: point.x * factor, y: point.y * factor }));
}
