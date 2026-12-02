import type { ReactNode } from 'react';
import { Copy, Group, RotateCcw, SlidersHorizontal, Trash2, Ungroup } from 'lucide-react';
import { DEFAULT_CONFIG } from '../../model/defaults';
import { applyOverrides, hasOverride } from '../../model/overrides';
import { basePartOf, isInstanceable, isPartInstanceId } from '../../model/partIds';
import {
  BALLOON_FIELDS,
  fieldsForPart,
  partLabel,
  TRANSFORM_FIELDS,
  variantsForPart,
} from '../../model/paramSchema';
import { useShallow } from 'zustand/react/shallow';
import { useBlueprintStore } from '../../store/useBlueprintStore';
import { partAnchor, round, type Scene } from '../../utils/geometry';
import { effectiveLabels } from '../../utils/partLabels';
import { sceneForPart } from '../../utils/partScene';
import type { FieldValue, OverridableSection, ParamSection, ViewKind } from '../../types/blueprint.types';

const VIEW_LABELS: Record<ViewKind, string> = {
  front: 'Frontal',
  side: 'Lateral',
  top: 'Superior',
};

const BALLOON_SCALE = BALLOON_FIELDS.find((field) => field.key === 'scale')!;

export function SidebarInspector({ scene }: { scene: Scene }) {
  const part = useBlueprintStore((state) => state.selectedPart);
  const activeView = useBlueprintStore((state) => state.activeView);
  // Sólo el modelo: ni selección, hover ni capa de foto deben redibujar el inspector.
  const config = useBlueprintStore(
    useShallow((state) => ({
      tank: state.tank,
      upperNozzle: state.upperNozzle,
      lowerLoop: state.lowerLoop,
      structure: state.structure,
      liftingLug: state.liftingLug,
      drainPlug: state.drainPlug,
      metadata: state.metadata,
      visibility: state.visibility,
      variants: state.variants,
      placements: state.placements,
      groups: state.groups,
      extraParts: state.extraParts,
      overrides: state.overrides,
      labels: state.labels,
      hiddenLabels: state.hiddenLabels,
      balloonPlacements: state.balloonPlacements,
    })),
  );
  const groupMode = useBlueprintStore((state) => state.groupMode);
  const groupSelection = useBlueprintStore((state) => state.groupSelection);
  const setField = useBlueprintStore((state) => state.setField);
  const setPartField = useBlueprintStore((state) => state.setPartField);
  const setPartVariant = useBlueprintStore((state) => state.setPartVariant);
  const setPartLabel = useBlueprintStore((state) => state.setPartLabel);
  const setLabelVisible = useBlueprintStore((state) => state.setLabelVisible);
  const setBalloonPlacement = useBlueprintStore((state) => state.setBalloonPlacement);
  const resetBalloonPlacement = useBlueprintStore((state) => state.resetBalloonPlacement);
  const resetPartField = useBlueprintStore((state) => state.resetPartField);
  const resetPartOverrides = useBlueprintStore((state) => state.resetPartOverrides);
  const setPlacement = useBlueprintStore((state) => state.setPlacement);
  const resetPlacement = useBlueprintStore((state) => state.resetPlacement);
  const deletePart = useBlueprintStore((state) => state.deletePart);
  const duplicatePart = useBlueprintStore((state) => state.duplicatePart);
  const setActiveView = useBlueprintStore((state) => state.setActiveView);
  const beginGesture = useBlueprintStore((state) => state.beginGesture);
  const endGesture = useBlueprintStore((state) => state.endGesture);
  const createGroup = useBlueprintStore((state) => state.createGroup);
  const dissolveGroup = useBlueprintStore((state) => state.dissolveGroup);
  const selectGroup = useBlueprintStore((state) => state.selectGroup);

  const fields = fieldsForPart(part);
  const variantFields = variantsForPart(part);
  const isCopy = part !== null && isPartInstanceId(part);
  const effectiveConfig = part ? applyOverrides(config, part) : config;
  const effectiveScene = part ? sceneForPart(config, part, scene) : scene;
  const placement = part ? config.placements[activeView]?.[part] : undefined;
  const balloon = part ? config.balloonPlacements?.[activeView]?.[part] : undefined;
  const anchor = part ? partAnchor(part, activeView, effectiveScene, effectiveConfig) : null;

  const selectedGroup = config.groups.find(
    (group) =>
      groupSelection.some((member) => group.parts.includes(member)) ||
      (part !== null && group.parts.includes(part)),
  );

  const valueOf = (section: ParamSection, key: string): FieldValue => {
    const slice = effectiveConfig[section] as unknown as Record<string, FieldValue>;
    return slice[key];
  };
  const editField = (section: ParamSection, key: string, value: FieldValue) => {
    if (section === 'metadata') setField('metadata', key, value);
    else if (part) setPartField(part, section, key, value);
  };
  const resetField = (section: ParamSection, key: string) => {
    if (part) resetPartField(part, section as OverridableSection, key);
  };
  const editBalloon = (key: 'dx' | 'dy' | 'scale', value: number) => {
    if (!part || !Number.isFinite(value)) return;
    if (key === 'dx') setBalloonPlacement(activeView, part, { dx: value });
    else if (key === 'dy') setBalloonPlacement(activeView, part, { dy: value });
    else setBalloonPlacement(activeView, part, { scale: value });
  };
  const isOwn = (section: ParamSection, key: string) =>
    isCopy && part !== null && hasOverride(config, part, section as OverridableSection, key);

  const ownBadge = (own: boolean, onClick: () => void) =>
    own ? (
      <button
        type="button"
        title="Volver al valor heredado"
        onClick={(event) => { event.stopPropagation(); onClick(); }}
        className="rounded bg-amber-400/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-amber-300 transition-colors hover:bg-amber-400/25"
      >
        Propio ↺
      </button>
    ) : null;

  const variantValue = (key: string, fallback: string) => {
    const base = part ? basePartOf(part) : null;
    const custom = base
      ? (effectiveConfig.variants[base] as Record<string, string> | undefined)
      : undefined;
    if (custom?.[key]) return custom[key];
    if (base) {
      const fallbackValue = (DEFAULT_CONFIG.variants[base] as Record<string, string> | undefined)?.[key];
      if (fallbackValue) return fallbackValue;
    }
    return fallback;
  };

  return (
    <aside className="flex h-full w-80 shrink-0 flex-col border-l border-slate-700/60 bg-slate-950/80">
      <header className="border-b border-slate-700/60 px-4 py-3">
        <div className="flex items-center gap-2 text-sky-400">
          <SlidersHorizontal size={15} />
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em]">Inspector</p>
        </div>
        <div className="mt-1 flex items-center gap-2">
          <h2 className="flex-1 truncate text-sm font-semibold text-slate-100">
            {part ? partLabel(part) : 'Sin selección'}
          </h2>
          {part && isInstanceable(basePartOf(part)) && (
            <button
              type="button"
              title={`Duplicar ${partLabel(part)}`}
              onClick={() => duplicatePart(part)}
              className="flex shrink-0 items-center gap-1 rounded-md border border-slate-700/70 px-2 py-1 text-[10px] font-semibold text-slate-400 transition-colors hover:border-sky-400/50 hover:text-sky-300"
            >
              <Copy size={12} /> Duplicar
            </button>
          )}
          {isCopy && part && hasOverride(config, part) && (
            <button
              type="button"
              title="Restablecer copia: volver a todos los valores heredados"
              onClick={() => resetPartOverrides(part)}
              className="flex items-center rounded-md border border-amber-400/40 px-2 py-1 text-amber-300 transition-colors hover:bg-amber-400/10"
            >
              <RotateCcw size={12} />
            </button>
          )}
          {part && part !== 'metadata' && (
            <button
              type="button"
              title={`Eliminar ${partLabel(part)}`}
              onClick={() => deletePart(part)}
              className="flex items-center gap-1 rounded-md border border-slate-700/70 px-2 py-1 text-[10px] font-semibold text-slate-400 transition-colors hover:border-rose-400/50 hover:text-rose-300"
            >
              <Trash2 size={12} /> Eliminar
            </button>
          )}
        </div>
      </header>

      {part && part !== 'metadata' && (
        <div className="grid grid-cols-3 gap-1 border-b border-slate-700/60 px-3 py-2">
          {(Object.keys(VIEW_LABELS) as ViewKind[]).map((view) => (
            <button
              key={view}
              type="button"
              onClick={() => setActiveView(view)}
              className={`rounded-md py-1.5 text-[10px] font-semibold uppercase tracking-wider transition-colors ${
                activeView === view
                  ? 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/40'
                  : 'text-slate-500 hover:bg-slate-800/70 hover:text-slate-300'
              }`}
            >
              {VIEW_LABELS[view]}
            </button>
          ))}
        </div>
      )}

      <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
        {part && part !== 'metadata' && (
          <Section
            title="Identificación"
            action={
              balloon ? (
                <button
                  type="button"
                  onClick={() => resetBalloonPlacement(activeView, part)}
                  className="flex items-center gap-1 rounded-md px-2 py-1 text-[10px] text-sky-400 hover:bg-sky-500/10"
                >
                  <RotateCcw size={11} /> Auto
                </button>
              ) : undefined
            }
          >
            <label className="flex items-center justify-between text-xs text-slate-300">
              Mostrar globo en el plano
              <input
                type="checkbox"
                checked={!config.hiddenLabels[part]}
                onChange={(event) => setLabelVisible(part, event.target.checked)}
                className="h-4 w-4 accent-sky-500"
              />
            </label>

            <div>
              <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Etiqueta del globo
              </label>
              <input
                type="text"
                maxLength={12}
                value={config.labels[part] ?? ''}
                placeholder={`Automático: ${effectiveLabels(config)[part] ?? ''}`}
                onChange={(event) => setPartLabel(part, event.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 outline-none focus:border-sky-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              {BALLOON_FIELDS.filter((field) => field.key !== 'scale').map((field) => (
                <div key={field.key}>
                  <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-slate-500">
                    {field.label}
                  </label>
                  <input
                    type="number"
                    min={field.min}
                    max={field.max}
                    step={field.step}
                    value={balloon?.[field.key] ?? field.defaultValue}
                    onChange={(event) => editBalloon(field.key, Number(event.target.value))}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-sky-500"
                  />
                </div>
              ))}
            </div>

            <div>
              <div className="mb-1.5 flex items-baseline justify-between">
                <label className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Tamaño del número
                </label>
                <span className="font-mono text-xs text-sky-300">{round(balloon?.scale ?? 1, 2)}×</span>
              </div>
              <input
                type="range"
                min={BALLOON_SCALE.min}
                max={BALLOON_SCALE.max}
                step={BALLOON_SCALE.step}
                value={balloon?.scale ?? 1}
                onChange={(event) => editBalloon('scale', Number(event.target.value))}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-700 accent-sky-500"
              />
            </div>

            <p className="text-[10px] leading-snug text-slate-500">
              Arrastra el globo en el plano para colocarlo donde quieras. Los campos X/Y son
              milímetros respecto al anclaje; 0,0 usa la colocación automática. Si dejas la
              etiqueta vacía se usa el número de orden entre las piezas visibles. El interruptor
              global está en <strong className="font-semibold text-slate-400">Datos de la hoja</strong>.
            </p>
          </Section>
        )}

        {fields.length === 0 && variantFields.length === 0 && (
          <p className="rounded-lg border border-slate-700/60 bg-slate-900/60 p-3 text-xs leading-relaxed text-slate-400">
            Esta pieza no tiene parámetros propios. Su forma se deriva del tanque y de la boquilla;
            su colocación se ajusta en el bloque Transform.
          </p>
        )}

        {fields.length > 0 && (
          <Section title="Geometría">
            {fields.map((field) => {
              const own = isOwn(field.section, field.key);

              if (field.kind === 'boolean') {
                return (
                  <label key={String(field.key)} className="flex items-center justify-between text-xs text-slate-300">
                    {field.label}
                    <input
                      type="checkbox"
                      checked={Boolean(valueOf(field.section, field.key))}
                      onChange={(event) => editField(field.section, field.key, event.target.checked)}
                      className="h-4 w-4 accent-sky-500"
                    />
                  </label>
                );
              }

              if (field.kind === 'select') {
                const globalOnly = isCopy && field.section === 'tank' && field.key === 'orientation';
                return (
                  <div key={`${field.section}-${field.key}`}>
                    <label className="mb-1 flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                      {field.label}
                      {ownBadge(own, () => resetField(field.section, field.key))}
                    </label>
                    <select
                      value={String(valueOf(field.section, field.key) ?? field.options[0].value)}
                      disabled={globalOnly}
                      onChange={(event) => editField(field.section, field.key, event.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 outline-none focus:border-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {field.options.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </select>
                    {globalOnly && (
                      <p className="mt-1 text-[10px] text-slate-500">
                        Global: afecta a la hoja completa y a todas las copias.
                      </p>
                    )}
                  </div>
                );
              }

              if (field.kind === 'text') {
                return (
                  <div key={String(field.key)}>
                    <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-slate-400">
                      {field.label}
                    </label>
                    <input
                      type="text"
                      value={String(valueOf(field.section, field.key) ?? '')}
                      onChange={(event) => editField(field.section, field.key, event.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 outline-none focus:border-sky-500"
                    />
                  </div>
                );
              }

              const value = Number(valueOf(field.section, field.key) ?? field.min);
              return (
                <div key={`${field.section}-${field.key}`}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-2">
                    <label className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                      {field.label}
                      {ownBadge(own, () => resetField(field.section, field.key))}
                    </label>
                    <span className="shrink-0 font-mono text-xs text-sky-300">{round(value, 2)} {field.unit}</span>
                  </div>
                  <input
                    type="range"
                    min={field.min}
                    max={field.max}
                    step={field.step}
                    value={value}
                    onPointerDown={beginGesture}
                    onPointerUp={endGesture}
                    onPointerCancel={endGesture}
                    onChange={(event) => editField(field.section, field.key, Number(event.target.value))}
                    className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-700 accent-sky-500"
                  />
                  <input
                    type="number"
                    min={field.min}
                    max={field.max}
                    step={field.step}
                    value={value}
                    onChange={(event) => {
                      const next = Number(event.target.value);
                      if (Number.isFinite(next)) editField(field.section, field.key, next);
                    }}
                    className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-sky-500"
                  />
                </div>
              );
            })}
          </Section>
        )}

        {(groupMode || config.groups.length > 0) && (
          <Section
            title="Grupos"
            action={groupMode ? <span className="text-[10px] font-semibold text-sky-300">SELECCIÓN MÚLTIPLE</span> : undefined}
          >
            {groupMode && (
              <p className="text-[10px] leading-snug text-slate-400">
                Haz clic en varias piezas para seleccionarlas. Mover una mueve a todas; mantén Alt para mover una sola.
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                disabled={groupSelection.length < 2}
                onClick={createGroup}
                className="flex flex-1 items-center justify-center gap-1 rounded-md border border-sky-500/40 px-2 py-1.5 text-[10px] font-semibold text-sky-300 transition-colors hover:bg-sky-500/10 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <Group size={12} /> Agrupar
              </button>
              <button
                type="button"
                disabled={!selectedGroup}
                onClick={() => dissolveGroup(selectedGroup?.id)}
                className="flex flex-1 items-center justify-center gap-1 rounded-md border border-slate-700 px-2 py-1.5 text-[10px] font-semibold text-slate-300 transition-colors hover:border-rose-400/50 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <Ungroup size={12} /> Disolver
              </button>
            </div>
            {groupSelection.length > 0 && (
              <p className="text-[10px] leading-snug text-slate-400">
                Selección: {groupSelection.map((member) => partLabel(member)).join(' · ')}
              </p>
            )}
            {config.groups.map((group) => (
              <button
                key={group.id}
                type="button"
                onClick={() => selectGroup(group.id)}
                className="flex w-full items-center justify-between rounded-md border border-slate-700/70 px-2 py-1.5 text-left text-[11px] text-slate-300 hover:border-sky-400/40 hover:text-sky-200"
              >
                <span className="font-semibold">{group.name}</span>
                <span className="text-[10px] text-slate-500">{group.parts.length} piezas</span>
              </button>
            ))}
          </Section>
        )}

        {variantFields.length > 0 && part && (
          <Section title="Variante">
            {variantFields.map((field) => {
              const own = isCopy && hasOverride(config, part, 'variants', field.key);
              return (
                <div key={field.key}>
                  <label className="mb-1 flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    {field.label}
                    {ownBadge(own, () => resetPartField(part, 'variants', field.key))}
                  </label>
                  <select
                    value={variantValue(field.key, field.options[0].value)}
                    onChange={(event) => setPartVariant(part, field.key, event.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 outline-none focus:border-sky-500"
                  >
                    {field.options.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>
              );
            })}
          </Section>
        )}

        {part && part !== 'metadata' && (
          <Section
            title={`Transform · ${VIEW_LABELS[activeView]}`}
            action={
              <button
                type="button"
                title="Volver al anclaje calculado"
                onClick={() => resetPlacement(activeView, part)}
                className="flex items-center gap-1 rounded-md px-2 py-1 text-[10px] text-sky-400 hover:bg-sky-500/10"
              >
                <RotateCcw size={11} /> Anclaje
              </button>
            }
          >
            <p className="text-[10px] text-slate-500">
              Anclaje: {anchor ? `${round(anchor.x, 0)}, ${round(anchor.y, 0)} mm` : '—'}
            </p>
            {TRANSFORM_FIELDS.map((field) => {
              const value = placement?.[field.key] ?? field.defaultValue;
              return (
                <div key={field.key}>
                  <div className="mb-1.5 flex items-baseline justify-between">
                    <label className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                      {field.label}
                    </label>
                    <span className="font-mono text-xs text-sky-300">{round(value, 2)} {field.unit}</span>
                  </div>
                  <input
                    type="range"
                    min={field.min}
                    max={field.max}
                    step={field.step}
                    value={value}
                    onPointerDown={beginGesture}
                    onPointerUp={endGesture}
                    onPointerCancel={endGesture}
                    onChange={(event) => setPlacement(activeView, part, { [field.key]: Number(event.target.value) })}
                    className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-700 accent-sky-500"
                  />
                </div>
              );
            })}
            <p className="text-[10px] leading-snug text-slate-500">
              Esta posición afecta sólo a la vista {VIEW_LABELS[activeView].toLowerCase()}.
            </p>
          </Section>
        )}

        {part && part !== 'metadata' && (
          <div className="rounded-lg border border-slate-700/60 bg-slate-900/60 p-3 text-[11px] text-slate-400">
            <p className="mb-2 font-semibold uppercase tracking-wider text-slate-500">Relaciones derivadas</p>
            <div className="flex justify-between"><span>Altura total</span><span className="font-mono text-slate-200">{round(effectiveScene.tank.totalHeight, 0)} mm</span></div>
            <div className="flex justify-between"><span>Elevación brida</span><span className="font-mono text-slate-200">{round(effectiveScene.nozzle.flangeCenter.y, 0)} mm</span></div>
            <div className="flex justify-between"><span>Tramo vertical</span><span className="font-mono text-slate-200">{round(effectiveScene.loop.topElbow.y - effectiveScene.loop.lowerElbow.y, 0)} mm</span></div>
          </div>
        )}
      </div>
    </aside>
  );
}

function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between border-b border-slate-700/50 pb-2">
        <h3 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-400/80">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}
