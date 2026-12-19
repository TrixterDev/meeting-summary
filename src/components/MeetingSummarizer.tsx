"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  MAX_TRANSCRIPT_LENGTH,
  type SummarizeResponse,
} from "@/lib/schema";
import { AlertIcon } from "./icons";
import { ResultPanel, type Status } from "./ResultPanel";
import { SAMPLE_TRANSCRIPT } from "./sample";

const CLIENT_TIMEOUT_MS = 70_000;

export function MeetingSummarizer() {
  const [transcript, setTranscript] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const abortRef = useRef<AbortController | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fieldId = useId();
  const hintId = useId();

  const isLoading = status.kind === "loading";
  const length = transcript.length;
  const tooLong = length > MAX_TRANSCRIPT_LENGTH;

  useEffect(() => () => abortRef.current?.abort(), []);

  async function submit() {
    if (isLoading) return;

    if (transcript.trim().length === 0) {
      setValidationError("Вставьте текст встречи — без него нечего разбирать.");
      textareaRef.current?.focus();
      return;
    }
    if (tooLong) {
      setValidationError(
        `Текст длиннее ${MAX_TRANSCRIPT_LENGTH.toLocaleString("ru-RU")} символов. Сократите его или разбейте на части.`,
      );
      return;
    }

    setValidationError(null);
    setStatus({ kind: "loading" });

    const controller = new AbortController();
    abortRef.current = controller;
    const timer = setTimeout(() => controller.abort("timeout"), CLIENT_TIMEOUT_MS);

    try {
      const response = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript }),
        signal: controller.signal,
      });

      const data = (await response.json().catch(() => null)) as SummarizeResponse | null;

      if (!data) {
        setStatus({
          kind: "error",
          message: "Сервер вернул неожиданный ответ. Попробуйте еще раз.",
        });
      } else if (data.ok) {
        setStatus({ kind: "success", result: data.result });
      } else {
        setStatus({ kind: "error", message: data.error });
      }
    } catch {
      const timedOut = controller.signal.reason === "timeout";
      setStatus({
        kind: "error",
        message: timedOut
          ? "Обработка заняла слишком много времени. Попробуйте еще раз."
          : "Нет связи с сервером. Проверьте интернет и попробуйте еще раз.",
      });
    } finally {
      clearTimeout(timer);
      if (abortRef.current === controller) abortRef.current = null;
    }
  }

  function insertSample() {
    setTranscript(SAMPLE_TRANSCRIPT);
    setValidationError(null);
    textareaRef.current?.focus();
  }

  function clear() {
    setTranscript("");
    setValidationError(null);
    setStatus({ kind: "idle" });
    textareaRef.current?.focus();
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <form
        className="rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgba(28,27,25,0.04)]"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
        noValidate
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <label htmlFor={fieldId} className="text-sm font-semibold">
            Текст встречи
          </label>
          <div className="flex items-center gap-1">
            {transcript.length > 0 ? (
              <GhostButton onClick={clear} disabled={isLoading}>
                Очистить
              </GhostButton>
            ) : (
              <GhostButton onClick={insertSample} disabled={isLoading}>
                Вставить пример
              </GhostButton>
            )}
          </div>
        </div>

        <textarea
          ref={textareaRef}
          id={fieldId}
          value={transcript}
          onChange={(event) => {
            setTranscript(event.target.value);
            if (validationError) setValidationError(null);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              void submit();
            }
          }}
          readOnly={isLoading}
          aria-invalid={validationError ? true : undefined}
          aria-describedby={hintId}
          placeholder={
            "Вставьте сюда расшифровку разговора.\n\nНапример: «Договорились выпустить первую версию в пятницу. Аня подготовит макет, Борис проверит форму»."
          }
          className="block h-[380px] w-full resize-y bg-transparent px-5 py-4 text-[15px] leading-relaxed outline-none placeholder:text-faint read-only:text-muted sm:h-[440px]"
        />

        <div className="border-t border-line px-5 py-4">
          <div id={hintId} aria-live="polite">
            {validationError && (
              <p className="mb-3 flex items-start gap-2 text-sm text-danger">
                <AlertIcon className="mt-0.5 size-4 shrink-0" />
                {validationError}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span
              className={`text-xs tabular-nums ${tooLong ? "font-semibold text-danger" : "text-faint"}`}
            >
              {length.toLocaleString("ru-RU")} / {MAX_TRANSCRIPT_LENGTH.toLocaleString("ru-RU")}
            </span>

            <div className="flex items-center gap-3">
              <span className="hidden text-xs text-faint sm:inline">Ctrl + Enter</span>
              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-wait disabled:opacity-80"
              >
                {isLoading ? (
                  <>
                    <Spinner />
                    Разбираем встречу…
                  </>
                ) : (
                  "Получить итоги"
                )}
              </button>
            </div>
          </div>
        </div>
      </form>

      <ResultPanel status={status} onRetry={() => void submit()} />
    </div>
  );
}

function GhostButton({
  children,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-muted transition-colors hover:bg-paper hover:text-ink focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
    >
      {children}
    </button>
  );
}

function Spinner() {
  return (
    <svg className="size-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.3" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
