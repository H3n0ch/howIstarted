"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";

type Section = { id: string; text: string };

/** A heading counts as reached a little below the spot where a click places it (scroll-mt-24). */
const REACHED_PX = 140;

/**
 * "In this story": the sections beside the article, with the one being read marked.
 * Every story has the same headings, and Next keeps visited pages hidden in the DOM (cacheComponents),
 * so an id can exist twice. Headings are therefore looked up in this story only (data-story), not in the document.
 */
export function StoryContents({ sections }: { sections: Section[] }) {
  const ref = useRef<HTMLElement>(null);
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
    window.history.replaceState(null, "", `#${id}`);
    heading.scrollIntoView();
    // Keyboard and screen reader users continue from the section, not from the list.
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }

  return (
    <nav ref={ref} aria-label="In this story">
      <p className="label text-neutral-500">In this story</p>
      <ol className="mt-3 flex flex-col gap-1 border-l border-neutral-200">
        {sections.map((s) => (
          <li key={s.id}>
            <a
              href={`#${s.id}`}
              onClick={(e) => jump(e, s.id)}
              aria-current={s.id === active ? "location" : undefined}
              className={`-ml-px block border-l-2 py-1.5 pl-4 text-sm leading-snug transition-colors ${
                s.id === active
                  ? "border-purple-600 font-semibold text-purple-900"
                  : "border-transparent text-neutral-600 hover:border-purple-300 hover:text-purple-900"
              }`}
            >
              {s.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function storyHeadings(nav: HTMLElement | null) {
  return [...(nav?.closest("[data-story]")?.querySelectorAll<HTMLElement>(".article-body > h2[id]") ?? [])];
}
