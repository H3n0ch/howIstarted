"use client";

import { useEffect, useRef, useState } from "react";
import { subscribeWithGoogle, type FormState } from "../actions";

// "Continue with Google" for the newsletter, with Google's own button (Google Identity Services). No account and
// no login: Google hands over a signed token with the email, and subscribeWithGoogle checks and stores it.
// Without NEXT_PUBLIC_GOOGLE_CLIENT_ID nothing is shown and the email field works as before.

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

export const googleEnabled = Boolean(CLIENT_ID);

type GoogleId = {
  initialize(options: { client_id: string; callback: (r: { credential: string }) => void; auto_select?: boolean }): void;
  renderButton(el: HTMLElement, options: Record<string, string | number>): void;
};
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

// Google allows one callback per page, but a page can show several buttons (a hub has two newsletter boxes). So all
// buttons share it: the one the pointer or focus was on last gives the source, and every box learns the result,
// because a reader who subscribed in one box is subscribed in all of them.
type Listener = (s: FormState | "pending") => void;
const listeners = new Set<Listener>();
let lastSource = "site";
let busy = false;
let loading: Promise<GoogleId> | null = null;

async function onCredential({ credential }: { credential: string }) {
  if (busy) return;
  busy = true;
  listeners.forEach((l) => l("pending"));
  const result = await subscribeWithGoogle(credential, lastSource).catch(() => ({ error: "Something went wrong. Please try again." }));
  busy = false;
  listeners.forEach((l) => l(result));
}

function loadGoogle(): Promise<GoogleId> {
  loading ??= new Promise((resolve, reject) => {
    const ready = () => {
      const id = window.google!.accounts.id;
      id.initialize({ client_id: CLIENT_ID!, callback: onCredential, auto_select: false });
      resolve(id);
    };
    if (window.google?.accounts?.id) return ready();
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = ready;
    script.onerror = () => {
      loading = null;
      reject(new Error("Google sign-in could not load"));
    };
    document.head.appendChild(script);
  });
  return loading;
}

/** Google's button at the width of its box (Google allows 200 to 400 px). onResult gets each try's outcome. */
export function GoogleButton({ source, onResult, dark = false }: { source: string; onResult: (s: FormState | "pending") => void; dark?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const report = useRef(onResult);
  useEffect(() => {
    report.current = onResult;
  });

  useEffect(() => {
    if (!CLIENT_ID) return;
    const listener: Listener = (s) => report.current(s);
    listeners.add(listener);
    let cancelled = false;
    loadGoogle()
      .then((id) => {
        if (cancelled || !box.current) return;
        const width = Math.max(200, Math.min(400, Math.round(box.current.offsetWidth)));
        id.renderButton(box.current, { type: "standard", theme: "outline", size: "large", text: "continue_with", shape: "pill", width });
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      listeners.delete(listener);
    };
  }, []);

  if (!CLIENT_ID || failed) return null;
  return (
    <div className="w-full">
      {/* The "or" belongs to the button, so it disappears with it when Google can't load. */}
      <p className={`my-3 flex items-center gap-3 text-xs ${dark ? "text-white/60" : "text-purple-900/60"}`}>
        <span aria-hidden="true" className={`h-px flex-1 ${dark ? "bg-white/20" : "bg-purple-900/15"}`} />
        or
        <span aria-hidden="true" className={`h-px flex-1 ${dark ? "bg-white/20" : "bg-purple-900/15"}`} />
      </p>
      <div
        ref={box}
        onPointerEnter={() => (lastSource = source)}
        onFocusCapture={() => (lastSource = source)}
        onTouchStart={() => (lastSource = source)}
        className="flex min-h-10 w-full justify-center"
      />
    </div>
  );
}
