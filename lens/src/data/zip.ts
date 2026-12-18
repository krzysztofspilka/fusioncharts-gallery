/**
 * Just enough of the ZIP format to read an XLSX workbook: the central directory, stored
 * and deflated entries. Deflate is undone by the browser's own DecompressionStream
 * ("deflate-raw"), so Lens carries no decompressor of its own.
 *
 * Refused: ZIP64, encrypted entries, other compression methods. Every entry is capped in
 * size, so a small file cannot expand into an unbounded amount of memory.
 */
import { DataFailure, fail } from './outcome';

export interface ZipEntry {
  name: string;
  method: number;
  flags: number;
  compressedSize: number;
  size: number;
  offset: number;
}

const EOCD = 0x06054b50;
const CENTRAL = 0x02014b50;
const LOCAL = 0x04034b50;

const damaged = (): never => fail('parse', 'The XLSX file is damaged: its ZIP structure could not be read.', {
  hint: 'Open it in the spreadsheet application and save it again as .xlsx.',
});

export function isZip(bytes: Uint8Array): boolean {
  return bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
}

/** The entries of a ZIP archive, by name. */
export function readZipDirectory(bytes: Uint8Array): Map<string, ZipEntry> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const length = bytes.byteLength;
  let end = -1;
  for (let at = length - 22; at >= Math.max(0, length - 22 - 0xffff); at -= 1) {
    if (view.getUint32(at, true) === EOCD) {
      end = at;
      break;
    }
  }
  if (end < 0) damaged();
  const count = view.getUint16(end + 10, true);
  const directoryOffset = view.getUint32(end + 16, true);
  if (count === 0xffff || directoryOffset === 0xffffffff) {
    fail('unsupported', 'This XLSX file uses the ZIP64 format, which Lens does not read.', { hint: 'Save a smaller workbook, or export the sheet as CSV.' });
  }
  const decoder = new TextDecoder('utf-8');
  const entries = new Map<string, ZipEntry>();
  let at = directoryOffset;
  for (let index = 0; index < count; index += 1) {
    if (at + 46 > length || view.getUint32(at, true) !== CENTRAL) damaged();
    const flags = view.getUint16(at + 8, true);
    const method = view.getUint16(at + 10, true);
    const compressedSize = view.getUint32(at + 20, true);
    const size = view.getUint32(at + 24, true);
    const nameLength = view.getUint16(at + 28, true);
    const extraLength = view.getUint16(at + 30, true);
    const commentLength = view.getUint16(at + 32, true);
    const offset = view.getUint32(at + 42, true);
    if (at + 46 + nameLength > length) damaged();
    const name = decoder.decode(bytes.subarray(at + 46, at + 46 + nameLength));
    entries.set(name, { name, method, flags, compressedSize, size, offset });
    at += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

async function inflateRaw(data: Uint8Array, limit: number): Promise<Uint8Array> {
  if (typeof DecompressionStream !== 'function') {
    fail('unsupported', 'This browser cannot read XLSX files: it has no DecompressionStream.', {
      hint: 'Use a current browser, or export the sheet as CSV.',
    });
  }
  let stream: DecompressionStream;
  try {
    stream = new DecompressionStream('deflate-raw');
  } catch {
    return fail('unsupported', 'This browser cannot read XLSX files: its DecompressionStream does not support raw deflate.', {
      hint: 'Use a current browser, or export the sheet as CSV.',
    });
  }
  const writer = stream.writable.getWriter();
  // Errors surface on the reading side; these promises must not be left unhandled.
  writer.write(data as Uint8Array<ArrayBuffer>).catch(() => undefined);
  writer.close().catch(() => undefined);
  const reader = stream.readable.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > limit) {
        void reader.cancel().catch(() => undefined);
        fail('too-large', 'The XLSX file expands to more data than Lens reads.', { hint: 'Save the sheet with fewer rows, or export it as CSV.' });
      }
      chunks.push(value);
    }
  } catch (error) {
    if (error instanceof DataFailure) throw error;
    return damaged();
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

/** The uncompressed bytes of one entry, at most `limit` of them. */
export async function readZipEntry(bytes: Uint8Array, entry: ZipEntry, limit: number): Promise<Uint8Array> {
  if (entry.flags & 1) {
    fail('unsupported', 'This XLSX file is encrypted or password-protected, so Lens cannot read it.', {
      hint: 'Remove the password in the spreadsheet application, or export the sheet as CSV.',
    });
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const at = entry.offset;
  if (at + 30 > bytes.byteLength || view.getUint32(at, true) !== LOCAL) damaged();
  const start = at + 30 + view.getUint16(at + 26, true) + view.getUint16(at + 28, true);
  const end = start + entry.compressedSize;
  if (end > bytes.byteLength) damaged();
  const data = bytes.subarray(start, end);
  if (entry.method === 0) {
    if (data.byteLength > limit) fail('too-large', 'The XLSX file holds more data than Lens reads.');
    return data;
  }
  if (entry.method === 8) return inflateRaw(data, limit);
  return fail('unsupported', 'This XLSX file uses a ZIP compression method Lens does not read.', {
    hint: 'Save it again from the spreadsheet application, or export the sheet as CSV.',
  });
}
