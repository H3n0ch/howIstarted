"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";

type Section = { id: string; text: string };

/** A heading counts as reached a little below the spot where a click places it (scroll-mt-24). */
const REACHED_PX = 140;

/**
 * "In this story": the sections beside the article, with the one being read marked.
 * `collapsible` is the small-screen version: folded up above the text, and it folds again after a tap.
 * Every story has the same headings, and Next keeps visited pages hidden in the DOM (cacheComponents),
 * so an id can exist twice. Headings are therefore looked up in this story only (data-story), not in the document.
 */
export function StoryContents({ sections, collapsible = false }: { sections: Section[]; collapsible?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const details = useRef<HTMLDetailsElement>(null);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const reached = storyHeadings(ref.current).filter((h) => h.getBoundingClientRect().top <= REACHED_PX);
      setActive(reached.at(-1)?.id ?? null);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  function jump(e: MouseEvent, id: string) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // let "open in new tab" work
    const heading = storyHeadings(ref.current).find((h) => h.id === id);
    if (!heading) return;
    e.preventDefault();
    if (details.current) details.current.open = false; // before scrolling, because it moves the text up
    window.history.replaceState(null, "", `#${id}`);
    heading.scrollIntoView();
    // Keyboard and screen reader users continue from the section, not from the list.
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }

  const list = (
      <ol className={`flex flex-col ${collapsible ? "mt-3" : ""}`}>
        {sections.map((s) => (
          <li key={s.id}>
            <a
              href={`#${s.id}`}
              onClick={(e) => jump(e, s.id)}
              aria-current={s.id === active ? "location" : undefined}
              className={`block rounded-[6px] px-[8px] py-[4.5px] text-[14px] leading-[20px] font-medium transition-colors ${
                s.id === active
                  ? "bg-lime-100 text-purple-600"
                  : "text-slate-700 hover:text-purple-600"
              }`}
            >
              {s.text}
            </a>
          </li>
        ))}
      </ol>
  );

  return (
    <nav ref={ref} aria-label="In this story">
      {collapsible ? (
        <details ref={details} className="group rounded-2xl border border-line px-5 py-4">
          <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-purple-900 [&::-webkit-details-marker]:hidden">
            Jump to section
            <svg viewBox="0 0 20 20" className="size-4 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 7.5l5 5 5-5" />
            </svg>
          </summary>
          {list}
        </details>
      ) : (
        list
      )}
    </nav>
  );
}

function storyHeadings(nav: HTMLElement | null) {
  return [...(nav?.closest("[data-story]")?.querySelectorAll<HTMLElement>(".article-body > h2[id]") ?? [])];
}
