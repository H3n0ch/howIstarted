"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

/** The tab row at the top of the founder card, white on purple, with `action` at its right end. */
export function CardTabs({ tabs, action }: { tabs: { label: string; content: ReactNode }[]; action?: ReactNode }) {
  const id = useId();
  const [active, setActive] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(e: KeyboardEvent) {
    const last = tabs.length - 1;
    const next = {
      ArrowRight: active === last ? 0 : active + 1,
      ArrowLeft: active === 0 ? last : active - 1,
      Home: 0,
      End: last,
    }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    setActive(next);
    buttons.current[next]?.focus();
  }

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <div role="tablist" aria-label="About the founder and the product" onKeyDown={onKeyDown} className="flex">
          {tabs.map((t, i) => (
            <button
              key={t.label}
              ref={(el) => {
                buttons.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${i}`}
              aria-controls={`${id}-panel-${i}`}
              aria-selected={i === active}
              tabIndex={i === active ? 0 : -1}
              onClick={() => setActive(i)}
              className={`cursor-pointer rounded-full px-[8px] text-[12px] leading-[19px] font-semibold uppercase transition-colors focus-visible:outline-2 focus-visible:outline-lime-500 ${
                i === active ? "bg-lime-300 text-purple-900" : "text-white hover:bg-white/15"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        {action}
      </div>
      {tabs.map((t, i) => (
        <div
          key={t.label}
          role="tabpanel"
          id={`${id}-panel-${i}`}
          aria-labelledby={`${id}-tab-${i}`}
          // At least as high as the first tab, so the text below hardly moves when switching.
          className={i === active ? "flex flex-col justify-center pt-[18px] pb-[4px] sm:min-h-[122px]" : "hidden"}
        >
          {t.content}
        </div>
      ))}
    </>
  );
}
