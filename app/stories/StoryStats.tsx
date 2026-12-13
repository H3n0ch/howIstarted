import type { PublicPost } from "../lib/posts";

function median(values: number[]) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

/** Only public fields: revenue_monthly_usd is already null when the founder kept it private. */
function storyStats(posts: PublicPost[]) {
  const days = median(posts.flatMap((p) => (p.days_to_first_customer != null ? [p.days_to_first_customer] : [])));
  const mrr = median(posts.flatMap((p) => (p.revenue_monthly_usd != null ? [p.revenue_monthly_usd] : [])));
  return [
    { value: String(posts.length), label: "stories published" },
    days != null && { value: `${days} days`, label: "median time to the first paying customer" },
    mrr != null && { value: `$${mrr.toLocaleString("en-US")}`, label: "median monthly revenue (public numbers)" },
  ].filter((s): s is { value: string; label: string } => Boolean(s));
}

/** Below this many stories the strip stays hidden, so thin numbers don't look weak. */
const STATS_MIN_POSTS = 5;

export function StoryStats({ posts, className = "" }: { posts: PublicPost[]; className?: string }) {
  if (posts.length < STATS_MIN_POSTS) return null;
  return (
    <dl className={`card-luxe grid divide-y divide-lime-500/30 rounded-3xl sm:grid-cols-3 sm:divide-x sm:divide-y-0 ${className}`}>
      {storyStats(posts).map((s) => (
        <div key={s.label} className="flex flex-col-reverse px-6 py-6 sm:px-8">
          <dt className="mt-1 text-sm text-purple-900/70">{s.label}</dt>
          <dd className="text-3xl font-extrabold tracking-tight text-purple-600">{s.value}</dd>
        </div>
      ))}
    </dl>
  );
}
