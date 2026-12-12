import { isAiConfigured } from "../../../lib/ai";
import type { Question } from "../../../story/questions";
import { clearInterviewGuide, generateInterviewGuide, importInterviewGuide } from "../../actions";
import { CopyButton } from "./CopyButton";
import { SubmitButton } from "./SubmitButton";

const NOTICES: Record<string, string> = {
  generated: "✓ Guide written from the founder's answers.",
  imported: "✓ Guide imported.",
  cleared: "✓ Back to the standard questions.",
};

export function InterviewGuideSection({
  applicationId,
  guide,
  generatedAt,
  standardQuestions,
  answers,
  chatPrompt,
  notice,
  error,
}: {
  applicationId: string;
  guide: string[] | null;
  generatedAt: string | null;
  standardQuestions: Question[];
  answers: Record<string, string>;
  chatPrompt: string;
  notice?: string;
  error?: string;
}) {
  const engine = isAiConfigured();
  const hasGuide = Boolean(guide?.length);

  return (
    <section id="interview-guide" className="scroll-mt-24 rounded-3xl bg-lime-100 p-6 shadow-sm sm:p-8">
      <h2 className="text-xl font-extrabold">Interview guide</h2>
      <p className="mt-1 text-sm text-purple-900/60">
        {hasGuide
          ? `Written for this founder from their answers${generatedAt ? `, ${new Date(generatedAt).toLocaleString("en-GB")}` : ""}.`
          : "Standard questions. Generate a personal guide that builds on what the founder already wrote."}
      </p>

      {notice && NOTICES[notice] && <p className="mt-4 rounded-xl bg-white/70 px-4 py-3 text-sm">{NOTICES[notice]}</p>}
      {error && (
        <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {error}
        </p>
      )}

      {hasGuide ? (
        <ol className="mt-4 flex list-decimal flex-col gap-3 pl-5 text-sm">
          {guide!.map((q, i) => (
            <li key={i} className="font-semibold">{q}</li>
          ))}
        </ol>
      ) : (
        <StandardList questions={standardQuestions} answers={answers} />
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-purple-900/10 pt-5">
        {engine && (
          <form action={generateInterviewGuide}>
            <input type="hidden" name="id" value={applicationId} />
            <SubmitButton
              pendingText="Writing… (up to a minute)"
              confirm={hasGuide ? "Replace the current guide with new questions?" : undefined}
            >
              {hasGuide ? "Regenerate" : "Generate interview guide"}
            </SubmitButton>
          </form>
        )}
        {hasGuide && (
          <>
            <CopyButton label="Copy questions" text={guide!.map((q, i) => `${i + 1}. ${q}`).join("\n\n")} />
            <form action={clearInterviewGuide}>
              <input type="hidden" name="id" value={applicationId} />
              <SubmitButton
                pendingText="Clearing…"
                className="px-3 py-2 text-sm text-purple-900/70 underline"
                confirm="Delete this guide and show the standard questions?"
              >
                Use standard questions
              </SubmitButton>
            </form>
          </>
        )}
        {engine && (
          <span className="text-xs text-purple-900/60">
            Runs Claude Code on this computer, with your subscription.
          </span>
        )}
      </div>

      {hasGuide && (
        <details className="mt-5">
          <summary className="cursor-pointer text-sm font-semibold text-purple-600">Standard questions</summary>
          <StandardList questions={standardQuestions} answers={answers} />
        </details>
      )}

      {!engine && (
        <details className="mt-5" open={!hasGuide}>
          <summary className="cursor-pointer text-sm font-semibold text-purple-600">With Claude chat (copy and paste)</summary>
          <ol className="mt-3 list-decimal pl-5 text-sm text-purple-900/70">
            <li>Copy the prompt. It has the instructions and all answers.</li>
            <li>Paste it into a new chat on claude.ai.</li>
            <li>Paste the numbered list it replies with below.</li>
          </ol>
          <div className="mt-4">
            <CopyButton text={chatPrompt} />
          </div>
          <form action={importInterviewGuide} className="mt-4 flex flex-col gap-3">
            <input type="hidden" name="id" value={applicationId} />
            <textarea name="reply" required rows={6} placeholder={"1. …\n2. …"} className="field resize-y font-mono text-sm" />
            <div>
              <SubmitButton
                pendingText="Importing…"
                className="btn-secondary px-4 py-2"
                confirm={hasGuide ? "Replace the current guide with this list?" : undefined}
              >
                Import questions
              </SubmitButton>
            </div>
          </form>
        </details>
      )}
    </section>
  );
}

function StandardList({ questions, answers }: { questions: Question[]; answers: Record<string, string> }) {
  return (
    <ol className="mt-4 flex list-decimal flex-col gap-3 pl-5 text-sm">
      {questions.map((q) => (
        <li key={q.id}>
          <span className="font-semibold">{q.label}</span>
          {q.hint && <p className="mt-0.5 text-purple-900/60">If short: {q.hint}</p>}
          {answers[q.id]?.trim() && (
            <p className="mt-1 whitespace-pre-wrap leading-relaxed text-purple-900/70">Written answer: {answers[q.id]}</p>
          )}
        </li>
      ))}
    </ol>
  );
}
