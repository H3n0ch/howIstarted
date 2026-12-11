import type { Block } from "../lib/posts";

/** Renders the parsed article body. Text only, so nothing from the DB can inject HTML. */
export function ArticleBody({ blocks }: { blocks: Block[] }) {
  return (
    <div className="flex flex-col gap-5 text-lg leading-relaxed text-neutral-900">
      {blocks.map((b, i) => {
        switch (b.type) {
          case "h2":
            return (
              <h2 key={i} className="mt-6 text-2xl font-extrabold leading-snug text-neutral-950">
                {b.text}
              </h2>
            );
          case "h3":
            return (
              <h3 key={i} className="mt-2 text-xl font-bold leading-snug text-neutral-950">
                {b.text}
              </h3>
            );
          case "quote":
            return (
              <blockquote
                key={i}
                className="whitespace-pre-line rounded-2xl border border-purple-900/10 border-l-4 border-l-purple-600 bg-white px-5 py-4 text-base shadow-sm"
              >
                {b.text}
              </blockquote>
            );
          case "list":
            return (
              <ul key={i} className="flex list-disc flex-col gap-2 pl-6">
                {b.items.map((item, j) => (
                  <li key={j}>{item}</li>
                ))}
              </ul>
            );
          case "steps":
            return (
              <ol key={i} className="flex flex-col gap-3">
                {b.items.map((item, j) => (
                  <li key={j} className="flex gap-4 rounded-2xl bg-white p-4 shadow-sm">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-purple-700 text-base font-extrabold text-lime-300">
                      {j + 1}
                    </span>
                    <span className="pt-1 text-base">{item}</span>
                  </li>
                ))}
              </ol>
            );
          case "stats":
            return (
              <div
                key={i}
                className={`grid divide-y divide-neutral-200 border-y border-neutral-200 sm:divide-x sm:divide-y-0 ${
                  b.items.length >= 4
                    ? "sm:grid-cols-4"
                    : b.items.length === 3
                      ? "sm:grid-cols-3"
                      : b.items.length === 2
                        ? "sm:grid-cols-2"
                        : ""
                }`}
              >
                {b.items.map((s, j) => (
                  <div key={j} className="px-4 py-5 text-center">
                    <div className={`font-extrabold tracking-tight text-neutral-950 ${b.items.length >= 4 ? "text-3xl" : "text-3xl sm:text-4xl"}`}>{s.value}</div>
                    {s.label && <div className="mt-1 text-sm font-semibold text-neutral-600">{s.label}</div>}
                  </div>
                ))}
              </div>
            );
          default:
            return <p key={i}>{b.text}</p>;
        }
      })}
    </div>
  );
}
