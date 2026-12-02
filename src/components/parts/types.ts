import type { BlueprintConfig, PartId, ViewKind } from '../../types/blueprint.types';
import type { Scene } from '../../utils/geometry';

export interface PartProps {
  view: ViewKind;
  scene: Scene;
  config: BlueprintConfig;
  /** Copia concreta; por defecto cada componente usa su pieza base. */
  part?: PartId;
}
