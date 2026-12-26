import type { StoryBody } from "@/lib/data-stories/types";

/** Each story in a file of its own, so a page loads the numbers of its own story only. */
const FILES = import.meta.glob<{ STORY: StoryBody }>("./stories/*.ts");

export async function loadStory(slug: string): Promise<StoryBody> {
  const load = FILES[`./stories/${slug}.ts`];
  if (!load) throw new Error(`No file for the data story "${slug}"`);
  return (await load()).STORY;
}
