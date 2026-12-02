import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { useBlueprintStore } from '../../store/useBlueprintStore';
import { round, SCALE_FACTOR, sheetPointFromClient, type Pt } from '../../utils/geometry';
import type { Balloon } from '../../utils/partLabels';
import type { ViewKind } from '../../types/blueprint.types';

interface PartBalloonProps {
  balloon: Balloon;
  view: ViewKind;
}

interface Gesture {
  svg: SVGSVGElement;
  start: Pt;
  dx: number;
  dy: number;
}

/**
 * Globo de identificación: círculo con la etiqueta de la pieza y una línea
 * que apunta a su anclaje. Se dibuja fuera de `MovablePart` para conservar
 * tamaño y legibilidad aunque la pieza se escale o rote. Arrastrarlo guarda
 * una posición propia de ESTA vista; el tamaño se edita en el inspector.
 */
export function PartBalloon({ balloon, view }: PartBalloonProps) {
  const selectPart = useBlueprintStore((state) => state.selectPart);
  const setActiveView = useBlueprintStore((state) => state.setActiveView);
  const setBalloonPlacement = useBlueprintStore((state) => state.setBalloonPlacement);
  const beginGesture = useBlueprintStore((state) => state.beginGesture);
  const endGesture = useBlueprintStore((state) => state.endGesture);
  const selected = useBlueprintStore((state) => state.selectedPart === balloon.part);
  const gesture = useRef<Gesture | null>(null);
  const [dragging, setDragging] = useState(false);
  const { center, radius, anchor, label, part } = balloon;

  useEffect(() => {
    if (!dragging) return;
    const onMove = (event: PointerEvent) => {
      const active = gesture.current;
      if (!active) return;
      const point = sheetPointFromClient(active.svg, event.clientX, event.clientY);
      if (!point) return;
      setBalloonPlacement(view, part, {
        dx: round(active.dx + (point.x - active.start.x) / SCALE_FACTOR, 1),
        dy: round(active.dy - (point.y - active.start.y) / SCALE_FACTOR, 1),
      });
    };
    const onUp = () => {
      gesture.current = null;
      setDragging(false);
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
  }, [dragging, view, part, setBalloonPlacement, endGesture]);

  const startDrag = (event: ReactPointerEvent<SVGGElement>) => {
    if (event.button !== 0) return;
    const svg = event.currentTarget.ownerSVGElement;
    const start = sheetPointFromClient(svg, event.clientX, event.clientY);
    if (!svg || !start) return;
    event.stopPropagation();
    event.preventDefault();
    selectPart(part);
    setActiveView(view);
    beginGesture();
    // Si el globo estaba en posición automática, el arrastre parte de ahí.
    gesture.current = {
      svg,
      start,
      dx: (center.x - anchor.x) / SCALE_FACTOR,
      dy: -(center.y - anchor.y) / SCALE_FACTOR,
    };
    setDragging(true);
  };

  const scale = balloon.scale ?? 1;

  return (
    <g
      className={`bp-balloon${selected ? ' is-selected' : ''}${dragging ? ' is-dragging' : ''}`}
      data-balloon-part={part}
      onPointerDown={startDrag}
    >
      <title>{`${label} · ${part}`}</title>
      <line className="bp-balloon-leader" x1={center.x} y1={center.y} x2={anchor.x} y2={anchor.y} />
      <circle className="bp-balloon-circle" cx={center.x} cy={center.y} r={radius} />
      <text
        className="bp-balloon-text"
        x={center.x}
        y={center.y}
        style={{ fontSize: `${10 * scale}px` }}
      >
        {label}
      </text>
    </g>
  );
}
