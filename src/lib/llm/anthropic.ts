import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { MeetingSummarySchema, type MeetingSummary } from "../schema";
import { ERRORS, LLM_TIMEOUT_MS, SYSTEM_PROMPT, buildUserMessage } from "./shared";

const MODEL = process.env.ANTHROPIC_MODEL ?? "claude-opus-5-5";

let client: Anthropic | null = null;

export async function summarizeWithClaude(transcript: string): Promise<MeetingSummary> {
  client ??= new Anthropic({ timeout: LLM_TIMEOUT_MS, maxRetries: 1 });

  let response;
  try {
    response = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      output_config: {
        effort: "low",
        format: betaZodOutputFormat(MeetingSummarySchema),
      },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: buildUserMessage(transcript) }],
    });
  } catch (error) {
    console.error("[claude]", error);
    if (error instanceof Anthropic.AuthenticationError) throw ERRORS.badKey();
    if (error instanceof Anthropic.RateLimitError) throw ERRORS.rateLimit();
    if (error instanceof Anthropic.APIConnectionTimeoutError) throw ERRORS.timeout();
    if (error instanceof Anthropic.APIConnectionError) throw ERRORS.connection();
    if (error instanceof Anthropic.APIError && (error.status ?? 0) >= 500) {
      throw ERRORS.unavailable();
    }
    throw ERRORS.unknown();
  }

  if (response.stop_reason === "refusal") throw ERRORS.refusal();
  if (response.stop_reason === "max_tokens" || !response.parsed_output) {
    throw ERRORS.badOutput();
  }
  return response.parsed_output;
}
