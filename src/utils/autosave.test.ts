import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cloneConfig, DEFAULT_CONFIG } from '../model/defaults';
import { AUTOSAVE_KEY, clearAutosave, loadAutosave, saveAutosave } from './autosave';

class MemoryStorage implements Storage {
  private data = new Map<string, string>();
  failOnSet: 'quota' | null = null;

  get length() {
    return this.data.size;
  }

  clear() {
    this.data.clear();
  }

  getItem(key: string) {
    return this.data.get(key) ?? null;
  }

  key(index: number) {
    return [...this.data.keys()][index] ?? null;
  }

  removeItem(key: string) {
    this.data.delete(key);
  }

  setItem(key: string, value: string) {
    if (this.failOnSet === 'quota') {
      throw new DOMException('Cuota llena', 'QuotaExceededError');
    }
    this.data.set(key, value);
  }
}

let storage: MemoryStorage;

beforeEach(() => {
  storage = new MemoryStorage();
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true });
});

afterEach(() => {
  clearAutosave();
  Reflect.deleteProperty(globalThis, 'localStorage');
});

describe('autosave', () => {
  it('guarda y recupera la configuración completa', () => {
    const config = cloneConfig(DEFAULT_CONFIG);
    config.tank.diameter = 777;
    config.metadata.title = 'TANQUE DE PRUEBA';
    config.extraParts = ['tank#2'];
    config.visibility['tank#2'] = true;
    config.overrides = { 'tank#2': { tank: { diameter: 700 } } };

    expect(saveAutosave(config, 1234)).toEqual({ ok: true });
    const draft = loadAutosave();

    expect(draft?.savedAt).toBe(1234);
    expect(draft?.config.tank.diameter).toBe(777);
    expect(draft?.config.metadata.title).toBe('TANQUE DE PRUEBA');
    expect(draft?.config.extraParts).toEqual(['tank#2']);
    expect(draft?.config.overrides['tank#2']?.tank?.diameter).toBe(700);
  });

  it('devuelve null sin borrador', () => {
    expect(loadAutosave()).toBeNull();
  });

  it('descarta un borrador con JSON corrupto', () => {
    storage.setItem(AUTOSAVE_KEY, '{');
    expect(loadAutosave()).toBeNull();
    expect(storage.getItem(AUTOSAVE_KEY)).toBeNull();
  });

  it('descarta un borrador estructuralmente inválido', () => {
    storage.setItem(AUTOSAVE_KEY, JSON.stringify({ savedAt: 1, config: { foo: 1 } }));
    expect(loadAutosave()).toBeNull();
    expect(storage.getItem(AUTOSAVE_KEY)).toBeNull();
  });

  it('informa cuota llena sin lanzar', () => {
    storage.failOnSet = 'quota';
    expect(saveAutosave(cloneConfig(DEFAULT_CONFIG))).toEqual({
      ok: false,
      reason: 'quota',
    });
  });

  it('funciona sin localStorage disponible', () => {
    Reflect.deleteProperty(globalThis, 'localStorage');
    expect(saveAutosave(cloneConfig(DEFAULT_CONFIG))).toEqual({
      ok: false,
      reason: 'unavailable',
    });
    expect(loadAutosave()).toBeNull();
  });
});
