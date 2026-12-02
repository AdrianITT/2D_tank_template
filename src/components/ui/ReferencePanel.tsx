import { useRef, type DragEvent } from 'react';
import { Eye, EyeOff, ImagePlus, RotateCcw, Trash2 } from 'lucide-react';
import { useBlueprintStore } from '../../store/useBlueprintStore';
import { sheetLayout } from '../../utils/geometry';
import { readReferenceImage } from '../../utils/referenceImage';
import type { ViewKind } from '../../types/blueprint.types';

const VIEW_LABELS: Record<ViewKind, string> = {
  front: 'Frontal',
  side: 'Lateral',
  top: 'Superior',
};

/** Capa de foto/boceto: permite trabajar desde una foto tomada en cualquier ángulo. */
export function ReferencePanel() {
  const reference = useBlueprintStore((state) => state.referenceImage);
  const activeView = useBlueprintStore((state) => state.activeView);
  const sheetOrientation = useBlueprintStore((state) => state.metadata.sheetOrientation);
  const sheetMode = useBlueprintStore((state) => state.metadata.sheetMode);
  const tankOrientation = useBlueprintStore((state) => state.tank.orientation);
  const setReferenceImage = useBlueprintStore((state) => state.setReferenceImage);
  const clearReferenceImage = useBlueprintStore((state) => state.clearReferenceImage);
  const inputRef = useRef<HTMLInputElement>(null);
  const layout = sheetLayout(sheetOrientation, tankOrientation, sheetMode);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const image = await readReferenceImage(file);
      setReferenceImage({
        ...image,
        view: activeView,
        visible: true,
        opacity: 0.45,
        rotation: 0,
        scale: 1,
        x: 0,
        y: 0,
        flipX: false,
        flipY: false,
      });
    } catch (error) {
      window.alert(String(error));
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    void handleFile(event.dataTransfer.files[0]);
  };

  if (!reference.src) {
    return (
      <div
        className="pointer-events-auto absolute right-4 top-4"
        onDragOver={(event) => event.preventDefault()}
        onDrop={handleDrop}
      >
        <button
          type="button"
          title="Cargar una foto o boceto como referencia"
          onClick={() => inputRef.current?.click()}
          className="flex items-center gap-2 rounded-lg border border-slate-700/70 bg-slate-950/85 px-3 py-2 text-[11px] font-semibold text-slate-200 shadow-lg backdrop-blur hover:border-amber-400/60 hover:text-amber-200"
        >
          <ImagePlus size={14} /> Foto / boceto
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(event) => {
            void handleFile(event.target.files?.[0]);
            event.target.value = '';
          }}
        />
      </div>
    );
  }

  return (
    <div
      className="pointer-events-auto absolute right-4 top-4 w-60 overflow-hidden rounded-xl border border-slate-700/70 bg-slate-950/90 shadow-xl backdrop-blur"
      onDragOver={(event) => event.preventDefault()}
      onDrop={handleDrop}
    >
      <div className="flex items-center gap-2 border-b border-slate-700/60 px-3 py-2">
        <ImagePlus size={14} className="shrink-0 text-amber-400" />
        <p className="min-w-0 flex-1 truncate text-[11px] font-semibold text-slate-100" title={reference.name}>
          {reference.name}
        </p>
        <button
          type="button"
          title={reference.visible ? 'Ocultar referencia' : 'Mostrar referencia'}
          onClick={() => setReferenceImage({ visible: !reference.visible })}
          className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          {reference.visible ? <Eye size={13} /> : <EyeOff size={13} />}
        </button>
        <button
          type="button"
          title="Quitar referencia"
          onClick={clearReferenceImage}
          className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-rose-300"
        >
          <Trash2 size={13} />
        </button>
      </div>

      <div className="space-y-3 px-3 py-3 text-[11px] text-slate-300">
        <div className="grid grid-cols-2 gap-2">
          <label className="col-span-2 block">
            <span className="mb-1 block text-[10px] uppercase tracking-wider text-slate-500">Vista de referencia</span>
            <select
              value={reference.view}
              onChange={(event) => setReferenceImage({ view: event.target.value as ViewKind })}
              className="w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] outline-none focus:border-amber-400"
            >
              {(Object.keys(VIEW_LABELS) as ViewKind[]).map((view) => (
                <option key={view} value={view}>{VIEW_LABELS[view]}</option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => setReferenceImage({ flipX: !reference.flipX })}
            className={`rounded-md border px-2 py-1 ${reference.flipX ? 'border-amber-400/60 bg-amber-400/10 text-amber-200' : 'border-slate-700 text-slate-400 hover:text-white'}`}
          >
            Voltear X
          </button>
          <button
            type="button"
            onClick={() => setReferenceImage({ flipY: !reference.flipY })}
            className={`rounded-md border px-2 py-1 ${reference.flipY ? 'border-amber-400/60 bg-amber-400/10 text-amber-200' : 'border-slate-700 text-slate-400 hover:text-white'}`}
          >
            Voltear Y
          </button>
        </div>

        <RangeRow
          label="Rotación"
          min={-180}
          max={180}
          step={1}
          value={reference.rotation}
          onChange={(rotation) => setReferenceImage({ rotation })}
        />
        <RangeRow
          label="Escala"
          min={0.4}
          max={3}
          step={0.05}
          value={reference.scale}
          onChange={(scale) => setReferenceImage({ scale })}
        />
        <RangeRow
          label="Opacidad"
          min={0.1}
          max={1}
          step={0.05}
          value={reference.opacity}
          onChange={(opacity) => setReferenceImage({ opacity })}
        />
        <div className="grid grid-cols-2 gap-2">
          <RangeRow
            label="X"
            min={-400}
            max={400}
            step={5}
            value={reference.x}
            onChange={(x) => setReferenceImage({ x })}
          />
          <RangeRow
            label="Y"
            min={-400}
            max={400}
            step={5}
            value={reference.y}
            onChange={(y) => setReferenceImage({ y })}
          />
        </div>

        <button
          type="button"
          onClick={() =>
            setReferenceImage({
              view: activeView,
              rotation: 0,
              scale: 1,
              x: 0,
              y: 0,
              flipX: false,
              flipY: false,
              visible: true,
            })
          }
          className="flex w-full items-center justify-center gap-1 rounded-md border border-slate-700 py-1.5 text-[11px] text-slate-300 hover:border-sky-400/60 hover:text-sky-200"
        >
          <RotateCcw size={12} /> Ajustar a vista {VIEW_LABELS[activeView]}
        </button>
        <p className="text-[10px] leading-snug text-slate-500">
          Zona disponible: {Math.round(layout.regions[reference.view].x1 - layout.regions[reference.view].x0)} ×{' '}
          {Math.round(layout.regions[reference.view].y1 - layout.regions[reference.view].y0)}. La foto es una guía y no se exporta.
        </p>
      </div>
    </div>
  );
}

function RangeRow({
  label,
  min,
  max,
  step,
  value,
  onChange,
}: {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 flex items-baseline justify-between text-[10px] uppercase tracking-wider text-slate-500">
        {label}
        <span className="font-mono text-slate-300">{value.toFixed(2)}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-700 accent-amber-400"
      />
    </label>
  );
}
