import "server-only";
import type { MeetingSummary } from "./schema";
import { summarizeWithClaude } from "./llm/anthropic";
import { summarizeWithGemini } from "./llm/gemini";
import { summarizeWithOpenAICompatible } from "./llm/openai-compatible";
import { ERRORS } from "./llm/shared";

export { SummarizeError } from "./llm/shared";

const PROVIDERS = {
  anthropic: summarizeWithClaude,
  openai: summarizeWithOpenAICompatible,
  gemini: summarizeWithGemini,
} as const;

type Provider = keyof typeof PROVIDERS;

function resolveProvider(): Provider | null {
  const explicit = process.env.LLM_PROVIDER?.toLowerCase();
  if (explicit && explicit in PROVIDERS) return explicit as Provider;
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  if (process.env.OPENAI_API_KEY) return "openai";
  if (process.env.GEMINI_API_KEY) return "gemini";
  return null;
}

export async function summarizeMeeting(transcript: string): Promise<MeetingSummary> {
  const provider = resolveProvider();
  if (!provider) {
    console.error("[summarize] no LLM API key is set");
    throw ERRORS.notConfigured();
  }
  return normalize(await PROVIDERS[provider](transcript));
}

function normalize(data: MeetingSummary): MeetingSummary {
  const clean = (value: string | null) => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
  };
  return {
    summary: data.summary.trim(),
    tasks: data.tasks
      .map((task) => ({
        title: task.title.trim(),
        assignee: clean(task.assignee),
        deadline: clean(task.deadline),
      }))
      .filter((task) => task.title.length > 0),
  };
}
