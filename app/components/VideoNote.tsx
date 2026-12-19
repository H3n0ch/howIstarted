"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

/**
 * A muted looping clip on the pin board, styled like a video thumbnail. Plays only while on screen: the board is
 * in the page twice (wide and small screens), and the hidden copy must not play too. The video area only
 * appears once the clip has a frame to show; until then, or if it fails, the note stays short.
 */
export function VideoNote({ src, label, title, href }: { src: string; label: string; title: string; href: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (el.error) return setFailed(true);
    if (el.readyState >= 1) setReady(true);
    // React does not reliably set `muted` on hydrated elements, and unmuted autoplay is blocked.
    el.muted = true;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Watches the whole note, because the video itself has no height until it is ready.
    const note = el.closest("a");
    if (!note) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) el.play().catch(() => {});
      else el.pause();
    });
    observer.observe(note);
    return () => observer.disconnect();
  }, []);

  return (
    <Link href={href} className="block overflow-hidden rounded-xl bg-purple-900 text-white">
      <div className={failed ? "hidden" : ready ? "relative aspect-video" : "relative h-0 overflow-hidden"}>
        {!failed && (
          <video
            ref={ref}
            // #t=0.1 makes iOS paint the first frame even when autoplay is blocked.
            src={`${src}#t=0.1`}
            muted
            loop
            playsInline
            preload="metadata"
            aria-hidden="true"
            onLoadedMetadata={() => setReady(true)}
            onError={() => setFailed(true)}
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-purple-900 shadow-md">
            <svg viewBox="0 0 16 16" className="ml-0.5 h-4 w-4" fill="currentColor"><path d="M4 2.5v11l9.5-5.5z" /></svg>
          </span>
        </span>
        <span className="absolute top-2 left-2 rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold tracking-wide uppercase">
          Video
        </span>
      </div>
      <div className="p-3.5">
        {label && <span className="label opacity-70">{label}</span>}
        <span className="mt-1 block text-base leading-tight font-extrabold">{title}</span>
      </div>
    </Link>
  );
}
