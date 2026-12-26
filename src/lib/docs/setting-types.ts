/** Types whose settings are described under a close relative, because the relative has all of them. */
const SAME_AS: Record<string, string> = { logstackedcolumn2d: "logmscolumn2d", mssplinedy: "mscombidy2d", msstackedcolumn2dsplinedy: "msstackedcolumn2dlinedy" };

/** The name of the settings page a chart type uses. Every map shares one, under "map". Kept apart from the settings themselves, which are a large file. */
export function settingsPageOf(type: string): string {
  const key = type.toLowerCase();
  return key.startsWith("maps/") ? "map" : (SAME_AS[key] ?? key);
}
