import { useMemo, useState, type CSSProperties } from "react";
import { ExternalIcon } from "@/components/Icon";
import { ASSISTANTS, openPrompt } from "@/lib/ai-assistants";
import { withBase } from "@/lib/base-path";
import { copyBeforeLeaving } from "@/lib/clipboard";

/**
 * A tile for each AI assistant, above the prompt. It opens the assistant in a new tab with the prompt in its message field.
 * A prompt too long for the assistant's address goes on the clipboard instead, and a line under the tiles says to paste it.
 */
export function AssistantTiles({ prompt }: { prompt: string }) {
  const tiles = useMemo(() => ASSISTANTS.map((assistant) => ({ ...assistant, ...openPrompt(assistant, prompt) })), [prompt]);
  const [note, setNote] = useState("");
  const open = async (name: string, paste: boolean) => {
    if (!paste) return setNote("");
    setNote((await copyBeforeLeaving(prompt)) ? `This prompt is too long for a link, so it is copied. Paste it into ${name}.` : `This prompt is too long for a link. Copy it below, then paste it into ${name}.`);
  };
  return (
    <>
      <ul aria-label="Open the prompt in an AI assistant" className="flex shrink-0 flex-wrap gap-2 sm:gap-3">
        {tiles.map(({ id, name, color = "var(--text)", hint = `Open the prompt in ${name}`, href, paste }) => (
          <li key={id} style={{ "--pop": color } as CSSProperties}>
            <a
              href={href}
              onClick={() => void open(name, paste)}
              target="_blank"
              rel="noopener noreferrer nofollow"
              title={hint}
              className="pop-tile group relative flex h-full items-center gap-2 py-2 pl-2.5 pr-7"
            >
              {/* A touch screen has no hover, so the icon always shows there. */}
              <ExternalIcon size={12} className="absolute right-1.5 top-1.5 text-muted opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100 pointer-coarse:opacity-100" />
              <span className="grid size-7 place-items-center rounded-md bg-white ring-1 ring-black/10">
                <img src={withBase(`/brand/assistants/${id}.svg`)} alt="" width={18} height={18} className="size-[1.125rem]" />
              </span>
              <span className="text-sm font-semibold">
                {name}
                <span className="sr-only">, opens in a new tab</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p role="status" className="-mt-1 text-sm text-muted empty:hidden">
        {note}
      </p>
    </>
  );
}
