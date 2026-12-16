"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { submitApplication, type FormState } from "../actions";
import { CHANNELS, PRODUCT_TYPES, TIME_TO_FIRST_PAYMENT, TOOLS } from "../lib/taxonomy";
import { StoryMeter } from "./StoryMeter";

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold">{label}</span>
      {children}
      {hint && <span className="text-xs text-purple-900/60">{hint}</span>}
    </label>
  );
}

export function ApplyForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(submitApplication, {});
  const f = state.fields ?? {};
  const [story, setStory] = useState(f.story ?? "");
  const pickedTools = new Set((f.tools ?? "").split(",").filter(Boolean));

  return (
    <form action={action} className="flex flex-col gap-5 card-luxe rounded-3xl p-6 sm:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Your name">
          <input name="name" required autoComplete="name" defaultValue={f.name} className="field" />
        </Field>
        <Field label="Email">
          <input name="email" type="email" required autoComplete="email" defaultValue={f.email} className="field" />
        </Field>
        <Field label="Product">
          <input name="product_name" required placeholder="e.g. InvoiceBot" defaultValue={f.product_name} className="field" />
        </Field>
        <Field label="Link">
          <input name="product_url" required placeholder="yourproduct.com" defaultValue={f.product_url} className="field" />
        </Field>
        <Field label="Revenue per month (USD)" hint="A rough number is fine, 0 too. It stays private until we talk.">
          <input name="revenue" required inputMode="numeric" placeholder="3000" defaultValue={f.revenue} className="field" />
        </Field>
        <Field label="X or LinkedIn">
          <input name="social" placeholder="@yourhandle" defaultValue={f.social} className="field" />
        </Field>
        <Field label="What did you build?">
          <select name="product_type" required defaultValue={f.product_type ?? ""} className="field">
            <option value="" disabled>Pick one</option>
            {PRODUCT_TYPES.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </Field>
        <Field label="When did you start?">
          <input name="started" type="month" required placeholder="2025-03" defaultValue={f.started} className="field" />
        </Field>
        <Field label="Time to first payment">
          <select name="time_to_first" required defaultValue={f.time_to_first ?? ""} className="field">
            <option value="" disabled>Pick one</option>
            {TIME_TO_FIRST_PAYMENT.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </Field>
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-semibold">What did you build it with? (optional)</legend>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {TOOLS.map((o) => (
            <label key={o.value} className="cursor-pointer">
              <input
                type="checkbox"
                name="tools"
                value={o.value}
                defaultChecked={pickedTools.has(o.value)}
                className="peer sr-only"
              />
              <span className="inline-block rounded-full border-2 border-purple-900/15 bg-white px-3 py-1 text-sm transition-colors peer-checked:border-purple-600 peer-checked:bg-purple-600 peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-purple-600">
                {o.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-semibold">Where did your first paying customer come from?</legend>
        <select
          name="first_customer_channel"
          required
          aria-label="Channel"
          defaultValue={f.first_customer_channel ?? ""}
          className="field mt-1.5 sm:max-w-xs"
        >
          <option value="" disabled>Pick one</option>
          {CHANNELS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </fieldset>
      <div className="flex flex-col gap-2">
        <label htmlFor="story" className="text-sm font-semibold">
          Your story in 3 to 5 sentences
        </label>
        <p id="story-help" className="text-sm text-purple-900/80">
          Why you built it, how you got your first customer, and what has worked since.
        </p>
        <textarea
          id="story"
          name="story"
          required
          rows={5}
          maxLength={3000}
          aria-describedby="story-help"
          placeholder="e.g. I chased late invoices every week, so I built a tool for it. My first customer came from a Reddit reply and paid $19. Replying there daily got me to 40 customers."
          defaultValue={f.story}
          onChange={(e) => setStory(e.target.value)}
          className="field resize-y"
        />
        <StoryMeter text={story} goal={50} />
      </div>

      <label className="flex items-start gap-3 text-sm text-purple-900/80">
        <input type="checkbox" name="revenue_public" defaultChecked={Boolean(f.revenue_public)} className="mt-1 h-4 w-4 accent-purple-600" />
        <span>
          It&apos;s OK to show my revenue publicly in the episode and article.
          <span className="mt-1 block text-purple-900/60">
            Real numbers are what make a story believable. They show others what&apos;s actually possible, and a story people trust
            sends more of them to your product. If you&apos;d rather keep it private, we only use it in anonymous totals.
          </span>
        </span>
      </label>

      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />

      <label className="flex items-start gap-3 text-sm text-purple-900/80">
        <input type="checkbox" name="consent" required className="mt-1 h-4 w-4 accent-purple-600" />
        <span>
          I agree that my answers are stored to prepare a possible episode. See the{" "}
          <Link href="/privacy" className="text-purple-600 underline">privacy policy</Link>.
        </span>
      </label>

      {state.error && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {state.error}
        </p>
      )}

      <button type="submit" disabled={pending} className="btn-primary self-start px-8 py-3.5 text-base">
        {pending ? "Sending…" : "Send my story"}
      </button>
      <p className="-mt-2 text-xs text-purple-900/60">
        By sending your story you accept our <Link href="/terms" className="underline underline-offset-2">terms</Link> and get our
        weekly founder story by email. Unsubscribe anytime.
      </p>
    </form>
  );
}
