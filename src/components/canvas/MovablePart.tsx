import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { useBlueprintStore } from '../../store/useBlueprintStore';
import { nextRotation } from '../../utils/placementRotation';
import type { PartId, ViewKind, ViewPlacement } from '../../types/blueprint.types';
import {
  placementTransform,
  px,
  round,
  SCALE_FACTOR,
  sheetPointFromClient,
  type Pt,
} from '../../utils/geometry';

type GestureMode = 'move' | 'scale' | 'rotate';

interface Gesture {
  svg: SVGSVGElement;
  mode: GestureMode;
  start: Pt;
  anchor: Pt;
  dx: number;
  dy: number;
  scale: number;
  rotation: number;
  radius: number;
  angle: number;
  /** Alt allows moving one member without dragging its group. */
  bypassGroup: boolean;
}

interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface MovablePartProps {
  part: PartId;
  view: ViewKind;
  anchorPx: Pt;
  placement?: ViewPlacement;
  /** Cambia cuando cambia la geometría: fuerza una nueva medición de la caja. */
  measureKey: string;
  children: ReactNode;
}

/** Tamaños en píxeles de pantalla: se dividen por la escala del SVG. */
const HANDLE_PX = 12;
const HIT_PX = 18;
const PAD_PX = 6;
const STEM_PX = 24;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const distance = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
const angleOf = (origin: Pt, point: Pt) =>
  (Math.atan2(point.y - origin.y, point.x - origin.x) * 180) / Math.PI;

/**
 * Caja visible de una pieza después de aplicar rotación y escala alrededor de
 * su anclaje. Los tiradores y el HUD viven fuera del `<g>` transformado para
 * que no giren con la pieza y sigan siendo legibles.
 */
function placementBounds(bounds: Bounds, anchorPx: Pt, placement?: ViewPlacement): Bounds {
  const rotation = ((placement?.rotation ?? 0) * Math.PI) / 180;
  const scale = placement?.scale ?? 1;
  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);
  const originX = anchorPx.x + px(placement?.dx ?? 0);
  const originY = anchorPx.y - px(placement?.dy ?? 0);
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const [x, y] of [
    [bounds.x, bounds.y],
    [bounds.x + bounds.width, bounds.y],
    [bounds.x + bounds.width, bounds.y + bounds.height],
    [bounds.x, bounds.y + bounds.height],
  ]) {
    const rx = (x - anchorPx.x) * scale;
    const ry = (y - anchorPx.y) * scale;
    const pxX = originX + rx * cos - ry * sin;
    const pxY = originY + rx * sin + ry * cos;
    minX = Math.min(minX, pxX);
    minY = Math.min(minY, pxY);
    maxX = Math.max(maxX, pxX);
    maxY = Math.max(maxY, pxY);
  }

  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

/**
 * Envoltorio común de manipulación directa: arrastrar para mover, esquinas para
 * escalar, tirador superior o Shift + arrastre para rotar. El gesto se mide en
 * milímetros y se escribe como un único `placement` para ESTA vista.
 *
 * Los tiradores aparecen al pasar el mouse, sin seleccionar antes desde el
 * inspector, y conservan su tamaño en pantalla con cualquier zoom.
 */
export function MovablePart({ part, view, anchorPx, placement, measureKey, children }: MovablePartProps) {
  const contentRef = useRef<SVGGElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const [bounds, setBounds] = useState<Bounds | null>(null);
  const [activeMode, setActiveMode] = useState<GestureMode | null>(null);
  const [hovered, setHovered] = useState(false);
  const [screenScale, setScreenScale] = useState(1);
  const isPrimary = useBlueprintStore((state) => state.selectedPart === part);
  const groupMode = useBlueprintStore((state) => state.groupMode);
  const selected = useBlueprintStore((state) =>
    state.selectedPart === part || (state.groupMode && state.groupSelection.includes(part)),
  );
  const activeView = useBlueprintStore((state) => state.activeView);
  // En modo grupo sólo la pieza activa ataja el teclado: si todos los miembros
  // lo hicieran, el mismo desplazamiento se aplicaría dos veces.
  const interactive = selected && activeView === view && (!groupMode || isPrimary);
  const handlesVisible = (selected && activeView === view) || hovered;

  const selectPart = useBlueprintStore((state) => state.selectPart);
  const setActiveView = useBlueprintStore((state) => state.setActiveView);
  const setPlacement = useBlueprintStore((state) => state.setPlacement);
  const beginGesture = useBlueprintStore((state) => state.beginGesture);
  const endGesture = useBlueprintStore((state) => state.endGesture);

  // La caja se mide sobre el contenido, sin contar el rectángulo de agarre.
  useLayoutEffect(() => {
    const box = contentRef.current?.getBBox();
    if (!box || box.width <= 0 || box.height <= 0) return;
    setBounds((prev) =>
      prev &&
      Math.abs(prev.x - box.x) < 0.5 &&
      Math.abs(prev.y - box.y) < 0.5 &&
      Math.abs(prev.width - box.width) < 0.5 &&
      Math.abs(prev.height - box.height) < 0.5
        ? prev
        : { x: box.x, y: box.y, width: box.width, height: box.height },
    );
  }, [measureKey]);

  const measureScreenScale = useCallback((svg?: SVGSVGElement | null) => {
    const node = svg ?? contentRef.current?.ownerSVGElement;
    const scale = node?.getScreenCTM()?.a ?? 0;
    if (!Number.isFinite(scale) || scale <= 0.05) return;
    setScreenScale((previous) => (Math.abs(previous - scale) / scale > 0.01 ? scale : previous));
  }, []);

  // La escala efectiva cambia con el zoom del visor, no con un re-render. Se
  // remide al aparecer los tiradores y cuando el visor cambia su transform.
  useEffect(() => {
    if (!selected && !hovered) return;
    let frame: number | undefined;
    const schedule = () => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        frame = undefined;
        measureScreenScale();
      });
    };
    const svg = contentRef.current?.ownerSVGElement;
    const transformed = svg?.closest('.react-transform-component');
    const observer = transformed ? new MutationObserver(schedule) : null;
    if (transformed && observer) {
      observer.observe(transformed, { attributes: true, attributeFilter: ['style'] });
    }
    window.addEventListener('wheel', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    schedule();
    return () => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('wheel', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [selected, hovered, measureScreenScale]);

  // Remide al seleccionar desde el árbol, sin esperar a que el mouse entre.
  useLayoutEffect(() => {
    if (selected || hovered) measureScreenScale();
  }, [selected, hovered, measureScreenScale]);

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const active = gesture.current;
      if (!active) return;
      const point = sheetPointFromClient(active.svg, event.clientX, event.clientY);
      if (!point) return;

      if (active.mode === 'move') {
        const dx = (point.x - active.start.x) / SCALE_FACTOR;
        const dy = -(point.y - active.start.y) / SCALE_FACTOR;
        setPlacement(view, part, {
          dx: round(active.dx + dx, 1),
          dy: round(active.dy + dy, 1),
        }, !active.bypassGroup);
      } else if (active.mode === 'scale') {
        const factor = distance(point, active.anchor) / Math.max(1, active.radius);
        setPlacement(view, part, {
          scale: round(clamp(active.scale * factor, 0.4, 2.5), 2),
        });
      } else {
        const delta = angleOf(active.anchor, point) - active.angle;
        // Alt durante el giro ajusta a pasos de 15°; el delta se desenvuelve
        // para que cruzar ±180° no invierta el sentido de la rotación.
        setPlacement(view, part, {
          rotation: nextRotation(active.rotation, delta, event.altKey ? 15 : 0),
        });
      }
    };

    const onUp = () => {
      if (!gesture.current) return;
      gesture.current = null;
      setActiveMode(null);
      endGesture();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [view, part, setPlacement, endGesture]);

  // Ajuste fino con flechas: 5 mm, o 20 mm con Shift.
  useEffect(() => {
    if (!interactive) return;
    const onKey = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      const step = event.shiftKey ? 20 : 5;
      const nudge: Record<string, Pt> = {
        ArrowLeft: { x: -step, y: 0 },
        ArrowRight: { x: step, y: 0 },
        ArrowUp: { x: 0, y: step },
        ArrowDown: { x: 0, y: -step },
      };
      const delta = nudge[event.key];
      if (!delta) return;
      event.preventDefault();
      const current = useBlueprintStore.getState().placements[view]?.[part] ?? {};
      setPlacement(view, part, {
        dx: round((current.dx ?? 0) + delta.x, 1),
        dy: round((current.dy ?? 0) + delta.y, 1),
      }, !event.altKey);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [interactive, view, part, setPlacement]);

  const startGesture = (event: ReactPointerEvent<SVGElement>, mode: GestureMode) => {
    if (event.button !== 0) return;
    const svg = event.currentTarget.ownerSVGElement;
    const start = svg ? sheetPointFromClient(svg, event.clientX, event.clientY) : null;
    if (!svg || !start) return;
    event.stopPropagation();
    event.preventDefault();

    selectPart(part);
    setActiveView(view);
    setHovered(true);
    measureScreenScale(svg);
    gesture.current = {
      svg,
      mode,
      start,
      anchor: anchorPx,
      dx: placement?.dx ?? 0,
      dy: placement?.dy ?? 0,
      scale: placement?.scale ?? 1,
      rotation: placement?.rotation ?? 0,
      radius: distance(start, anchorPx),
      angle: angleOf(anchorPx, start),
      bypassGroup: event.altKey,
    };
    beginGesture();
    setActiveMode(mode);
  };

  const overlayBounds = bounds ? placementBounds(bounds, anchorPx, placement) : null;
  const effectiveScreenScale = screenScale > 0.05 ? screenScale : 1;
  const handle = HANDLE_PX / effectiveScreenScale;
  const hit = HIT_PX / effectiveScreenScale;
  const pad = PAD_PX / effectiveScreenScale;
  const stem = STEM_PX / effectiveScreenScale;
  const handleRadius = handle / 2;
  const rotation = placement?.rotation ?? 0;
  const scaleValue = placement?.scale ?? 1;

  const corners: Pt[] = overlayBounds
    ? [
        { x: overlayBounds.x - pad, y: overlayBounds.y - pad },
        { x: overlayBounds.x + overlayBounds.width + pad, y: overlayBounds.y - pad },
        { x: overlayBounds.x + overlayBounds.width + pad, y: overlayBounds.y + overlayBounds.height + pad },
        { x: overlayBounds.x - pad, y: overlayBounds.y + overlayBounds.height + pad },
      ]
    : [];

  const hudLabel =
    activeMode === 'rotate'
      ? `Rotación ${round(rotation, 1)}°`
      : activeMode === 'scale'
        ? `Escala ×${round(scaleValue, 2)}`
        : activeMode === 'move'
          ? `X ${round(placement?.dx ?? 0, 1)} · Y ${round(placement?.dy ?? 0, 1)} mm`
          : '';
  const hudFont = 11 / effectiveScreenScale;
  const hudHeight = 20 / effectiveScreenScale;
  const hudWidth = Math.max(76, hudLabel.length * 6.3 + 18) / effectiveScreenScale;
  const top = overlayBounds ? overlayBounds.y - pad : 0;
  const rotateCy = top - stem - handleRadius;
  const hudCy = rotateCy - handleRadius - 5 / effectiveScreenScale - hudHeight / 2;

  return (
    <g
      data-transform-part={part}
      className={`bp-part${selected ? ' is-selected' : ''}${activeMode ? ' is-dragging' : ''}${activeMode === 'rotate' ? ' is-rotating' : ''}`}
      onPointerDown={(event) => startGesture(event, event.shiftKey ? 'rotate' : 'move')}
      onPointerEnter={(event) => {
        setHovered(true);
        measureScreenScale(event.currentTarget.ownerSVGElement);
      }}
      onPointerLeave={() => {
        if (!gesture.current) setHovered(false);
      }}
    >
      <g transform={placementTransform(anchorPx, placement)}>
        {bounds && (
          <rect
            x={bounds.x - 8}
            y={bounds.y - 8}
            width={bounds.width + 16}
            height={bounds.height + 16}
            fill="transparent"
            pointerEvents="all"
          />
        )}
        <g ref={contentRef}>{children}</g>
      </g>

      {handlesVisible && overlayBounds && (
        <g>
          <rect
            className="bp-selection"
            x={overlayBounds.x - pad - 2 / effectiveScreenScale}
            y={overlayBounds.y - pad - 2 / effectiveScreenScale}
            width={overlayBounds.width + pad * 2 + 4 / effectiveScreenScale}
            height={overlayBounds.height + pad * 2 + 4 / effectiveScreenScale}
            rx={3 / effectiveScreenScale}
            pointerEvents="none"
            vectorEffect="non-scaling-stroke"
            style={{ strokeDasharray: `${6 / effectiveScreenScale} ${4 / effectiveScreenScale}` }}
          />
          {corners.map((corner, index) => (
            <g key={index}>
              <rect
                className="bp-handle-hit bp-handle-scale"
                x={corner.x - hit / 2}
                y={corner.y - hit / 2}
                width={hit}
                height={hit}
                rx={2 / effectiveScreenScale}
                fill="transparent"
                onPointerDown={(event) => startGesture(event, 'scale')}
              />
              <rect
                className="bp-handle bp-handle-scale"
                x={corner.x - handle / 2}
                y={corner.y - handle / 2}
                width={handle}
                height={handle}
                rx={1.5 / effectiveScreenScale}
                pointerEvents="none"
                vectorEffect="non-scaling-stroke"
              />
            </g>
          ))}
          <line
            className="bp-handle-stem"
            x1={overlayBounds.x + overlayBounds.width / 2}
            y1={top - 2 / effectiveScreenScale}
            x2={overlayBounds.x + overlayBounds.width / 2}
            y2={top - stem}
            pointerEvents="none"
            vectorEffect="non-scaling-stroke"
          />
          <circle
            className="bp-handle-hit bp-handle-rotate"
            cx={overlayBounds.x + overlayBounds.width / 2}
            cy={rotateCy}
            r={hit / 2}
            fill="transparent"
            onPointerDown={(event) => startGesture(event, 'rotate')}
          />
          <circle
            className="bp-handle bp-handle-rotate"
            cx={overlayBounds.x + overlayBounds.width / 2}
            cy={rotateCy}
            r={handleRadius}
            pointerEvents="none"
            vectorEffect="non-scaling-stroke"
          />
          {activeMode && hudLabel && (
            <g className="bp-transform-hud" pointerEvents="none">
              <rect
                className="bp-transform-hud-box"
                x={overlayBounds.x + overlayBounds.width / 2 - hudWidth / 2}
                y={hudCy - hudHeight / 2}
                width={hudWidth}
                height={hudHeight}
                rx={6 / effectiveScreenScale}
                vectorEffect="non-scaling-stroke"
              />
              <text
                className="bp-transform-hud-text"
                x={overlayBounds.x + overlayBounds.width / 2}
                y={hudCy}
                style={{ fontSize: hudFont }}
              >
                {hudLabel}
              </text>
            </g>
          )}
        </g>
      )}
    </g>
  );
}
