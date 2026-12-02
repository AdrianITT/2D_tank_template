import type { ReactNode, RefObject } from 'react';
import { useBlueprintStore } from '../../store/useBlueprintStore';
import { sheetLayout } from '../../utils/geometry';
import { referenceFitScale } from '../../utils/referenceImage';
import type {
  SheetMetadata,
  ViewKind,
} from '../../types/blueprint.types';

/** Estilos dentro del propio SVG: el archivo exportado se ve idéntico al editor. */
const SHEET_STYLES = `
  .bp-bg { fill: #0a1830; }
  .bp-grid { fill: url(#bp-grid); }
  .bp-frame, .bp-tick { fill: none; stroke: #4b7099; stroke-width: 1; }
  .bp-frame-inner { fill: none; stroke: #89a9c9; stroke-width: 1.2; }
  .bp-zone-box { fill: #12294a; stroke: #6f92b8; stroke-width: 1; }
  .bp-zone-text { fill: #c8dcf2; font: 600 12px Arial, sans-serif; text-anchor: middle; dominant-baseline: middle; }
  .bp-title-label { fill: #7fa2c8; font: 600 10px Arial, sans-serif; letter-spacing: .12em; }
  .bp-title-value { fill: #f2f7ff; font: 700 16px Arial, sans-serif; letter-spacing: .04em; }
  .bp-title-small { fill: #e2edfa; font: 600 12px Arial, sans-serif; }
  .bp-title-note { fill: #8fb0d0; font: 500 10px Arial, sans-serif; letter-spacing: .06em; }
  .bp-view-label { fill: #9fc1e4; font: 700 15px Arial, sans-serif; letter-spacing: .18em; }
  .bp-view-sub { fill: #5f87ae; font: 500 10px Arial, sans-serif; letter-spacing: .12em; }
  .bp-line { fill: none; stroke: #d9e9fb; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
  .bp-thin { stroke-width: .9; }
  .bp-medium { stroke-width: 2.6; }
  .bp-hidden { fill: none; stroke: #7f9fc1; stroke-dasharray: 7 5; stroke-width: 1; }
  .bp-center { stroke: #5b86b4; stroke-dasharray: 14 4 3 4; stroke-width: .8; }
  .bp-fill { fill: rgba(126, 179, 232, .10); stroke: #d9e9fb; stroke-width: 1.6; }
  .bp-hatch { fill: url(#bp-hatch); stroke: #d9e9fb; stroke-width: 1.4; }
  .bp-dim { fill: none; stroke: #79b8ee; stroke-width: .9; }
  .bp-dim-text { fill: #a9d4f7; font: 600 12px Arial, sans-serif; text-anchor: middle; dominant-baseline: middle; }
  .bp-balloon { cursor: grab; }
  .bp-balloon.is-dragging { cursor: grabbing; }
  .bp-balloon-leader { fill: none; stroke: #9fc1e4; stroke-width: 1; }
  .bp-balloon-circle { fill: #0a1830; stroke: #9fc1e4; stroke-width: 1.4; }
  .bp-balloon-text { fill: #e6f1ff; font: 700 10px Arial, sans-serif; text-anchor: middle; dominant-baseline: middle; }
  .bp-balloon.is-selected .bp-balloon-circle { stroke: #38bdf8; stroke-width: 2; }
  .bp-balloon:hover .bp-balloon-circle { stroke: #93c5fd; }
  .bp-part { cursor: grab; }
  .bp-part.is-dragging { cursor: grabbing; }
  .bp-selection { fill: none; stroke: #38bdf8; stroke-width: 1.2; stroke-dasharray: 6 4; }
  .bp-handle { fill: #0a1830; stroke: #38bdf8; stroke-width: 1.6; }
  .bp-handle-scale { cursor: nwse-resize; }
  .bp-handle-rotate { cursor: grab; }
  .bp-handle-hit { cursor: grab; }
  .bp-handle-hit.bp-handle-scale { cursor: nwse-resize; }
  .bp-handle-stem { stroke: #38bdf8; stroke-width: 1; }
  .bp-part.is-rotating, .bp-part.is-rotating .bp-handle-hit { cursor: grabbing; }
  .bp-transform-hud-box { fill: rgba(10, 24, 48, .94); stroke: #38bdf8; stroke-width: 1; }
  .bp-transform-hud-text { fill: #e6f4ff; font: 600 11px Arial, sans-serif; text-anchor: middle; dominant-baseline: middle; }
  .bp-part:hover .bp-line, .bp-part:hover .bp-fill, .bp-part:hover .bp-hatch { stroke: #93c5fd; }
  .bp-part.is-selected .bp-line,
  .bp-part.is-selected .bp-fill,
  .bp-part.is-selected .bp-hatch { stroke: #3b82f6; stroke-width: 2.4; }
  .bp-part.is-selected .bp-fill { fill: rgba(37, 99, 235, .22); }
  .bp-part.is-selected .bp-dim-text { fill: #bfdbfe; }
  .bp-simple-bg { fill: #f7f3ea; }
  .bp-simple-grid { fill: url(#bp-simple-grid); }
  .bp-simple-zone { fill: none; stroke: #cbd5e1; stroke-width: 1; stroke-dasharray: 8 6; }
  .bp-simple-title { fill: #1e293b; font: 700 18px Arial, sans-serif; }
  .bp-simple-sub { fill: #64748b; font: 600 11px Arial, sans-serif; letter-spacing: .1em; }
  .bp-sheet-simple .bp-view-label, .bp-sheet-simple .bp-view-sub { fill: #334155; }
  .bp-sheet-simple .bp-line, .bp-sheet-simple .bp-medium, .bp-sheet-simple .bp-fill { stroke: #1f2937; }
  .bp-sheet-simple .bp-fill { fill: rgba(15, 23, 42, .05); }
  .bp-sheet-simple .bp-thin { stroke: #64748b; }
  .bp-sheet-simple .bp-hidden, .bp-sheet-simple .bp-center { stroke: #94a3b8; }
  .bp-sheet-simple .bp-dim { stroke: #2563eb; }
  .bp-sheet-simple .bp-dim-text { fill: #1d4ed8; }
  .bp-sheet-simple .bp-balloon-circle { fill: #f7f3ea; stroke: #1f2937; }
  .bp-sheet-simple .bp-balloon-text { fill: #1f2937; }
  .bp-sheet-simple .bp-balloon-leader { stroke: #1f2937; }
  .bp-reference-frame { fill: none; stroke: #f59e0b; stroke-width: 2; stroke-dasharray: 10 6; }
  /* Plantilla técnica sobre papel claro: aspecto de dibujo escaneado. */
  .bp-sheet-template .bp-view-label,
  .bp-sheet-template .bp-view-sub { fill: #0f172a; }
  .bp-sheet-template .bp-line,
  .bp-sheet-template .bp-medium,
  .bp-sheet-template .bp-fill { stroke: #111827; }
  .bp-sheet-template .bp-fill { fill: url(#bp-tpl-hatch); }
  .bp-sheet-template .bp-thin { stroke: #475569; }
  .bp-sheet-template .bp-hidden,
  .bp-sheet-template .bp-center { stroke: #94a3b8; }
  .bp-sheet-template .bp-dim { stroke: #2563eb; }
  .bp-sheet-template .bp-dim-text { fill: #1d4ed8; }
  .bp-sheet-template .bp-balloon-circle { fill: #ffffff; stroke: #111827; }
  .bp-sheet-template .bp-balloon-text { fill: #111827; }
  .bp-sheet-template .bp-balloon-leader { stroke: #111827; }
  .bp-tpl-bg { fill: #ffffff; }
  .bp-tpl-grid { fill: url(#bp-simple-grid); }
  .bp-tpl-frame { fill: none; stroke: #0f172a; stroke-width: 1.1; }
  .bp-tpl-line { stroke: #0f172a; stroke-width: .8; }
  .bp-tpl-label { fill: #0f172a; font: 700 8px Arial, sans-serif; letter-spacing: .06em; }
  .bp-tpl-value { fill: #0f172a; font: 500 9px Arial, sans-serif; }
  .bp-tpl-drawing { font: 700 13px Arial, sans-serif; letter-spacing: .06em; }
`;

const ZONE_NUMBERS = ['1', '2', '3', '4'];
const ZONE_LETTERS = ['A', 'B', 'C', 'D'];

interface BlueprintSheetProps {
  children: ReactNode;
  svgRef?: RefObject<SVGSVGElement | null>;
  dropTarget?: ViewKind | null;
}

const DROP_LABELS: Record<ViewKind, string> = {
  front: 'SOLTAR EN VISTA FRONTAL',
  side: 'SOLTAR EN VISTA LATERAL',
  top: 'SOLTAR EN VISTA SUPERIOR',
};

export function BlueprintSheet({ children, svgRef, dropTarget }: BlueprintSheetProps) {
  const metadata = useBlueprintStore((state) => state.metadata);
  const tankOrientation = useBlueprintStore((state) => state.tank.orientation);
  const reference = useBlueprintStore((state) => state.referenceImage);
  const layout = sheetLayout(metadata.sheetOrientation, tankOrientation, metadata.sheetMode);
  const { width, height, outerMargin, innerMargin, titleBlock, regions } = layout;
  const dropRegion = dropTarget ? regions[dropTarget] : null;
  const innerW = width - innerMargin * 2;
  const innerH = height - innerMargin * 2;
  const zoneW = innerW / 4;
  const zoneH = innerH / 4;
  const simple = metadata.sheetMode === 'simple';
  const template = metadata.sheetMode === 'template';
  const referenceRegion = regions[reference.view];
  const referenceFit = referenceFitScale(
    reference.naturalWidth,
    reference.naturalHeight,
    referenceRegion.x1 - referenceRegion.x0,
    referenceRegion.y1 - referenceRegion.y0,
  );
  const referenceTransform = [
    `translate(${(referenceRegion.x0 + referenceRegion.x1) / 2 + reference.x} ${(referenceRegion.y0 + referenceRegion.y1) / 2 + reference.y})`,
    `rotate(${reference.rotation})`,
    `scale(${referenceFit * reference.scale * (reference.flipX ? -1 : 1)} ${referenceFit * reference.scale * (reference.flipY ? -1 : 1)})`,
  ].join(' ');
  const referenceW = reference.naturalWidth * referenceFit * reference.scale;
  const referenceH = reference.naturalHeight * referenceFit * reference.scale;

  return (
    <svg
      ref={svgRef}
      id="office-blueprint"
      xmlns="http://www.w3.org/2000/svg"
      className={simple ? 'bp-sheet-simple' : template ? 'bp-sheet-template' : undefined}
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      height="100%"
      data-sheet-orientation={metadata.sheetOrientation}
      data-sheet-mode={metadata.sheetMode}
      data-tank-orientation={tankOrientation}
      data-sheet-width={width}
      data-sheet-height={height}
      data-sheet-bg={simple ? '#f7f3ea' : template ? '#ffffff' : '#0a1830'}
      role="img"
      aria-label="Plano técnico del tanque"
    >
      <defs>
        <style>{SHEET_STYLES}</style>
        <pattern id="bp-grid-small" width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#1d3a5e" strokeWidth="0.5" />
        </pattern>
        <pattern id="bp-grid" width="50" height="50" patternUnits="userSpaceOnUse">
          <rect width="50" height="50" fill="url(#bp-grid-small)" />
          <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#2a4d76" strokeWidth="0.9" />
        </pattern>
        <pattern id="bp-simple-grid" width="50" height="50" patternUnits="userSpaceOnUse">
          <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#cbd5e1" strokeWidth="0.7" />
        </pattern>
        <pattern id="bp-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="6" stroke="#8fb8dd" strokeWidth="1" />
        </pattern>
        <pattern id="bp-tpl-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="7" stroke="#94a3b8" strokeWidth="0.7" />
        </pattern>
        <marker id="bp-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#79b8ee" />
        </marker>
      </defs>

      {simple ? (
        <g className="bp-sheet-meta" onClick={() => useBlueprintStore.getState().selectPart('metadata')}>
          <rect className="bp-simple-bg" x="0" y="0" width={width} height={height} />
          {metadata.showGrid && <rect className="bp-simple-grid" x="0" y="0" width={width} height={height} />}
          <text className="bp-simple-title" x={innerMargin} y={innerMargin + 16}>{metadata.title}</text>
          <text className="bp-simple-sub" x={innerMargin} y={innerMargin + 36}>
            {metadata.drawingNumber} · {tankOrientation === 'horizontal' ? 'ACOSTADO' : 'PARADO'} · MM
          </text>
          {Object.values(regions).map((region, i) => (
            <rect
              key={i}
              className="bp-simple-zone"
              x={region.x0}
              y={region.y0}
              width={region.x1 - region.x0}
              height={region.y1 - region.y0}
              rx="6"
            />
          ))}
        </g>
      ) : template ? (
        <TemplateSheet
          width={width}
          height={height}
          innerMargin={innerMargin}
          metadata={metadata}
        />
      ) : (
        <>
          <rect className="bp-bg" x="0" y="0" width={width} height={height} />
          {metadata.showGrid && (
            <rect className="bp-grid" x={outerMargin} y={outerMargin} width={width - outerMargin * 2} height={height - outerMargin * 2} />
          )}

          <rect className="bp-frame" x={outerMargin} y={outerMargin} width={width - outerMargin * 2} height={height - outerMargin * 2} />
          <rect className="bp-frame-inner" x={innerMargin} y={innerMargin} width={innerW} height={innerH} />

          {ZONE_NUMBERS.map((label, i) => {
            const cx = innerMargin + zoneW * (i + 0.5);
            return (
              <g key={`num-${label}`}>
                <rect className="bp-zone-box" x={cx - 11} y={innerMargin - 1} width="22" height="22" />
                <text className="bp-zone-text" x={cx} y={innerMargin + 10}>{label}</text>
                <rect className="bp-zone-box" x={cx - 11} y={innerMargin + innerH - 21} width="22" height="22" />
                <text className="bp-zone-text" x={cx} y={innerMargin + innerH - 10}>{label}</text>
              </g>
            );
          })}
          {ZONE_LETTERS.map((label, i) => {
            const cy = innerMargin + zoneH * (i + 0.5);
            return (
              <g key={`letter-${label}`}>
                <rect className="bp-zone-box" x={innerMargin - 1} y={cy - 11} width="22" height="22" />
                <text className="bp-zone-text" x={innerMargin + 10} y={cy}>{label}</text>
                <rect className="bp-zone-box" x={width - innerMargin - 21} y={cy - 11} width="22" height="22" />
                <text className="bp-zone-text" x={width - innerMargin - 10} y={cy}>{label}</text>
              </g>
            );
          })}
        </>
      )}

      {reference.visible && reference.src && (
        <g data-reference-image="true" pointerEvents="none" opacity={reference.opacity}>
          <g transform={referenceTransform}>
            <image
              href={reference.src}
              x={-reference.naturalWidth / 2}
              y={-reference.naturalHeight / 2}
              width={reference.naturalWidth}
              height={reference.naturalHeight}
              preserveAspectRatio="xMidYMid meet"
            />
            <rect
              className="bp-reference-frame"
              x={-referenceW / 2}
              y={-referenceH / 2}
              width={referenceW}
              height={referenceH}
            />
          </g>
        </g>
      )}

      {children}

      {dropRegion && dropTarget && (
        <g pointerEvents="none">
          <rect
            x={dropRegion.x0}
            y={dropRegion.y0}
            width={dropRegion.x1 - dropRegion.x0}
            height={dropRegion.y1 - dropRegion.y0}
            fill="rgba(56, 189, 248, 0.08)"
            stroke="#38bdf8"
            strokeWidth="2"
            strokeDasharray="9 6"
            rx="8"
          />
          <text className="bp-view-label" x={(dropRegion.x0 + dropRegion.x1) / 2} y={dropRegion.y0 + 26} textAnchor="middle">
            {DROP_LABELS[dropTarget]}
          </text>
        </g>
      )}

      {!simple && !template && (
      <g className="bp-part" onClick={() => useBlueprintStore.getState().selectPart('metadata')}>
        <rect x={titleBlock.x} y={titleBlock.y} width={titleBlock.width} height={titleBlock.height} fill="#0e2240" stroke="#7ea3c9" strokeWidth="1.4" />
        <line x1={titleBlock.x} y1={titleBlock.y + 44} x2={titleBlock.x + titleBlock.width} y2={titleBlock.y + 44} stroke="#7ea3c9" />
        <line x1={titleBlock.x} y1={titleBlock.y + 78} x2={titleBlock.x + titleBlock.width} y2={titleBlock.y + 78} stroke="#4b7099" />
        <line x1={titleBlock.x} y1={titleBlock.y + 112} x2={titleBlock.x + titleBlock.width} y2={titleBlock.y + 112} stroke="#4b7099" />
        <line x1={titleBlock.x} y1={titleBlock.y + 146} x2={titleBlock.x + titleBlock.width} y2={titleBlock.y + 146} stroke="#4b7099" />
        <line x1={titleBlock.x + 200} y1={titleBlock.y + 44} x2={titleBlock.x + 200} y2={titleBlock.y + 146} stroke="#4b7099" />

        <text className="bp-title-label" x={titleBlock.x + 12} y={titleBlock.y + 17}>TÍTULO</text>
        <text className="bp-title-value" x={titleBlock.x + 12} y={titleBlock.y + 36}>{metadata.title}</text>

        <text className="bp-title-label" x={titleBlock.x + 12} y={titleBlock.y + 57}>DIBUJO N.º</text>
        <text className="bp-title-small" x={titleBlock.x + 12} y={titleBlock.y + 73}>{metadata.drawingNumber}</text>
        <text className="bp-title-label" x={titleBlock.x + 212} y={titleBlock.y + 57}>REV.</text>
        <text className="bp-title-small" x={titleBlock.x + 212} y={titleBlock.y + 73}>{metadata.revision}</text>

        <text className="bp-title-label" x={titleBlock.x + 12} y={titleBlock.y + 91}>DISEÑADO POR</text>
        <text className="bp-title-label" x={titleBlock.x + 212} y={titleBlock.y + 91}>FECHA</text>
        <text className="bp-title-small" x={titleBlock.x + 12} y={titleBlock.y + 107}>{metadata.designedBy}</text>
        <text className="bp-title-small" x={titleBlock.x + 212} y={titleBlock.y + 107}>{metadata.date}</text>

        <text className="bp-title-label" x={titleBlock.x + 12} y={titleBlock.y + 125}>ESCALA</text>
        <text className="bp-title-small" x={titleBlock.x + 212} y={titleBlock.y + 141}>{metadata.scaleLabel}</text>

        <text className="bp-title-note" x={titleBlock.x + 12} y={titleBlock.y + 165}>
          TANQUE {tankOrientation === 'horizontal' ? 'ACOSTADO' : 'PARADO'} · DIMENSIONES EN MM
        </text>
        <text className="bp-title-note" x={titleBlock.x + 12} y={titleBlock.y + 179}>
          PROYECCIÓN ORTOGRÁFICA · TERCER ÁNGULO · ISO A {metadata.sheetOrientation === 'landscape' ? 'APAISSADA' : 'VERTICAL'}
        </text>
      </g>
      )}
    </svg>
  );
}

interface TemplateSheetProps {
  width: number;
  height: number;
  innerMargin: number;
  metadata: SheetMetadata;
}

/** Parte las cadenas largas del rotulado para que no se salgan de la tabla. */
function wrapLabel(value: string, maxChars = 30): string[] {
  const words = value.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > maxChars && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

/**
 * Hoja clara de la plantilla técnica: marco, retícula y cajetín. El contenido
 * (vistas, cotas y globos) se dibuja encima con `ViewAssemblage`.
 */
function TemplateSheet({ width, height, innerMargin, metadata }: TemplateSheetProps) {
  const outer = innerMargin - 12;
  const blockW = Math.min(460, width * 0.34);
  const t = { x: width - innerMargin - blockW, y: height - innerMargin - 132, width: blockW, height: 132 };
  const split = t.x + Math.round(blockW * 0.5);

  return (
    <g className="bp-sheet-meta" onClick={() => useBlueprintStore.getState().selectPart('metadata')}>
      <rect className="bp-tpl-bg" x="0" y="0" width={width} height={height} />
      {metadata.showGrid && <rect className="bp-tpl-grid" x={outer} y={outer} width={width - outer * 2} height={height - outer * 2} />}
      <rect className="bp-tpl-frame" x={outer} y={outer} width={width - outer * 2} height={height - outer * 2} />
      <rect className="bp-tpl-frame" x={innerMargin} y={innerMargin} width={width - innerMargin * 2} height={height - innerMargin * 2} />

      <g>
        <rect x={t.x} y={t.y} width={t.width} height={t.height} fill="#ffffff" className="bp-tpl-frame" />
        <text className="bp-tpl-drawing" x={t.x + 10} y={t.y + 18}>{metadata.title}</text>
        <text className="bp-tpl-label" x={t.x + 10} y={t.y + 32}>
          {`${metadata.drawingNumber} · ESCALA ${metadata.scaleLabel} · REV. ${metadata.revision}`}
        </text>
        {[38, 70, 98, 118].map((dy) => (
          <line key={dy} className="bp-tpl-line" x1={t.x} y1={t.y + dy} x2={t.x + t.width} y2={t.y + dy} />
        ))}
        <line className="bp-tpl-line" x1={split} y1={t.y + 38} x2={split} y2={t.y + 118} />

        <text className="bp-tpl-label" x={t.x + 10} y={t.y + 50}>CENTRO DE TRABAJO</text>
        <text className="bp-tpl-value" x={t.x + 10} y={t.y + 62}>{wrapLabel(metadata.company)[0]}</text>
        <text className="bp-tpl-label" x={split + 10} y={t.y + 50}>IDENTIFICACIÓN</text>
        <text className="bp-tpl-value" x={split + 10} y={t.y + 62}>{metadata.equipmentId}</text>

        <text className="bp-tpl-label" x={t.x + 10} y={t.y + 80}>UBICACIÓN DEL EQUIPO</text>
        <text className="bp-tpl-value" x={t.x + 10} y={t.y + 92}>{metadata.location}</text>
        <text className="bp-tpl-label" x={split + 10} y={t.y + 80}>FABRICANTE</text>
        <text className="bp-tpl-value" x={split + 10} y={t.y + 92}>{metadata.manufacturer}</text>

        <text className="bp-tpl-label" x={t.x + 10} y={t.y + 106}>INGENIERO</text>
        <text className="bp-tpl-value" x={t.x + 10} y={t.y + 116}>{metadata.engineer}</text>
        <text className="bp-tpl-label" x={split + 10} y={t.y + 106}>MATERIAL</text>
        <text className="bp-tpl-value" x={split + 10} y={t.y + 116}>{metadata.material}</text>

        <text className="bp-tpl-value" x={t.x + 10} y={t.y + 128}>PROYECCIÓN ORTOGRÁFICA · MM</text>
        <text className="bp-tpl-label" x={t.x + t.width - 10} y={t.y + 128} textAnchor="end">
          5   8   7   6   5   4   3   2   1
        </text>
      </g>
    </g>
  );
}
