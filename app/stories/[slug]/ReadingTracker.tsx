"use client";

import { useEffect, useRef, useState } from "react";
import { SignupModal } from "../../components/SignupModal";
import { markModalClosed, mayShowModal } from "../../lib/signup-memory";

// How far the reader got in the article, measured in the browser and never stored by us:
// 1. At MODAL_AT of the article, and not before MIN_SECONDS on the page, the signup modal opens once. It can always
//    be closed; then it stays away for a week, and never comes back after signing up (lib/signup-memory.ts).
// 2. With Google Analytics consent, each depth in DEPTHS is sent once per page view as the event "read_depth".

const MODAL_AT = 0.4;
const MIN_SECONDS = 30;
const DEPTHS = [25, 50, 75, 100];

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

function track(depth: number, story: string) {
  try {
    if (localStorage.getItem("analytics-consent") !== "granted") return;
  } catch {
    return;
  }
  window.gtag?.("event", "read_depth", { percent: depth, story });
}

/** Share of the article the reader has seen: the bottom of the screen measured against the article. */
function readShare(article: HTMLElement) {
  const box = article.getBoundingClientRect();
  if (box.height <= 0) return 0;
  return Math.min(1, Math.max(0, (window.innerHeight - box.top) / box.height));
}

/** Put it inside the <article>: it measures that element. */
export function ReadingTracker({ slug, photos }: { slug: string; photos: string[] }) {
  const marker = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const article = marker.current?.closest("article");
    if (!article) return;
    const started = Date.now();
    const sent = new Set<number>();
    let modalDone = false;
    let frame = 0;

    const check = () => {
      frame = 0;
      const share = readShare(article);
      for (const d of DEPTHS) {
        if (share * 100 >= d && !sent.has(d)) {
          sent.add(d);
          track(d, slug);
        }
      }
      if (!modalDone && share >= MODAL_AT && Date.now() - started >= MIN_SECONDS * 1000) {
        modalDone = true;
        if (mayShowModal()) setOpen(true);
      }
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(check);
    };
    // Someone who stops scrolling at 40% before the 30 seconds are up still gets it once the time is reached.
    const timer = setTimeout(check, MIN_SECONDS * 1000);
    window.addEventListener("scroll", onScroll, { passive: true });
    check();
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [slug]);

  return (
    <>
      <span ref={marker} hidden />
      <SignupModal
        open={open}
        onClose={() => {
          setOpen(false);
          markModalClosed();
        }}
        source={`story-40:${slug}`}
        photos={photos}
      />
    </>
  );
}
