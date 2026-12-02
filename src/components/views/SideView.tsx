import { ViewAssemblage, type ViewAssemblageProps } from './ViewAssemblage';

export function SideView(props: Omit<ViewAssemblageProps, 'view'>) {
  return <ViewAssemblage view="side" {...props} />;
}
