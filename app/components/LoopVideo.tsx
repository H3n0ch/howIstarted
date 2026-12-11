"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A muted background clip that only plays while on screen, and never for people who ask
 * for reduced motion. Fades in once loaded; if the file is missing, nothing is shown.
 */
export function LoopVideo({ src, className = "" }: { src: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || failed) return;
    // The server-rendered <video> may have loaded or failed before hydration.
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

  if (failed) return null;

  return (
    <video
      ref={ref}
      src={src}
      muted
      loop
      playsInline
      preload="metadata"
      aria-hidden="true"
      onLoadedData={() => setReady(true)}
      onError={() => setFailed(true)}
      className={`object-cover transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"} ${className}`}
    />
  );
}
