import type { FollowUp } from "../../../lib/story";
import { sendFollowUps } from "../../actions";
import { CopyButton } from "./CopyButton";
import { Notice } from "./Notice";
import { SubmitButton } from "./SubmitButton";

const NOTICES: Record<string, string> = {
  follow_ups_sent: "✓ Questions sent. The founder answers them on their story link, you get an email when they're done.",
};

export type FollowUpState = { answered: FollowUp[]; open: string[]; sentAt: string | null; answeredAt: string | null };

function day(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

/**
 * Step 3, optional: the AI's questions, editable, sent to the founder by email. Their answers go into
 * the next rewrite.
 */
export function QuestionsSection({
  applicationId,
  suggested,
  followUps,
  canSend,
  storyUrl,
  notice,
  error,
}: {
  applicationId: string;
  suggested: string[];
  followUps: FollowUpState;
  canSend: boolean;
  storyUrl: string;
  notice?: string;
  error?: string;
}) {
  const answeredQuestions = new Set(followUps.answered.map((f) => f.question));
  const toAsk = suggested.filter((q) => !answeredQuestions.has(q));
  const waiting = followUps.open.length > 0;

  return (
    <div className="flex flex-col">
      <Notice text={notice && NOTICES[notice]} error={error} />
      {followUps.answered.length > 0 && (
        <details className="mb-5 border-b border-purple-900/10 pb-5" open={Boolean(followUps.answeredAt) && !waiting}>
          <summary className="cursor-pointer font-bold">
            Founder&apos;s follow-up answers ({followUps.answered.length})
            {followUps.answeredAt && <span className="font-normal text-purple-900/75"> · {day(followUps.answeredAt)}</span>}
          </summary>
          <p className="mt-2 text-base text-purple-900/75">
            Use &quot;Write it again&quot; in{" "}
            <a href="#article" className="underline">step 2</a> to work these into the article.
          </p>
          <dl className="mt-3 flex flex-col gap-3 text-base">
            {followUps.answered.map((f, i) => (
              <div key={i}>
                <dt className="font-semibold">{f.question}</dt>
                <dd className="mt-0.5 whitespace-pre-wrap text-purple-900/80">{f.answer}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}

      {waiting ? (
        <div>
          <h3 className="font-bold">Waiting for the founder</h3>
          <p className="mt-1 text-base text-purple-900/75">
            Sent {followUps.sentAt ? day(followUps.sentAt) : ""}. They answer on their story link, you get an email.
          </p>
          <ol className="mt-3 flex list-decimal flex-col gap-1.5 pl-5 text-base">
            {followUps.open.map((q, i) => (
              <li key={i}>{q}</li>
            ))}
          </ol>
          <div className="mt-4">
            <CopyButton label="Copy story link" text={storyUrl} />
          </div>
        </div>
      ) : (
        <form action={sendFollowUps}>
          <h3 className="font-bold">Email the founder</h3>
          <p className="mt-1 text-base text-purple-900/75">
            {toAsk.length > 0 ? "Suggestions from the draft. Keep only what's really missing, one question per line. " : "One question per line. "}
            The founder answers on their story link, then you rewrite the article with it.
          </p>
          <input type="hidden" name="id" value={applicationId} />
          <textarea
            name="questions"
            defaultValue={toAsk.join("\n")}
            aria-label="Questions for the founder"
            required
            rows={Math.min(10, toAsk.length + 2)}
            className="field mt-3 w-full resize-y text-base leading-relaxed"
          />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {canSend ? (
              <SubmitButton pendingText="Sending…" className="btn-primary px-4 py-2" confirm="Email these questions to the founder?">
                Send to founder
              </SubmitButton>
            ) : (
              <span className="text-base text-purple-900/75">The founder has to finish the questionnaire first.</span>
            )}
            {toAsk.length > 0 && <CopyButton label="Copy questions" text={toAsk.map((q, i) => `${i + 1}. ${q}`).join("\n\n")} />}
          </div>
          <p className="mt-3 text-sm text-purple-900/75">
            Asked them by email or chat instead? Paste the reply under Extra answers below.
          </p>
        </form>
      )}
    </div>
  );
}
