import type { DragEvent } from 'react';
import { GripVertical, Plus } from 'lucide-react';
import { isInstanceable } from '../../model/partIds';
import { iconForPart } from '../../model/partIcons';
import { partLabel, PART_ORDER } from '../../model/paramSchema';
import { useBlueprintStore } from '../../store/useBlueprintStore';
import type { BasePartId } from '../../types/blueprint.types';

export const DND_MIME = 'application/x-blueprint-part';
/** Los tramos horizontales se sueltan como copia nueva en vez de mover la pieza base. */
export const DND_COPY_MIME = 'application/x-blueprint-copy-part';

/** Paleta de piezas: arrastrar y soltar sobre una de las tres vistas. */
export function ComponentPalette() {
  const addPartInstance = useBlueprintStore((state) => state.addPartInstance);
  const activeView = useBlueprintStore((state) => state.activeView);

  const handleDragStart = (event: DragEvent<HTMLDivElement>, part: BasePartId) => {
    event.dataTransfer.setData(DND_MIME, part);
    event.dataTransfer.setData('text/plain', part);
    if (isInstanceable(part)) event.dataTransfer.setData(DND_COPY_MIME, part);
    event.dataTransfer.effectAllowed = 'copy';
  };

  return (
    <section className="border-b border-slate-700/60 px-3 py-3">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-sky-400/80">
          Paleta
        </p>
        <GripVertical size={13} className="text-slate-600" />
      </div>
      <p className="mb-2 text-[10px] leading-snug text-slate-500">
        Arrastra una pieza y suéltala sobre frontal, lateral o superior. Si ya existe, se crea una
        copia; <span className="font-semibold text-sky-300">+</span> añade otra en la vista activa.
      </p>
      <div className="grid grid-cols-3 gap-1.5">
        {PART_ORDER.filter((part) => part !== 'metadata').map((part) => {
          const Icon = iconForPart(part);
          const canCopy = isInstanceable(part);
          return (
            <div
              key={part}
              draggable
              onDragStart={(event) => handleDragStart(event, part)}
              title={canCopy ? `Arrastrar para añadir otra copia de ${partLabel(part)}` : `Arrastrar ${partLabel(part)}`}
              className="relative flex cursor-grab flex-col items-center gap-1 rounded-lg border border-slate-700/70 bg-slate-900/80 px-1 py-2 text-slate-300 transition-colors hover:border-sky-500/60 hover:bg-sky-500/10 hover:text-sky-200 active:cursor-grabbing"
            >
              {canCopy && (
                <button
                  type="button"
                  draggable={false}
                  title={`Añadir copia de ${partLabel(part)} en la vista activa`}
                  onClick={(event) => {
                    event.stopPropagation();
                    addPartInstance(activeView, part);
                  }}
                  className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full border border-sky-400/50 bg-slate-900 text-sky-300 hover:bg-sky-500/20"
                >
                  <Plus size={10} />
                </button>
              )}
              <Icon size={15} />
              <span className="w-full truncate text-center text-[9px] leading-tight">
                {partLabel(part)}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
