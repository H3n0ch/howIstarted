import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireAdmin } from "../../../lib/admin";
import { storyLink } from "../../../lib/email";
import { getAdminClient } from "../../../lib/supabase";
import { answeredFollowUps, getStoryById, openFollowUps, PROOF_BUCKET, publicImageUrl, revenueRange, STATUSES } from "../../../lib/story";
import { StoryImageField } from "./StoryImageField";
import { SubmitButton } from "./SubmitButton";
import {
  INTERVIEW_QUESTIONS,
  POST_TEXT_QUESTION,
  PROOF_STEP,
  RETIRED_QUESTIONS,
  STORY_SECTIONS,
  TOTAL_STEPS,
  type Question,
} from "../../../story/questions";
import { formatAnswer } from "../../../story/format";
import { saveRevenue, setStatus } from "../../actions";
import { CHANNELS, labelOf, PRODUCT_TYPES, TIME_TO_FIRST_PAYMENT, TOOLS } from "../../../lib/taxonomy";
import { StatusBadge } from "../StatusBadge";
import { getPostForApplication } from "../../../lib/posts";
import { ArticleSection } from "./ArticleSection";
import { buildChatPrompt, buildGuideChatPrompt } from "../../../lib/ai";
import { InterviewGuideSection } from "./InterviewGuideSection";
import { ExtraMaterialSection } from "./ExtraMaterialSection";

export default function AdminStoryPage({ params, searchParams }: PageProps<"/admin/stories/[id]">) {
  return (
    <Suspense fallback={<p className="text-purple-900/60">Loading…</p>}>
      <Detail params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Detail({
  params,
  searchParams,
}: {
  params: PageProps<"/admin/stories/[id]">["params"];
  searchParams: PageProps<"/admin/stories/[id]">["searchParams"];
}) {
  await requireAdmin();
  const { id } = await params;
  const { updated, article, article_error, guide, guide_error, extra, extra_error, revenue, revenue_error } = await searchParams;
  const found = await getStoryById(id);
  if (!found) notFound();
  const { app, story } = found;
  const answers = story?.answers ?? {};
  const followUps = answeredFollowUps(story);
  const post = await getPostForApplication(app.id);

  const [screenshotUrl, postScreenshotUrl] = await Promise.all([
    signedProofUrl(story?.revenue_screenshot_path),
    signedProofUrl(story?.post_screenshot_path),
  ]);
  const earlier = RETIRED_QUESTIONS.filter((q) => answers[q.id]?.trim());

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap justify-between gap-3 text-sm text-purple-600">
        <Link href="/admin/stories" className="hover:underline">← All stories</Link>
        <a href="#article" className="hover:underline">{post ? "Edit article ↓" : "Write article ↓"}</a>
      </div>

      <header className="flex flex-col gap-4 rounded-3xl bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-extrabold">{app.name}</h1>
          <StatusBadge status={app.status} />
        </div>
        <dl className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
          <Item label="Email"><a href={`mailto:${app.email}`} className="underline">{app.email}</a></Item>
          <Item label="Product">
            {app.product_name} ·{" "}
            <a href={app.product_url} target="_blank" rel="noreferrer" className="text-purple-600 underline">
              {app.product_url}
            </a>
          </Item>
          <Item label="Revenue">
            {app.revenue_monthly_usd != null ? `$${app.revenue_monthly_usd}/month` : "n/a"} ({revenueRange(app.revenue_monthly_usd)}) ·{" "}
            <a href="#revenue" className="text-purple-600 underline">Edit</a>
          </Item>
          <Item label="Social">{app.social_handle || "n/a"}</Item>
          <Item label="Product type">{labelOf(PRODUCT_TYPES, app.product_type) ?? "n/a"}</Item>
          <Item label="First customer via">{labelOf(CHANNELS, app.first_customer_channel) ?? "n/a"}</Item>
          <Item label="Started">{app.started_month?.slice(0, 7) ?? "n/a"}</Item>
          <Item label="Time to first payment">{labelOf(TIME_TO_FIRST_PAYMENT, app.days_to_first_customer) ?? "n/a"}</Item>
          <Item label="Built with">{app.tools?.length ? app.tools.map((t) => labelOf(TOOLS, t)).join(", ") : "n/a"}</Item>
          <Item label="Revenue public">{app.revenue_public ? "Yes" : "No, private"}</Item>
          <Item label="Applied">{new Date(app.created_at).toLocaleString("en-GB")}</Item>
          <Item label="Questionnaire">
            {app.questionnaire_completed_at
              ? `Completed ${new Date(app.questionnaire_completed_at).toLocaleString("en-GB")}`
              : `Not completed (step ${(story?.current_step ?? 0) + 1} of ${TOTAL_STEPS})`}
          </Item>
          <Item label="Consent to publish">{story?.consent_publish ? "Yes" : "No"}</Item>
          <Item label="Open to video">{story?.open_to_video ? "Yes" : "No"}</Item>
        </dl>
        <p className="break-all text-xs text-purple-900/60">Story link: {storyLink(app.story_token)}</p>

        <div className="flex flex-wrap items-center gap-2 border-t border-purple-900/10 pt-4">
          <span className="mr-2 text-sm font-semibold">Set status:</span>
          {STATUSES.filter((s) => s !== "new").map((s) => (
            <form key={s} action={setStatus}>
              <input type="hidden" name="id" value={app.id} />
              <input type="hidden" name="status" value={s} />
              <button
                disabled={app.status === s}
                className={`capitalize ${s === "rejected" ? "btn-secondary" : "btn-primary"} px-4 py-2`}
              >
                {s}
              </button>
            </form>
          ))}
          {app.status !== "new" && (
            <form action={setStatus}>
              <input type="hidden" name="id" value={app.id} />
              <input type="hidden" name="status" value="new" />
              <button className="px-3 py-2 text-sm text-purple-900/60 underline">Reset to new</button>
            </form>
          )}
          {typeof updated === "string" && <span className="text-sm text-purple-700">✓ Status set to {updated}</span>}
        </div>
      </header>

      <section id="revenue" className="scroll-mt-24 rounded-3xl bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-xl font-extrabold">Revenue</h2>
        <p className="mt-1 text-sm text-purple-900/70">
          Starts with the number from the application. Change it here if it was wrong or has moved on.
        </p>
        {revenue === "saved" && <p className="mt-4 rounded-xl bg-lime-100 px-4 py-3 text-sm">✓ Saved.</p>}
        {typeof revenue_error === "string" && (
          <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
            {revenue_error}
          </p>
        )}
        {/* The key remounts the form after a save, so the fields show the stored values. */}
        <form
          key={`${app.revenue_monthly_usd}-${app.revenue_public}`}
          action={saveRevenue}
          className="mt-5 flex flex-col gap-4"
        >
          <input type="hidden" name="id" value={app.id} />
          <label className="flex max-w-xs flex-col gap-1.5">
            <span className="text-sm font-semibold">Revenue per month (USD)</span>
            <input
              name="revenue"
              required
              inputMode="numeric"
              pattern="[0-9]+"
              title="Whole dollars only, e.g. 4000"
              defaultValue={app.revenue_monthly_usd ?? ""}
              className="field"
            />
          </label>
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              name="revenue_public"
              value="1"
              defaultChecked={app.revenue_public}
              className="mt-1 h-4 w-4 accent-purple-600"
            />
            <span>
              Show it on the published story
              <span className="block text-purple-900/60">Only tick this if the founder has agreed.</span>
            </span>
          </label>
          <div>
            <SubmitButton pendingText="Saving…">Save revenue</SubmitButton>
          </div>
        </form>
      </section>

      <section className="rounded-3xl bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-xl font-extrabold">Application: how the first customers came</h2>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{app.first_customers_story}</p>
      </section>

      {STORY_SECTIONS.map((section) => (
        <section key={section.id} className="rounded-3xl bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-xl font-extrabold">{section.title}</h2>
          <Answers questions={section.questions} answers={answers} />
        </section>
      ))}

      {earlier.length > 0 && (
        <section className="rounded-3xl bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-xl font-extrabold">Earlier questions</h2>
          <p className="mt-1 text-sm text-purple-900/60">Answered before the questionnaire changed.</p>
          <Answers questions={earlier} answers={answers} />
        </section>
      )}

      <InterviewGuideSection
        applicationId={app.id}
        guide={story?.interview_guide ?? null}
        generatedAt={story?.interview_guide_at ?? null}
        standardQuestions={INTERVIEW_QUESTIONS}
        answers={answers}
        chatPrompt={buildGuideChatPrompt(app, answers, followUps)}
        notice={typeof guide === "string" ? guide : undefined}
        error={typeof guide_error === "string" ? guide_error : undefined}
      />

      <section className="rounded-3xl bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-xl font-extrabold">{PROOF_STEP.title}</h2>
        <div className="mt-4 flex flex-wrap gap-3 text-sm">
          <ProofLink url={postScreenshotUrl} path={story?.post_screenshot_path} label="post screenshot" />
          <ProofLink url={screenshotUrl} path={story?.revenue_screenshot_path} label="revenue screenshot" />
        </div>
        <Answers questions={[POST_TEXT_QUESTION]} answers={answers} />
      </section>

      <section className="rounded-3xl bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-xl font-extrabold">Images</h2>
        <p className="mt-1 text-sm text-purple-900/70">
          Uploaded by the founder, public on the published story. Replace or remove them here.
        </p>
        <div className="mt-5 grid gap-6 sm:grid-cols-2">
          <StoryImageField
            applicationId={app.id}
            kind="founder"
            label="Founder photo"
            currentUrl={publicImageUrl(story?.founder_photo_path)}
          />
          <StoryImageField
            applicationId={app.id}
            kind="workspace"
            label="Workspace photo (in the article, after the first paragraph)"
            currentUrl={publicImageUrl(story?.workspace_photo_path)}
          />
          <StoryImageField
            applicationId={app.id}
            kind="product"
            label="Product image (hero, card, share image)"
            currentUrl={publicImageUrl(story?.product_image_path)}
          />
        </div>
      </section>

      <ExtraMaterialSection
        applicationId={app.id}
        text={story?.extra_material ?? ""}
        notice={typeof extra === "string" ? extra : undefined}
        error={typeof extra_error === "string" ? extra_error : undefined}
      />

      <ArticleSection
        applicationId={app.id}
        post={post}
        canPublish={Boolean(story?.consent_publish)}
        canSendFollowUps={Boolean(app.questionnaire_completed_at)}
        followUps={{
          answered: followUps,
          open: openFollowUps(story).map((f) => f.question),
          sentAt: story?.follow_ups_sent_at ?? null,
          answeredAt: story?.follow_ups_answered_at ?? null,
        }}
        storyUrl={storyLink(app.story_token)}
        chatPrompt={buildChatPrompt(app, answers, followUps, story?.extra_material)}
        notice={typeof article === "string" ? article : undefined}
        error={typeof article_error === "string" ? article_error : undefined}
      />
    </div>
  );
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wider text-purple-900/60">{label}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  );
}

/** 10-minute link to a file in the private proofs bucket, or null. */
async function signedProofUrl(path: string | null | undefined) {
  if (!path) return null;
  const { data, error } = await getAdminClient().storage.from(PROOF_BUCKET).createSignedUrl(path, 60 * 10);
  if (error) console.error("[admin] signed url failed:", error);
  return data?.signedUrl ?? null;
}

function ProofLink({ url, path, label }: { url: string | null; path: string | null | undefined; label: string }) {
  if (url) {
    return (
      <a href={url} target="_blank" rel="noreferrer" className="btn-primary">
        Open {label} (link valid 10 min)
      </a>
    );
  }
  if (path) return <span>The {label} is on file, but the link could not be created. Reload the page.</span>;
  return <span className="rounded-full bg-purple-900/5 px-4 py-2 text-purple-900/40">No {label}</span>;
}

function Answers({ questions, answers }: { questions: Question[]; answers: Record<string, string> }) {
  return (
    <div className="mt-4 flex flex-col gap-5">
      {questions.map((q) => {
        const text = formatAnswer(q, answers[q.id]);
        return (
          <div key={q.id}>
            <p className="text-xs font-semibold uppercase tracking-wider text-purple-900/60">
              {q.id}: {q.label}
            </p>
            <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">
              {text || <span className="text-purple-900/40">No answer</span>}
            </p>
          </div>
        );
      })}
    </div>
  );
}
