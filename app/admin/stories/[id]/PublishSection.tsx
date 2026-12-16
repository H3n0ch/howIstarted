import Link from "next/link";
import type { Post } from "../../../lib/posts";
import { founderMessage } from "../../../lib/founder-kit";
import { setPostPublished } from "../../actions";
import { CopyButton } from "./CopyButton";
import { Notice } from "./Notice";
import { SubmitButton } from "./SubmitButton";

const NOTICES: Record<string, string> = {
  published: "✓ Published.",
  unpublished: "✓ Back to draft. It's no longer public.",
};

/** Step 4: put the story online, or take it down again. */
export function PublishSection({
  applicationId,
  post,
  founder,
  productName,
  hasConsent,
  notice,
  error,
}: {
  applicationId: string;
  post: Post | null;
  founder: string;
  productName: string;
  /** The founder agreed to publishing in the questionnaire. */
  hasConsent: boolean;
  notice?: string;
  error?: string;
}) {
  const published = post?.status === "published";
  const message = post && published ? founderMessage({ founder, productName, title: post.title, slug: post.slug }) : null;
  return (
    <div>
      <Notice text={notice && NOTICES[notice]} error={error} />
      {message && (
        <div className="mb-6 border-b border-purple-900/10 pb-6">
          <h3 className="font-bold">Tell the founder</h3>
          <p className="mt-1 mb-4 text-base text-purple-900/75">
            The link, a post for X and one for LinkedIn, and a badge for their website. Paste it into an email.
          </p>
          <CopyButton label="Copy message to founder" text={message} />
          <details className="mt-4 text-base">
            <summary className="cursor-pointer font-semibold text-purple-600">Preview</summary>
            <p className="mt-3 rounded-xl bg-mist p-4 break-words whitespace-pre-wrap">{message}</p>
            {/* eslint-disable-next-line @next/next/no-img-element -- shown the way it looks on the founder's site */}
            <img src="/badge.svg" alt="Badge: Featured on Pinned" width={200} height={56} className="mt-4" />
          </details>
        </div>
      )}
      {!post ? (
        <p className="text-base text-purple-900/75">
          There is no article yet. Write it in <a href="#article" className="underline">step 2</a> first.
        </p>
      ) : (
        <form action={setPostPublished} className="flex flex-col items-start gap-4">
          <input type="hidden" name="id" value={applicationId} />
          <input type="hidden" name="publish" value={published ? "0" : "1"} />
          {published ? (
            <>
              <Link href={`/stories/${post.slug}`} target="_blank" className="font-semibold text-purple-600 underline">
                View live →
              </Link>
              <SubmitButton pendingText="Unpublishing…" className="btn-secondary px-4 py-2" confirm="Take this story offline?">
                Unpublish
              </SubmitButton>
            </>
          ) : (
            <>
              <p className="text-base text-purple-900/75">Publishes the last saved version. Save your edits in step 2 first.</p>
              <label className="flex items-start gap-3 text-base">
                <input type="checkbox" name="approved" value="1" required className="mt-0.5 h-4 w-4 accent-purple-600" />
                {hasConsent
                  ? "Founder approved this text, or got it 7+ days ago and didn't reply"
                  : "Founder agreed to publishing this story another way, for example by email"}
              </label>
              <SubmitButton pendingText="Publishing…">Publish</SubmitButton>
            </>
          )}
        </form>
      )}
    </div>
  );
}
