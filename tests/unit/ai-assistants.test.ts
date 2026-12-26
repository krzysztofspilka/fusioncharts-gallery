import { beforeAll, describe, expect, it } from "vitest";
import { ASSISTANTS, fitPrompt, openPrompt, withPage } from "@/lib/ai-assistants";
import { loadAllBuilders } from "@/lib/builders";
import { CHARTS } from "@/lib/catalog";
import { aiPromptFor } from "@/lib/chart-export";
import { examplePrompt } from "@/lib/example-prompt";
import { INTEGRATIONS } from "@/lib/integrations";
import { integrationCode, loadedData, sharedCode } from "@/lib/integrations/code";

beforeAll(loadAllBuilders);

const promptIn = (link: string) => [...new URL(link).searchParams.values()][0];
const dataOf = (prompt: string) => prompt.split("\n## Data\n")[1]?.split("\n\n## ")[0] ?? "";

describe("the links that open a prompt in an assistant", () => {
  it("carry a short prompt word for word", () => {
    const prompt = '# Sales\n\n```json\n{\n  "chart": { "caption": "50% & more + $5; a/b" }\n}\n```';
    for (const assistant of ASSISTANTS) {
      const { href, paste } = openPrompt(assistant, prompt);
      expect(promptIn(href), assistant.name).toBe(prompt);
      expect(paste).toBe(false);
    }
  });

  it("carry each chart's whole data, or ask for the prompt to be pasted", () => {
    const pasted = Object.fromEntries(ASSISTANTS.map(({ id }) => [id, 0]));
    for (const { slug } of CHARTS) {
      const prompt = aiPromptFor(slug, "dark");
      for (const assistant of ASSISTANTS) {
        const { href, paste } = openPrompt(assistant, prompt);
        const sent = promptIn(href);
        const where = `${slug} in ${assistant.name}`;
        expect(href.length, where).toBeLessThanOrEqual(assistant.opens.length + assistant.limit);
        expect(sent.split("\n")[0], where).toBe(prompt.split("\n")[0]);
        if (paste) {
          pasted[assistant.id] += 1;
          expect(sent, where).toMatch(/too long for a link\. Here it is:\n\n$/);
        } else expect(sent.replace(/\s/g, ""), where).toContain(dataOf(prompt).replace(/\s/g, ""));
      }
    }
    // Pasting is the exception where a link can be long.
    expect(pasted.chatgpt).toBeLessThan(CHARTS.length / 20);
    expect(pasted.claude).toBeLessThan(CHARTS.length / 5);
  }, 30_000);

  const items = { data: Array.from({ length: 40 }, (_, i) => ({ label: `Item ${i}`, value: i })) };
  const chart = `# Items\n\n\`\`\`json\n${JSON.stringify(items, null, 2)}\n\`\`\`\n\n## Key settings\n\n- One.\n\n## References\n\n- Docs: https://example.com`;

  it("lose the spaces in their data first, then the notes, and never the data", () => {
    expect(fitPrompt(chart, 9000)).toBe(chart);
    const tight = fitPrompt(chart, 2100)!;
    expect(tight).toContain(JSON.stringify(items));
    expect(tight).toContain("## Key settings");
    const short = fitPrompt(chart, 2000)!;
    expect(short).toContain(JSON.stringify(items));
    expect(short).not.toContain("## Key settings");
    expect(fitPrompt(chart, 1900)).toBeNull();
  });

  it("name the page's Markdown, once the page has an address", () => {
    const page = "https://example.com/demos/charts/items.md";
    expect(withPage(chart, page)).toContain(`as Markdown: ${page}\n- Docs`);
    expect(withPage(chart, null)).toBe(chart);
  });

  it("carry every integration's code and data in ChatGPT", () => {
    for (const integration of INTEGRATIONS) {
      const files = [...integrationCode(integration), ...sharedCode(integration)];
      const data = loadedData(integration);
      const prompt = examplePrompt({ title: integration.name, goal: integration.line, steps: integration.steps, install: integration.install, files, data, links: [{ label: "Docs", url: "https://example.com" }] });
      // The savings form works out its own numbers.
      if (integration.slug !== "react-hook-form") expect(dataOf(prompt), integration.slug).toBeTruthy();
      const { href, paste } = openPrompt(ASSISTANTS.find(({ id }) => id === "chatgpt")!, prompt);
      expect(paste, integration.slug).toBe(false);
      for (const { name } of files) expect(promptIn(href), integration.slug).toContain(`### ${name}\n`);
    }
  });
});
