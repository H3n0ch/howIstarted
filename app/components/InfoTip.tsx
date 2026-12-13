"use client";

import { useEffect, useId, useRef, useState } from "react";

/**
 * Small "i" that shows extra text on hover, keyboard focus or tap.
 * The text opens below the nearest `relative` parent, so it never runs off a narrow screen.
 */
export function InfoTip({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const id = useId();

  // Phones send no blur or mouseleave when you tap on empty space.
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  return (
    <span ref={ref} className="inline-flex" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        aria-label={label}
        aria-describedby={open ? id : undefined}
        onClick={() => setOpen(true)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        className="flex h-6 w-6 cursor-help items-center justify-center rounded-full bg-purple-600 text-xs font-bold text-white hover:bg-purple-700"
      >
        i
      </button>
      {open && (
        // The padding bridges the gap, so the mouse can move onto the text without closing it.
        <span id={id} role="tooltip" className="absolute left-0 top-full z-20 w-full max-w-xs pt-1.5">
          <span className="block rounded-xl bg-purple-600 px-4 py-3 text-sm font-normal leading-snug text-white shadow-lg">
            {children}
          </span>
        </span>
      )}
    </span>
  );
}
