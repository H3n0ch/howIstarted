"use client";

import Link from "next/link";
import { useActionState, useEffect, useId, useState, type ReactNode } from "react";
import { subscribe, type FormState } from "../actions";
import { GoogleButton, googleEnabled } from "./GoogleButton";
import { markSubscribed } from "../lib/signup-memory";

type Props = {
  source?: string;
  dark?: boolean;
  /** Stacks the field and the button, for the narrow note on the pin board. */
  compact?: boolean;
  /** Shown above the form and replaced by the thank-you after signing up. */
  intro?: ReactNode;
};

/** The thank-you in place of the form. It has no box of its own: it sits on a note, a card or the footer. */
export function Thanks({ dark, compact, confirmByEmail }: { dark: boolean; compact: boolean; confirmByEmail: boolean }) {
  return (
    <div role="status" className={compact ? "flex flex-col items-center py-3 text-center" : "flex items-center gap-4"}>
      <span
        aria-hidden="true"
        className={`thanks-check grid shrink-0 place-items-center rounded-full ${compact ? "mb-3.5 h-14 w-14" : "h-12 w-12"} ${
          dark ? "bg-lime-500 text-purple-900" : "bg-purple-600 text-lime-500"
        }`}
      >
        <svg viewBox="0 0 24 24" className="h-1/2 w-1/2" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
          <path className="thanks-check-line" pathLength={1} d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </span>
      <div>
        <p className={`leading-tight font-extrabold ${compact ? "text-2xl" : "text-xl"}`}>Thank you!</p>
        <p className={`mt-1 text-sm leading-snug text-pretty ${dark ? "text-white/75" : "text-purple-900/75"}`}>
          {confirmByEmail
            ? "One last step: click the link in the email we just sent you."
            : compact
              ? "You're on the list for one founder story a week."
              : "You're on the list."}
        </p>
      </div>
    </div>
  );
}

export function NewsletterForm({ source = "site", dark = false, compact = false, intro }: Props) {
  // The pin board renders the form twice (wide and small screens), so the id can't come from the source.
  const id = useId();
  const [state, action, pending] = useActionState<FormState, FormData>(subscribe, {});
  // "Continue with Google": confirmed right away, so the thank-you needs no email step. Not on the narrow
  // pin board note, where it would crowd the board.
  const [google, setGoogle] = useState<FormState | "pending">({});
  const withGoogle = googleEnabled && !compact;
  const signedUp = Boolean(state.ok || (google !== "pending" && google.ok));
  // Then the signup modal never opens for this reader again.
  useEffect(() => {
    if (signedUp) markSubscribed();
  }, [signedUp]);

  if (state.ok) return <Thanks dark={dark} compact={compact} confirmByEmail={Boolean(state.confirmByEmail)} />;
  if (google !== "pending" && google.ok) return <Thanks dark={dark} compact={compact} confirmByEmail={false} />;
  const error = state.error ?? (google !== "pending" ? google.error : undefined);

  return (
    <form action={action} className="w-full">
      {intro}
      <div className={compact ? "flex flex-col gap-2" : "flex flex-col gap-3 sm:flex-row"}>
        <label htmlFor={id} className="sr-only">Email</label>
        <input
          id={id}
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@email.com"
          className={compact ? "field px-3 py-2 text-base" : "field sm:flex-1"}
        />
        <input type="hidden" name="source" value={source} />
        <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
        <button type="submit" disabled={pending} className={`${dark ? "btn bg-lime-500 text-purple-900 hover:bg-lime-300" : "btn-primary"} ${compact ? "py-2" : ""}`}>
          {pending ? "Sending…" : "Subscribe"}
        </button>
      </div>
      {withGoogle && <GoogleButton source={source} dark={dark} onResult={setGoogle} />}
      {google === "pending" && <p className={`mt-2 text-sm ${dark ? "text-white/75" : "text-purple-900/75"}`}>Signing you up…</p>}
      {error && <p className={`mt-2 text-sm ${dark ? "text-lime-300" : "text-red-700"}`}>{error}</p>}
      <p className={`mt-2 text-xs ${dark ? "text-white/60" : "text-purple-900/60"}`}>
        Free, once a week, unsubscribe anytime.{withGoogle && " Continuing with Google signs you up for the newsletter."} See our{" "}
        <Link href="/privacy" className="underline underline-offset-2">privacy policy</Link>.
      </p>
    </form>
  );
}
