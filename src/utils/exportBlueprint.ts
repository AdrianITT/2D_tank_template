import { validateConfig } from '../model/configValidation';
import { SHEET } from './geometry';
import type {
  BlueprintConfig,
  PartId,
  ViewKind,
  ViewPlacement,
} from '../types/blueprint.types';

const SVG_NS = 'http://www.w3.org/2000/svg';

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/** La hoja lleva sus medidas en el SVG, así que la exportación no adivina. */
function sheetSize(svg: SVGSVGElement) {
  return {
    width: Number(svg.getAttribute('data-sheet-width')) || SHEET.width,
    height: Number(svg.getAttribute('data-sheet-height')) || SHEET.height,
  };
}

export function serializeSvg(svg: SVGSVGElement): string {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  const { width, height } = sheetSize(svg);
  clone.setAttribute('xmlns', SVG_NS);
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));
  clone.removeAttribute('style');
  // La selección, los tiradores y la foto de referencia son ayuda de edición.
  clone.querySelectorAll('.bp-handle, .bp-handle-hit, .bp-selection, .bp-handle-stem, .bp-transform-hud').forEach((node) => node.remove());
  clone.querySelectorAll('[data-reference-image]').forEach((node) => node.remove());
  clone.querySelectorAll('.is-selected, .is-dragging').forEach((node) => {
    node.setAttribute('class', (node.getAttribute('class') ?? '').replace(/\bis-(selected|dragging)\b/g, '').trim());
  });
  return new XMLSerializer().serializeToString(clone);
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportSvg(svg: SVGSVGElement, filename: string) {
  const markup = serializeSvg(svg);
  downloadBlob(new Blob([markup], { type: 'image/svg+xml;charset=utf-8' }), filename);
}

/** 300 DPI sobre la plantilla activa: 3000 × 4242 o 4242 × 3000 px. */
export async function exportPng(svg: SVGSVGElement, filename: string, scale = 3) {
  const { width, height } = sheetSize(svg);
  const markup = serializeSvg(svg);
  const url = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml;charset=utf-8' }));
  const image = new Image();
  image.decoding = 'async';

  try {
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('No se pudo rasterizar el SVG'));
      image.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D no disponible');
    ctx.fillStyle = svg.getAttribute('data-sheet-bg') ?? '#0a1830';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

    const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!png) throw new Error('No se pudo generar el PNG');
    downloadBlob(png, filename);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function exportJson(config: BlueprintConfig, filename: string) {
  const payload = { format: 'tank-blueprint-cad', version: 1, config };
  downloadBlob(
    new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
    filename,
  );
}

export interface ImportResult {
  config: BlueprintConfig;
  warnings: string[];
}

/**
 * Importación validada: las secciones recuperables se corrigen con advertencia
 * y los errores estructurales se devuelven para que la UI los muestre.
 */
export async function importJson(file: File): Promise<ImportResult> {
  const parsed: unknown = JSON.parse(await file.text());
  const result = validateConfig(parsed);
  if (result.errors.length > 0) {
    throw new Error(result.errors.join(' '));
  }

  const config = result.config;
  const source = isRecord(parsed) && isRecord(parsed.config)
    ? parsed.config
    : parsed as Record<string, unknown>;

  // Un JSON anterior guardaba la tubería como una sola pieza `lowerLoop`.
  // Se traslada a los tres tramos para no perder visibilidad ni transform.
  const pipeParts: PartId[] = ['upperPipe', 'verticalPipe', 'lowerPipe'];
  const legacyVisibility = isRecord(source.visibility) ? source.visibility : null;
  if (legacyVisibility?.lowerLoop === false) {
    pipeParts.forEach((part) => { config.visibility[part] = false; });
  }

  if (isRecord(source.placements)) {
    for (const view of Object.keys(source.placements) as ViewKind[]) {
      const byPart = source.placements[view];
      if (!isRecord(byPart) || !isRecord(byPart.lowerLoop)) continue;
      const oldPlacement = byPart.lowerLoop as ViewPlacement;
      pipeParts.forEach((part) => {
        if (!config.placements[view]?.[part]) {
          config.placements[view] = {
            ...(config.placements[view] ?? {}),
            [part]: { ...oldPlacement },
          };
        }
      });
    }
  }

  return { config, warnings: result.warnings };
}
