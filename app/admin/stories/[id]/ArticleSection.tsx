import Link from "next/link";
import { ArticleBody } from "../../../components/ArticleBody";
import { YouTubeEmbed } from "../../../components/YouTubeEmbed";
import { isAiConfigured } from "../../../lib/ai";
import { parseBody, type Post } from "../../../lib/posts";
import type { FollowUp } from "../../../lib/story";
import {
  generateDraft,
  importChatDraft,
  savePost,
  sendFollowUps,
  setPostPublished,
  startDraftFromAnswers,
} from "../../actions";
import { CopyButton } from "./CopyButton";
import { SubmitButton } from "./SubmitButton";

const NOTICES: Record<string, string> = {
  generated: "✓ Draft written. Read it, fix what's off, then publish.",
  generated_with_guide: "✓ Draft written, and the interview guide below too. Read it, fix what's off, then publish.",
  started: "✓ Draft started from the answers. Write the intro, trim the answers, then publish.",
  imported: "✓ Reply imported. Read it, fix what's off, then publish.",
  saved: "✓ Saved.",
  published: "✓ Published.",
  unpublished: "✓ Back to draft. It's no longer public.",
  follow_ups_sent: "✓ Questions sent. The founder answers them on their story link, you get an email when they're done.",
};

export function ArticleSection({
  applicationId,
  post,
  canPublish,
  canSendFollowUps,
  followUps,
  storyUrl,
  chatPrompt,
  notice,
  error,
}: {
  applicationId: string;
  post: Post | null;
  canPublish: boolean;
  canSendFollowUps: boolean;
  followUps: FollowUpState;
  storyUrl: string;
  chatPrompt: string;
  notice?: string;
  error?: string;
}) {
  const ai = isAiConfigured();

  return (
    <section id="article" className="scroll-mt-24 rounded-3xl bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-extrabold">Article</h2>
          {post && (
            <span
              className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
                post.status === "published" ? "bg-lime-300 text-purple-900" : "bg-purple-100 text-purple-700"
              }`}
            >
              {post.status}
            </span>
          )}
        </div>
        {post?.status === "published" && (
          <Link href={`/stories/${post.slug}`} target="_blank" className="text-sm font-semibold text-purple-600 underline">
            View live →
          </Link>
        )}
      </div>

      {notice && NOTICES[notice] && <p className="mt-4 rounded-xl bg-lime-100 px-4 py-3 text-sm">{NOTICES[notice]}</p>}
      {error && (
        <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {error}
        </p>
      )}
      {!post ? (
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-purple-900/10 p-5">
            <h3 className="font-bold">Write it yourself</h3>
            <p className="mt-1 text-sm text-purple-900/70">
              Starts the draft with the founder&apos;s answers under each question. You edit, cut and add the intro.
            </p>
            <form action={startDraftFromAnswers} className="mt-4">
              <input type="hidden" name="id" value={applicationId} />
              <SubmitButton pendingText="Creating…">Start from answers</SubmitButton>
            </form>
          </div>
          {ai ? (
            <form action={generateDraft} className="rounded-2xl border border-purple-900/10 p-5">
              <h3 className="font-bold">Write with Claude Code</h3>
              <p className="mb-4 mt-1 text-sm text-purple-900/70">
                One click. Runs Claude Code on this computer with your subscription. Also writes the interview
                guide if there is none yet.
              </p>
              <input type="hidden" name="id" value={applicationId} />
              <SubmitButton pendingText="Writing… (up to two minutes)">Write draft with Claude Code</SubmitButton>
            </form>
          ) : (
            <ChatDraft applicationId={applicationId} chatPrompt={chatPrompt} />
          )}
        </div>
      ) : (
        <>
          <FollowUpBox
            applicationId={applicationId}
            suggested={post.follow_ups ?? []}
            followUps={followUps}
            canSend={canSendFollowUps}
            storyUrl={storyUrl}
            ai={ai}
          />
          <form action={savePost} className="mt-5 flex flex-col gap-4">
            <input type="hidden" name="id" value={applicationId} />
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">Title</span>
              <input name="title" defaultValue={post.title} required maxLength={200} className="field" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">Slug</span>
              <div className="flex items-center gap-1 text-sm">
                <span className="text-purple-900/60">/stories/</span>
                <input name="slug" defaultValue={post.slug} required className="field flex-1" />
              </div>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">Excerpt</span>
              <input name="excerpt" defaultValue={post.excerpt} maxLength={300} className="field" />
              <span className="text-xs text-purple-900/60">Shown on cards and in Google. Keep it under 160 characters.</span>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">YouTube video (optional)</span>
              <input
                name="youtube"
                defaultValue={post.youtube_id ? `https://youtu.be/${post.youtube_id}` : ""}
                placeholder="https://youtu.be/… or https://www.youtube.com/watch?v=…"
                className="field"
              />
              <span className="text-xs text-purple-900/60">
                The interview, shown under the facts box. Leave empty for no video. Unlisted videos work too.
              </span>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">Body</span>
              <textarea name="body" defaultValue={post.body} required rows={28} className="field resize-y font-mono text-sm leading-relaxed" />
              <span className="text-xs text-purple-900/60">
                &quot;## &quot; heading · &quot;### &quot; FAQ question · &quot;&gt; &quot; quote · &quot;- &quot; list item · &quot;1. &quot; numbered step ·
                &quot;:: 40 | comments&quot; stat tile (lines in a row form one block) · blank line between blocks
              </span>
            </label>
            <div>
              <SubmitButton pendingText="Saving…">Save</SubmitButton>
            </div>
          </form>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-purple-900/10 pt-5">
            <form action={setPostPublished}>
              <input type="hidden" name="id" value={applicationId} />
              <input type="hidden" name="publish" value={post.status === "published" ? "0" : "1"} />
              {post.status === "published" ? (
                <SubmitButton pendingText="Unpublishing…" className="btn-secondary px-4 py-2" confirm="Take this story offline?">
                  Unpublish
                </SubmitButton>
              ) : (
                <SubmitButton pendingText="Publishing…" className="btn-primary px-4 py-2">
                  Publish
                </SubmitButton>
              )}
            </form>
            {ai && (
              <form action={generateDraft}>
                <input type="hidden" name="id" value={applicationId} />
                <SubmitButton
                  pendingText="Rewriting… (up to a minute)"
                  className="px-3 py-2 text-sm text-purple-900/70 underline disabled:opacity-50"
                  confirm="Rewrite the article with Claude Code? Your edits to title, excerpt and body are replaced."
                >
                  Rewrite with Claude Code
                </SubmitButton>
              </form>
            )}
            {!canPublish && post.status !== "published" && (
              <span className="text-sm text-purple-900/60">Publishing needs the founder&apos;s consent from the questionnaire.</span>
            )}
          </div>

          {!ai && (
            <details className="mt-6">
              <summary className="cursor-pointer text-sm font-semibold text-purple-600">Rewrite with Claude chat</summary>
              <div className="mt-4">
                <ChatDraft applicationId={applicationId} chatPrompt={chatPrompt} replaces />
              </div>
            </details>
          )}

          <details className="mt-6">
            <summary className="cursor-pointer text-sm font-semibold text-purple-600">Preview (last saved version)</summary>
            <div className="mt-4 rounded-2xl border border-purple-900/10 p-5">
              <h3 className="text-3xl font-extrabold">{post.title}</h3>
              <p className="mt-2 text-purple-900/70">{post.excerpt}</p>
              {post.youtube_id && (
                <div className="mt-6">
                  <YouTubeEmbed id={post.youtube_id} title={`Video: ${post.title}`} />
                </div>
              )}
              <div className="mt-6">
                <ArticleBody blocks={parseBody(post.body)} />
              </div>
            </div>
          </details>
        </>
      )}
    </section>
  );
}

/** Free AI path: copy the prompt into claude.ai, paste the reply back. */
function ChatDraft({ applicationId, chatPrompt, replaces = false }: { applicationId: string; chatPrompt: string; replaces?: boolean }) {
  return (
    <div className="rounded-2xl border border-purple-900/10 p-5">
      <h3 className="font-bold">Write with Claude chat (free with your subscription)</h3>
      <ol className="mt-2 list-decimal pl-5 text-sm text-purple-900/70">
        <li>Copy the prompt. It has the instructions and all answers.</li>
        <li>Paste it into a new chat on claude.ai.</li>
        <li>Paste Claude&apos;s full reply below and import it.</li>
      </ol>
      <div className="mt-4">
        <CopyButton text={chatPrompt} />
      </div>
      <form action={importChatDraft} className="mt-4 flex flex-col gap-3">
        <input type="hidden" name="id" value={applicationId} />
        <textarea
          name="reply"
          required
          rows={6}
          placeholder={"TITLE: …\nEXCERPT: …\n\nArticle…"}
          className="field resize-y font-mono text-sm"
        />
        <div>
          <SubmitButton
            pendingText="Importing…"
            className="btn-secondary px-4 py-2"
            confirm={replaces ? "Replace title, excerpt and body with this reply?" : undefined}
          >
            Import reply
          </SubmitButton>
        </div>
      </form>
    </div>
  );
}

type FollowUpState = { answered: FollowUp[]; open: string[]; sentAt: string | null; answeredAt: string | null };

function day(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

/**
 * The follow-up round: the AI's questions, editable, sent to the founder by email. Their answers
 * go into the next rewrite. This is where most of an article's length and detail comes from.
 */
function FollowUpBox({
  applicationId,
  suggested,
  followUps,
  canSend,
  storyUrl,
  ai,
}: {
  applicationId: string;
  suggested: string[];
  followUps: FollowUpState;
  canSend: boolean;
  storyUrl: string;
  ai: boolean;
}) {
  const answeredQuestions = new Set(followUps.answered.map((f) => f.question));
  const toAsk = suggested.filter((q) => !answeredQuestions.has(q));
  const waiting = followUps.open.length > 0;

  return (
    <div className="mt-5 flex flex-col gap-4">
      {followUps.answered.length > 0 && (
        <details className="rounded-2xl bg-lime-100 p-5" open={Boolean(followUps.answeredAt) && !waiting}>
          <summary className="cursor-pointer font-bold">
            Founder&apos;s follow-up answers ({followUps.answered.length})
            {followUps.answeredAt && <span className="font-normal text-purple-900/60"> · {day(followUps.answeredAt)}</span>}
          </summary>
          <p className="mt-2 text-sm text-purple-900/70">
            {ai ? "Rewrite with Claude Code" : "Rewrite with Claude chat"} below to work these into the article.
          </p>
          <dl className="mt-3 flex flex-col gap-3 text-sm">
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
        <div className="rounded-2xl border border-purple-900/10 p-5">
          <h3 className="font-bold">Waiting for the founder</h3>
          <p className="mt-1 text-sm text-purple-900/70">
            Sent {followUps.sentAt ? day(followUps.sentAt) : ""}. They answer on their story link, you get an email.
          </p>
          <ol className="mt-3 flex list-decimal flex-col gap-1.5 pl-5 text-sm">
            {followUps.open.map((q, i) => (
              <li key={i}>{q}</li>
            ))}
          </ol>
          <div className="mt-4">
            <CopyButton label="Copy story link" text={storyUrl} />
          </div>
        </div>
      ) : (
        toAsk.length > 0 && (
          <form action={sendFollowUps} className="rounded-2xl bg-lime-100 p-5">
            <h3 className="font-bold">Ask the founder before publishing</h3>
            <p className="mt-1 text-sm text-purple-900/70">
              What a reader would still want to know. Edit, one question per line, then send: the founder answers on
              their story link and the answers go into the rewrite. This is what makes the article long and useful.
            </p>
            <input type="hidden" name="id" value={applicationId} />
            <textarea
              name="questions"
              defaultValue={toAsk.join("\n")}
              rows={Math.min(10, toAsk.length + 2)}
              className="field mt-3 w-full resize-y text-sm leading-relaxed"
            />
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {canSend ? (
                <SubmitButton pendingText="Sending…" className="btn-primary px-4 py-2" confirm="Email these questions to the founder?">
                  Send to founder
                </SubmitButton>
              ) : (
                <span className="text-sm text-purple-900/60">The founder has to finish the questionnaire first.</span>
              )}
              <CopyButton label="Copy questions" text={toAsk.map((q, i) => `${i + 1}. ${q}`).join("\n\n")} />
            </div>
            <p className="mt-3 text-xs text-purple-900/60">
              Asked them by email or chat instead? Paste the reply under <a href="#extra" className="underline">Extra answers</a>.
            </p>
          </form>
        )
      )}
    </div>
  );
}
