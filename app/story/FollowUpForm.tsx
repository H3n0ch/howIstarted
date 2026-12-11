"use client";

import { useState, useTransition } from "react";
import { answerFollowUps } from "./actions";
import { StoryThanks } from "./StoryThanks";

/** The editor's follow-up questions, all on one page. Shown on the story link once they are sent. */
export function FollowUpForm({ token, firstName, questions }: { token: string; firstName: string; questions: string[] }) {
  const [answers, setAnswers] = useState(() => questions.map(() => ""));
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  if (done) return <StoryThanks title="Thanks! We'll add this to your article and send you the preview." />;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await answerFollowUps(token, answers);
      if (result.ok || result.completed) setDone(true);
      else setError(result.error);
    });
  }

  return (
    <form onSubmit={submit} className="card-luxe rounded-3xl p-6 sm:p-10">
      <p className="label text-purple-600">A few more details</p>
      <h1 className="mt-3 text-3xl font-extrabold leading-tight sm:text-4xl">
        Hi {firstName}, readers will want to copy what you did.
      </h1>
      <p className="mt-3 text-purple-900/70">
        These details make the difference between a nice story and one people can follow. Bullet points are fine,
        skip any you&apos;d rather not answer.
      </p>

      <div className="mt-8 flex flex-col gap-8">
        {questions.map((q, i) => {
          const words = answers[i].trim() ? answers[i].trim().split(/\s+/).length : 0;
          return (
            <label key={i} className="flex flex-col gap-2">
              <span className="text-lg font-bold leading-snug">
                {i + 1}. {q}
              </span>
              <textarea
                rows={4}
                value={answers[i]}
                onChange={(e) => setAnswers((prev) => prev.map((a, j) => (j === i ? e.target.value : a)))}
                className="field field-sizing-content max-h-[60vh] min-h-28 resize-y text-base leading-relaxed"
              />
              <span className="self-end text-xs tabular-nums text-purple-900/40">
                {words} {words === 1 ? "word" : "words"}
              </span>
            </label>
          );
        })}
      </div>

      {error && (
        <p className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {error}
        </p>
      )}
      <button type="submit" disabled={pending} className="btn-primary mt-8 disabled:opacity-60">
        {pending ? "Sending…" : "Send answers"}
      </button>
    </form>
  );
}
