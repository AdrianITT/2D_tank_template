import type { ReactNode } from 'react';
import {
  Maximize2,
  Minus,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { TransformComponent, TransformWrapper } from 'react-zoom-pan-pinch';

interface BlueprintViewportProps {
  children: ReactNode;
  sheetWidth: number;
  sheetHeight: number;
  panelsVisible: boolean;
  onTogglePanels: () => void;
  /** Controles flotantes que no deben escalar con el zoom del plano. */
  overlay?: ReactNode;
}

export function BlueprintViewport({
  children,
  sheetWidth,
  sheetHeight,
  panelsVisible,
  onTogglePanels,
  overlay,
}: BlueprintViewportProps) {
  const landscape = sheetWidth >= sheetHeight;

  return (
    <main className="relative min-w-0 flex-1 overflow-hidden bg-slate-900/40">
      <TransformWrapper
        initialScale={1}
        minScale={0.35}
        maxScale={4}
        centerOnInit
        limitToBounds={false}
        wheel={{ step: 0.12 }}
        panning={{ excluded: ['bp-part'] }}
      >
        {({ zoomIn, zoomOut, resetTransform, centerView }) => (
          <>
            <TransformComponent
              wrapperClass="h-full w-full"
              contentClass="h-full w-full"
              wrapperStyle={{ width: '100%', height: '100%' }}
              contentStyle={{ width: '100%', height: '100%' }}
            >
              <div className="grid h-full w-full place-items-center p-4">
                <div
                  className="max-h-full max-w-full shadow-2xl shadow-black/50 ring-1 ring-slate-600/60"
                  style={{
                    aspectRatio: `${sheetWidth} / ${sheetHeight}`,
                    ...(landscape
                      ? { width: '100%', height: 'auto' }
                      : { height: '100%', width: 'auto' }),
                  }}
                >
                  {children}
                </div>
              </div>
            </TransformComponent>

            {overlay}

            <div className="pointer-events-none absolute left-4 top-4 rounded-lg border border-slate-700/60 bg-slate-950/80 px-3 py-2 text-[10px] leading-relaxed text-slate-400 backdrop-blur">
              Arrastra una pieza para moverla · <strong className="font-semibold text-slate-300">Shift + arrastra</strong> para girarla
              <br />
              Tiradores al pasar el mouse · Alt al girar = pasos de 15° · barra inferior = giro rápido
              <br />
              Vistas ligadas: la pieza se mueve en frontal, lateral y superior · candado de la barra para separarlas
              <br />
              Rueda = zoom · arrastra el fondo = desplazar
            </div>

            <div className="absolute bottom-4 right-4 flex flex-col gap-1 rounded-xl border border-slate-700/70 bg-slate-950/85 p-1 shadow-lg backdrop-blur">
              <ViewportButton title="Acercar" onClick={() => zoomIn(0.25)}><Plus size={15} /></ViewportButton>
              <ViewportButton title="Alejar" onClick={() => zoomOut(0.25)}><Minus size={15} /></ViewportButton>
              <ViewportButton title="Ajustar a pantalla" onClick={() => centerView(1)}><Maximize2 size={15} /></ViewportButton>
              <ViewportButton title="Restablecer zoom" onClick={() => resetTransform()}><RotateCcw size={15} /></ViewportButton>
              <ViewportButton
                title={panelsVisible ? 'Ocultar paneles' : 'Mostrar paneles'}
                onClick={onTogglePanels}
              >
                {panelsVisible ? <PanelLeftClose size={15} /> : <PanelLeftOpen size={15} />}
              </ViewportButton>
            </div>
          </>
        )}
      </TransformWrapper>
    </main>
  );
}

function ViewportButton({
  title,
  onClick,
  children,
}: {
  title: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className="grid h-8 w-8 place-items-center rounded-lg text-slate-300 hover:bg-slate-700/70 hover:text-white"
    >
      {children}
    </button>
  );
}
