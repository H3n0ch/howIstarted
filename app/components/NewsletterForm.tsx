"use client";

import Link from "next/link";
import { useActionState } from "react";
import { subscribe, type FormState } from "../actions";

export function NewsletterForm({ source = "site", dark = false }: { source?: string; dark?: boolean }) {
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
      <div className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor={`nl-${source}`} className="sr-only">Email</label>
        <input
          id={`nl-${source}`}
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@email.com"
          className="field sm:flex-1"
        />
        <input type="hidden" name="source" value={source} />
        <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
        <button type="submit" disabled={pending} className={dark ? "btn bg-lime-500 text-purple-900 hover:bg-lime-300" : "btn-primary"}>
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
