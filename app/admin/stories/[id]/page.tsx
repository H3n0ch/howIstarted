import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireAdmin } from "../../../lib/admin";
import { storyLink } from "../../../lib/email";
import { getAdminClient } from "../../../lib/supabase";
import { getStoryById, PROOF_BUCKET, revenueRange, STATUSES } from "../../../lib/story";
import { INTERVIEW_QUESTIONS, PROOF_STEP, STORY_SECTIONS } from "../../../story/questions";
import { setStatus } from "../../actions";
import { CHANNELS, labelOf, PRODUCT_TYPES, TIME_TO_FIRST_PAYMENT, TOOLS } from "../../../lib/taxonomy";
import { StatusBadge } from "../StatusBadge";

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
  const { updated } = await searchParams;
  const found = await getStoryById(id);
  if (!found) notFound();
  const { app, story } = found;
  const answers = story?.answers ?? {};

  let screenshotUrl: string | null = null;
  if (story?.revenue_screenshot_path) {
    const { data, error } = await getAdminClient()
      .storage.from(PROOF_BUCKET)
      .createSignedUrl(story.revenue_screenshot_path, 60 * 10);
    if (error) console.error("[admin] signed url failed:", error);
    screenshotUrl = data?.signedUrl ?? null;
  }

  return (
    <div className="flex flex-col gap-8">
      <Link href="/admin/stories" className="text-sm text-purple-600 hover:underline">← All stories</Link>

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
          <Item label="Revenue (application)">
            {app.revenue_monthly_usd != null ? `$${app.revenue_monthly_usd}/month` : "n/a"} ({revenueRange(app.revenue_monthly_usd)})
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
              : `Not completed (step ${(story?.current_step ?? 0) + 1})`}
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

      <section className="rounded-3xl bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-xl font-extrabold">Application: how the first customers came</h2>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{app.first_customers_story}</p>
      </section>

      {STORY_SECTIONS.map((section) => (
        <section key={section.id} className="rounded-3xl bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-xl font-extrabold">{section.title}</h2>
          <div className="mt-4 flex flex-col gap-5">
            {section.questions.map((q) => (
              <div key={q.id}>
                <p className="text-xs font-semibold uppercase tracking-wider text-purple-900/60">
                  {q.id}: {q.label}
                </p>
                <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">
                  {answers[q.id]?.trim() ? answers[q.id] : <span className="text-purple-900/40">No answer</span>}
                </p>
              </div>
            ))}
          </div>
        </section>
      ))}

      <section className="rounded-3xl bg-lime-100 p-6 shadow-sm sm:p-8">
        <h2 className="text-xl font-extrabold">Interview guide</h2>
        <p className="mt-1 text-sm text-purple-900/60">Ask these live in the video. Older applications may already have written answers.</p>
        <ol className="mt-4 flex list-decimal flex-col gap-3 pl-5 text-sm">
          {INTERVIEW_QUESTIONS.map((q) => (
            <li key={q.id}>
              <span className="font-semibold">{q.label}</span>
              {answers[q.id]?.trim() && (
                <p className="mt-1 whitespace-pre-wrap leading-relaxed text-purple-900/70">Written answer: {answers[q.id]}</p>
              )}
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-3xl bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-xl font-extrabold">{PROOF_STEP.title}</h2>
        <p className="mt-3 text-sm">
          {screenshotUrl ? (
            <a href={screenshotUrl} target="_blank" rel="noreferrer" className="btn-primary">
              Open revenue screenshot (link valid 10 min)
            </a>
          ) : story?.revenue_screenshot_path ? (
            "Screenshot on file, but the link could not be created. Reload the page."
          ) : (
            <span className="text-purple-900/40">No screenshot uploaded</span>
          )}
        </p>
      </section>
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
