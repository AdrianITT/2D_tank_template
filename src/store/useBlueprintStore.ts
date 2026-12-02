import { create } from 'zustand';
import { temporal } from 'zundo';
import { cloneConfig, cloneReferenceImage, DEFAULT_CONFIG } from '../model/defaults';
import { BLANK_PRESET, buildPreset } from '../model/presets';
import { basePartOf, isPartInstanceId, nextPartInstanceId, offsetPlacement } from '../model/partIds';
import { clearOverride, setOverride } from '../model/overrides';
import { fieldsForPart, variantsForPart, BALLOON_FIELDS } from '../model/paramSchema';
import { round, SCALE_FACTOR } from '../utils/geometry';
import { syncViewDelta } from '../utils/viewSync';
import type {
  BalloonPlacement,
  BalloonPlacements,
  BlueprintConfig,
  DrainThreadSize,
  DrainThreadStandard,
  FieldValue,
  InstanceablePartId,
  OverridableSection,
  PartGroup,
  ParamSection,
  PartId,
  PartOverrides,
  Placements,
  Pt,
  ReferenceImageState,
  ViewKind,
  ViewPlacement,
  Variants,
  VisibilityMap,
} from '../types/blueprint.types';

export interface BlueprintStore extends BlueprintConfig {
  selectedPart: PartId | null;
  hoveredPart: PartId | null;
  /** Modo de selección múltiple: los clics suman piezas a `groupSelection`. */
  groupMode: boolean;
  groupSelection: PartId[];
  /** Mantiene la misma pieza alineada entre las tres vistas al desplazarla. */
  linkViews: boolean;
  toggleLinkViews: () => void;
  setGroupMode: (enabled: boolean) => void;
  toggleGroupMode: () => void;
  /** Agrupa la selección actual; cada vista conserva los placements relativos. */
  createGroup: () => void;
  dissolveGroup: (id?: string) => void;
  selectGroup: (id: string) => void;
  /** Vista que se está editando en el inspector (estado de UI, no se deshace). */
  activeView: ViewKind;
  /** Flujo de edición: libre (arrastrar piezas) o paramétrico (cilindro por medidas/ángulos). */
  editorMode: 'free' | 'cylinder';
  setEditorMode: (mode: 'free' | 'cylinder') => void;
  /** Foto/boceto de referencia: capa de edición, fuera del historial y del JSON. */
  referenceImage: ReferenceImageState;
  setReferenceImage: (patch: Partial<ReferenceImageState>) => void;
  clearReferenceImage: () => void;
  /** Punto de entrada único para editar cualquier parámetro del esquema. */
  setField: (section: ParamSection, key: string, value: FieldValue) => void;
  setVariant: (part: PartId, key: string, value: string) => void;
  /** Edita la pieza base en la config global y una copia como override propio. */
  setPartField: (part: PartId, section: ParamSection, key: string, value: FieldValue) => void;
  setPartVariant: (part: PartId, key: string, value: string) => void;
  /** Etiqueta visible de una pieza; vacío devuelve el número de orden automático. */
  setPartLabel: (part: PartId, value: string) => void;
  /** Oculta o muestra el globo de una pieza en todas las vistas. */
  setLabelVisible: (part: PartId, visible: boolean) => void;
  /** Mueve o redimensiona el globo de una pieza en una vista concreta. */
  setBalloonPlacement: (view: ViewKind, part: PartId, patch: Partial<BalloonPlacement>) => void;
  /** Devuelve el globo a la colocación automática de esa vista. */
  resetBalloonPlacement: (view: ViewKind, part: PartId) => void;
  /** Devuelve un campo (o toda la copia) al valor heredado. */
  resetPartField: (part: PartId, section: ParamSection | 'variants', key: string) => void;
  resetPartOverrides: (part: PartId) => void;
  /** `withGroup` propaga sólo dx/dy a los compañeros de grupo; Alt lo desactiva. */
  setPlacement: (view: ViewKind, part: PartId, patch: Partial<ViewPlacement>, withGroup?: boolean) => void;
  resetPlacement: (view: ViewKind, part: PartId) => void;
  /** Coloca un componente soltado desde la paleta en la vista correspondiente. */
  dropPart: (view: ViewKind, part: PartId, dropPx: Pt, anchorPx: Pt) => void;
  /** Añade una copia de cualquier pieza; sin punto de soltado usa un desfase por tipo. */
  addPartInstance: (view: ViewKind, base: InstanceablePartId, dropPx?: Pt, anchorPx?: Pt) => void;
  /** Agrega una oreja de izaje con ángulo/elevación propios (sin desplazar la base). */
  addLiftingLug: (options?: {
    angleDeg?: number;
    elevationFromBase?: number;
    label?: string;
  }) => void;
  /** Crea N orejas repartidas cada 360/N grados, en una sola entrada de Undo. */
  addEquidistantLiftingLugs: (
    count: number,
    startAngleDeg: number,
    elevationFromBase: number,
  ) => void;
  /** Agrega un tapón con su medida de rosca, ángulo y elevación propios. */
  addDrainPlug: (options?: {
    threadSize?: DrainThreadSize;
    threadStandard?: DrainThreadStandard;
    angleDeg?: number;
    elevationFromBase?: number;
    bossLength?: number;
    label?: string;
  }) => void;
  /** Duplica una pieza conservando sus transforms por vista. */
  duplicatePart: (part: PartId) => void;
  /** Elimina una pieza del plano y limpia sus placements; se reincorpora desde la paleta. */
  deletePart: (part: PartId) => void;
  /** Nuevo lienzo: hoja simple sin piezas ni referencia desde la configuración base. */
  newBlankCanvas: () => void;
  /** Un gesto de arrastre completo (pointerdown → pointerup) = una sola entrada de Undo. */
  beginGesture: () => void;
  endGesture: () => void;
  toggleVisibility: (part: PartId) => void;
  selectPart: (part: PartId | null) => void;
  hoverPart: (part: PartId | null) => void;
  setActiveView: (view: ViewKind) => void;
  applyConfig: (config: BlueprintConfig) => void;
  resetConfig: () => void;
}

export const trackedState = (state: BlueprintStore): BlueprintConfig => ({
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
});

/** Único estado temporal de gesto: se guarda fuera del store para no ensuciar el historial. */
let gestureStart: BlueprintConfig | null = null;

/** Los blob URLs son temporales: se liberan al reemplazar o cerrar la referencia. */
function releaseReference(reference: ReferenceImageState) {
  if (reference.src?.startsWith('blob:')) URL.revokeObjectURL(reference.src);
}

/** Un componente pertenece como máximo a un grupo. */
const groupOf = (groups: PartGroup[], part: PartId | null) =>
  part ? groups.find((group) => group.parts.includes(part)) : undefined;

const VIEWS: ViewKind[] = ['front', 'side', 'top'];

/** Ángulo en [0, 360) para no guardar valores fuera de rango al sumar vueltas. */
const normalizeAngle = (value: number) => {
  const safe = Number.isFinite(value) ? value : 0;
  return Math.round(((safe % 360) + 360) % 360 * 10) / 10;
};

export const useBlueprintStore = create<BlueprintStore>()(
  temporal(
    (set, get) => ({
      ...cloneConfig(DEFAULT_CONFIG),
      selectedPart: 'tank',
      hoveredPart: null,
      groupMode: false,
      groupSelection: [],
      linkViews: true,
      activeView: 'front',
      editorMode: 'free',
      referenceImage: cloneReferenceImage(),

      setReferenceImage: (patch) =>
        set((state) => {
          if (patch.src && patch.src !== state.referenceImage.src) {
            releaseReference(state.referenceImage);
          }
          return { referenceImage: { ...state.referenceImage, ...patch } };
        }),

      clearReferenceImage: () =>
        set((state) => {
          releaseReference(state.referenceImage);
          return { referenceImage: cloneReferenceImage() };
        }),

      setField: (section, key, value) =>
        set((state) => {
          const slice = state[section] as unknown as Record<string, FieldValue>;
          return { [section]: { ...slice, [key]: value } } as Partial<BlueprintStore>;
        }),

      setVariant: (part, key, value) =>
        set((state) => {
          const byPart = state.variants as Record<string, Record<string, string>>;
          return {
            variants: {
              ...byPart,
              [part]: { ...(byPart[part] ?? {}), [key]: value },
            } as Variants,
          };
        }),

      setPartField: (part, section, key, value) =>
        set((state) => {
          if (!isPartInstanceId(part)) {
            const slice = state[section] as unknown as Record<string, FieldValue>;
            return { [section]: { ...slice, [key]: value } } as Partial<BlueprintStore>;
          }
          // La hoja y la orientación física son globales por diseño.
          if (section === 'metadata' || (section === 'tank' && key === 'orientation')) return {};
          if (!fieldsForPart(part).some((field) => field.section === section && field.key === key)) return {};
          return { overrides: setOverride(state, part, section as OverridableSection, key, value) };
        }),

      setPartVariant: (part, key, value) =>
        set((state) => {
          if (!variantsForPart(part).some((field) => field.key === key)) return {};
          if (!isPartInstanceId(part)) {
            const base = basePartOf(part);
            const byPart = state.variants as Record<string, Record<string, string>>;
            return {
              variants: {
                ...byPart,
                [base]: { ...(byPart[base] ?? {}), [key]: value },
              } as Variants,
            };
          }
          return { overrides: setOverride(state, part, 'variants', key, value) };
        }),

      setPartLabel: (part, value) =>
        set((state) => {
          if (part === 'metadata') return {};
          const labels = { ...state.labels };
          const trimmed = value.trim().slice(0, 12);
          if (trimmed) labels[part] = trimmed;
          else delete labels[part];
          return { labels };
        }),

      setLabelVisible: (part, visible) =>
        set((state) => {
          if (part === 'metadata') return {};
          const hiddenLabels = { ...state.hiddenLabels };
          if (visible) delete hiddenLabels[part];
          else hiddenLabels[part] = true;
          return { hiddenLabels };
        }),

      setBalloonPlacement: (view, part, patch) =>
        set((state) => {
          if (part === 'metadata') return {};
          const byView = state.balloonPlacements[view] ?? {};
          const current = byView[part] ?? {};
          const next: BalloonPlacement = { ...current, ...patch };
          for (const field of BALLOON_FIELDS) {
            const value = next[field.key];
            if (value === undefined) continue;
            const clamped = Math.min(field.max, Math.max(field.min, value));
            next[field.key] = round(clamped, field.key === 'scale' ? 2 : 1);
          }
          return {
            balloonPlacements: {
              ...state.balloonPlacements,
              [view]: { ...byView, [part]: next },
            },
          };
        }),

      resetBalloonPlacement: (view, part) =>
        set((state) => {
          const byView = state.balloonPlacements[view];
          if (!byView || !byView[part]) return {};
          const nextView = { ...byView };
          delete nextView[part];
          return {
            balloonPlacements: { ...state.balloonPlacements, [view]: nextView },
          };
        }),

      resetPartField: (part, section, key) =>
        set((state) =>
          isPartInstanceId(part)
            ? { overrides: clearOverride(state, part, section as OverridableSection | 'variants', key) }
            : {},
        ),

      resetPartOverrides: (part) =>
        set((state) => (isPartInstanceId(part) ? { overrides: clearOverride(state, part) } : {})),

      setPlacement: (view, part, patch, withGroup = true) =>
        set((state) => {
          const byView = state.placements[view] ?? {};
          const current = byView[part] ?? {};
          const next = { ...current, ...patch };
          const changed: Partial<Record<PartId, ViewPlacement>> = { [part]: next };
          const group = withGroup && part !== 'metadata' ? groupOf(state.groups, part) : undefined;
          const isMove = patch.dx !== undefined || patch.dy !== undefined;

          // El grupo comparte el desplazamiento dentro de la misma vista.
          if (group && isMove) {
            const deltaX = (next.dx ?? 0) - (current.dx ?? 0);
            const deltaY = (next.dy ?? 0) - (current.dy ?? 0);
            for (const member of group.parts) {
              if (member === part || !state.visibility[member]) continue;
              const memberPlacement = byView[member] ?? {};
              changed[member] = {
                ...memberPlacement,
                dx: round((memberPlacement.dx ?? 0) + deltaX, 1),
                dy: round((memberPlacement.dy ?? 0) + deltaY, 1),
              };
            }
          }

          const placements = {
            ...state.placements,
            [view]: { ...byView, ...changed },
          } as Placements;

          // Vistas ligadas: el mismo desplazamiento se proyecta a las otras dos
          // con el signo que corresponde a cada proyección. Rotación y escala
          // siguen siendo individuales: no hay un pivote 3D común que se pueda
          // inventar sin deformar el símbolo de cada vista.
          if (isMove && state.linkViews && part !== 'metadata') {
            const deltaX = (next.dx ?? 0) - (current.dx ?? 0);
            const deltaY = (next.dy ?? 0) - (current.dy ?? 0);
            const projected = syncViewDelta(view, state.tank.orientation, {
              dx: deltaX,
              dy: deltaY,
            });
            const members = group
              ? group.parts.filter((member) => member === part || state.visibility[member])
              : [part];

            for (const target of VIEWS) {
              if (target === view) continue;
              const targetByView = placements[target] ?? {};
              const targetChanged = { ...targetByView };
              const targetDelta = projected[target];
              for (const member of members) {
                const memberPlacement = targetByView[member] ?? {};
                targetChanged[member] = {
                  ...memberPlacement,
                  dx: round((memberPlacement.dx ?? 0) + targetDelta.dx, 1),
                  dy: round((memberPlacement.dy ?? 0) + targetDelta.dy, 1),
                };
              }
              placements[target] = targetChanged;
            }
          }

          return { placements };
        }),

      resetPlacement: (view, part) =>
        set((state) => {
          const placements = JSON.parse(JSON.stringify(state.placements)) as Placements;
          // Con vistas ligadas, "Anclaje" devuelve la pieza en las tres vistas.
          if (state.linkViews) {
            for (const each of VIEWS) delete placements[each]?.[part];
          } else {
            delete placements[view]?.[part];
          }
          return { placements };
        }),

      dropPart: (view, part, dropPx, anchorPx) =>
        set((state) => {
          const byView = state.placements[view] ?? {};
          const previous = byView[part] ?? {};
          const next = {
            ...previous,
            dx: (dropPx.x - anchorPx.x) / SCALE_FACTOR,
            dy: -(dropPx.y - anchorPx.y) / SCALE_FACTOR,
          };
          const placements = {
            ...state.placements,
            [view]: { ...byView, [part]: next },
          } as Placements;

          // Al soltar también se conserva la misma posición física en las otras
          // vistas; el desplazamiento se proyecta desde la vista de destino.
          if (state.linkViews && part !== 'metadata') {
            const projected = syncViewDelta(view, state.tank.orientation, {
              dx: (next.dx ?? 0) - (previous.dx ?? 0),
              dy: (next.dy ?? 0) - (previous.dy ?? 0),
            });
            for (const target of VIEWS) {
              if (target === view) continue;
              const targetByView = placements[target] ?? {};
              const targetPlacement = targetByView[part] ?? {};
              placements[target] = {
                ...targetByView,
                [part]: {
                  ...targetPlacement,
                  dx: round((targetPlacement.dx ?? 0) + projected[target].dx, 1),
                  dy: round((targetPlacement.dy ?? 0) + projected[target].dy, 1),
                },
              };
            }
          }

          return {
            placements,
            visibility: { ...state.visibility, [part]: true },
            selectedPart: part,
            activeView: view,
          };
        }),

      addPartInstance: (view, base, dropPx, anchorPx) =>
        set((state) => {
          const id = nextPartInstanceId(state.extraParts, base);
          const step = state.extraParts.filter((item) => basePartOf(item) === base).length + 1;
          const placements = JSON.parse(JSON.stringify(state.placements)) as Placements;

          if (state.linkViews) {
            // La copia nace en la vista de destino y su desplazamiento se
            // proyecta a las otras dos, en vez de repetir el mismo vector 2D.
            const sourceBase = placements[view]?.[base] ?? {};
            let sourceNext = offsetPlacement(sourceBase, step, base);
            if (dropPx && anchorPx) {
              sourceNext = {
                ...sourceNext,
                dx: (dropPx.x - anchorPx.x) / SCALE_FACTOR,
                dy: -(dropPx.y - anchorPx.y) / SCALE_FACTOR,
              };
            }
            const projected = syncViewDelta(view, state.tank.orientation, {
              dx: (sourceNext.dx ?? 0) - (sourceBase.dx ?? 0),
              dy: (sourceNext.dy ?? 0) - (sourceBase.dy ?? 0),
            });
            placements[view] = { ...(placements[view] ?? {}), [id]: sourceNext };
            for (const each of VIEWS) {
              if (each === view) continue;
              const targetBase = placements[each]?.[base] ?? {};
              placements[each] = {
                ...(placements[each] ?? {}),
                [id]: {
                  ...targetBase,
                  dx: round((targetBase.dx ?? 0) + projected[each].dx, 1),
                  dy: round((targetBase.dy ?? 0) + projected[each].dy, 1),
                },
              };
            }
          } else {
            // Vistas separadas: cada una recibe su propia separación para que
            // la copia no se superponga al original aunque el soltado sea sólo
            // en la frontal.
            for (const each of VIEWS) {
              const byView = placements[each] ?? {};
              placements[each] = { ...byView, [id]: offsetPlacement(byView[base], step, base) };
            }
            if (dropPx && anchorPx) {
              const byView = placements[view] ?? {};
              placements[view] = {
                ...byView,
                [id]: {
                  ...(byView[id] ?? {}),
                  dx: (dropPx.x - anchorPx.x) / SCALE_FACTOR,
                  dy: -(dropPx.y - anchorPx.y) / SCALE_FACTOR,
                },
              };
            }
          }

          return {
            extraParts: [...state.extraParts, id],
            visibility: { ...state.visibility, [id]: true },
            placements,
            selectedPart: id,
            activeView: view,
          };
        }),

      addLiftingLug: (options = {}) =>
        set((state) => {
          const id = nextPartInstanceId(state.extraParts, 'liftingLug');
          const angleDeg = normalizeAngle(options.angleDeg ?? state.liftingLug.angleDeg);
          const elevationFromBase =
            options.elevationFromBase ?? state.liftingLug.elevationFromBase;
          const labels = { ...state.labels };
          const label = options.label?.trim().slice(0, 12);
          if (label) labels[id] = label;
          else delete labels[id];
          return {
            extraParts: [...state.extraParts, id],
            visibility: { ...state.visibility, [id]: true },
            overrides: {
              ...state.overrides,
              [id]: { liftingLug: { angleDeg, elevationFromBase } },
            },
            labels,
            selectedPart: id,
            activeView: 'front',
          };
        }),

      addEquidistantLiftingLugs: (count, startAngleDeg, elevationFromBase) =>
        set((state) => {
          const total = Math.min(8, Math.max(1, Math.round(count)));
          const ids: PartId[] = [];
          const extraParts = [...state.extraParts];
          const overrides = { ...state.overrides };
          for (let index = 0; index < total; index += 1) {
            const id = nextPartInstanceId(extraParts, 'liftingLug');
            const angleDeg = normalizeAngle(startAngleDeg + (index * 360) / total);
            extraParts.push(id);
            ids.push(id);
            overrides[id] = {
              liftingLug: { angleDeg, elevationFromBase },
            };
          }
          const visibility = { ...state.visibility };
          for (const id of ids) visibility[id] = true;
          return {
            extraParts,
            overrides,
            visibility,
            selectedPart: ids[ids.length - 1] ?? state.selectedPart,
            activeView: 'front',
          };
        }),

      addDrainPlug: (options = {}) =>
        set((state) => {
          const id = nextPartInstanceId(state.extraParts, 'drainPlug');
          const labels = { ...state.labels };
          const label = options.label?.trim().slice(0, 12);
          if (label) labels[id] = label;
          else delete labels[id];
          return {
            extraParts: [...state.extraParts, id],
            visibility: { ...state.visibility, [id]: true },
            overrides: {
              ...state.overrides,
              [id]: {
                drainPlug: {
                  threadSize: options.threadSize ?? state.drainPlug.threadSize,
                  threadStandard: options.threadStandard ?? state.drainPlug.threadStandard,
                  angleDeg: normalizeAngle(options.angleDeg ?? state.drainPlug.angleDeg),
                  elevationFromBase:
                    options.elevationFromBase ?? state.drainPlug.elevationFromBase,
                  bossLength: options.bossLength ?? state.drainPlug.bossLength,
                },
              },
            },
            labels,
            selectedPart: id,
            activeView: 'front',
          };
        }),

      duplicatePart: (part) =>
        set((state) => {
          const base = basePartOf(part);
          if (base === 'metadata') return {};
          const id = nextPartInstanceId(state.extraParts, base);
          const placements = JSON.parse(JSON.stringify(state.placements)) as Placements;

          if (state.linkViews) {
            // La copia parte de la vista activa y el mismo desplazamiento se
            // proyecta a las demás, para que representen una sola posición.
            const sourceView = state.activeView;
            const sourceBase = placements[sourceView]?.[part] ?? placements[sourceView]?.[base] ?? {};
            const sourceNext = offsetPlacement(sourceBase, 1, base);
            const projected = syncViewDelta(sourceView, state.tank.orientation, {
              dx: (sourceNext.dx ?? 0) - (sourceBase.dx ?? 0),
              dy: (sourceNext.dy ?? 0) - (sourceBase.dy ?? 0),
            });

            for (const view of VIEWS) {
              const byView = placements[view] ?? {};
              const source = byView[part] ?? byView[base] ?? {};
              if (view === sourceView) {
                placements[view] = { ...byView, [id]: sourceNext };
              } else {
                placements[view] = {
                  ...byView,
                  [id]: {
                    ...source,
                    dx: round((source.dx ?? 0) + projected[view].dx, 1),
                    dy: round((source.dy ?? 0) + projected[view].dy, 1),
                  },
                };
              }
            }
          } else {
            for (const view of VIEWS) {
              const byView = placements[view] ?? {};
              const source = byView[part] ?? byView[base] ?? {};
              placements[view] = { ...byView, [id]: offsetPlacement(source, 1, base) };
            }
          }
          // Duplicar una copia heredada no crea overrides; duplicar una copia
          // editada clona sus deltas para que la nueva pueda divergir.
          const sourceOverrides = isPartInstanceId(part) ? state.overrides?.[part] : undefined;
          const overrides = { ...state.overrides };
          if (sourceOverrides) overrides[id] = JSON.parse(JSON.stringify(sourceOverrides)) as PartOverrides;
          else delete overrides[id];

          // El globo de la copia conserva el desplazamiento relativo de su origen.
          const balloonPlacements = JSON.parse(
            JSON.stringify(state.balloonPlacements ?? {}),
          ) as BalloonPlacements;
          for (const view of VIEWS) {
            const sourceBalloon = balloonPlacements[view]?.[part];
            if (sourceBalloon) {
              balloonPlacements[view] = {
                ...(balloonPlacements[view] ?? {}),
                [id]: { ...sourceBalloon },
              };
            }
          }

          return {
            extraParts: [...state.extraParts, id],
            // Duplicar siempre produce una copia visible, aunque el origen estuviera oculto.
            visibility: { ...state.visibility, [id]: true },
            placements,
            overrides,
            hiddenLabels: state.hiddenLabels[part]
              ? { ...state.hiddenLabels, [id]: true }
              : state.hiddenLabels,
            balloonPlacements,
            selectedPart: id,
          };
        }),

      deletePart: (part) =>
        set((state) => {
          if (part === 'metadata') return {};
          const instance = isPartInstanceId(part);
          const placements = JSON.parse(JSON.stringify(state.placements)) as Placements;
          (Object.keys(placements) as ViewKind[]).forEach((view) => {
            delete placements[view]?.[part];
          });
          const groups = state.groups
            .map((group) => ({ ...group, parts: group.parts.filter((member) => member !== part) }))
            .filter((group) => group.parts.length >= 2);
          const balloonPlacements = JSON.parse(
            JSON.stringify(state.balloonPlacements ?? {}),
          ) as BalloonPlacements;
          for (const view of VIEWS) {
            delete balloonPlacements[view]?.[part];
          }
          // Una copia se elimina del registro; una pieza base sólo se oculta para
          // poder recuperarla desde la paleta sin perder su identidad.
          const visibility = { ...state.visibility } as Record<string, boolean>;
          const overrides = { ...state.overrides };
          if (instance) {
            delete visibility[part];
            delete overrides[part];
          } else {
            visibility[part] = false;
          }
          const hiddenLabels = { ...state.hiddenLabels };
          delete hiddenLabels[part];
          return {
            visibility: visibility as VisibilityMap,
            extraParts: instance ? state.extraParts.filter((id) => id !== part) : state.extraParts,
            placements,
            overrides,
            hiddenLabels,
            balloonPlacements,
            groups,
            groupSelection: state.groupSelection.filter((member) => member !== part),
            selectedPart: state.selectedPart === part ? null : state.selectedPart,
          };
        }),

      newBlankCanvas: () => {
        releaseReference(get().referenceImage);
        set({
          ...buildPreset(BLANK_PRESET),
          selectedPart: null,
          groupMode: false,
          groupSelection: [],
          referenceImage: cloneReferenceImage(),
        });
      },

      beginGesture: () => {
        if (gestureStart) return;
        gestureStart = trackedState(get());
        useBlueprintStore.temporal.getState().pause();
      },

      endGesture: () => {
        if (!gestureStart) return;
        const start = gestureStart;
        const final = trackedState(get());
        gestureStart = null;
        const temporal = useBlueprintStore.temporal.getState();
        // Un clic que sólo selecciona no debe crear un paso de historial vacío.
        if (JSON.stringify(start) === JSON.stringify(final)) {
          temporal.resume();
          return;
        }
        // Se rebobina en silencio y se replaya como un único paso rastreado.
        set(start as Partial<BlueprintStore>);
        temporal.resume();
        set(final as Partial<BlueprintStore>);
      },

      toggleVisibility: (part) =>
        set((state) => ({
          visibility: { ...state.visibility, [part]: !state.visibility[part] },
        })),

      selectPart: (part) =>
        set((state) => {
          if (!state.groupMode) return { selectedPart: part };
          if (part === null) return { selectedPart: null, groupSelection: [] };
          if (!part || part === 'metadata' || !state.visibility[part]) return { selectedPart: part };
          const already = state.groupSelection.includes(part);
          return {
            selectedPart: part,
            groupSelection: already
              ? state.groupSelection.filter((member) => member !== part)
              : [...state.groupSelection, part],
          };
        }),

      setGroupMode: (enabled) =>
        set((state) => {
          if (!enabled) return { groupMode: false };
          const selected = state.selectedPart;
          const group = groupOf(state.groups, selected);
          const initial = state.groupSelection.length
            ? state.groupSelection
            : group
              ? group.parts.filter((part) => state.visibility[part])
              : selected && selected !== 'metadata'
                ? [selected]
                : [];
          return { groupMode: true, groupSelection: initial };
        }),

      toggleGroupMode: () => get().setGroupMode(!get().groupMode),

      toggleLinkViews: () => set((state) => ({ linkViews: !state.linkViews })),

      createGroup: () =>
        set((state) => {
          const parts = [...new Set(state.groupSelection)].filter(
            (part) => part !== 'metadata' && state.visibility[part],
          );
          if (parts.length < 2) return {};
          const groups = state.groups
            .map((group) => ({ ...group, parts: group.parts.filter((part) => !parts.includes(part)) }))
            .filter((group) => group.parts.length >= 2);
          const nextNumber = groups.reduce((max, group) => {
            const match = group.name.match(/\d+$/);
            return Math.max(max, match ? Number(match[0]) : 0);
          }, 0) + 1;
          groups.push({
            id: `group-${Date.now().toString(36)}`,
            name: `Grupo ${nextNumber}`,
            parts,
          });
          return { groups, selectedPart: parts[0] };
        }),

      dissolveGroup: (id) =>
        set((state) => {
          const target = id ?? groupOf(state.groups, state.selectedPart)?.id;
          if (!target) return {};
          const group = state.groups.find((item) => item.id === target);
          return {
            groups: state.groups.filter((item) => item.id !== target),
            groupSelection: group
              ? state.groupSelection.filter((part) => !group.parts.includes(part))
              : state.groupSelection,
          };
        }),

      selectGroup: (id) =>
        set((state) => {
          const group = state.groups.find((item) => item.id === id);
          if (!group) return {};
          const parts = group.parts.filter((part) => state.visibility[part]);
          if (parts.length === 0) return {};
          return {
            groupMode: true,
            groupSelection: parts,
            selectedPart: parts[0],
            activeView: state.activeView,
          };
        }),

      hoverPart: (part) => set({ hoveredPart: part }),
      setActiveView: (view) => set({ activeView: view }),
      setEditorMode: (mode) => set({ editorMode: mode }),

      applyConfig: (config) => {
        releaseReference(get().referenceImage);
        set({
          ...cloneConfig(config),
          selectedPart: null,
          groupMode: false,
          groupSelection: [],
          referenceImage: cloneReferenceImage(),
        });
      },
      resetConfig: () => {
        releaseReference(get().referenceImage);
        set({
          ...cloneConfig(DEFAULT_CONFIG),
          selectedPart: null,
          groupMode: false,
          groupSelection: [],
          referenceImage: cloneReferenceImage(),
        });
      },
    }),
    {
      // La selección y el hover son estado de UI: no deben ensuciar Undo/Redo.
      partialize: trackedState,
      equality: (a, b) =>
        a.tank === b.tank &&
        a.upperNozzle === b.upperNozzle &&
        a.lowerLoop === b.lowerLoop &&
        a.structure === b.structure &&
        a.metadata === b.metadata &&
        a.visibility === b.visibility &&
        a.variants === b.variants &&
        a.placements === b.placements &&
        a.groups === b.groups &&
        a.extraParts === b.extraParts &&
        a.overrides === b.overrides &&
        a.labels === b.labels &&
        a.hiddenLabels === b.hiddenLabels &&
        a.balloonPlacements === b.balloonPlacements,
      limit: 100,
    },
  ),
);

/** El historial vive en el store temporal; estas dos líneas son la única API de Undo/Redo. */
export const undo = () => useBlueprintStore.temporal.getState().undo();
export const redo = () => useBlueprintStore.temporal.getState().redo();
