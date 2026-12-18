import "server-only";
import { Resend } from "resend";
import { site } from "./site";
import { CHANNELS, labelOf, PRODUCT_TYPES, timeToFirstLabel } from "./taxonomy";

const from = process.env.RESEND_FROM ?? "Pinned <hello@pinnedstory.com>";

/** False until Resend is set up: emails are then skipped, and no page may tell people to check their inbox. */
export function isEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY);
}

function escape(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function layout(body: string) {
  return `<div style="font-family:Arial,sans-serif;background:#F8FFED;padding:32px">
  <div style="max-width:520px;margin:0 auto;background:#fff;border-radius:16px;padding:32px;color:#2E0860">
    ${body}
    <p style="margin-top:32px;font-size:12px;color:#2E086099">Pinned · ${site.url.replace("https://", "")}</p>
  </div></div>`;
}

/** True when Resend accepted the email. */
async function send(to: string, subject: string, html: string, replyTo?: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.warn(`[email] RESEND_API_KEY missing, skipped "${subject}" to ${to}`);
    return false;
  }
  const { error } = await new Resend(key).emails.send({ from, to, subject, html, replyTo });
  if (error) console.error("[email] send failed:", error);
  return !error;
}

function nl2br(s: string) {
  return escape(s).replace(/\n/g, "<br>");
}

export function storyLink(token: string) {
  return `${site.url}/story/${token}`;
}

export function adminStoryLink(id: string) {
  return `${site.url}/admin/stories/${id}`;
}

/** Email 1 to the applicant + the existing admin notification. */
export async function sendApplicationEmails(
  app: {
    name: string;
    email: string;
    product_name: string;
    product_url: string;
    revenue_monthly_usd: number | null;
    first_customers_story: string;
    social_handle: string;
    product_type?: string;
    first_customer_channel?: string;
    started_month?: string | null;
    days_to_first_customer?: number | null;
    tools?: string[];
    revenue_public?: boolean;
  },
  story: { id: string; token: string } | null,
) {
  const first = escape(app.name.split(" ")[0]);
  if (story) {
    const link = storyLink(story.token);
    await send(
      app.email,
      "Your Pinned story: next step",
      layout(`<p>Hi ${first},</p>
        <p>thanks for sending us the basics!</p>
        <p>Next step: tell us the full story. Five short questions and a few clicks, about 12 minutes. We turn your answers into an article with a link to your product. You can come back to it anytime with this link:</p>
        <p><a href="${link}" style="color:#6A1BC2;font-weight:bold;word-break:break-all">${link}</a></p>
        <p>Notes are fine. Numbers, channels and real messages help most.</p>
        <p>The best stories get published, the strongest ones get invited to a video interview.</p>
        <p>Robert<br>Pinned</p>`),
    );
  }

  const admin = process.env.ADMIN_EMAIL;
  if (admin) {
    await send(
      admin,
      `New guest application: ${app.product_name}`,
      layout(`<h1 style="font-size:20px">New application</h1>
        <p><b>${escape(app.name)}</b> (${escape(app.email)})<br>
        ${escape(app.product_name)}: <a href="${escape(app.product_url)}">${escape(app.product_url)}</a><br>
        Revenue: ${app.revenue_monthly_usd != null ? `$${app.revenue_monthly_usd}/month` : "not given"}<br>
        Social: ${escape(app.social_handle) || "not given"}<br>
        Type: ${escape(labelOf(PRODUCT_TYPES, app.product_type) ?? "n/a")}<br>
        First customer via: ${escape(labelOf(CHANNELS, app.first_customer_channel) ?? "n/a")}<br>
        Started: ${escape(app.started_month?.slice(0, 7) ?? "n/a")} · Time to first payment: ${escape(timeToFirstLabel(app.days_to_first_customer) ?? "n/a")}<br>
        Built with: ${escape(app.tools?.join(", ") || "n/a")} · Revenue public: ${app.revenue_public ? "yes" : "no"}</p>
        <p style="white-space:pre-wrap">${escape(app.first_customers_story)}</p>
        ${story ? `<p><a href="${adminStoryLink(story.id)}">Open in admin</a> (questionnaire not filled yet)</p>` : ""}`),
      app.email,
    );
  }
}

/** Email 2 to the admin when a questionnaire is submitted. */
export async function sendStoryCompletedEmail(s: {
  id: string;
  name: string;
  email: string;
  product_name: string;
  product_url: string;
  revenue_monthly_usd: number | null;
  first_price: string;
  first_customers_story: string;
  first_customer_day: string;
  post_text: string;
  has_post_screenshot: boolean;
  open_to_video: boolean;
}) {
  const admin = process.env.ADMIN_EMAIL;
  if (!admin) {
    console.warn("[email] ADMIN_EMAIL missing, skipped story completed mail");
    return;
  }
  const link = adminStoryLink(s.id);
  await send(
    admin,
    `Story completed: ${s.product_name}`,
    layout(`<h1 style="font-size:20px">New story: ${escape(s.product_name)}</h1>
      <p><b>${escape(s.name)}</b> (${escape(s.email)})<br>
      ${escape(s.product_name)}: <a href="${escape(s.product_url)}">${escape(s.product_url)}</a><br>
      Revenue (application): ${s.revenue_monthly_usd != null ? `$${s.revenue_monthly_usd}/month` : "not given"}<br>
      First price: ${escape(s.first_price) || "not given"}<br>
      Open to video: ${s.open_to_video ? "yes" : "no"}</p>
      <p><b>Their story (application)</b><br>${nl2br(s.first_customers_story)}</p>
      <p><b>The day of the first customer</b><br>${nl2br(s.first_customer_day.slice(0, 1500)) || "not given"}</p>
      <p><b>The message or post that worked</b><br>${nl2br(s.post_text) || (s.has_post_screenshot ? "Screenshot uploaded, see admin" : "not given")}</p>
      <p><a href="${link}" style="display:inline-block;background:#6A1BC2;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:bold">Open in admin</a></p>`),
    s.email,
  );
}

/**
 * Adds a confirmed subscriber to Resend's contacts (and the newsletter segment when RESEND_SEGMENT_ID is set), so
 * broadcasts reach them. Broadcasts must contain {{{RESEND_UNSUBSCRIBE_URL}}}; Resend then handles unsubscribing.
 * Never throws: Supabase stays the source of truth, and a missed contact can be added again from there.
 */
export async function addNewsletterContact(email: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return;
  const segment = process.env.RESEND_SEGMENT_ID;
  try {
    const { error } = await new Resend(key).contacts.create({
      email,
      unsubscribed: false,
      ...(segment ? { segments: [{ id: segment }] } : {}),
    });
    // Already a contact (signed up twice) is fine.
    if (error && !/already exists/i.test(error.message)) console.error("[email] add contact failed:", error);
  } catch (e) {
    console.error("[email] add contact failed:", e);
  }
}

/** False when the email was not sent. */
export async function sendNewsletterConfirmEmail(email: string, token: string) {
  const link = `${site.url}/newsletter/confirm?token=${token}`;
  return send(
    email,
    "Confirm your subscription",
    layout(`<h1 style="font-size:22px">One click and you're in</h1>
      <p>Confirm your email to get one founder story a week: how they got their first customers, with real numbers.</p>
      <p><a href="${link}" style="display:inline-block;background:#6A1BC2;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:bold">Confirm subscription</a></p>
      <p style="font-size:13px;color:#2E086099">Didn't sign up? Just ignore this email.</p>`),
  );
}

/** Email to the founder: a few questions about their draft, answered on their story link. False when it wasn't sent. */
export async function sendFollowUpsEmail(s: { name: string; email: string; product_name: string; token: string; questions: string[] }) {
  const link = storyLink(s.token);
  const first = escape(s.name.split(" ")[0]);
  return send(
    s.email,
    `A few questions about your ${s.product_name} story`,
    layout(`<p>Hi ${first},</p>
      <p>we've read your story and started your article. Readers will want to copy what you did, so a few details are still missing:</p>
      <ol>${s.questions.map((q) => `<li style="margin-bottom:6px">${escape(q)}</li>`).join("")}</ol>
      <p>You can answer them here, in about 5 minutes. Bullet points are fine:</p>
      <p><a href="${link}" style="display:inline-block;background:#6A1BC2;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:bold">Answer the questions</a></p>
      <p>Skip any you'd rather not answer. The more specific, the better your article gets.</p>
      <p>Robert<br>Pinned</p>`),
  );
}

/** Email to the admin when a founder has answered the follow-up questions. */
export async function sendFollowUpsAnsweredEmail(s: {
  id: string;
  name: string;
  email: string;
  product_name: string;
  followUps: { question: string; answer: string }[];
}) {
  const admin = process.env.ADMIN_EMAIL;
  if (!admin) {
    console.warn("[email] ADMIN_EMAIL missing, skipped follow-ups answered mail");
    return;
  }
  await send(
    admin,
    `Follow-ups answered: ${s.product_name}`,
    layout(`<h1 style="font-size:20px">${escape(s.name)} answered the follow-ups</h1>
      ${s.followUps
        .map((f) => `<p><b>${escape(f.question)}</b><br>${nl2br(f.answer.slice(0, 1500)) || "<i>skipped</i>"}</p>`)
        .join("")}
      <p>Rewrite the article with these answers in the admin.</p>
      <p><a href="${adminStoryLink(s.id)}#article" style="display:inline-block;background:#6A1BC2;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:bold">Open in admin</a></p>`),
    s.email,
  );
}
