/** The request travels in the page's address, so a file has to fit there. */
const LIMIT = 100_000;

/** The words of a prompt with a file's rows under them, or why the file can't be used. */
export async function withFile(words: string, file: File): Promise<{ text: string } | { problem: string }> {
  if (file.size > LIMIT) return { problem: "This file is over 100 KB. Paste the rows you need instead." };
  const rows = (await file.text()).trim();
  if (!rows || rows.includes("\u0000")) return { problem: "This file has no text to read. Save it as CSV first." };
  return { text: [words.trim(), rows].filter(Boolean).join("\n") };
}
