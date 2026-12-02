import { type ReactNode } from 'react';
import { Copy, Eye, EyeOff, Link2, RotateCcw, Unlink2 } from 'lucide-react';
import { partLabel } from '../../model/paramSchema';
import { useBlueprintStore } from '../../store/useBlueprintStore';
import { round } from '../../utils/geometry';
import { nextRotation } from '../../utils/placementRotation';
import type { ViewKind } from '../../types/blueprint.types';

const VIEW_LABELS: Record<ViewKind, string> = {
  front: 'Frontal',
  side: 'Lateral',
  top: 'Superior',
};

/**
 * Barra flotante de transformación: el giro y el reinicio quedan a la mano sin
 * abrir el inspector. No guarda estado propio; lee y escribe el `placement` de
 * la vista activa, igual que los tiradores del lienzo.
 */
export function TransformQuickBar() {
  const part = useBlueprintStore((state) => state.selectedPart);
  const activeView = useBlueprintStore((state) => state.activeView);
  const editorMode = useBlueprintStore((state) => state.editorMode);
  const placement = useBlueprintStore((state) =>
    state.selectedPart ? state.placements[state.activeView]?.[state.selectedPart] : undefined,
  );
  const visible = useBlueprintStore((state) =>
    state.selectedPart ? state.visibility[state.selectedPart] : true,
  );
  const setPlacement = useBlueprintStore((state) => state.setPlacement);
  const resetPlacement = useBlueprintStore((state) => state.resetPlacement);
  const duplicatePart = useBlueprintStore((state) => state.duplicatePart);
  const toggleVisibility = useBlueprintStore((state) => state.toggleVisibility);
  const linkViews = useBlueprintStore((state) => state.linkViews);
  const toggleLinkViews = useBlueprintStore((state) => state.toggleLinkViews);

  if (!part || part === 'metadata' || editorMode !== 'free') return null;

  const angle = placement?.rotation ?? 0;
  const rotate = (delta: number) =>
    setPlacement(activeView, part, { rotation: nextRotation(angle, delta) });

  return (
    <div className="pointer-events-auto absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-xl border border-slate-700/70 bg-slate-950/90 p-1.5 shadow-xl backdrop-blur">
      <span
        className="hidden max-w-[110px] truncate pl-1.5 pr-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 md:block"
        title={partLabel(part)}
      >
        {partLabel(part)}
      </span>

      <div className="flex items-center gap-0.5 rounded-lg bg-slate-900/70 p-0.5">
        <BarButton title="Girar 90° a la izquierda" onClick={() => rotate(-90)}>−90°</BarButton>
        <BarButton title="Girar 15° a la izquierda" onClick={() => rotate(-15)}>−15°</BarButton>
        <span
          className="min-w-14 px-1 text-center font-mono text-xs font-semibold text-sky-300"
          title={`Rotación en la vista ${VIEW_LABELS[activeView]}`}
        >
          {round(angle, 1)}°
        </span>
        <BarButton title="Girar 15° a la derecha" onClick={() => rotate(15)}>+15°</BarButton>
        <BarButton title="Girar 90° a la derecha" onClick={() => rotate(90)}>+90°</BarButton>
      </div>

      <div className="mx-0.5 h-5 w-px bg-slate-700/80" />

      <BarButton title="Poner la rotación en 0°" onClick={() => setPlacement(activeView, part, { rotation: 0 })}>
        0°
      </BarButton>
      <BarButton
        title="Volver al anclaje calculado (posición, giro y escala)"
        onClick={() => resetPlacement(activeView, part)}
      >
        <RotateCcw size={13} />
      </BarButton>
      <BarButton title={`Duplicar ${partLabel(part)}`} onClick={() => duplicatePart(part)}>
        <Copy size={13} />
      </BarButton>
      <BarButton
        title={visible ? `Ocultar ${partLabel(part)}` : `Mostrar ${partLabel(part)}`}
        onClick={() => toggleVisibility(part)}
      >
        {visible ? <Eye size={13} /> : <EyeOff size={13} />}
      </BarButton>

      <div className="mx-0.5 h-5 w-px bg-slate-700/80" />

      <BarButton
        title={
          linkViews
            ? 'Vistas ligadas: mover la pieza actualiza su posición en las otras vistas'
            : 'Vistas separadas: cada vista conserva su propia posición'
        }
        onClick={toggleLinkViews}
        active={linkViews}
        pressed={linkViews}
      >
        {linkViews ? <Link2 size={13} /> : <Unlink2 size={13} />}
      </BarButton>
    </div>
  );
}

function BarButton({
  title,
  onClick,
  children,
  active = false,
  pressed,
}: {
  title: string;
  onClick: () => void;
  children: ReactNode;
  active?: boolean;
  pressed?: boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={pressed}
      onClick={onClick}
      className={`grid h-7 min-w-7 place-items-center rounded-md px-1.5 text-[10px] font-semibold transition-colors hover:bg-slate-700/70 hover:text-white ${
        active ? 'bg-sky-500/20 text-sky-300' : 'text-slate-300'
      }`}
    >
      {children}
    </button>
  );
}
