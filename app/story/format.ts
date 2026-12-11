// Turns stored answers (always strings) into readable text, and back for the mix input.
// Shared by the form, the server validation, the admin page, emails and the article prompt.
import { labelOf } from "../lib/taxonomy";
import type { Question } from "./questions";

export type MixEntry = { value: string; share: number };

/** "reddit:60,seo:40" → [{ value: "reddit", share: 60 }, …]. Ignores malformed parts. */
export function parseMix(raw: string | undefined | null): MixEntry[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((part) => part.trim().match(/^([a-z0-9-]+):(\d{1,3})$/))
    .filter((m): m is RegExpMatchArray => m !== null)
    .map((m) => ({ value: m[1], share: Number(m[2]) }));
}

export function serializeMix(entries: MixEntry[]) {
  return entries.map((e) => `${e.value}:${e.share}`).join(",");
}

/** "reddit,seo" → ["reddit", "seo"]. Used by multi questions. */
export function parseList(raw: string | undefined | null): string[] {
  return (raw ?? "")
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
}

export function formatMoney(raw: string) {
  const n = Number(raw);
  if (!raw.trim() || !Number.isFinite(n)) return raw;
  return `$${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

/** Readable answer for humans and the prompt. Empty string when there is no answer. */
export function formatAnswer(q: Question, raw: string | undefined | null): string {
  const value = (raw ?? "").trim();
  if (!value) return "";
  switch (q.kind) {
    case "money":
      return formatMoney(value);
    case "number":
      return Number.isFinite(Number(value)) ? Number(value).toLocaleString("en-US") : value;
    case "choice":
      return labelOf(q.options ?? [], value) ?? value;
    case "multi":
      return parseList(value)
        .map((v) => labelOf(q.options ?? [], v))
        .join(", ");
    case "mix":
      return parseMix(value)
        .map((e) => `${labelOf(q.options ?? [], e.value)} ${e.share}%`)
        .join(", ");
    default:
      return value;
  }
}
