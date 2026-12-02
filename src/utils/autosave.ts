import { validateConfig } from '../model/configValidation';
import type { BlueprintConfig } from '../types/blueprint.types';

/**
 * Borrador local de una sola sesión. La foto de referencia nunca entra aquí:
 * es una capa de edición y vive sólo en memoria.
 */
export const AUTOSAVE_KEY = 'tank-blueprint-cad:autosave:v1';
const DRAFT_VERSION = 1;

export interface AutosaveDraft {
  savedAt: number;
  config: BlueprintConfig;
}

export type AutosaveWrite =
  | { ok: true }
  | { ok: false; reason: 'quota' | 'unavailable' };

export type AutosaveStatus = 'idle' | 'saving' | 'saved' | 'error';

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    // Navegadores con almacenamiento bloqueado lanzan al acceder a localStorage.
    return null;
  }
}

export function saveAutosave(config: BlueprintConfig, savedAt = Date.now()): AutosaveWrite {
  const target = storage();
  if (!target) return { ok: false, reason: 'unavailable' };

  try {
    target.setItem(AUTOSAVE_KEY, JSON.stringify({ version: DRAFT_VERSION, savedAt, config }));
    return { ok: true };
  } catch (error) {
    const name = error instanceof DOMException ? error.name : '';
    const quota = name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED';
    return { ok: false, reason: quota ? 'quota' : 'unavailable' };
  }
}

/**
 * Carga y valida el borrador con el mismo validador que la importación JSON.
 * Un borrador corrupto se descarta en silencio para no bloquear el arranque.
 */
export function loadAutosave(): AutosaveDraft | null {
  const target = storage();
  if (!target) return null;

  try {
    const raw = target.getItem(AUTOSAVE_KEY);
    if (!raw) return null;

    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || !isRecord(parsed.config)) {
      clearAutosave();
      return null;
    }

    const savedAt = typeof parsed.savedAt === 'number' && Number.isFinite(parsed.savedAt)
      ? parsed.savedAt
      : Date.now();
    const result = validateConfig(parsed.config);
    if (result.errors.length > 0) {
      clearAutosave();
      return null;
    }
    return { savedAt, config: result.config };
  } catch {
    clearAutosave();
    return null;
  }
}

export function clearAutosave(): void {
  try {
    storage()?.removeItem(AUTOSAVE_KEY);
  } catch {
    // Sin almacenamiento disponible no hay nada que limpiar.
  }
}
