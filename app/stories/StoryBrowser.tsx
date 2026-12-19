"use client";

import { useId, useState, type ReactNode } from "react";
import { NewsletterForm } from "../components/NewsletterForm";

type FilterKey = "type" | "tool" | "channel" | "revenue";
export type Filter = { key: FilterKey; label: string; options: { value: string; label: string }[] };
export type BrowserItem = {
  slug: string;
  values: Record<FilterKey, string[]>;
  /** Everything the search field looks through, in lower case. */
  search: string;
  tile: ReactNode;
};
type Option = { value: string | null; label: string; count: number };
type Selection = Partial<Record<FilterKey, string | null>>;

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

/** Every word has to start a word of the story, in any order: "x" finds X, not "extension". A plural finds the singular too. */
function matchesSearch(item: BrowserItem, query: string) {
  const words = query.toLowerCase().split(/[\s,]+/).filter(Boolean);
  return words.every((word) => {
    const stem = word.length > 4 ? word.replace(/s$/, "") : word;
    return item.search.split(/[^\p{L}\p{N}.$]+/u).some((w) => w.startsWith(stem)) || (/[^\p{L}\p{N}]/u.test(word) && item.search.includes(word));
  });
}

/**
 * The story grid with a search field and filters. The tiles are rendered on the server and only shown or hidden
 * here. Without a search the featured story is left out, it already stands large above the grid.
 */
export function StoryBrowser({ items, featured, filters }: { items: BrowserItem[]; featured: string; filters: Filter[] }) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Selection>({});

  const found = items.filter((i) => matchesSearch(i, query));
  const matching = (selection: Selection) =>
    found.filter((i) => filters.every(({ key }) => !selection[key] || i.values[key].includes(selection[key])));

  const activeFilters = filters.filter((f) => selected[f.key]).length;
  const narrowed = query.trim() !== "" || activeFilters > 0;
  const shown = narrowed ? matching(selected) : items.filter((i) => i.slug !== featured);

  function reset() {
    setQuery("");
    setSelected({});
  }

  return (
    <>
      <h2 className="text-2xl font-extrabold text-balance sm:text-3xl">Find an idea that already has paying customers.</h2>
      <p className="mt-2 text-purple-900/80">Search real projects: what they built, the tools they used and how they grew. Free.</p>
      <label htmlFor={id} className="sr-only">Search stories</label>
      <input
        id={id}
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        maxLength={100}
        autoComplete="off"
        placeholder="Try: Reddit, Lovable, mobile app"
        className="field mt-6 w-full"
      />
      {filters.length > 0 && (
        <details className="mt-4">
          <summary className="w-fit cursor-pointer rounded-sm py-1 font-semibold text-purple-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600">
            Filters{activeFilters > 0 && ` (${activeFilters})`}
          </summary>
          <div className="mt-4 flex flex-col gap-5 sm:gap-3">
            {filters.map((f) => {
              // Each row counts within the search and the other rows, so a number always says how many stories a click shows.
              const count = (value: string | null) => matching({ ...selected, [f.key]: value }).length;
              return (
                <FilterRow
                  key={f.key}
                  label={f.label}
                  options={[{ value: null, label: "All", count: count(null) }, ...f.options.map((o) => ({ ...o, count: count(o.value) }))]}
                  selected={selected[f.key] ?? null}
                  onSelect={(value) => setSelected({ ...selected, [f.key]: value })}
                />
              );
            })}
          </div>
        </details>
      )}
      <p role="status" className="sr-only">
        {narrowed && `${shown.length} ${shown.length === 1 ? "story" : "stories"} found`}
      </p>
      {narrowed && shown.length === 0 ? (
        <div className="mt-10 card-plain rounded-3xl p-6 sm:p-8">
          <h3 className="text-xl font-extrabold">No story about that yet</h3>
          <p className="mt-2 mb-5 text-purple-900/80">We add new ones all the time. Get new founder stories by email:</p>
          <NewsletterForm source="search" />
          <button type="button" onClick={reset} className="btn-secondary mt-6 cursor-pointer">
            Show all stories
          </button>
        </div>
      ) : (
        <ul className="mt-10 grid gap-6 md:grid-cols-2 lg:gap-8">
          {shown.map((i) => (
            <li key={i.slug}>{i.tile}</li>
          ))}
        </ul>
      )}
    </>
  );
}
