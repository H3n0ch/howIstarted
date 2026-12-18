import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireAdmin } from "../../../lib/admin";
import { storyLink } from "../../../lib/email";
import { getAdminClient } from "../../../lib/supabase";
import { answeredFollowUps, getStoryById, openFollowUps, PROOF_BUCKET, publicImageUrl, revenueRange, shownSectionImages, STATUSES, type Status } from "../../../lib/story";
import { hasSection, IMAGE_SECTIONS } from "../../../lib/section-images";
import { SectionImagesField } from "./SectionImagesField";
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
import { nextStep, type StepId } from "../../../lib/next-step";
import { AdminCard } from "./AdminCard";
import { Notice } from "./Notice";
import { PublishSection } from "./PublishSection";
import { QuestionsSection } from "./QuestionsSection";
import { saveRevenue, setStatus } from "../../actions";
import { CHANNELS, labelOf, PRODUCT_TYPES, timeToFirstLabel, TOOLS } from "../../../lib/taxonomy";
import { StatusBadge } from "../StatusBadge";
import { getPostForApplication, parseBody } from "../../../lib/posts";
import { ArticleSection } from "./ArticleSection";
import { buildChatPrompt, buildGuideChatPrompt } from "../../../lib/ai";
import { InterviewGuideSection } from "./InterviewGuideSection";
import { ExtraMaterialSection } from "./ExtraMaterialSection";

export default function AdminStoryPage({ params, searchParams }: PageProps<"/admin/stories/[id]">) {
  return (
    <Suspense fallback={<p className="text-purple-900/75">Loading…</p>}>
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
  const { updated, article, article_error, at, guide, guide_error, extra, extra_error, revenue, revenue_error } = await searchParams;
  const found = await getStoryById(id);
  if (!found) notFound();
  const { app, story } = found;
  const answers = story?.answers ?? {};
  const followUps = answeredFollowUps(story);
  const post = await getPostForApplication(app.id);
  const sectionImages = shownSectionImages(story?.section_images);
  const articleBlocks = parseBody(post?.body ?? "");

  const [screenshotUrl, postScreenshotUrl] = await Promise.all([
    signedProofUrl(story?.revenue_screenshot_path),
    signedProofUrl(story?.post_screenshot_path),
  ]);
  const earlier = RETIRED_QUESTIONS.filter((q) => answers[q.id]?.trim());

  const openQuestions = openFollowUps(story).map((f) => f.question);
  const next = nextStep({
    status: app.status,
    questionnaireDone: Boolean(app.questionnaire_completed_at),
    hasExtraMaterial: Boolean(story?.extra_material?.trim()),
    post,
    waitingForReply: openQuestions.length > 0,
    repliedAt: story?.follow_ups_answered_at ?? null,
  });

  // Messages of the article actions go to the card that was clicked in.
  const text = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
  const messageFor = (card: StepId) =>
    (text(at) ?? "article") === card ? { notice: text(article), error: text(article_error) } : {};
  const extraMessage = { notice: text(extra), error: text(extra_error) };
  const guideMessage = { notice: text(guide), error: text(guide_error) };

  /** The current step is open, and the card that has a message. */
  const card = (id: StepId, done: boolean) => {
    const message = messageFor(id);
    const now = next.step === id;
    return {
      id,
      state: now ? ("now" as const) : done ? ("done" as const) : ("idle" as const),
      open: now || Boolean(message.notice || message.error) || (id === "questions" && Boolean(extraMessage.notice || extraMessage.error)),
    };
  };
  const suggested = (post?.follow_ups ?? []).filter((q) => !followUps.some((f) => f.question === q));
  const photos = [story?.founder_photo_path, story?.workspace_photo_path, story?.product_image_path].filter(Boolean).length;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5">
      <div className="text-base text-purple-600">
        <Link href="/admin/stories" className="hover:underline">← All stories</Link>
      </div>

      <header>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-extrabold">{app.name}</h1>
          <StatusBadge status={app.status} />
        </div>
        <a href={app.product_url} target="_blank" rel="noreferrer" className="mt-1 inline-block text-purple-600 underline">
          {app.product_name}
        </a>
      </header>

      <section
        aria-label="What to do next"
        className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 p-5 sm:p-6 ${
          next.kind === "todo" ? "border-purple-600 bg-lime-300" : "border-purple-900/20 bg-mist"
        }`}
      >
        <div>
          {typeof updated === "string" && <p className="text-base" role="status">✓ Status set to {updated}</p>}
          <p className="text-xl font-extrabold">{next.title}</p>
          {next.hint && <p className="mt-1 text-base text-purple-900/80">{next.hint}</p>}
        </div>
        {next.step && <a href={`#${next.step}`} className="btn-primary px-5 py-2.5">{next.action}</a>}
        {post?.status === "published" && (
          <Link href={`/stories/${post.slug}`} target="_blank" className="btn-primary px-5 py-2.5">View live →</Link>
        )}
      </section>

      <AdminCard
        {...card("answers", app.status !== "new" || Boolean(post))}
        number={1}
        title="Read the answers"
        note={app.questionnaire_completed_at ? "All answered" : `Founder is at step ${(story?.current_step ?? 0) + 1} of ${TOTAL_STEPS}`}
      >
        <div className="flex flex-col gap-8">
          <AnswerGroup title="Application: their story">
            <p className="mt-3 max-w-prose whitespace-pre-wrap text-base leading-relaxed">{app.first_customers_story}</p>
          </AnswerGroup>
          {STORY_SECTIONS.map((section) => (
            <AnswerGroup key={section.id} title={section.title}>
              <Answers questions={section.questions} answers={answers} />
            </AnswerGroup>
          ))}
          {earlier.length > 0 && (
            <AnswerGroup title="Earlier questions">
              <p className="mt-1 text-base text-purple-900/75">Answered before the questionnaire changed.</p>
              <Answers questions={earlier} answers={answers} />
            </AnswerGroup>
          )}
          <AnswerGroup title={PROOF_STEP.title}>
            <div className="mt-4 flex flex-wrap gap-3 text-base">
              <ProofLink url={postScreenshotUrl} path={story?.post_screenshot_path} label="post screenshot" />
              <ProofLink url={screenshotUrl} path={story?.revenue_screenshot_path} label="revenue screenshot" />
            </div>
            <Answers questions={[POST_TEXT_QUESTION]} answers={answers} />
          </AnswerGroup>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3 border-t-2 border-purple-900/10 pt-6">
          <h3 className="mr-2 font-bold">Is this a good story?</h3>
          {STATUSES.filter((s) => s !== "new").map((s) => (
            <form key={s} action={setStatus}>
              <input type="hidden" name="id" value={app.id} />
              <input type="hidden" name="status" value={s} />
              <button
                disabled={app.status === s}
                className={`${s === "rejected" ? "btn-secondary" : "btn-primary"} px-4 py-2`}
              >
                {DECISIONS[s]}
                {app.status === s && " ✓"}
              </button>
            </form>
          ))}
        </div>
      </AdminCard>

      <AdminCard {...card("article", Boolean(post))} number={2} title="Write the article" note={post ? "Draft written" : "Not started"}>
        <ArticleSection
          applicationId={app.id}
          post={post}
          images={sectionImages}
          founder={app.name}
          productName={app.product_name}
          founderPhoto={publicImageUrl(story?.founder_photo_path)}
          workspacePhoto={publicImageUrl(story?.workspace_photo_path)}
          productImage={publicImageUrl(story?.product_image_path)}
          chatPrompt={buildChatPrompt(app, answers, followUps, story?.extra_material)}
          {...messageFor("article")}
        />
      </AdminCard>

      <AdminCard
        {...card("questions", followUps.length > 0 && openQuestions.length === 0)}
        number={3}
        title="Ask questions, if something is missing"
        note={
          openQuestions.length > 0
            ? "Waiting for the founder"
            : followUps.length > 0
              ? `${followUps.length} answered`
              : suggested.length > 0
                ? `Optional, ${suggested.length} suggested`
                : "Optional"
        }
      >
        <QuestionsSection
          applicationId={app.id}
          suggested={post?.follow_ups ?? []}
          followUps={{
            answered: followUps,
            open: openQuestions,
            sentAt: story?.follow_ups_sent_at ?? null,
            answeredAt: story?.follow_ups_answered_at ?? null,
          }}
          canSend={Boolean(app.questionnaire_completed_at)}
          storyUrl={storyLink(app.story_token)}
          {...messageFor("questions")}
        />
        <ExtraMaterialSection applicationId={app.id} text={story?.extra_material ?? ""} {...extraMessage} />
      </AdminCard>

      <AdminCard
        {...card("publish", post?.status === "published")}
        number={4}
        title="Publish"
        note={post?.status === "published" ? "Live" : "Not public yet"}
      >
        <PublishSection
          applicationId={app.id}
          post={post}
          founder={app.name}
          productName={app.product_name}
          hasConsent={Boolean(story?.consent_publish)}
          {...messageFor("publish")}
        />
      </AdminCard>

      <p className="mt-6 text-base font-semibold text-purple-900/75">More, only when you need it</p>

      <AdminCard id="images" title="Images" note={`${photos} of 3 photos, ${sectionImages.length} in the story`}>
        <p className="text-base text-purple-900/75">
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
            label="Product image (in the article, card, share image)"
            currentUrl={publicImageUrl(story?.product_image_path)}
          />
        </div>
        <h3 className="mt-8 border-t border-purple-900/10 pt-6 font-bold">Pictures in the story</h3>
        <p className="mt-1 text-base text-purple-900/75">
          Each one appears in its section of the article. Check for names, emails and private numbers before publishing.
        </p>
        <SectionImagesField
          applicationId={app.id}
          initialImages={sectionImages}
          missingSections={post ? IMAGE_SECTIONS.map((s) => s.key).filter((key) => !hasSection(articleBlocks, key)) : []}
        />
      </AdminCard>

      <AdminCard
        id="interview-guide"
        title="Interview guide"
        note={story?.interview_guide?.length ? "Written for this founder" : "Standard questions"}
        open={Boolean(guideMessage.notice || guideMessage.error)}
      >
        <InterviewGuideSection
          applicationId={app.id}
          guide={story?.interview_guide ?? null}
          generatedAt={story?.interview_guide_at ?? null}
          standardQuestions={INTERVIEW_QUESTIONS}
          answers={answers}
          chatPrompt={buildGuideChatPrompt(app, answers, followUps)}
          {...guideMessage}
        />
      </AdminCard>

      <AdminCard
        id="revenue"
        title="Revenue"
        note={`${revenueRange(app.revenue_monthly_usd)}, ${app.revenue_public ? "public" : "private"}`}
        open={Boolean(revenue || revenue_error)}
      >
        <Notice text={revenue === "saved" ? "✓ Saved." : undefined} error={text(revenue_error)} />
        <p className="text-base text-purple-900/75">
          Starts with the number from the application. Change it here if it was wrong or has moved on.
        </p>
        {/* The key remounts the form after a save, so the fields show the stored values. */}
        <form
          key={`${app.revenue_monthly_usd}-${app.revenue_public}`}
          action={saveRevenue}
          className="mt-5 flex flex-col gap-4"
        >
          <input type="hidden" name="id" value={app.id} />
          <label className="flex max-w-xs flex-col gap-1.5">
            <span className="text-base font-semibold">Revenue per month (USD)</span>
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
          <label className="flex items-start gap-3 text-base">
            <input
              type="checkbox"
              name="revenue_public"
              value="1"
              defaultChecked={app.revenue_public}
              className="mt-1 h-4 w-4 accent-purple-600"
            />
            <span>
              Show it on the published story
              <span className="block text-purple-900/75">Only tick this if the founder has agreed.</span>
            </span>
          </label>
          <div>
            <SubmitButton pendingText="Saving…">Save revenue</SubmitButton>
          </div>
        </form>
      </AdminCard>

      <AdminCard id="details" title="Details" note="Contact, facts, story link">
        <dl className="grid gap-x-8 gap-y-2 text-base sm:grid-cols-2">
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
          <Item label="Time to first payment">{timeToFirstLabel(app.days_to_first_customer) ?? "n/a"}</Item>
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
        <p className="mt-5 break-all text-sm text-purple-900/75">Story link: {storyLink(app.story_token)}</p>
        {app.status !== "new" && (
          <form action={setStatus} className="mt-3">
            <input type="hidden" name="id" value={app.id} />
            <input type="hidden" name="status" value="new" />
            <button className="text-base text-purple-900/75 underline">Reset status to new</button>
          </form>
        )}
      </AdminCard>
    </div>
  );
}

const DECISIONS: Record<Exclude<Status, "new">, string> = {
  story: "Yes, as a story",
  video: "Yes, with video",
  rejected: "No, reject",
};

function AnswerGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-purple-900/10 pt-6 first:border-0 first:pt-0">
      <h3 className="text-xl font-extrabold">{title}</h3>
      {children}
    </section>
  );
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm font-semibold text-purple-900/75">{label}</dt>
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
  return <span className="rounded-full bg-purple-900/5 px-4 py-2 text-purple-900/75">No {label}</span>;
}

function Answers({ questions, answers }: { questions: Question[]; answers: Record<string, string> }) {
  return (
    <div className="mt-4 flex flex-col gap-7">
      {questions.map((q) => {
        const text = formatAnswer(q, answers[q.id]);
        return (
          <div key={q.id}>
            <p className="max-w-prose font-semibold">{q.label}</p>
            <p className="mt-1.5 max-w-prose whitespace-pre-wrap text-base leading-relaxed">
              {text && q.kind === "link" ? (
                <a href={text} target="_blank" rel="noopener noreferrer" className="break-all text-purple-600 underline">
                  {text}
                </a>
              ) : (
                text || <span className="text-purple-900/75">No answer</span>
              )}
            </p>
          </div>
        );
      })}
    </div>
  );
}
