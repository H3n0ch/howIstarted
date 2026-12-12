"use client";

import { useState, type ReactNode } from "react";

export type BrowserItem = { slug: string; channel: string | null; tile: ReactNode };

/**
 * The story grid with a filter by first-customer channel. The tiles are rendered on the server and only shown
 * or hidden here. Without a filter the newest story is left out, it already stands large above the grid.
 */
export function StoryBrowser({ items, channels }: { items: BrowserItem[]; channels: { value: string; label: string; count: number }[] }) {
  const [channel, setChannel] = useState<string | null>(null);
  const shown = channel ? items.filter((i) => i.channel === channel) : items.slice(1);
  const options = [{ value: null, label: "All", count: items.length }, ...channels];

  return (
    <>
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
        <h2 className="shrink-0 text-2xl font-extrabold sm:text-3xl">Where did the first customer come from?</h2>
        {channels.length > 1 && (
          <div role="group" aria-label="Filter stories by channel" className="flex flex-wrap gap-2 lg:justify-end">
            {options.map((o) => {
              const active = o.value === channel;
              return (
                <button
                  key={o.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setChannel(o.value)}
                  className={`cursor-pointer rounded-full px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600 ${
                    active ? "bg-purple-600 text-white" : "bg-mist text-purple-900 hover:bg-lime-300"
                  }`}
                >
                  {o.label} <span className={`ml-0.5 tabular-nums ${active ? "text-white/75" : "text-purple-900/65"}`}>{o.count}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
      <ul className="mt-10 grid gap-x-8 gap-y-14 md:grid-cols-2 lg:gap-x-10">
        {shown.map((i) => (
          <li key={i.slug}>{i.tile}</li>
        ))}
      </ul>
    </>
  );
}
