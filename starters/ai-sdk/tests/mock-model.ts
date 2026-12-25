import { MockLanguageModelV4 } from "ai/test";

const chart = { type: "msline", title: "Solar electricity in Spain and Italy", countries: ["Spain", "Italy"], years: [2018, 2019, 2020, 2021, 2022, 2023, 2024] };

/** What the stand-in answers when a question holds one of these words. */
const answers: { word: string; reply?: object; reason?: "content-filter" | "error" }[] = [
  { word: "weather", reply: { chart: null } },
  { word: "decline", reason: "content-filter" },
  { word: "cut short", reply: { chart }, reason: "error" },
  { word: "Atlantis", reply: { chart: { ...chart, countries: ["Atlantis"] } } },
  { word: "make up", reply: { chart: { ...chart, title: "Spain made 900 TWh" } } },
  { word: "together", reply: { chart: { ...chart, type: "stackedcolumn2d" } } },
  { word: "", reply: { chart } },
];

/** Stands in for the model when MOCK_MODEL is set, so nothing is sent and nothing is billed. */
export const mockModel = new MockLanguageModelV4({
  doGenerate: async ({ prompt }) => {
    const asked = JSON.stringify(prompt.at(-1)?.content);
    const { reply, reason = "stop" } = answers.find(({ word }) => asked.includes(word))!;
    return {
      content: [{ type: "text", text: reply ? JSON.stringify(reply) : "" }],
      finishReason: { unified: reason, raw: undefined },
      usage: { inputTokens: { total: 0, noCache: 0, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 0, text: 0, reasoning: 0 } },
      warnings: [],
    };
  },
});
