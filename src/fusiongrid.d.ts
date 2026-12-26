declare module "fusiongrid" {
  /** The parts of FusionGrid the site uses. Its grid reads a data table made by its own data store. */
  export interface FusionGridInstance {
    render: () => void;
    dispose: () => void;
    on: (name: string, listener: (...args: unknown[]) => unknown) => void;
    search: (text: string) => void;
  }
  interface FusionGridClass {
    new (container: HTMLElement, table: unknown, options: object): FusionGridInstance;
    DataStore: new () => { createDataTable: (data: unknown[][], schema: object[]) => unknown };
  }
  const FusionGrid: FusionGridClass;
  export default FusionGrid;
}
