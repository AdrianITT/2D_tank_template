import { useEffect } from 'react';
import { ArrowRight, Eraser, FileCode2, LayoutTemplate, X } from 'lucide-react';
import { buildPreset, PRESETS, type Preset } from '../../model/presets';
import { useBlueprintStore } from '../../store/useBlueprintStore';

/** Texto breve para la tarjeta; el `label` del preset sigue siendo la fuente del nombre. */
const PRESET_DESCRIPTIONS: Record<string, string> = {
  standard: 'Tanque vertical Ø650 × 1450 con orejas de izaje y tapón de drenaje.',
  quick: 'Hoja simple sin cuadrícula ni cotas, para muestrear o calcar una foto.',
  compact: 'Tanque compacto Ø500 × 1050 con boquilla y tubería ajustadas.',
  tall: 'Tanque alto Ø800 × 1900, pensado para piezas grandes.',
  horizontal: 'Tanque acostado Ø650 con hoja apaisada y vista frontal alargada.',
  'template-new': 'Plantilla técnica clara con las medidas del ejemplo y escala 1:4.',
  'horizontal-poly': 'Tanque acostado poligonal Ø800 con cuerpo de cinco caras.',
};

/** El lienzo en blanco no es una plantilla: se ofrece aparte, como "ninguna". */
const TEMPLATES = PRESETS.filter((preset) => preset.id !== 'blank');

interface StartScreenProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Elección de arranque: una plantilla lista para editar o un lienzo vacío.
 * No guarda estado propio; aplica el mismo `buildPreset`/`newBlankCanvas` que
 * la barra superior y el preset de la paleta.
 */
export function StartScreen({ open, onClose }: StartScreenProps) {
  const applyConfig = useBlueprintStore((state) => state.applyConfig);
  const newBlankCanvas = useBlueprintStore((state) => state.newBlankCanvas);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const startBlank = () => {
    newBlankCanvas();
    onClose();
  };

  const startTemplate = (preset: Preset) => {
    applyConfig(buildPreset(preset));
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[70] overflow-y-auto bg-slate-950/80 p-4 backdrop-blur-sm sm:p-6"
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="start-title"
        className="mx-auto my-auto w-full max-w-6xl overflow-hidden rounded-3xl border border-slate-700/70 bg-slate-950 shadow-2xl shadow-black/60"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-800 px-5 py-4 sm:px-7">
          <div>
            <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-400">
              <LayoutTemplate size={14} /> Inicio
            </p>
            <h2 id="start-title" className="mt-1 text-xl font-semibold text-slate-50">
              ¿Cómo quieres empezar?
            </h2>
            <p className="mt-1 max-w-2xl text-[11px] leading-relaxed text-slate-400">
              Elige una plantilla con piezas y medidas de ejemplo, o empieza sin ninguna.
              Después puedes cambiarla desde la barra superior o deshacer.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            title="Continuar con el ejemplo actual"
            aria-label="Continuar con el ejemplo actual"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-slate-700 text-slate-400 transition hover:border-slate-500 hover:text-slate-100"
          >
            <X size={16} />
          </button>
        </header>

        <div className="grid gap-4 p-5 sm:p-7 md:grid-cols-[minmax(0,0.75fr)_minmax(0,2fr)]">
          <section className="flex flex-col gap-3">
            <h3 className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
              Sin plantilla
            </h3>
            <button
              type="button"
              onClick={startBlank}
              className="group flex flex-1 flex-col items-start gap-3 rounded-2xl border border-dashed border-slate-600 bg-slate-900/60 p-5 text-left transition hover:border-sky-400/70 hover:bg-slate-900"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-800 text-slate-300 ring-1 ring-slate-600 transition group-hover:text-sky-300 group-hover:ring-sky-400/40">
                <Eraser size={19} />
              </span>
              <span className="text-sm font-semibold text-slate-100">Lienzo en blanco</span>
              <span className="text-[11px] leading-relaxed text-slate-400">
                Hoja simple, sin piezas ni cotas. Ideal si vas a dibujar desde cero o
                calcar una foto.
              </span>
              <span className="mt-auto inline-flex items-center gap-1 text-[11px] font-semibold text-sky-400">
                Empezar en blanco <ArrowRight size={12} />
              </span>
            </button>
          </section>

          <section className="flex flex-col gap-3">
            <h3 className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
              Con plantilla
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              {TEMPLATES.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => startTemplate(preset)}
                  className="group flex flex-col items-start gap-2 rounded-2xl border border-slate-700/80 bg-slate-900/70 p-4 text-left transition hover:border-sky-400/60 hover:bg-slate-800/80"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-sky-500/10 text-sky-400 ring-1 ring-sky-400/20">
                    <FileCode2 size={17} />
                  </span>
                  <span className="text-sm font-semibold leading-snug text-slate-100">
                    {preset.label}
                  </span>
                  <span className="text-[11px] leading-relaxed text-slate-400">
                    {PRESET_DESCRIPTIONS[preset.id] ?? 'Configuración de ejemplo lista para editar.'}
                  </span>
                  <span className="mt-auto inline-flex items-center gap-1 pt-1 text-[11px] font-semibold text-sky-400 opacity-70 transition group-hover:opacity-100">
                    Usar plantilla <ArrowRight size={12} />
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 px-5 py-3 text-[10px] text-slate-500 sm:px-7">
          <span>La plantilla reemplaza el lienzo actual; puedes recuperarlo con Deshacer.</span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 px-3 py-1.5 text-[11px] font-medium text-slate-300 transition hover:border-slate-500 hover:text-slate-100"
          >
            Seguir con el ejemplo actual
          </button>
        </footer>
      </div>
    </div>
  );
}
