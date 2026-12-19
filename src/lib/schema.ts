import { z } from "zod";

export const MAX_TRANSCRIPT_LENGTH = 60_000;

export const TaskSchema = z.object({
  title: z
    .string()
    .describe("Что нужно сделать: короткая формулировка с глагола в инфинитиве"),
  assignee: z
    .string()
    .nullable()
    .describe("Кто отвечает за задачу. null, если на встрече это не назвали явно"),
  deadline: z
    .string()
    .nullable()
    .describe(
      "Срок именно этой задачи в формулировке со встречи. null, если срок для задачи не назвали",
    ),
});

export const MeetingSummarySchema = z.object({
  summary: z
    .string()
    .describe("Краткое резюме встречи: 1–4 предложения о главном и о том, что решили"),
  tasks: z
    .array(TaskSchema)
    .describe("Задачи, о которых договорились. Пустой массив, если задач не обсуждали"),
});

export type Task = z.infer<typeof TaskSchema>;
export type MeetingSummary = z.infer<typeof MeetingSummarySchema>;

export type SummarizeRequest = { transcript: string };

export type SummarizeResponse =
  | { ok: true; result: MeetingSummary }
  | { ok: false; error: string };
