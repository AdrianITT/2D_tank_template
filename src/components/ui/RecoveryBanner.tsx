interface RecoveryBannerProps {
  savedAt: number;
  onRecover: () => void;
  onDiscard: () => void;
}

function formatSavedAt(savedAt: number): string {
  try {
    return new Intl.DateTimeFormat('es-MX', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(savedAt));
  } catch {
    return new Date(savedAt).toLocaleString();
  }
}

/**
 * Aviso no invasivo de sesión previa. No se aplica nada hasta que la persona
 * elige recuperar: el borrador puede ser más viejo que la sesión actual.
 */
export function RecoveryBanner({ savedAt, onRecover, onDiscard }: RecoveryBannerProps) {
  return (
    <div
      role="status"
      className="fixed left-1/2 top-16 z-50 w-[min(92vw,460px)] -translate-x-1/2 rounded-xl border border-sky-400/30 bg-slate-900/95 p-4 shadow-2xl shadow-black/50 backdrop-blur"
    >
      <p className="text-xs font-semibold text-slate-100">Sesión anterior encontrada</p>
      <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
        Hay un borrador guardado el {formatSavedAt(savedAt)}. Recuperarlo reemplaza el lienzo actual.
      </p>
      <div className="mt-3 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onDiscard}
          className="rounded-lg border border-slate-700 px-3 py-1.5 text-[11px] font-medium text-slate-300 transition hover:border-slate-500 hover:text-slate-100"
        >
          Descartar
        </button>
        <button
          type="button"
          onClick={onRecover}
          className="rounded-lg bg-sky-500 px-3 py-1.5 text-[11px] font-semibold text-slate-950 transition hover:bg-sky-400"
        >
          Recuperar sesión
        </button>
      </div>
    </div>
  );
}
