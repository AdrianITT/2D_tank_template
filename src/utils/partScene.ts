import { applyOverrides, overrideSignature } from '../model/overrides';
import { buildScene, type Scene } from './geometry';
import type { BlueprintConfig, PartId } from '../types/blueprint.types';

/**
 * Escena efectiva de una pieza. Las copias sin overrides reutilizan la escena
 * base; las que tienen deltas construyen una escena derivada y cacheada por
 * firma, sin guardarla nunca en el store ni en el JSON.
 */
const cache = new WeakMap<Scene, Map<string, Scene>>();

export function sceneForPart(config: BlueprintConfig, part: PartId, baseScene: Scene): Scene {
  const signature = overrideSignature(config, part);
  if (!signature) return baseScene;

  let bySignature = cache.get(baseScene);
  if (!bySignature) {
    bySignature = new Map();
    cache.set(baseScene, bySignature);
  }
  const key = `${part}:${signature}`;
  const cached = bySignature.get(key);
  if (cached) return cached;

  // La geometría cambia constantemente mientras se arrastra un slider: se poda
  // la caché para no acumular escenas obsoletas durante una sesión larga.
  if (bySignature.size > 96) bySignature.clear();
  const scene = buildScene(applyOverrides(config, part));
  bySignature.set(key, scene);
  return scene;
}
