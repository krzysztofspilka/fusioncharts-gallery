import "server-only";
import { anthropic } from "@ai-sdk/anthropic";
import type { LanguageModel } from "ai";

/** The provider reads ANTHROPIC_API_KEY by itself, on the server only. */
export async function getModel(): Promise<LanguageModel> {
  if (process.env.MOCK_MODEL) return (await import("@/tests/mock-model")).mockModel;
  return anthropic("claude-opus-5-6");
}
