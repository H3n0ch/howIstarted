"use client";

import Link from "next/link";
import { useActionState, useId } from "react";
import { subscribe, type FormState } from "../actions";

/** `compact` stacks the field and the button, for the narrow note on the pin board. */
export function NewsletterForm({ source = "site", dark = false, compact = false }: { source?: string; dark?: boolean; compact?: boolean }) {
  // The pin board renders the form twice (wide and small screens), so the id can't come from the source.
  const id = useId();
  const [state, action, pending] = useActionState<FormState, FormData>(subscribe, {});

  if (state.ok) {
    return (
      <p className={`rounded-xl px-4 py-3 font-medium ${dark ? "bg-lime-500 text-purple-900" : "bg-white text-purple-900"}`} role="status">
        Almost done. Check your inbox and confirm your email.
      </p>
    );
  }

  return (
    <form action={action} className="w-full">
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
      {state.error && <p className={`mt-2 text-sm ${dark ? "text-lime-300" : "text-red-700"}`}>{state.error}</p>}
      <p className={`mt-2 text-xs ${dark ? "text-white/60" : "text-purple-900/60"}`}>
        Free, once a week, unsubscribe anytime. See our{" "}
        <Link href="/privacy" className="underline underline-offset-2">privacy policy</Link>.
      </p>
    </form>
  );
}
