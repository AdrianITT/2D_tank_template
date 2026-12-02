import type { ComponentType } from 'react';
import type { InstanceablePartId } from '../../types/blueprint.types';
import { LowerPipe, UpperPipe, VerticalPipe } from './PipingLoop';
import { PneumaticActuator } from './PneumaticActuator';
import { FlangedNozzle } from './FlangedNozzle';
import { UnistrutRails } from './UnistrutAssembly';
import { TankVessel } from './TankVessel';
import { LiftingLug } from './LiftingLug';
import { DrainPlug } from './DrainPlug';
import type { PartProps } from './types';

/**
 * Mapa de dibujantes SVG. La clave es la pieza base del registro; una copia
 * usa el mismo componente y sólo cambia su `PartId`.
 */
export const PART_RENDERERS: Record<InstanceablePartId, ComponentType<PartProps>> = {
  tank: TankVessel,
  upperNozzle: FlangedNozzle,
  actuator: PneumaticActuator,
  upperPipe: UpperPipe,
  verticalPipe: VerticalPipe,
  lowerPipe: LowerPipe,
  unistrut: UnistrutRails,
  liftingLug: LiftingLug,
  drainPlug: DrainPlug,
};
