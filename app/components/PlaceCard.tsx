"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  name: string;
  note: string;
  /** Colors used until (or if) the video loads. */
  className: string;
  /** Path under /public, e.g. /places/bali.mp4. A missing file just keeps the colored card. */
  video?: string;
};

// A muted, looping clip behind the card, like the city cards on nomads.com.
// It only plays while the card is on screen, and never for people who ask for reduced motion.
export function PlaceCard({ name, note, className, video }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || failed) return;
    // The browser starts loading the server-rendered <video> before React hydrates,
    // so loadeddata/error may already have fired: read the element's state directly.
    if (el.error) return setFailed(true);
    if (el.readyState >= 2) setReady(true);
    // React does not reliably set `muted` on hydrated elements, and unmuted autoplay is blocked.
    el.muted = true;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) el.play().catch(() => {});
        else el.pause();
      },
      { threshold: 0.25 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [failed]);

  const showVideo = video && ready && !failed;

  return (
    <li
      className={`relative isolate flex aspect-4/3 flex-col justify-end overflow-hidden rounded-3xl p-6 ${
        showVideo ? "bg-purple-900 text-white shadow-sm" : className
      }`}
    >
      {video && !failed && (
        <>
          <video
            ref={ref}
            src={video}
            muted
            loop
            playsInline
            preload="metadata"
            aria-hidden="true"
            onLoadedData={() => setReady(true)}
            onError={() => setFailed(true)}
            className={`absolute inset-0 -z-10 h-full w-full object-cover transition-opacity duration-700 ${
              ready ? "opacity-100" : "opacity-0"
            }`}
          />
          {ready && (
            <div className="absolute inset-0 -z-10 bg-linear-to-t from-black/70 via-black/20 to-transparent" />
          )}
        </>
      )}
      <span className="text-2xl font-extrabold">{name}</span>
      <span className="mt-1 text-sm opacity-80">{note}</span>
    </li>
  );
}
