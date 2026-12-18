/**
 * Configuration validation and defaults.
 *
 *   validateAppConfig       the object passed to FusionLens.init, with SDK defaults applied
 *   validateDataset         per-view options (third argument to explore, second to attach)
 *   checkDatasetReferences  runtime checks against the field names actually present
 *   resolveScope            the `scope` selector to one root, failing closed
 *   resolveLocale           "auto" to a concrete canonical BCP 47 tag
 */
export { DEFAULT_APP_CONFIG, validateAppConfig, validateDataset } from './validate';
export { checkDatasetReferences } from './references';
export { resolveLocale, resolveScope } from './resolve';
export { validateToolbarConfig } from './toolbar';
