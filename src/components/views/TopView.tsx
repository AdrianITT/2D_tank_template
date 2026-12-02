import { ViewAssemblage, type ViewAssemblageProps } from './ViewAssemblage';

export function TopView(props: Omit<ViewAssemblageProps, 'view'>) {
  return <ViewAssemblage view="top" {...props} />;
}
