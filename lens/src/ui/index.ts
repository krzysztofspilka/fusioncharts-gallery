/**
 * The Lens interface: one analysis session, drawn in several places.
 *
 *   createToolbar          the strip on a chart, a table or a Lens view: everything from one place
 *   createEntryButton      the compact entry (a pill, or actions on hover)
 *   createInlineView       a Lens-owned view: sentence, figure, checks and brief together
 *   createPanel            the drawer and the modal
 *   createInvestigation    the content they share (and the workspace places)
 *   createWorkspace        one review across several sources, on a page or in a dialog
 *   createContextMenu      the right-click route on a host table
 *
 * Renderers only: state and analysis live in the controllers (see "Panel UI" and
 * "Workspace" in types.ts). The design tokens, including how Lens-owned charts are
 * dressed, are in tokens.ts.
 */
export { createPanel } from './panel';
export { createEntryButton } from './entry';
export { canHoldToolbar, createToolbar } from './toolbar';
export { mergeToolbar, resolveToolbar, TOOLBAR_PRESETS } from './toolbar-config';
export { DEFAULT_STRINGS } from './strings';
export { createKindTag, KIND_WORDS } from './kind';
export { createInlineView } from './inline';
export { createInvestigation } from './investigation';
export { createWorkspace, createWorkspaceDialog } from './workspace';
export { createContextMenu } from './contextmenu';
export { resolveTheme, watchTheme } from './theme';
export { CHART_PALETTES, FONTS, PALETTES, chartAppearance } from './tokens';
export type { ChartAppearance, ChartPalette, Palette, ThemeName } from './tokens';
