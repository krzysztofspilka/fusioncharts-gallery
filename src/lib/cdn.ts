const FUSIONCHARTS_VERSION = "4.3.0";

export const CDN = `https://cdn.fusioncharts.com/fusioncharts/${FUSIONCHARTS_VERSION}`;

const BUNDLED_MAPS = ["world", "usa"] as const;

export function isBundledMap(alias: string): boolean {
  return (BUNDLED_MAPS as readonly string[]).includes(alias);
}

export function mapScriptUrl(alias: string): string {
  return `${CDN}/maps/fusioncharts.${alias}.js`;
}
