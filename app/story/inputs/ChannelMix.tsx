"use client";

import { labelOf, type Option } from "../../lib/taxonomy";
import { parseMix, serializeMix, type MixEntry } from "../format";

/** Pick channels as chips, then a rough share per channel. The total never goes above 100%. */
export function ChannelMix({
  options,
  value,
  onChange,
}: {
  options: readonly Option[];
  value: string;
  onChange: (v: string) => void;
}) {
  const entries = parseMix(value);
  const total = entries.reduce((sum, e) => sum + e.share, 0);
  const set = (next: MixEntry[]) => onChange(serializeMix(next));

  function toggle(v: string) {
    if (entries.some((e) => e.value === v)) return set(entries.filter((e) => e.value !== v));
    // A new channel gets whatever is left, so one pick already reads "100%".
    set([...entries, { value: v, share: Math.max(0, 100 - total) }]);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const active = entries.some((e) => e.value === o.value);
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={active}
              onClick={() => toggle(o.value)}
              className={`rounded-full border-2 px-4 py-2 text-sm font-semibold transition-colors ${
                active
                  ? "border-purple-600 bg-purple-600 text-white"
                  : "border-purple-900/15 bg-white hover:border-purple-600"
              }`}
            >
              {active ? "✓ " : "+ "}
              {o.label}
            </button>
          );
        })}
      </div>

      {entries.length > 0 && (
        <div className="flex flex-col gap-4 rounded-2xl bg-lime-50 p-4 sm:p-5">
          {entries.map((e) => {
            const max = 100 - (total - e.share);
            return (
              <label key={e.value} className="flex flex-col gap-1.5">
                <span className="flex items-center justify-between text-sm font-semibold">
                  {labelOf(options, e.value)}
                  <span className="tabular-nums text-purple-600">{e.share}%</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={e.share}
                  onChange={(ev) => {
                    const share = Math.min(Number(ev.target.value), max);
                    set(entries.map((x) => (x.value === e.value ? { ...x, share } : x)));
                  }}
                  className="h-2 w-full cursor-pointer accent-purple-600"
                />
              </label>
            );
          })}
          <p className="text-sm text-purple-900/70">
            Total <span className="font-bold tabular-nums text-purple-900">{total}%</span>
            {total < 100 && ` · ${100 - total}% not assigned yet`}
          </p>
        </div>
      )}
    </div>
  );
}
