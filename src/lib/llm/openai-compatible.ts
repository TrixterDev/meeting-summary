import "server-only";
import OpenAI from "openai";
import { z } from "zod";
import { MeetingSummarySchema, type MeetingSummary } from "../schema";
import { ERRORS, LLM_TIMEOUT_MS, SYSTEM_PROMPT, buildUserMessage } from "./shared";

const MODEL = process.env.OPENAI_MODEL ?? "deepseek-chat";

const SYSTEM = `${SYSTEM_PROMPT}

Ответь только JSON-объектом по этой JSON Schema, без пояснений:
${JSON.stringify(z.toJSONSchema(MeetingSummarySchema))}`;

let client: OpenAI | null = null;

export async function summarizeWithOpenAICompatible(
  transcript: string,
): Promise<MeetingSummary> {
  client ??= new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    baseURL: process.env.OPENAI_BASE_URL || undefined,
    timeout: LLM_TIMEOUT_MS,
    maxRetries: 1,
  });

  let text: string | null | undefined;
  let finishReason: string | undefined;
  try {
    const response = await client.chat.completions.create({
      model: MODEL,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: buildUserMessage(transcript) },
      ],
    });
    text = response.choices[0]?.message.content;
    finishReason = response.choices[0]?.finish_reason;
  } catch (error) {
    console.error("[openai-compatible]", error);
    if (error instanceof OpenAI.AuthenticationError) throw ERRORS.badKey();
    if (error instanceof OpenAI.RateLimitError) throw ERRORS.rateLimit();
    if (error instanceof OpenAI.APIConnectionTimeoutError) throw ERRORS.timeout();
    if (error instanceof OpenAI.APIConnectionError) throw ERRORS.connection();
    if (error instanceof OpenAI.APIError && (error.status ?? 0) >= 500) {
      throw ERRORS.unavailable();
    }
    throw ERRORS.unknown();
  }

  if (finishReason === "content_filter") throw ERRORS.refusal();
  if (!text) throw ERRORS.badOutput();

  let json: unknown;
  try {
    json = JSON.parse(text.replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, ""));
  } catch {
    throw ERRORS.badOutput();
  }
  const parsed = MeetingSummarySchema.safeParse(json);
  if (!parsed.success) {
    console.error("[openai-compatible] invalid output", parsed.error);
    throw ERRORS.badOutput();
  }
  return parsed.data;
}
