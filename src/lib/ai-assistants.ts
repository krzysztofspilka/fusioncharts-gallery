/** The AI assistants that a demo's prompt can open in, with the prompt already in their message field. */
export interface Assistant {
  id: string;
  name: string;
  /** The logo's color, for the block under its tile. A black logo has none. */
  color?: string;
  /** The address up to the prompt. */
  opens: string;
  /** The longest prompt its address takes, in characters once encoded. */
  limit: number;
  /** What the tile's tooltip says, where the tool isn't what the name suggests. */
  hint?: string;
}

export const ASSISTANTS: readonly Assistant[] = [
  { id: "claude", name: "Claude", color: "#d97757", opens: "https://claude.ai/new?q=", limit: 14_000 },
  { id: "chatgpt", name: "ChatGPT", opens: "https://chatgpt.com/?prompt=", limit: 28_000 },
  // The Gemini app takes no prompt from a link. Google AI Studio does, and it runs the same models.
  { id: "gemini", name: "Gemini", color: "#3186ff", opens: "https://aistudio.google.com/prompts/new_chat?prompt=", limit: 14_000, hint: "Open the prompt in Gemini, in Google AI Studio" },
  { id: "grok", name: "Grok", opens: "https://grok.com/?q=", limit: 7000 },
  { id: "cursor", name: "Cursor", opens: "https://cursor.com/link/prompt?text=", limit: 7500 },
];

/** Text for an address: spaces as + and common signs left alone, which keeps a prompt a third shorter than plain encoding. */
const encode = (text: string) => encodeURIComponent(text).replace(/%20/g, "+").replace(/%(?:2C|3A|2F|24|40|3B)/g, decodeURIComponent);

const PAGE_LABEL = "This example with all its code and data, as Markdown";
const REFERENCES = "\n\n## References\n\n";

/** The prompt with the address of its page's Markdown, for an assistant that can open links. */
export const withPage = (prompt: string, page: string | null): string => (page ? prompt.replace(REFERENCES, () => `${REFERENCES}- ${PAGE_LABEL}: ${page}\n`) : prompt);

/** JSON without its spaces. A block that isn't valid JSON, such as one with notes in it, stays as it is. */
const tightJson = (prompt: string) =>
  prompt.replace(/```json\n([\s\S]*?)\n```/g, (block, code: string) => {
    try {
      return "```json\n" + JSON.stringify(JSON.parse(code)) + "\n```";
    } catch {
      return block;
    }
  });
const withoutIndents = (prompt: string) => prompt.replace(/```js\n[\s\S]*?\n```/g, (block) => block.replace(/\n +/g, "\n"));
const withoutNotes = (heading: string) => (prompt: string) => prompt.replace(new RegExp(`\\n\\n## ${heading}\\n[\\s\\S]*?(?=\\n\\n## )`), "");

/** What a prompt can do without, the least useful first. All its data and code always stay. */
const SAVINGS = [tightJson, withoutIndents, withoutNotes("Key settings"), withoutNotes("Gotchas")];

/** The prompt as an address can hold it, or null when it is too long even without its spaces and notes. */
export function fitPrompt(prompt: string, limit: number): string | null {
  const fits = (text: string) => encode(text).length <= limit;
  let text = prompt;
  for (const save of SAVINGS) {
    if (fits(text)) return text;
    text = save(text);
  }
  return fits(text) ? text : null;
}

/**
 * Where the assistant opens with the prompt in its message field. A prompt that no address can hold has to be pasted, as
 * an assistant that gets half the data makes up the rest. The field then holds only the title and a line to paste under.
 */
export function openPrompt({ opens, limit }: Assistant, prompt: string): { href: string; paste: boolean } {
  const text = fitPrompt(prompt, limit);
  const title = prompt.split("\n", 1)[0];
  return { href: opens + encode(text ?? `${title}\n\nThe full prompt is too long for a link. Here it is:\n\n`), paste: text === null };
}
