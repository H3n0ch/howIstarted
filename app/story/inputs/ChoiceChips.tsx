"use client";

import { NONE, type Option } from "../../lib/taxonomy";
import { parseList } from "../format";

/** One click picks an option, Next saves the page. */
export function ChoiceChips({
  name,
  options,
  value,
  disabled,
  onPick,
}: {
  name: string;
  options: readonly Option[];
  value: string;
  disabled?: boolean;
  onPick: (v: string) => void;
}) {
  return (
    <div role="radiogroup" aria-label={name} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onPick(o.value)}
            className={`rounded-full border-2 px-4 py-2 text-sm font-semibold transition-colors ${
              active
                ? "border-purple-600 bg-purple-600 text-white"
                : "border-purple-900/15 bg-white hover:border-purple-600"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Toggle several options, then move on with Next. Value is stored as "reddit,seo". "none" clears the rest. */
export function MultiChips({
  name,
  options,
  value,
  disabled,
  onChange,
}: {
  name: string;
  options: readonly Option[];
  value: string;
  disabled?: boolean;
  onChange: (v: string) => void;
}) {
  const picked = parseList(value);
  function toggle(v: string) {
    if (picked.includes(v)) return onChange(picked.filter((p) => p !== v).join(","));
    const next = v === NONE ? [NONE] : [...picked.filter((p) => p !== NONE), v];
    onChange(next.join(","));
  }
  return (
    <div role="group" aria-label={name} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = picked.includes(o.value);
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            disabled={disabled}
            onClick={() => toggle(o.value)}
            className={`rounded-full border-2 px-4 py-2 text-sm font-semibold transition-colors ${
              active
                ? "border-purple-600 bg-purple-600 text-white"
                : "border-purple-900/15 bg-white hover:border-purple-600"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
