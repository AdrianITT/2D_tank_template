import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { BlueprintSheet } from './components/canvas/BlueprintSheet';
import { BlueprintViewport } from './components/canvas/BlueprintViewport';
import { FrontView } from './components/views/FrontView';
import { SideView } from './components/views/SideView';
import { TopView } from './components/views/TopView';
import { ComponentTree } from './components/ui/ComponentTree';
import { CylinderWizard } from './components/ui/CylinderWizard';
import { DND_COPY_MIME, DND_MIME } from './components/ui/ComponentPalette';
import { SidebarInspector } from './components/ui/SidebarInspector';
import { TopToolbar } from './components/ui/TopToolbar';
import { TransformQuickBar } from './components/ui/TransformQuickBar';
import { ReferencePanel } from './components/ui/ReferencePanel';
import { RecoveryBanner } from './components/ui/RecoveryBanner';
import { StartScreen } from './components/ui/StartScreen';
import { redo, trackedState, undo, useBlueprintStore } from './store/useBlueprintStore';
import { isPartInstanceId } from './model/partIds';
import {
  clearAutosave,
  loadAutosave,
  saveAutosave,
  type AutosaveDraft,
  type AutosaveStatus,
} from './utils/autosave';
import {
  buildScene,
  partAnchor,
  sheetLayout,
  sheetPointFromClient,
  viewAtSheetPoint,
  viewPoint,
  type SceneConfig,
} from './utils/geometry';
import type {
  BasePartId,
  BlueprintConfig,
  InstanceablePartId,
  PartId,
  ViewKind,
} from './types/blueprint.types';

export default function App() {
  const tank = useBlueprintStore((state) => state.tank);
  const upperNozzle = useBlueprintStore((state) => state.upperNozzle);
  const lowerLoop = useBlueprintStore((state) => state.lowerLoop);
  const structure = useBlueprintStore((state) => state.structure);
  const liftingLug = useBlueprintStore((state) => state.liftingLug);
  const drainPlug = useBlueprintStore((state) => state.drainPlug);
  const metadata = useBlueprintStore((state) => state.metadata);
  const visibility = useBlueprintStore((state) => state.visibility);
  const variants = useBlueprintStore((state) => state.variants);
  const placements = useBlueprintStore((state) => state.placements);
  const groups = useBlueprintStore((state) => state.groups);
  const extraParts = useBlueprintStore((state) => state.extraParts);
  const overrides = useBlueprintStore((state) => state.overrides);
  const labels = useBlueprintStore((state) => state.labels);
  const hiddenLabels = useBlueprintStore((state) => state.hiddenLabels);
  const balloonPlacements = useBlueprintStore((state) => state.balloonPlacements);
  const selectedPart = useBlueprintStore((state) => state.selectedPart);
  const groupSelection = useBlueprintStore((state) => state.groupSelection);
  const editorMode = useBlueprintStore((state) => state.editorMode);

  const config = useMemo<BlueprintConfig>(
    () => ({ tank, upperNozzle, lowerLoop, structure, liftingLug, drainPlug, metadata, visibility, variants, placements, groups, extraParts, overrides, labels, hiddenLabels, balloonPlacements }),
    [tank, upperNozzle, lowerLoop, structure, liftingLug, drainPlug, metadata, visibility, variants, placements, groups, extraParts, overrides, labels, hiddenLabels, balloonPlacements],
  );
  // Mover piezas no cambia la geometría: el scene se recalcula sólo con geometría.
  const sceneConfig = useMemo<SceneConfig>(
    () => ({ tank, upperNozzle, lowerLoop, structure, liftingLug, drainPlug, variants }),
    [tank, upperNozzle, lowerLoop, structure, liftingLug, drainPlug, variants],
  );
  const scene = useMemo(() => buildScene(sceneConfig), [sceneConfig]);
  const orientation = metadata.sheetOrientation;
  const sheet = sheetLayout(orientation, tank.orientation);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const viewProps = { scene, config };
  const [dropTarget, setDropTarget] = useState<ViewKind | null>(null);
  const [panelsVisible, setPanelsVisible] = useState(true);
  // El borrador se lee una sola vez al arrancar; no se aplica hasta confirmar.
  const [recovery, setRecovery] = useState<AutosaveDraft | null>(() => loadAutosave());
  // Si hay una sesión anterior, primero se ofrece recuperarla; si no, se elige
  // plantilla o lienzo en blanco antes de empezar.
  const [startOpen, setStartOpen] = useState(() => recovery === null);
  const [autosaveStatus, setAutosaveStatus] = useState<AutosaveStatus>('idle');

  // Autoguardado: debounce corto sobre la configuración persistible. La foto de
  // referencia, la selección, el hover y el zoom quedan fuera por diseño.
  useEffect(() => {
    if (recovery) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let lastSaved = '';

    const flush = () => {
      if (timer !== undefined) {
        clearTimeout(timer);
        timer = undefined;
      }
      const config = trackedState(useBlueprintStore.getState());
      const serialized = JSON.stringify(config);
      if (serialized === lastSaved) return;
      const result = saveAutosave(config);
      if (result.ok) lastSaved = serialized;
      setAutosaveStatus(result.ok ? 'saved' : 'error');
    };

    const schedule = () => {
      setAutosaveStatus('saving');
      if (timer !== undefined) clearTimeout(timer);
      timer = setTimeout(flush, 700);
    };

    const unsubscribe = useBlueprintStore.subscribe((state, previous) => {
      const next = trackedState(state);
      const before = trackedState(previous);
      if (
        next.tank === before.tank &&
        next.upperNozzle === before.upperNozzle &&
        next.lowerLoop === before.lowerLoop &&
        next.structure === before.structure &&
        next.liftingLug === before.liftingLug &&
        next.drainPlug === before.drainPlug &&
        next.metadata === before.metadata &&
        next.visibility === before.visibility &&
        next.variants === before.variants &&
        next.placements === before.placements &&
        next.groups === before.groups &&
        next.extraParts === before.extraParts &&
        next.overrides === before.overrides
      ) return;
      schedule();
    });

    const flushWhenHidden = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', flushWhenHidden);

    return () => {
      unsubscribe();
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', flushWhenHidden);
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [recovery]);

  const recoverSession = () => {
    if (!recovery) return;
    useBlueprintStore.getState().applyConfig(recovery.config);
    const result = saveAutosave(recovery.config, recovery.savedAt);
    setAutosaveStatus(result.ok ? 'saved' : 'error');
    setRecovery(null);
  };

  const discardSession = () => {
    clearAutosave();
    setAutosaveStatus('idle');
    setRecovery(null);
    // Sin borrador previo el lienzo queda libre: se ofrece elegir cómo empezar.
    setStartOpen(true);
  };

  // Undo/Redo puede retirar una copia del registro: la selección y la
  // multiselección no deben seguir apuntando a una pieza inexistente.
  useEffect(() => {
    const state = useBlueprintStore.getState();
    if (
      state.selectedPart &&
      isPartInstanceId(state.selectedPart) &&
      !state.extraParts.includes(state.selectedPart)
    ) {
      state.selectPart(null);
      return;
    }
    const groupSelection = state.groupSelection.filter(
      (member) => !isPartInstanceId(member) || state.extraParts.includes(member),
    );
    if (groupSelection.length !== state.groupSelection.length) {
      useBlueprintStore.setState({ groupSelection });
    }
  }, [extraParts, selectedPart, groupSelection]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      // Con la pantalla de inicio abierta, los atajos no deben cambiar el lienzo
      // que está detrás (por ejemplo "n" borraría todo sin querer).
      if (startOpen) return;
      const target = event.target as HTMLElement | null;
      if (
        target?.isContentEditable ||
        target?.tagName === 'INPUT' ||
        target?.tagName === 'SELECT' ||
        target?.tagName === 'TEXTAREA'
      ) return;

      const state = useBlueprintStore.getState();
      const key = event.key.toLowerCase();
      if ((event.metaKey || event.ctrlKey) && key === 'z') {
        event.preventDefault();
        if (event.shiftKey) redo(); else undo();
        return;
      }
      if ((event.metaKey || event.ctrlKey) && key === 'y') {
        event.preventDefault();
        redo();
        return;
      }
      if ((event.metaKey || event.ctrlKey) && key === 'g') {
        event.preventDefault();
        if (event.shiftKey) state.dissolveGroup(); else state.createGroup();
        return;
      }
      if ((event.metaKey || event.ctrlKey) && key === 'd') {
        event.preventDefault();
        if (state.selectedPart) state.duplicatePart(state.selectedPart);
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      if (key === '1') state.setActiveView('front');
      else if (key === '2') state.setActiveView('side');
      else if (key === '3') state.setActiveView('top');
      else if (key === 'g' && event.shiftKey) state.toggleGroupMode();
      else if (key === 'g') state.setField('metadata', 'showGrid', !state.metadata.showGrid);
      else if (key === 'd') state.setField('metadata', 'showDimensions', !state.metadata.showDimensions);
      else if (key === 'h') setPanelsVisible((visible) => !visible);
      else if (key === 'delete' || key === 'backspace') {
        event.preventDefault();
        if (state.selectedPart && state.selectedPart !== 'metadata') {
          state.deletePart(state.selectedPart);
        }
      }
      else if (key === 'n') state.newBlankCanvas();
      else if (key === 'escape') state.selectPart(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [startOpen]);

  const sheetPoint = (event: DragEvent<HTMLDivElement>) =>
    sheetPointFromClient(svgRef.current, event.clientX, event.clientY);

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!event.dataTransfer.types.includes(DND_MIME)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
    const point = sheetPoint(event);
    setDropTarget(point ? viewAtSheetPoint(point, orientation, tank.orientation, metadata.sheetMode) : null);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDropTarget(null);
    const copyBase = event.dataTransfer.getData(DND_COPY_MIME) as BasePartId | '';
    const part = (copyBase || event.dataTransfer.getData(DND_MIME)) as PartId | '';
    const point = sheetPoint(event);
    const view = point ? viewAtSheetPoint(point, orientation, tank.orientation, metadata.sheetMode) : null;
    if (!part || !view || !point) return;
    const anchor = viewPoint(partAnchor(part, view, scene, config), view, scene, orientation);
    const state = useBlueprintStore.getState();
    // Si la pieza base está oculta, soltarla la recupera; si ya existe, crea una copia.
    if (copyBase && config.visibility[copyBase]) {
      state.addPartInstance(view, copyBase as InstanceablePartId, point, anchor);
    } else {
      state.dropPart(view, part, point, anchor);
    }
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-950 text-slate-100">
      <TopToolbar
        scene={scene}
        svgRef={svgRef}
        autosaveStatus={autosaveStatus}
        onOpenStartScreen={() => setStartOpen(true)}
      />
      {recovery && (
        <RecoveryBanner
          savedAt={recovery.savedAt}
          onRecover={recoverSession}
          onDiscard={discardSession}
        />
      )}
      <StartScreen open={startOpen} onClose={() => setStartOpen(false)} />
      <div className="flex min-h-0 flex-1">
        {panelsVisible && <ComponentTree scene={scene} />}
        <BlueprintViewport
          sheetWidth={sheet.width}
          sheetHeight={sheet.height}
          panelsVisible={panelsVisible}
          onTogglePanels={() => setPanelsVisible((visible) => !visible)}
          overlay={<><ReferencePanel /><TransformQuickBar /></>}
        >
          <div
            className="h-full w-full"
            onDragOver={handleDragOver}
            onDragLeave={() => setDropTarget(null)}
            onDrop={handleDrop}
          >
            <BlueprintSheet svgRef={svgRef} dropTarget={dropTarget}>
              <FrontView {...viewProps} />
              <SideView {...viewProps} />
              <TopView {...viewProps} />
            </BlueprintSheet>
          </div>
        </BlueprintViewport>
        {panelsVisible && (editorMode === 'cylinder' ? (
          <CylinderWizard scene={scene} />
        ) : (
          <SidebarInspector scene={scene} />
        ))}
      </div>
    </div>
  );
}
