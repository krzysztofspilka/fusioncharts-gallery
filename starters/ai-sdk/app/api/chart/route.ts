import type { AnthropicLanguageModelOptions } from "@ai-sdk/anthropic";
import { generateText, LoadAPIKeyError, NoObjectGeneratedError, Output } from "ai";
import { answer, MAX_QUESTION, question } from "@/lib/chart-spec";
import { getModel } from "@/lib/model";
import { LAST_YEAR } from "@/lib/solar";

const instructions = `You turn a question about solar electricity into a chart.
Pick the countries and years the question needs. Pick one year to compare countries, and every year in a span to show change.
When the question names no year, the latest is ${LAST_YEAR}.
The page adds the figures itself. Write a short title that names the data, with no figures and no conclusions.`;

const sorry = (message: string, status: number) => Response.json({ message }, { status });
const declined = () => sorry("The model declined that question. Try another one.", 422);

export async function POST(request: Request) {
  const asked = question.safeParse(await request.json().catch(() => null));
  if (!asked.success) return sorry(`Ask a question of up to ${MAX_QUESTION} characters.`, 400);

  try {
    const result = await generateText({
      model: await getModel(),
      instructions,
      prompt: asked.data.question,
      output: Output.object({ schema: answer }),
      maxOutputTokens: 4000,
      timeout: 30_000,
      // If a safety check declines the question, the API tries a second model before it gives up.
      providerOptions: { anthropic: { effort: "low", fallbacks: "default" } satisfies AnthropicLanguageModelOptions },
    });

    if (result.finishReason === "content-filter") return declined();
    // An answer that stopped early can still look complete, so it is never used.
    if (result.finishReason !== "stop") return sorry("The answer was cut short. Please ask again.", 502);

    const { chart } = result.output;
    return chart ? Response.json(chart) : sorry("This data cannot answer that. Ask about solar electricity in a country.", 422);
  } catch (error) {
    if (LoadAPIKeyError.isInstance(error)) return sorry("The server has no API key yet. Set ANTHROPIC_API_KEY and start it again.", 503);
    if (NoObjectGeneratedError.isInstance(error)) {
      // A model can also decline halfway through an answer.
      return error.finishReason === "content-filter" ? declined() : sorry("The answer did not fit the data. Try other words.", 502);
    }
    console.error(error);
    return sorry("The model did not answer. Please try again in a moment.", 502);
  }
}
