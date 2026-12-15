import Image from "next/image";
import { ArticleBody } from "../../../components/ArticleBody";
import { YouTubeEmbed } from "../../../components/YouTubeEmbed";
import { isAiConfigured } from "../../../lib/ai";
import { parseBody, type Post } from "../../../lib/posts";
import type { ShownSectionImage } from "../../../lib/section-images";
import {
  generateDraft,
  importChatDraft,
  savePost,
  startDraftFromAnswers,
} from "../../actions";
import { CopyButton } from "./CopyButton";
import { Notice } from "./Notice";
import { SubmitButton } from "./SubmitButton";

const NOTICES: Record<string, string> = {
  generated: "✓ Draft written. Read it, fix what's off, then publish in step 4.",
  generated_with_guide: "✓ Draft written, and the interview guide under More too. Read it, fix what's off, then publish in step 4.",
  started: "✓ Draft started from the answers. Write the intro, trim the answers, then publish in step 4.",
  imported: "✓ Reply imported. Read it, fix what's off, then publish in step 4.",
  saved: "✓ Saved.",
};

/** Step 2: write the draft, edit it, preview it. */
export function ArticleSection({
  applicationId,
  post,
  images,
  founder,
  productName,
  founderPhoto,
  workspacePhoto,
  productImage,
  chatPrompt,
  notice,
  error,
}: {
  applicationId: string;
  post: Post | null;
  images: ShownSectionImage[];
  founder: string;
  productName: string;
  /** Public URLs, or null when none was uploaded. */
  founderPhoto: string | null;
  workspacePhoto: string | null;
  productImage: string | null;
  chatPrompt: string;
  notice?: string;
  error?: string;
}) {
  const ai = isAiConfigured();

  return (
    <div>
      <Notice text={notice && NOTICES[notice]} error={error} />
      {!post ? (
        <div className="flex flex-col gap-6">
          {ai ? (
            <form action={generateDraft}>
              <p className="mb-4 text-base text-purple-900/75">
                One click. Runs Claude Code on this computer with your subscription. Also writes the interview guide if
                there is none yet.
              </p>
              <input type="hidden" name="id" value={applicationId} />
              <SubmitButton pendingText="Writing… (up to two minutes)">Write draft with Claude Code</SubmitButton>
            </form>
          ) : (
            <ChatDraft applicationId={applicationId} chatPrompt={chatPrompt} />
          )}
          <div className="border-t border-purple-900/10 pt-5">
            <h3 className="font-bold">Or write it yourself</h3>
            <p className="mt-1 text-base text-purple-900/75">
              Starts the draft with the founder&apos;s answers under the article&apos;s sections. You edit, cut and add the intro.
            </p>
            <form action={startDraftFromAnswers} className="mt-4">
              <input type="hidden" name="id" value={applicationId} />
              <SubmitButton pendingText="Creating…" className="btn-secondary px-4 py-2">
                Start from answers
              </SubmitButton>
            </form>
          </div>
        </div>
      ) : (
        <>
          <div className="mb-6 border-b border-purple-900/10 pb-6">
            {ai ? (
              <form action={generateDraft} className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <input type="hidden" name="id" value={applicationId} />
                <SubmitButton
                  pendingText="Writing… (up to two minutes)"
                  className="btn-secondary px-4 py-2"
                  confirm={`Write the article again with Claude Code? It replaces title, excerpt and body.${
                    post.status === "published" ? " This story is live, so the new text is public right away." : ""
                  }`}
                >
                  Write it again
                </SubmitButton>
                <span className="text-base text-purple-900/75">Don&apos;t like this draft? Claude writes a new one.</span>
              </form>
            ) : (
              <details>
                <summary className="btn-secondary inline-flex cursor-pointer list-none px-4 py-2 [&::-webkit-details-marker]:hidden">
                  Write it again
                </summary>
                <div className="mt-5">
                  <ChatDraft applicationId={applicationId} chatPrompt={chatPrompt} replaces />
                </div>
              </details>
            )}
          </div>

          {/* The key remounts the fields when the stored article changes. Otherwise text typed or deleted before a
              rewrite would stay and hide the new draft. */}
          <form
            key={JSON.stringify([post.title, post.slug, post.excerpt, post.youtube_id, post.body])}
            action={savePost}
            className="flex flex-col gap-4"
          >
            <input type="hidden" name="id" value={applicationId} />
            <label className="flex flex-col gap-1.5">
              <span className="text-base font-semibold">Title</span>
              <input name="title" defaultValue={post.title} required maxLength={200} className="field" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-base font-semibold">Slug</span>
              <div className="flex items-center gap-1 text-base">
                <span className="text-purple-900/75">/stories/</span>
                <input name="slug" defaultValue={post.slug} required className="field flex-1" />
              </div>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-base font-semibold">Excerpt</span>
              <input name="excerpt" defaultValue={post.excerpt} maxLength={300} className="field" />
              <span className="text-sm text-purple-900/75">Shown on cards and in Google. Keep it under 160 characters.</span>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-base font-semibold">YouTube video (optional)</span>
              <input
                name="youtube"
                defaultValue={post.youtube_id ? `https://youtu.be/${post.youtube_id}` : ""}
                placeholder="https://youtu.be/… or https://www.youtube.com/watch?v=…"
                className="field"
              />
              <span className="text-sm text-purple-900/75">
                The interview, shown under the facts box. Leave empty for no video. Unlisted videos work too.
              </span>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-base font-semibold">Body</span>
              <textarea name="body" defaultValue={post.body} required rows={28} className="field resize-y font-mono text-sm leading-relaxed" />
              <span className="text-sm text-purple-900/75">
                &quot;## &quot; heading · &quot;### &quot; small heading · &quot;&gt; &quot; quote · &quot;&gt;&gt; &quot; big shareable quote · &quot;- &quot; list item · &quot;1. &quot; numbered step ·
                &quot;:: 40 | comments&quot; stat tile (lines in a row form one block) · blank line between blocks
              </span>
            </label>
            <div>
              <SubmitButton pendingText="Saving…">Save</SubmitButton>
            </div>
          </form>

          <details className="mt-6">
            <summary className="cursor-pointer text-base font-semibold text-purple-600">Preview (last saved version)</summary>
            <div className="mt-4 border-t border-purple-900/10 pt-5">
              <h3 className="text-3xl font-extrabold">{post.title}</h3>
              <p className="mt-2 text-purple-900/75">{post.excerpt}</p>
              {/* Short version of the founder card on the story page, to check the photo. */}
              <div className="mt-6 flex items-center gap-4 rounded-2xl bg-purple-600 p-4 text-white">
                {founderPhoto && (
                  <Image
                    src={founderPhoto}
                    alt={`Photo of ${founder}`}
                    width={100}
                    height={100}
                    className="size-[72px] shrink-0 rounded-full object-cover sm:size-[100px]"
                  />
                )}
                <div className="min-w-0">
                  <p className="text-xl">{founder}</p>
                  <p>Founder, <span className="font-semibold">{productName}</span></p>
                </div>
              </div>
              {post.youtube_id && (
                <div className="mt-6">
                  <YouTubeEmbed id={post.youtube_id} title={`Video: ${post.title}`} />
                </div>
              )}
              <div className="mt-6">
                <ArticleBody
                  blocks={parseBody(post.body)}
                  images={images}
                  founder={founder}
                  productName={productName}
                  workspacePhoto={workspacePhoto}
                  productImage={productImage}
                />
              </div>
            </div>
          </details>
        </>
      )}
    </div>
  );
}

/** Free AI path: copy the prompt into claude.ai, paste the reply back. */
function ChatDraft({ applicationId, chatPrompt, replaces = false }: { applicationId: string; chatPrompt: string; replaces?: boolean }) {
  return (
    <div>
      <h3 className="font-bold">Write with Claude chat (free with your subscription)</h3>
      <ol className="mt-2 list-decimal pl-5 text-base text-purple-900/75">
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
