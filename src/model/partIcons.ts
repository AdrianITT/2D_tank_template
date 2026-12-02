import {
  Anchor,
  Box,
  CircleDot,
  FileText,
  Minus,
  MoveHorizontal,
  MoveVertical,
  Plug,
  SquareStack,
  Waypoints,
  type LucideIcon,
} from 'lucide-react';
import { basePartOf } from './partIds';
import type { BasePartId, PartId } from '../types/blueprint.types';

/** Un solo mapa de iconos para la paleta y el árbol de componentes. */
export const PART_ICONS: Record<BasePartId, LucideIcon> = {
  tank: Box,
  upperNozzle: CircleDot,
  actuator: Waypoints,
  upperPipe: MoveHorizontal,
  verticalPipe: MoveVertical,
  lowerPipe: Minus,
  unistrut: SquareStack,
  liftingLug: Anchor,
  drainPlug: Plug,
  metadata: FileText,
};

export const iconForPart = (part: PartId): LucideIcon => PART_ICONS[basePartOf(part)];
