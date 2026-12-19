import { NextResponse } from "next/server";
import {
  MAX_TRANSCRIPT_LENGTH,
  type SummarizeResponse,
} from "@/lib/schema";
import { SummarizeError, summarizeMeeting } from "@/lib/summarize";

export const maxDuration = 60;

function fail(error: string, status: number) {
  return NextResponse.json<SummarizeResponse>({ ok: false, error }, { status });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail("Некорректный запрос.", 400);
  }

  const transcript =
    typeof body === "object" && body !== null && "transcript" in body
      ? (body as { transcript: unknown }).transcript
      : undefined;

  if (typeof transcript !== "string" || transcript.trim().length === 0) {
    return fail("Вставьте текст встречи.", 400);
  }
  if (transcript.length > MAX_TRANSCRIPT_LENGTH) {
    return fail(
      `Текст слишком длинный: максимум ${MAX_TRANSCRIPT_LENGTH.toLocaleString("ru-RU")} символов.`,
      413,
    );
  }

  try {
    const result = await summarizeMeeting(transcript.trim());
    return NextResponse.json<SummarizeResponse>({ ok: true, result });
  } catch (error) {
    if (error instanceof SummarizeError) {
      return fail(error.message, error.status);
    }
    console.error("[api/summarize]", error);
    return fail("Что-то пошло не так. Попробуйте еще раз.", 500);
  }
}
