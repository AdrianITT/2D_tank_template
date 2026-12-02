import { useRef, useSyncExternalStore, type ReactNode, type RefObject } from 'react';
import {
  Cylinder as CylinderIcon,
  Download,
  Eraser,
  FileCode2,
  FileJson,
  Group,
  Image,
  LayoutTemplate,
  MoveHorizontal,
  MoveVertical,
  RectangleHorizontal,
  RectangleVertical,
  Redo2,
  RotateCcw,
  Undo2,
  Upload,
} from 'lucide-react';
import { buildPreset, PRESETS } from '../../model/presets';
import { redo, undo, useBlueprintStore } from '../../store/useBlueprintStore';
import { exportJson, exportPng, exportSvg, importJson } from '../../utils/exportBlueprint';
import { exportDxf } from '../../utils/dxf';
import type { AutosaveStatus } from '../../utils/autosave';
import type { Scene } from '../../utils/geometry';
import type { BlueprintConfig } from '../../types/blueprint.types';

const subscribeTemporal = (callback: () => void) => useBlueprintStore.temporal.subscribe(callback);

export function TopToolbar({
  scene,
  svgRef,
  autosaveStatus,
  onOpenStartScreen,
}: {
  scene: Scene;
  svgRef: RefObject<SVGSVGElement | null>;
  autosaveStatus: AutosaveStatus;
  onOpenStartScreen: () => void;
}) {
  const applyConfig = useBlueprintStore((state) => state.applyConfig);
  const resetConfig = useBlueprintStore((state) => state.resetConfig);
  const newBlankCanvas = useBlueprintStore((state) => state.newBlankCanvas);
  const setField = useBlueprintStore((state) => state.setField);
  const orientation = useBlueprintStore((state) => state.metadata.sheetOrientation);
  const sheetMode = useBlueprintStore((state) => state.metadata.sheetMode);
  const tankOrientation = useBlueprintStore((state) => state.tank.orientation);
  const groupMode = useBlueprintStore((state) => state.groupMode);
  const toggleGroupMode = useBlueprintStore((state) => state.toggleGroupMode);
  const editorMode = useBlueprintStore((state) => state.editorMode);
  const setEditorMode = useBlueprintStore((state) => state.setEditorMode);
  const fileRef = useRef<HTMLInputElement>(null);

  const canUndo = useSyncExternalStore(
    subscribeTemporal,
    () => useBlueprintStore.temporal.getState().pastStates.length > 0,
    () => false,
  );
  const canRedo = useSyncExternalStore(
    subscribeTemporal,
    () => useBlueprintStore.temporal.getState().futureStates.length > 0,
    () => false,
  );

  const currentConfig = (): BlueprintConfig => {
    const state = useBlueprintStore.getState();
    return {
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
    };
  };

  const handleImport = async (file: File | undefined) => {
    if (!file) return;
    try {
      const result = await importJson(file);
      applyConfig(result.config);
      if (result.warnings.length > 0) {
        const preview = result.warnings.slice(0, 8).join('\n');
        const rest = result.warnings.length > 8 ? `\n… y ${result.warnings.length - 8} más.` : '';
        window.alert(`Configuración importada con advertencias:\n\n${preview}${rest}`);
      }
    } catch (error) {
      window.alert(`No se pudo importar la configuración: ${String(error)}`);
    }
  };

  const withSvg = (action: (svg: SVGSVGElement) => void) => {
    if (svgRef.current) action(svgRef.current);
  };

  return (
    <header className="flex min-h-14 shrink-0 flex-wrap items-center gap-2 border-b border-slate-700/60 bg-slate-950/90 px-4 py-1.5">
      <div className="mr-2 flex min-w-0 items-center gap-2">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-sky-500/15 text-sky-400 ring-1 ring-sky-400/30">
          <FileCode2 size={17} />
        </span>
        <div className="min-w-0 leading-tight">
          <p className="truncate text-xs font-semibold text-slate-100">CAD 2D · Tanque paramétrico</p>
          <p className="truncate text-[10px] text-slate-500">Generador de planos ortogonales</p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-700/60 bg-slate-900/70 p-1">
        <ToolButton title="Deshacer" disabled={!canUndo} onClick={undo}><Undo2 size={15} /></ToolButton>
        <ToolButton title="Rehacer" disabled={!canRedo} onClick={redo}><Redo2 size={15} /></ToolButton>
        <ToolButton title="Nuevo lienzo en blanco" onClick={newBlankCanvas}><Eraser size={15} /></ToolButton>
        <ToolButton title="Restablecer valores" onClick={resetConfig}><RotateCcw size={15} /></ToolButton>
        <ToolButton
          title="Modo grupo: selecciona varias piezas y muévelas juntas (Mayús+G)"
          active={groupMode}
          onClick={toggleGroupMode}
        >
          <Group size={15} />
        </ToolButton>
      </div>

      <button
        type="button"
        onClick={onOpenStartScreen}
        title="Elegir plantilla o empezar en blanco"
        className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-sky-400/30 bg-sky-500/10 px-2.5 text-[11px] font-semibold text-sky-200 transition hover:border-sky-300/60 hover:bg-sky-500/20"
      >
        <LayoutTemplate size={14} />
        Plantillas
      </button>

      <select
        aria-label="Preset"
        defaultValue=""
        onChange={(event) => {
          const preset = PRESETS.find((item) => item.id === event.target.value);
          if (preset) applyConfig(buildPreset(preset));
          event.target.value = '';
        }}
        className="max-w-[220px] shrink-0 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-300 outline-none focus:border-sky-500"
      >
        <option value="" disabled>Presets…</option>
        {PRESETS.map((preset) => (
          <option key={preset.id} value={preset.id}>{preset.label}</option>
        ))}
      </select>

      <div className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-700/60 bg-slate-900/70 p-1">
        <ToolButton
          title="Plantilla vertical"
          active={orientation === 'portrait'}
          onClick={() => setField('metadata', 'sheetOrientation', 'portrait')}
        >
          <RectangleVertical size={15} />
        </ToolButton>
        <ToolButton
          title="Plantilla apaisada"
          active={orientation === 'landscape'}
          onClick={() => setField('metadata', 'sheetOrientation', 'landscape')}
        >
          <RectangleHorizontal size={15} />
        </ToolButton>
      </div>

      <div className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-700/60 bg-slate-900/70 p-1">
        <ToolButton
          title="Hoja ISO completa"
          autoWidth
          active={sheetMode === 'iso'}
          onClick={() => setField('metadata', 'sheetMode', 'iso')}
        >
          <span className="text-[10px] font-bold">ISO</span>
        </ToolButton>
        <ToolButton
          title="Hoja simple de muestreo"
          autoWidth
          active={sheetMode === 'simple'}
          onClick={() => setField('metadata', 'sheetMode', 'simple')}
        >
          <span className="text-[10px] font-bold">SIMPLE</span>
        </ToolButton>
        <ToolButton
          title="Plantilla técnica sobre hoja clara"
          autoWidth
          active={sheetMode === 'template'}
          onClick={() => setField('metadata', 'sheetMode', 'template')}
        >
          <span className="text-[10px] font-bold">TÉCNICA</span>
        </ToolButton>
      </div>

      <div className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-700/60 bg-slate-900/70 p-1">
        <ToolButton
          title="Modo libre: arrastrar y soltar piezas en el plano"
          active={editorMode === 'free'}
          onClick={() => setEditorMode('free')}
        >
          <MoveVertical size={15} />
        </ToolButton>
        <ToolButton
          title="Cilindro paramétrico: medidas y ángulos"
          active={editorMode === 'cylinder'}
          onClick={() => setEditorMode('cylinder')}
        >
          <CylinderIcon size={15} />
        </ToolButton>
      </div>

      <div className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-700/60 bg-slate-900/70 p-1">
        <ToolButton
          title="Tanque parado"
          active={tankOrientation === 'upright'}
          onClick={() => setField('tank', 'orientation', 'upright')}
        >
          <MoveVertical size={15} />
        </ToolButton>
        <ToolButton
          title="Tanque acostado"
          active={tankOrientation === 'horizontal'}
          onClick={() => setField('tank', 'orientation', 'horizontal')}
        >
          <MoveHorizontal size={15} />
        </ToolButton>
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-700/60 bg-slate-900/70 px-2.5 py-1.5">
        <span
          className={`h-1.5 w-1.5 shrink-0 rounded-full ${
            autosaveStatus === 'saved'
              ? 'bg-emerald-400'
              : autosaveStatus === 'saving'
                ? 'bg-amber-400'
                : autosaveStatus === 'error'
                  ? 'bg-rose-400'
                  : 'bg-slate-500'
          }`}
        />
        <span
          className="whitespace-nowrap text-[10px] text-slate-400"
          title={
            autosaveStatus === 'error'
              ? 'No se pudo guardar en el navegador. Exporta el JSON como respaldo.'
              : 'El borrador se guarda en este navegador; la foto de referencia no se guarda.'
          }
        >
          {autosaveStatus === 'saved'
            ? 'Guardado local'
            : autosaveStatus === 'saving'
              ? 'Guardando…'
              : autosaveStatus === 'error'
                ? 'Sin guardar'
                : 'Sin cambios'}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-700/60 bg-slate-900/70 p-1">
        <ToolButton title="Exportar SVG" onClick={() => withSvg((svg) => exportSvg(svg, 'plano-tanque.svg'))}>
          <FileCode2 size={15} />
        </ToolButton>
        <ToolButton title="Exportar PNG 300 DPI" onClick={() => withSvg((svg) => void exportPng(svg, 'plano-tanque.png'))}>
          <Image size={15} />
        </ToolButton>
        <ToolButton title="Exportar DXF" onClick={() => exportDxf(currentConfig(), scene, 'plano-tanque.dxf')}>
          <Download size={15} />
        </ToolButton>
        <ToolButton title="Guardar JSON" onClick={() => exportJson(currentConfig(), 'configuracion-tanque.json')}>
          <FileJson size={15} />
        </ToolButton>
        <ToolButton title="Cargar JSON" onClick={() => fileRef.current?.click()}>
          <Upload size={15} />
        </ToolButton>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(event) => {
            void handleImport(event.target.files?.[0]);
            event.target.value = '';
          }}
        />
      </div>
    </header>
  );
}

function ToolButton({
  title,
  disabled,
  active,
  autoWidth,
  onClick,
  children,
}: {
  title: string;
  disabled?: boolean;
  active?: boolean;
  /** Deja que el botón crezca con su contenido (para etiquetas de texto). */
  autoWidth?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={`grid h-8 place-items-center rounded-md transition-colors disabled:cursor-not-allowed disabled:opacity-30 ${
        autoWidth ? 'min-w-8 whitespace-nowrap px-2' : 'w-8'
      } ${
        active
          ? 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/40'
          : 'text-slate-300 hover:bg-slate-700/70 hover:text-white'
      }`}
    >
      {children}
    </button>
  );
}
