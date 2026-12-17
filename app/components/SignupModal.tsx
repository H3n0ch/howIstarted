"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useEffect, useId, useRef, useState } from "react";
import { subscribe, type FormState } from "../actions";
import { GoogleButton, googleEnabled } from "./GoogleButton";
import { LogoMark } from "./Logo";
import { markSubscribed } from "../lib/signup-memory";
import { Thanks } from "./NewsletterForm";

// The newsletter signup as a window over the page, with the email field and "Continue with Google". It never blocks
// reading: X, Escape and a click beside it always close it. Opened on story pages at 40% read (ReadingTracker.tsx).
// Preview: /admin/preview/signup-modal.

type Props = {
  open: boolean;
  onClose: () => void;
  /** Where it opened, stored with the signup: "modal:<source>". */
  source: string;
  /** Founder photos from published stories, shown as a small row on the purple side. */
  photos?: string[];
};

export function SignupModal({ open, onClose, source, photos = [] }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const emailId = useId();
  const tag = `modal:${source}`;
  const [state, action, pending] = useActionState<FormState, FormData>(subscribe, {});
  const [google, setGoogle] = useState<FormState | "pending">({});

  // showModal() keeps focus inside, closes on Escape and gives focus back to what opened it.
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const done = Boolean(state.ok || (google !== "pending" && google.ok));
  useEffect(() => {
    if (done) markSubscribed();
  }, [done]);
  const error = state.error ?? (google !== "pending" ? google.error : undefined);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onClose={onClose}
      // A click on the backdrop lands on the dialog itself, never on its content.
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto w-[min(100%-2rem,880px)] overflow-hidden rounded-3xl bg-white p-0 text-purple-900 shadow-[0_32px_80px_-24px_rgb(46_8_96/0.5)] backdrop:bg-purple-900/60 backdrop:backdrop-blur-[2px]"
    >
      <div className="relative grid md:grid-cols-[1.1fr_1fr]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-3 right-3 z-10 grid size-9 place-items-center rounded-full text-white/80 hover:bg-white/15 hover:text-white md:text-purple-900/60 md:hover:bg-purple-900/5 md:hover:text-purple-900"
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>

        {/* The purple side: on phones a slim band on top, on wider screens the right half. */}
        <div className="order-first flex flex-col justify-center gap-3 bg-purple-600 px-6 py-6 text-white md:order-last md:gap-5 md:px-8 md:py-10">
          <LogoMark light className="hidden h-9 w-9 md:block" />
          <p className="text-2xl leading-tight font-extrabold text-balance md:text-3xl">
            It is possible. <span className="text-lime-300">Here is how they did it.</span>
          </p>
          <p className="hidden text-base leading-relaxed text-white/85 md:block">
            Real people who built something with AI and get paid for it. Every week one of them tells you what they
            did before, how the first customer came and what it earns today.
          </p>
          {photos.length > 0 && (
            <ul aria-hidden="true" className="hidden -space-x-2 md:flex">
              {photos.slice(0, 7).map((src) => (
                <li key={src}>
                  <Image src={src} alt="" width={44} height={44} className="size-11 rounded-full object-cover ring-2 ring-purple-600" />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="px-6 py-7 md:px-8 md:py-10">
          {done ? (
            <Thanks dark={false} compact={false} confirmByEmail={Boolean(state.ok && state.confirmByEmail)} />
          ) : (
            <>
              <h2 id={titleId} className="pr-8 text-xl leading-snug font-extrabold md:pr-0 md:text-2xl">
                Get one real founder story every week
              </h2>
              <form action={action} className="mt-5">
                <label htmlFor={emailId} className="text-sm font-semibold">Email address</label>
                <input
                  id={emailId}
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@email.com"
                  className="field mt-1.5 w-full"
                />
                <input type="hidden" name="source" value={tag} />
                <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
                <button type="submit" disabled={pending} className="btn-primary mt-3 w-full">
                  {pending ? "Sending…" : "Continue"}
                </button>
              </form>
              {googleEnabled && open && <GoogleButton source={tag} onResult={setGoogle} />}
              {google === "pending" && <p className="mt-2 text-sm text-purple-900/75">Signing you up…</p>}
              {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
              <p className="mt-4 text-xs leading-relaxed text-purple-900/60">
                Free, one founder story a week, unsubscribe anytime. By continuing, with your email or with Google, you
                sign up for the newsletter. See our{" "}
                <Link href="/privacy" className="underline underline-offset-2">privacy policy</Link>.
              </p>
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}
