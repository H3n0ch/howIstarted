"use client";

import { useState } from "react";

/** First line of the post on X. Founders and readers both use the button, so it has to fit either. */
const X_INTRO = "📌 I got pinned! My story is live.";

/** Right under the founder card, so every story has them, with or without pull quotes. */
export function ShareButtons({ url, title, className = "" }: { url: string; title: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const button =
    "inline-flex min-h-[40px] items-center rounded-full border border-purple-900/15 bg-white px-[16px] text-[14px] leading-[20px] font-semibold text-purple-600 transition-colors hover:border-purple-600 hover:bg-purple-600 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600";
  return (
    <div role="group" aria-label="Share this story" className={`flex flex-wrap items-center gap-[8px] ${className}`}>
      <span className="mr-[4px] text-[14px] leading-[20px] text-neutral-600 max-sm:w-full">Share this story</span>
      <a
        href={`https://x.com/intent/post?${new URLSearchParams({ text: `${X_INTRO}\n\n${title}\n`, url })}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on X"
        className={button}
      >
        X
      </a>
      <a
        href={`https://www.linkedin.com/sharing/share-offsite/?${new URLSearchParams({ url })}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on LinkedIn"
        className={button}
      >
        LinkedIn
      </a>
      <button
        type="button"
        className={`${button} cursor-pointer`}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
          } catch {
            // The browser blocked the clipboard: show the link so it can be copied by hand.
            window.prompt("Copy this link", url);
            return;
          }
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
      >
        <span aria-live="polite">{copied ? "✓ Copied" : "Copy link"}</span>
      </button>
    </div>
  );
}
