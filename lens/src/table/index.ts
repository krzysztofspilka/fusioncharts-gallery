/**
 * HTML table adapter: "Analyze in Lens" on a table the host already renders.
 *
 *   readTable   a semantic table element as flat rows, field names, hints, the viewer's
 *               selection and the table's stated total
 *   watchTable  calls back when the rows, cells or selection change
 *
 * Reading only: the host table is never modified, and only rendered cells are read.
 */
export { readTable } from './read';
export { watchTable } from './watch';
