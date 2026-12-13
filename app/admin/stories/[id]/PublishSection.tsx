import Link from "next/link";
import type { Post } from "../../../lib/posts";
import { setPostPublished } from "../../actions";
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
  canPublish,
  notice,
  error,
}: {
  applicationId: string;
  post: Post | null;
  /** The founder agreed to publishing in the questionnaire. */
  canPublish: boolean;
  notice?: string;
  error?: string;
}) {
  const published = post?.status === "published";
  return (
    <div>
      <Notice text={notice && NOTICES[notice]} error={error} />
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
                Founder approved this text, or got it 7+ days ago and didn&apos;t reply
              </label>
              <SubmitButton pendingText="Publishing…">Publish</SubmitButton>
              {!canPublish && (
                <p className="text-base text-purple-900/75">Publishing needs the founder&apos;s consent from the questionnaire.</p>
              )}
            </>
          )}
        </form>
      )}
    </div>
  );
}
