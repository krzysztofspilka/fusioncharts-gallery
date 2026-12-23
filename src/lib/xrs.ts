/**
 * The Sun's X-ray flux through 2024, one value a minute from GOES-16, as `scripts/real-data-files.sh` writes it to
 * public/data: Int16 values, little-endian, each the change in round(log10(W/m²) × 1000) since the last good minute.
 * -32768 marks a minute the satellite did not measure well. The file is gzipped; a host may also unzip it on the way.
 */
export const XRS_FILE = "/data/goes16-xrs-b-2024.i16d.gz";

/** The first minute, 1 January 2024 at 00:00 UTC, and the step between values. */
export const XRS_START = Date.UTC(2024, 0, 1);
export const XRS_STEP = 60_000;

const MISSING = -32768;

/** The file's bytes, unzipped when they still are zipped. */
async function unzipped(buffer: ArrayBuffer): Promise<ArrayBuffer> {
  const head = new Uint8Array(buffer, 0, 2);
  if (head[0] !== 0x1f || head[1] !== 0x8b) return buffer;
  return new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}

/**
 * FusionTime rows of the whole year: the minute and its flux in µW/m², a millionth of a W/m², or null for a missing
 * minute. In µW/m² the flare classes fall on round numbers: C at 1, M at 10 and X at 100.
 */
export async function xrsRows(buffer: ArrayBuffer): Promise<(number | null)[][]> {
  let level = 0;
  return Array.from(new Int16Array(await unzipped(buffer)), (step, i) => {
    if (step === MISSING) return [XRS_START + i * XRS_STEP, null];
    level += step;
    return [XRS_START + i * XRS_STEP, 10 ** (level / 1000 + 6)];
  });
}
