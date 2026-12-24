/**
 * The FusionCharts licence key, set at build time in `PUBLIC_FUSIONCHARTS_LICENSE`. Without one, charts carry the trial
 * mark. It has a module of its own, which `fusion.ts` loads with the core, because Node can't parse `import.meta`, and
 * Playwright specs import modules that import the loader.
 */
export const LICENSE_KEY: string | undefined = import.meta.env.PUBLIC_FUSIONCHARTS_LICENSE || undefined;
