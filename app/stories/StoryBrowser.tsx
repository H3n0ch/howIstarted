"use client";

import { useState, type ReactNode } from "react";

export type Revenue = "low" | "mid" | "high";
export type BrowserItem = { slug: string; channel: string | null; revenue: Revenue | null; tile: ReactNode };
type Option = { value: string | null; label: string; count: number };

const revenues: { value: Revenue; label: string }[] = [
  { value: "low", label: "Under $2K" },
  { value: "mid", label: "$2K–$10K" },
  { value: "high", label: "Over $10K" },
];

function FilterRow({ label, options, selected, onSelect }: { label: string; options: Option[]; selected: string | null; onSelect: (value: string | null) => void }) {
  return (
    <div role="group" aria-label={`Filter stories by ${label.toLowerCase()}`} className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:gap-4">
      <span className="w-32 shrink-0 text-sm font-semibold text-purple-900/70">{label}</span>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const active = o.value === selected;
          return (
            <button
              key={o.label}
              type="button"
              aria-pressed={active}
              disabled={o.count === 0 && !active}
              onClick={() => onSelect(o.value)}
              className={`cursor-pointer rounded-full px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600 disabled:cursor-default disabled:opacity-45 ${
                active ? "bg-purple-600 text-white" : "bg-mist text-purple-900 enabled:hover:bg-lime-300"
              }`}
            >
              {o.label} <span className={`ml-0.5 tabular-nums ${active ? "text-white/75" : "text-purple-900/65"}`}>{o.count}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * The story grid with filters by first-customer channel and monthly revenue. The tiles are rendered on the server
 * and only shown or hidden here. Without a filter the newest story is left out, it already stands large above the grid.
 */
export function StoryBrowser({ items, channels }: { items: BrowserItem[]; channels: { value: string; label: string }[] }) {
  const [channel, setChannel] = useState<string | null>(null);
  const [revenue, setRevenue] = useState<string | null>(null);

  // Each row counts within the other row's choice, so a number always says how many stories a click shows.
  const inRevenue = items.filter((i) => !revenue || i.revenue === revenue);
  const inChannel = items.filter((i) => !channel || i.channel === channel);
  const shown = channel || revenue ? inRevenue.filter((i) => !channel || i.channel === channel) : items.slice(1);

  const channelOptions: Option[] = [
    { value: null, label: "All", count: inRevenue.length },
    ...channels.map((c) => ({ ...c, count: inRevenue.filter((i) => i.channel === c.value).length })),
  ];
  const revenueOptions: Option[] = [
    { value: null, label: "All", count: inChannel.length },
    ...revenues.map((r) => ({ ...r, count: inChannel.filter((i) => i.revenue === r.value).length })),
  ];

  return (
    <>
      <h2 className="text-2xl font-extrabold sm:text-3xl">Find a story like yours</h2>
      <div className="mt-6 flex flex-col gap-5 sm:gap-3">
        {channels.length > 1 && <FilterRow label="First customer" options={channelOptions} selected={channel} onSelect={setChannel} />}
        {items.some((i) => i.revenue) && <FilterRow label="Revenue a month" options={revenueOptions} selected={revenue} onSelect={setRevenue} />}
      </div>
      <ul className="mt-10 grid gap-6 md:grid-cols-2 lg:gap-8">
        {shown.map((i) => (
          <li key={i.slug}>{i.tile}</li>
        ))}
      </ul>
    </>
  );
}
