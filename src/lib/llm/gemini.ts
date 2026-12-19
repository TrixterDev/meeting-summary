import "server-only";
import { ApiError, GoogleGenAI, ThinkingLevel } from "@google/genai";
import { z } from "zod";
import { MeetingSummarySchema, type MeetingSummary } from "../schema";
import { ERRORS, LLM_TIMEOUT_MS, SYSTEM_PROMPT, buildUserMessage } from "./shared";

const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite";

const RESPONSE_SCHEMA = z.toJSONSchema(MeetingSummarySchema);

let client: GoogleGenAI | null = null;

export async function summarizeWithGemini(transcript: string): Promise<MeetingSummary> {
  client ??= new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: { timeout: LLM_TIMEOUT_MS },
  });

  let text: string | undefined;
  try {
    const response = await client.models.generateContent({
      model: MODEL,
      contents: buildUserMessage(transcript),
      config: {
        systemInstruction: SYSTEM_PROMPT,
        responseMimeType: "application/json",
        responseJsonSchema: RESPONSE_SCHEMA,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });
    text = response.text;
  } catch (error) {
    console.error("[gemini]", error);
    if (error instanceof ApiError) {
      if (error.status === 400 && /API key/i.test(error.message)) throw ERRORS.badKey();
      if (error.status === 401 || error.status === 403) throw ERRORS.badKey();
      if (error.status === 429) throw ERRORS.rateLimit();
      if (error.status >= 500) throw ERRORS.unavailable();
      throw ERRORS.unknown();
    }
    if (error instanceof Error && /abort|timeout/i.test(error.name + error.message)) {
      throw ERRORS.timeout();
    }
    throw ERRORS.connection();
  }

  if (!text) throw ERRORS.refusal();

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw ERRORS.badOutput();
  }
  const parsed = MeetingSummarySchema.safeParse(json);
  if (!parsed.success) {
    console.error("[gemini] invalid output", parsed.error);
    throw ERRORS.badOutput();
  }
  return parsed.data;
}
