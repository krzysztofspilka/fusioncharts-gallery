/**
 * FusionLens: explain a change on a FusionCharts chart and check the arithmetic.
 *
 *   import FusionCharts from 'fusioncharts';
 *   import { FusionLens } from '@fusioncharts/lens';
 *
 *   const lens = FusionLens.init(FusionCharts, { attach: 'manual' });
 *   const view = lens.explore(document.querySelector('#weekly'), rows);
 */
import { VERSION, init } from './sdk/lens';

export const FusionLens = Object.freeze({
  /** Start FusionLens for one FusionCharts constructor. Safe to call more than once. */
  init,
  version: VERSION,
});

export default FusionLens;

export type {
  AiConfig, AppConfig, DatasetOptions, Diagnostic, FieldRole, FieldSpec, Inspection, Lens, LensRowsView,
  LensView, PartitionSpec, PeriodsSpec, ResolvedAppConfig, ToolName,
} from './types';
/** The forms of data explore(), analyze() and replace() accept. */
export type {
  BigQueryResult, ColumnarData, DatabricksResult, DataFormat, DataLoader, DataParseOptions, DataSource, FileSource,
  PostgresResult, SnowflakeResult, SqlResult, TextSource, UrlSource,
} from './types';
/** The AI chat's wire contract, for a host writing its own endpoint or `ai.request` function. */
export type {
  AiHostConfig, AiMessage, AiPayload, AiRequestFn, AiResponse, AiShare, AiToolCall, AiToolResult, AiToolSpec,
  AiViewDescription, ChatUiConfig,
} from './types';
