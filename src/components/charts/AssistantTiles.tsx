import { useMemo, useState } from "react";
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
      <ul aria-label="Open the prompt in an AI assistant" className="grid shrink-0 grid-cols-5 gap-2 sm:gap-3">
        {tiles.map(({ id, name, hint = `Open the prompt in ${name}`, href, paste }) => (
          <li key={id}>
            <a
              href={href}
              onClick={() => void open(name, paste)}
              target="_blank"
              rel="noopener noreferrer nofollow"
              title={hint}
              className="pop-tile group relative flex h-full flex-col items-center justify-center gap-1.5 px-1 py-2.5 text-center sm:flex-row sm:gap-2.5 sm:py-3"
            >
              {/* A touch screen has no hover, so the icon always shows there. */}
              <ExternalIcon size={12} className="absolute right-1.5 top-1.5 text-muted opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100 pointer-coarse:opacity-100" />
              <span className="grid size-8 place-items-center rounded-lg bg-white ring-1 ring-black/10">
                <img src={withBase(`/brand/assistants/${id}.svg`)} alt="" width={20} height={20} className="size-5" />
              </span>
              <span className="text-xs font-semibold sm:text-sm">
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
