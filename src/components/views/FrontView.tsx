import { ViewAssemblage, type ViewAssemblageProps } from './ViewAssemblage';

export function FrontView(props: Omit<ViewAssemblageProps, 'view'>) {
  return <ViewAssemblage view="front" {...props} />;
}
