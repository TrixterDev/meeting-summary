import { MeetingSummarizer } from "@/components/MeetingSummarizer";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <header className="mb-8 max-w-2xl sm:mb-10">
        <p className="mb-3 text-sm font-semibold tracking-wide text-accent uppercase">
          Итоги встречи
        </p>
        <h1 className="text-3xl leading-tight font-bold tracking-tight sm:text-4xl">
          Не перечитывайте расшифровку целиком
        </h1>
        <p className="mt-3 text-base leading-relaxed text-muted sm:text-lg">
          Вставьте текст встречи — получите краткое резюме и список задач. Ответственные
          и сроки появятся, только если их назвали на встрече.
        </p>
      </header>

      <MeetingSummarizer />
    </main>
  );
}
