"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { GoogleAnalytics } from "@next/third-parties/google";

const GA_ID = process.env.NEXT_PUBLIC_GA_ID;
const KEY = "analytics-consent";
const CHANGE = "analytics-consent-change";

type Choice = "granted" | "denied" | "unset" | "unknown";

function readChoice(): Choice {
  try {
    const v = localStorage.getItem(KEY);
    return v === "granted" || v === "denied" ? v : "unset";
  } catch {
    return "unset";
  }
}

function writeChoice(c: "granted" | "denied" | null) {
  try {
    if (c) localStorage.setItem(KEY, c);
    else localStorage.removeItem(KEY);
  } catch {}
  window.dispatchEvent(new Event(CHANGE));
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** Opens the banner again so the visitor can change their choice (used on /privacy). */
export function resetAnalyticsConsent() {
  // GA may already be running; a reload is the clean way to stop it.
  const loaded = !!document.getElementById("_next-ga");
  writeChoice(null);
  if (loaded) location.reload();
}

/**
 * Google Analytics, loaded only after the visitor clicks "Accept" (GDPR).
 * Without NEXT_PUBLIC_GA_ID nothing renders. Admin pages are never tracked.
 */
export function Analytics() {
  const pathname = usePathname();
  // "unknown" on the server and in the first client render, so the banner doesn't flash.
  const choice = useSyncExternalStore(subscribe, readChoice, () => "unknown" as Choice);

  if (!GA_ID || pathname.startsWith("/admin")) return null;

  if (choice === "granted") return <GoogleAnalytics gaId={GA_ID} />;
  if (choice !== "unset") return null;

  return (
    <div
      role="region"
      aria-label="Cookie consent"
      className="fixed right-4 bottom-4 left-4 z-50 mx-auto max-w-md rounded-2xl bg-white p-5 text-sm text-purple-900 shadow-[0_16px_40px_-12px_rgb(46_8_96/0.45)] ring-1 ring-purple-900/10 sm:left-auto"
    >
      <p className="leading-relaxed">
        We&apos;d like to use Google Analytics to see which stories people read. It sets cookies and only runs if you
        agree. <Link href="/privacy#analytics" className="font-semibold underline">Privacy policy</Link>
      </p>
      <div className="mt-4 flex gap-3">
        <button type="button" onClick={() => writeChoice("granted")} className="btn-primary px-5 py-2 text-sm">
          Accept
        </button>
        <button type="button" onClick={() => writeChoice("denied")} className="btn-secondary px-5 py-2 text-sm">
          Decline
        </button>
      </div>
    </div>
  );
}
