"use client";

import { useState } from "react";
import type { MeetingSummary, Task } from "@/lib/schema";
import { AlertIcon } from "./icons";

export type Status =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "success"; result: MeetingSummary }
  | { kind: "error"; message: string };

export function ResultPanel({ status, onRetry }: { status: Status; onRetry: () => void }) {
  return (
    <section
      aria-label="Результат"
      aria-busy={status.kind === "loading"}
      className="min-h-[300px] rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgba(28,27,25,0.04)] lg:sticky lg:top-6"
    >
      <div aria-live="polite">
        {status.kind === "idle" && <EmptyState />}
        {status.kind === "loading" && <LoadingState />}
        {status.kind === "error" && <ErrorState message={status.message} onRetry={onRetry} />}
        {status.kind === "success" && <Result result={status.result} />}
      </div>
    </section>
  );
}

function EmptyState() {
  return (
    <div className="flex min-h-[300px] flex-col items-center justify-center px-8 py-12 text-center lg:min-h-[540px]">
      <div className="mb-4 grid size-12 place-items-center rounded-2xl bg-accent-soft text-accent">
        <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <path d="M8 6h11M8 12h11M8 18h7" strokeLinecap="round" />
          <path d="m3.5 6 1 1 2-2M3.5 12l1 1 2-2M3.5 18l1 1 2-2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <h2 className="font-semibold">Здесь появятся итоги</h2>
      <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-muted">
        Краткое резюме встречи и задачи: кто что делает и к какому сроку.
      </p>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="px-6 py-6">
      <p className="mb-6 text-sm text-muted">
        Читаем расшифровку и выделяем главное. Обычно это занимает до полуминуты.
      </p>
      <SectionTitle>Резюме встречи</SectionTitle>
      <div className="space-y-2.5">
        <div className="skeleton h-4 w-full" />
        <div className="skeleton h-4 w-[92%]" />
        <div className="skeleton h-4 w-[70%]" />
      </div>
      <div className="my-6 border-t border-line" />
      <SectionTitle>Задачи</SectionTitle>
      <div className="space-y-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex gap-3">
            <div className="skeleton size-6 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <div className="skeleton h-4 w-[80%]" />
              <div className="skeleton h-3 w-[45%]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex min-h-[300px] flex-col items-center justify-center px-8 py-12 text-center lg:min-h-[540px]">
      <div className="mb-4 grid size-12 place-items-center rounded-2xl bg-danger-soft text-danger">
        <AlertIcon className="size-6" />
      </div>
      <h2 className="font-semibold">Не получилось обработать текст</h2>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">{message}</p>
      <p className="mt-1 text-sm text-faint">Ваш текст сохранен.</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-5 inline-flex h-10 items-center rounded-xl border border-line bg-surface px-4 text-sm font-semibold transition-colors hover:bg-paper focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
      >
        Попробовать снова
      </button>
    </div>
  );
}

function Result({ result }: { result: MeetingSummary }) {
  return (
    <div className="fade-up px-6 py-6">
      <div className="mb-2 flex items-start justify-between gap-3">
        <SectionTitle>Резюме встречи</SectionTitle>
        <CopyButton text={toPlainText(result)} />
      </div>
      <p className="text-[15px] leading-relaxed">{result.summary}</p>

      <div className="my-6 border-t border-line" />

      <SectionTitle>
        Задачи
        {result.tasks.length > 0 && (
          <span className="ml-2 rounded-full bg-paper px-2 py-0.5 text-xs font-semibold text-muted tabular-nums">
            {result.tasks.length}
          </span>
        )}
      </SectionTitle>

      {result.tasks.length === 0 ? (
        <div className="rounded-xl bg-paper px-4 py-4 text-sm leading-relaxed text-muted">
          На встрече не обсуждали задачи: никто не взял на себя конкретных действий.
        </div>
      ) : (
        <ol className="space-y-1">
          {result.tasks.map((task, index) => (
            <TaskItem key={index} task={task} index={index} />
          ))}
        </ol>
      )}
    </div>
  );
}

function TaskItem({ task, index }: { task: Task; index: number }) {
  return (
    <li className="-mx-2 flex gap-3 rounded-xl px-2 py-2.5">
      <span className="mt-px grid size-6 shrink-0 place-items-center rounded-full bg-accent-soft text-xs font-bold text-accent tabular-nums">
        {index + 1}
      </span>
      <div className="min-w-0">
        <p className="text-[15px] leading-snug font-medium">{task.title}</p>
        <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
          <Meta icon={<PersonIcon />} value={task.assignee} fallback="Ответственный не назван" />
          <Meta icon={<CalendarIcon />} value={task.deadline} fallback="Срок не назван" />
        </div>
      </div>
    </li>
  );
}

function Meta({
  icon,
  value,
  fallback,
}: {
  icon: React.ReactNode;
  value: string | null;
  fallback: string;
}) {
  return (
    <span className={`inline-flex items-center gap-1.5 ${value ? "text-ink" : "text-faint"}`}>
      {icon}
      {value ?? fallback}
    </span>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-3 flex items-center text-xs font-bold tracking-wider text-muted uppercase">
      {children}
    </h2>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="-mt-1.5 inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-muted transition-colors hover:bg-paper hover:text-ink focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
    >
      {copied ? "Скопировано" : "Копировать итоги"}
    </button>
  );
}

function toPlainText(result: MeetingSummary): string {
  const lines = ["Резюме встречи", result.summary, "", "Задачи"];
  if (result.tasks.length === 0) {
    lines.push("Задачи на встрече не обсуждались.");
  } else {
    result.tasks.forEach((task, i) => {
      const details = [task.assignee, task.deadline && `срок: ${task.deadline}`]
        .filter(Boolean)
        .join(", ");
      lines.push(`${i + 1}. ${task.title}${details ? ` (${details})` : ""}`);
    });
  }
  return lines.join("\n");
}

function PersonIcon() {
  return (
    <svg className="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <circle cx="8" cy="5.5" r="2.75" />
      <path d="M2.75 13.5c.6-2.4 2.7-3.75 5.25-3.75s4.65 1.35 5.25 3.75" strokeLinecap="round" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg className="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <rect x="2.25" y="3.25" width="11.5" height="10.5" rx="2" />
      <path d="M2.25 6.75h11.5M5.5 1.75v3M10.5 1.75v3" strokeLinecap="round" />
    </svg>
  );
}
