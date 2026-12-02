import type { ReactNode } from 'react';
import { useBlueprintStore } from '../../store/useBlueprintStore';
import type { PartId } from '../../types/blueprint.types';

/**
 * Único lugar donde viven el resaltado y la selección por clic.
 * Cada pieza sólo aporta sus trazados; no repite lógica de eventos.
 */
export function SelectableGroup({ part, children }: { part: PartId; children: ReactNode }) {
  const selected = useBlueprintStore((state) =>
    state.selectedPart === part || (state.groupMode && state.groupSelection.includes(part)),
  );
  const hovered = useBlueprintStore((state) => state.hoveredPart === part);
  const selectPart = useBlueprintStore((state) => state.selectPart);
  const hoverPart = useBlueprintStore((state) => state.hoverPart);

  return (
    <g
      className={`bp-part${selected ? ' is-selected' : ''}${hovered ? ' is-hovered' : ''}`}
      data-part={part}
      onClick={(event) => {
        event.stopPropagation();
        selectPart(part);
      }}
      onMouseEnter={() => hoverPart(part)}
      onMouseLeave={() => hoverPart(null)}
    >
      {children}
    </g>
  );
}
