"use client";

import { useEffect, useRef, useState } from "react";

/** Opens the card that is, or contains, the element a "#…" address points to. */
function useOpenOnHash(ref: React.RefObject<HTMLDetailsElement | null>) {
  useEffect(() => {
    const reveal = (hash: string) => {
      const card = ref.current;
      const target = hash.length > 1 ? document.getElementById(hash.slice(1)) : null;
      if (!card || !target || !card.contains(target)) return;
      card.open = true; // fires onToggle, which updates the state
      target.scrollIntoView();
    };
    const onHash = () => reveal(window.location.hash);
    // A click on a link to the address we are already on changes no hash, so listen for clicks too.
    const onClick = (e: MouseEvent) => {
      const link = e.target instanceof Element ? e.target.closest('a[href^="#"]') : null;
      if (link) reveal(link.getAttribute("href")!);
    };
    onHash();
    window.addEventListener("hashchange", onHash);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("hashchange", onHash);
      document.removeEventListener("click", onClick);
    };
  }, [ref]);
}

/**
 * One folded card of the admin story page. The content stays in the page while the card is closed,
 * so text that is not saved yet survives folding it.
 */
export function AdminCard({
  id,
  number,
  title,
  note,
  state = "idle",
  open: openFromServer = false,
  children,
}: {
  id: string;
  number?: number;
  title: string;
  /** Short state on the right, e.g. "2 of 3". */
  note?: string;
  state?: "now" | "done" | "idle";
  open?: boolean;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  const [open, setOpen] = useState(openFromServer);
  // Follow the server when the current step moves on, but leave cards alone that were opened by hand.
  const [lastFromServer, setLastFromServer] = useState(openFromServer);
  if (openFromServer !== lastFromServer) {
    setLastFromServer(openFromServer);
    setOpen(openFromServer);
  }
  useOpenOnHash(ref);

  const now = state === "now";
  const header = now ? "bg-lime-300" : open ? "bg-purple-100" : "bg-mist hover:bg-purple-100";

  return (
    <details
      ref={ref}
      id={id}
      open={open}
      onToggle={(e) => setOpen(e.currentTarget.open)}
      className={`scroll-mt-24 overflow-hidden rounded-2xl border-2 bg-white ${
        now || open ? "border-purple-600" : "border-purple-900/20"
      }`}
    >
      <summary className={`flex cursor-pointer list-none items-center gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden ${header}`}>
        {number != null && (
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-base font-bold ${
              now ? "bg-purple-600 text-white" : state === "done" ? "bg-lime-300 text-purple-900" : "border-2 border-purple-900/20 bg-white"
            }`}
          >
            {state === "done" ? <span role="img" aria-label={`Step ${number}, done`}>✓</span> : number}
          </span>
        )}
        <h2 className="min-w-0 flex-1 text-lg font-extrabold sm:text-xl">{title}</h2>
        {note && <span className="hidden text-base text-purple-900/75 sm:inline">{note}</span>}
        {now && <span className="rounded-full bg-purple-600 px-3 py-0.5 text-sm font-semibold text-white">Now</span>}
        <svg
          aria-hidden
          viewBox="0 0 20 20"
          className={`h-5 w-5 shrink-0 fill-none stroke-current stroke-2 transition-transform ${open ? "rotate-180" : ""}`}
        >
          <path d="M4 7l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </summary>
      <div className="border-t-2 border-purple-900/10 p-5 sm:p-7">{children}</div>
    </details>
  );
}
