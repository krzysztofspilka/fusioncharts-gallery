/** Limits for reading data sources. Row and field limits are the SDK's own (core/limits). */

/** Largest text, file or response Lens reads, in bytes. Larger inputs are refused before they are read. */
export const MAX_SOURCE_BYTES = 50 * 1024 * 1024;
/** Largest single part of an XLSX workbook once inflated, in bytes. */
export const MAX_INFLATED_BYTES = 128 * 1024 * 1024;
/** A load that takes longer than this is abandoned, in milliseconds. */
export const LOAD_TIMEOUT_MS = 60_000;
/** The shortest refresh interval, in seconds. Shorter values are raised to it. */
export const MIN_REFRESH_SECONDS = 5;
