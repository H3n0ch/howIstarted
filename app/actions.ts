"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomUUID } from "node:crypto";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { getAdminClient, isSupabaseConfigured } from "./lib/supabase";
import { addNewsletterContact, isEmailConfigured, sendApplicationEmails, sendNewsletterConfirmEmail } from "./lib/email";
import { CHANNELS, PRODUCT_TYPES, TIME_TO_FIRST_PAYMENT, TOOLS, values } from "./lib/taxonomy";

export type FormState = {
  ok?: boolean;
  error?: string;
  fields?: Record<string, string>;
  /** Newsletter only: a confirmation email is on its way, so the thank-you asks to click its link. */
  confirmByEmail?: boolean;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function text(form: FormData, key: string, max = 500) {
  return String(form.get(key) ?? "").trim().slice(0, max);
}

function normalizeUrl(raw: string) {
  if (!raw) return "";
  const withProto = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    return new URL(withProto).toString();
  } catch {
    return "";
  }
}

const RATE_LIMIT = { max: 5, windowMs: 60 * 60 * 1000 };

async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

async function clientIpHash() {
  return createHash("sha256").update(`howistarted:${await clientIp()}`).digest("hex");
}

/**
 * What each signup path shows next to its button, stored with the subscriber as proof of consent.
 * Keep these in step with ApplyForm, NewsletterForm, SignupModal and the terms.
 */
const CONSENT = {
  form: "Newsletter form: Free, once a week, unsubscribe anytime. Confirmed by clicking the link in the confirmation email.",
  google: "Continue with Google: Continuing with Google signs you up for the newsletter. Free, once a week, unsubscribe anytime.",
  apply: "Apply form: By sending your story you accept our terms and get our weekly founder story by email. Unsubscribe anytime.",
};

function pick(form: FormData, key: string, allowed: readonly string[]) {
  const v = text(form, key, 50);
  return allowed.includes(v) ? v : "";
}

/**
 * "2025-03" from <input type="month"> -> "2025-03-01", or null if empty/implausible.
 * Some desktop browsers show a plain text field instead, so "03/2025" works too.
 */
function startedMonth(input: string) {
  const raw = input.replace(/^(\d{1,2})[/.-](\d{4})$/, (_, m: string, y: string) => `${y}-${m.padStart(2, "0")}`);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(raw)) return null;
  const year = Number(raw.slice(0, 4));
  if (year < 1990 || year > new Date().getFullYear()) return null;
  return `${raw}-01`;
}

/** Without Supabase the forms still work locally, so the flow can be tested. */
function dbMissing() {
  if (process.env.NODE_ENV === "production") return true;
  console.warn("[db] Supabase not configured, form data is only logged");
  return false;
}

/**
 * Applicants get the newsletter, as section 1 of the terms and the line under the apply button say. There is no
 * confirmation email, so confirmed_at stays empty. An address that is already confirmed is left as it is.
 */
async function subscribeApplicant(email: string) {
  const db = getAdminClient();
  const proof = { consent_text: CONSENT.apply, signup_ip: await clientIp() };
  const { error: insertError } = await db
    .from("subscribers")
    .upsert({ email, source: "apply", confirmed: true, ...proof }, { onConflict: "email", ignoreDuplicates: true });
  // On the list already, but the confirmation link was never clicked.
  const { error: updateError } = await db
    .from("subscribers")
    .update({ confirmed: true, confirm_token: null, source: "apply", ...proof })
    .eq("email", email)
    .eq("confirmed", false);
  const error = insertError ?? updateError;
  if (error) console.error("[apply] newsletter signup failed (non-fatal):", error);
  else await addNewsletterContact(email);
}

export async function submitApplication(_prev: FormState, form: FormData): Promise<FormState> {
  const fields = Object.fromEntries(
    ["name", "email", "product_name", "product_url", "revenue", "story", "social", "product_type", "first_customer_channel", "started", "time_to_first"].map((k) => [k, text(form, k, 3000)]),
  );

  fields.tools = form.getAll("tools").map(String).join(",");
  fields.revenue_public = form.get("revenue_public") ? "1" : "";

  if (text(form, "website")) redirect("/share-your-story/thanks"); // honeypot

  const name = text(form, "name", 120);
  const email = text(form, "email", 200).toLowerCase();
  const product_name = text(form, "product_name", 120);
  const product_url = normalizeUrl(text(form, "product_url", 300));
  const revenueRaw = text(form, "revenue", 20).replace(/[^\d]/g, "");
  const first_customers_story = text(form, "story", 3000);
  const social_handle = text(form, "social", 200);
  const product_type = pick(form, "product_type", values(PRODUCT_TYPES));
  const first_customer_channel = pick(form, "first_customer_channel", values(CHANNELS));
  const timeToFirst = pick(form, "time_to_first", values(TIME_TO_FIRST_PAYMENT));
  const started_month = startedMonth(text(form, "started", 7));
  const allowedTools: readonly string[] = values(TOOLS);
  const tools = [...new Set(form.getAll("tools").map(String))].filter((t) => allowedTools.includes(t));

  if (!name || !product_name || !first_customers_story) {
    return { error: "Please fill in your name, product and how the first customers came.", fields };
  }
  if (!product_type) return { error: "Please pick what kind of product you built.", fields };
  if (!first_customer_channel) return { error: "Please pick where your first paying customer came from.", fields };
  if (!revenueRaw) return { error: "Please add your revenue per month (0 is fine).", fields };
  if (!started_month) return { error: "Please add the month you started, for example 2025-03.", fields };
  if (!timeToFirst) return { error: "Please pick how long it took to get the first payment.", fields };
  if (!EMAIL_RE.test(email)) return { error: "Please check your email address.", fields };
  if (!product_url) return { error: "Please add a valid link to your product.", fields };
  if (!form.get("consent")) return { error: "Please agree to the privacy policy.", fields };

  const ip_hash = await clientIpHash();
  const application = {
    name,
    email,
    product_name,
    product_url,
    revenue_monthly_usd: Number(revenueRaw),
    first_customers_story,
    social_handle,
    product_type,
    first_customer_channel,
    started_month,
    days_to_first_customer: Number(timeToFirst),
    tools,
    revenue_public: Boolean(form.get("revenue_public")),
  };

  let story: { id: string; token: string } | null = null;

  if (isSupabaseConfigured()) {
    const db = getAdminClient();

    const since = new Date(Date.now() - RATE_LIMIT.windowMs).toISOString();
    const { count, error: countError } = await db
      .from("applications")
      .select("id", { count: "exact", head: true })
      .eq("ip_hash", ip_hash)
      .gte("created_at", since);
    if (countError) console.error("[apply] rate limit check failed (ignored):", countError);
    if ((count ?? 0) >= RATE_LIMIT.max) {
      return { error: "Too many stories sent from your network. Please try again in an hour.", fields };
    }

    const { data, error } = await db
      .from("applications")
      .insert({ ...application, ip_hash })
      .select("id, story_token")
      .single();
    if (error || !data) {
      console.error("[apply] insert failed:", error);
      return { error: "Something went wrong. Please try again in a minute.", fields };
    }
    story = { id: data.id, token: data.story_token };
    await subscribeApplicant(email);
  } else if (dbMissing()) {
    return { error: "We can't take stories yet. Please try again later.", fields };
  } else {
    console.info("[apply]", application);
  }

  try {
    await sendApplicationEmails(application, story);
  } catch (e) {
    console.error("[apply] email failed (non-fatal):", e);
  }

  // Without a DB (local dev only) show the questionnaire preview so the flow is visible.
  redirect(story ? `/story/${story.token}` : "/story/preview");
}

export async function subscribe(_prev: FormState, form: FormData): Promise<FormState> {
  if (text(form, "website")) return { ok: true }; // honeypot

  const email = text(form, "email", 200).toLowerCase();
  const source = text(form, "source", 50) || "site";
  if (!EMAIL_RE.test(email)) return { error: "Please enter a valid email." };

  const token = randomUUID();

  if (isSupabaseConfigured()) {
    const db = getAdminClient();
    const { data: existing } = await db
      .from("subscribers")
      .select("confirmed")
      .eq("email", email)
      .maybeSingle();

    // The same answer as for a new address, so nobody can look up who is subscribed.
    if (existing?.confirmed) return { ok: true, confirmByEmail: isEmailConfigured() };

    const { error } = await db
      .from("subscribers")
      .upsert(
        { email, source, confirm_token: token, confirmed: false, consent_text: CONSENT.form, signup_ip: await clientIp() },
        { onConflict: "email" },
      );
    if (error) {
      console.error("[subscribe] upsert failed:", error);
      return { error: "Something went wrong. Please try again." };
    }
  } else if (dbMissing()) {
    return { error: "The newsletter is not open yet. Please try again later." };
  } else {
    console.info("[subscribe]", { email, source, token });
  }

  if (!isEmailConfigured()) return { ok: true, confirmByEmail: false };
  // Without this email nobody can confirm, so never claim it was sent when it wasn't.
  let sent = false;
  try {
    sent = await sendNewsletterConfirmEmail(email, token);
  } catch (e) {
    console.error("[subscribe] email failed:", e);
  }
  if (!sent) return { error: "We couldn't send the confirmation email. Please try again in a minute." };
  return { ok: true, confirmByEmail: true };
}

const GOOGLE_KEYS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

/**
 * "Continue with Google" in the newsletter box and the signup modal. Google's button hands the browser a signed
 * ID token; it is checked here (signature, our client id, issuer, expiry, verified email) before anything is stored.
 * No account and no session: only the email goes into subscribers. Google already confirmed the address and the
 * click is the consent, so it is stored as confirmed and no confirmation email is sent.
 */
export async function subscribeWithGoogle(credential: string, source: string): Promise<FormState> {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  if (!clientId) return { error: "Google sign-in is not set up yet. Please use your email." };

  let email: string;
  try {
    const { payload } = await jwtVerify(String(credential).slice(0, 4000), GOOGLE_KEYS, {
      audience: clientId,
      issuer: ["https://accounts.google.com", "accounts.google.com"],
    });
    email = String(payload.email ?? "").toLowerCase();
    if (payload.email_verified !== true || !EMAIL_RE.test(email)) throw new Error("email not verified");
  } catch (e) {
    console.error("[subscribe:google] token rejected:", e);
    return { error: "Google sign-in did not work. Please try again or use your email." };
  }
  const tag = `google:${String(source).replace(/[^a-z0-9:-]/gi, "").slice(0, 40) || "site"}`;

  if (isSupabaseConfigured()) {
    const db = getAdminClient();
    const { data: existing } = await db.from("subscribers").select("confirmed").eq("email", email).maybeSingle();
    if (existing?.confirmed) return { ok: true };
    const { error } = await db
      .from("subscribers")
      .upsert(
        {
          email,
          source: tag,
          confirm_token: null,
          confirmed: true,
          confirmed_at: new Date().toISOString(),
          consent_text: CONSENT.google,
          signup_ip: await clientIp(),
        },
        { onConflict: "email" },
      );
    if (error) {
      console.error("[subscribe:google] upsert failed:", error);
      return { error: "Something went wrong. Please try again." };
    }
    await addNewsletterContact(email);
  } else if (dbMissing()) {
    return { error: "The newsletter is not open yet. Please try again later." };
  } else {
    console.info("[subscribe:google]", { email, source: tag });
  }
  return { ok: true };
}
