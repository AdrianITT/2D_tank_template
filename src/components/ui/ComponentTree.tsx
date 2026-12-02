import { Trash2 } from 'lucide-react';
import { ComponentPalette } from './ComponentPalette';
import { hasOverride } from '../../model/overrides';
import { basePartOf, isPartInstanceId } from '../../model/partIds';
import { iconForPart } from '../../model/partIcons';
import { partLabel, PART_ORDER } from '../../model/paramSchema';
import { useBlueprintStore } from '../../store/useBlueprintStore';
import { round, type Scene } from '../../utils/geometry';
import { effectiveLabels } from '../../utils/partLabels';
import type { PartId } from '../../types/blueprint.types';

export function ComponentTree({ scene }: { scene: Scene }) {
  const selected = useBlueprintStore((state) => state.selectedPart);
  const visibility = useBlueprintStore((state) => state.visibility);
  const groupMode = useBlueprintStore((state) => state.groupMode);
  const groupSelection = useBlueprintStore((state) => state.groupSelection);
  const groups = useBlueprintStore((state) => state.groups);
  const extraParts = useBlueprintStore((state) => state.extraParts);
  const overrides = useBlueprintStore((state) => state.overrides);
  const labels = useBlueprintStore((state) => state.labels);
  const hiddenLabels = useBlueprintStore((state) => state.hiddenLabels);
  const selectPart = useBlueprintStore((state) => state.selectPart);
  const toggleVisibility = useBlueprintStore((state) => state.toggleVisibility);
  const deletePart = useBlueprintStore((state) => state.deletePart);

  // La pieza base va seguida de sus copias, en el mismo orden de la paleta.
  const entries: PartId[] = PART_ORDER.flatMap((base) =>
    base === 'metadata'
      ? [base]
      : [base, ...extraParts.filter((id) => basePartOf(id) === base)],
  );
  const effective = effectiveLabels({ visibility, extraParts, labels, hiddenLabels });

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-slate-700/60 bg-slate-950/80">
      <ComponentPalette />
      <header className="border-b border-slate-700/60 px-4 py-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-sky-400/80">
          Estructura
        </p>
        <h2 className="text-sm font-semibold text-slate-100">Árbol de componentes</h2>
      </header>

      <nav className="flex-1 overflow-y-auto px-2 py-2">
        {entries.map((part) => {
          const Icon = iconForPart(part);
          const isSelected = selected === part || (groupMode && groupSelection.includes(part));
          const isVisible = visibility[part];
          const group = groups.find((item) => item.parts.includes(part));
          return (
            <div
              key={part}
              className={`group mb-0.5 flex items-center gap-1 rounded-lg transition-colors ${
                isSelected ? 'bg-sky-500/15 ring-1 ring-sky-400/40' : 'hover:bg-slate-800/70'
              }`}
            >
              <button
                type="button"
                onClick={() => selectPart(part)}
                className={`flex flex-1 items-center gap-2 px-2 py-2 text-left text-xs ${
                  isSelected ? 'text-sky-200' : isVisible ? 'text-slate-300' : 'text-slate-500'
                }`}
              >
                <Icon size={14} className="shrink-0" />
                <span className="truncate">{partLabel(part)}</span>
                {part !== 'metadata' && effective[part] && (
                  <span
                    title={`Globo ${effective[part]}`}
                    className="shrink-0 rounded bg-slate-700/70 px-1.5 text-[9px] font-bold text-slate-200"
                  >
                    {effective[part]}
                  </span>
                )}
                {group && (
                  <span title={group.name} className="rounded bg-sky-500/10 px-1 text-[9px] font-bold text-sky-300">
                    G
                  </span>
                )}
                {isPartInstanceId(part) && hasOverride({ overrides }, part) && (
                  <span title="Parámetros propios" className="rounded bg-amber-400/15 px-1 text-[9px] font-bold text-amber-300">
                    P
                  </span>
                )}
              </button>
              <button
                type="button"
                title={isVisible ? 'Ocultar' : 'Mostrar'}
                onClick={() => toggleVisibility(part)}
                className={`rounded px-1.5 py-1 text-[10px] font-bold transition-colors ${
                  isVisible ? 'text-sky-400 hover:bg-sky-400/10' : 'text-slate-600 hover:bg-slate-700/50'
                }`}
              >
                {isVisible ? '◉' : '○'}
              </button>
              {part !== 'metadata' && (
                <button
                  type="button"
                  title={`Eliminar ${partLabel(part)}`}
                  onClick={() => deletePart(part)}
                  className="mr-1 rounded px-1.5 py-1 text-slate-500 transition-colors hover:bg-rose-500/10 hover:text-rose-300"
                >
                  <Trash2 size={12} />
                </button>
              )}
            </div>
          );
        })}
      </nav>

      <footer className="border-t border-slate-700/60 px-4 py-3 text-[11px] text-slate-400">
        <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
          Geometría calculada
        </p>
        <div className="flex justify-between"><span>Altura total</span><span className="font-mono text-sky-300">{round(scene.tank.totalHeight, 0)} mm</span></div>
        <div className="flex justify-between"><span>Tapa sup.</span><span className="font-mono text-sky-300">{round(scene.tank.topDomeHeight, 0)} mm</span></div>
        <div className="flex justify-between"><span>Bajada vertical</span><span className="font-mono text-sky-300">{round(scene.loop.topElbow.y - scene.loop.lowerElbow.y, 0)} mm</span></div>
      </footer>
    </aside>
  );
}
