import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "../../lib/admin";
import { getAdminClient, isSupabaseConfigured } from "../../lib/supabase";
import { revenueRange, STATUSES, type Application } from "../../lib/story";
import { logout, setPostVisible } from "../actions";
import { CHANNELS, labelOf, PRODUCT_TYPES, TOOLS, values } from "../../lib/taxonomy";
import { SubmitButton } from "./[id]/SubmitButton";
import { StatusBadge } from "./StatusBadge";

export default function AdminStoriesPage({ searchParams }: PageProps<"/admin/stories">) {
  return (
    <Suspense fallback={<p className="text-purple-900/75">Loading…</p>}>
      <Stories searchParams={searchParams} />
    </Suspense>
  );
}

type Row = Pick<
  Application,
  | "id"
  | "name"
  | "email"
  | "product_name"
  | "revenue_monthly_usd"
  | "status"
  | "created_at"
  | "questionnaire_completed_at"
  | "product_type"
  | "first_customer_channel"
>;

/** Columns the table can be sorted by: URL key -> DB column. */
const SORTS = {
  date: "created_at",
  name: "name",
  product: "product_name",
  type: "product_type",
  channel: "first_customer_channel",
  revenue: "revenue_monthly_usd",
  completed: "questionnaire_completed_at",
  status: "status",
} as const;
type SortKey = keyof typeof SORTS;

type Params = {
  status: string | null;
  type: string | null;
  channel: string | null;
  tool: string | null;
  q: string;
  sort: SortKey;
  dir: "asc" | "desc";
};

function one(v: string | string[] | undefined) {
  return typeof v === "string" ? v : "";
}

function allowed(v: string, list: readonly string[]) {
  return list.includes(v) ? v : null;
}

function parseParams(sp: Record<string, string | string[] | undefined>): Params {
  const sort = one(sp.sort);
  return {
    status: allowed(one(sp.status), STATUSES),
    type: allowed(one(sp.type), values(PRODUCT_TYPES)),
    channel: allowed(one(sp.channel), values(CHANNELS)),
    tool: allowed(one(sp.tool), values(TOOLS)),
    q: one(sp.q).trim().slice(0, 100),
    sort: sort in SORTS ? (sort as SortKey) : "date",
    dir: one(sp.dir) === "asc" ? "asc" : "desc",
  };
}

/** Builds /admin/stories?… from the current params plus overrides; drops empty values and defaults. */
function href(p: Params, patch: Partial<Params> = {}) {
  const next = { ...p, ...patch };
  const qs = new URLSearchParams();
  for (const k of ["status", "type", "channel", "tool", "q"] as const) {
    if (next[k]) qs.set(k, next[k]!);
  }
  if (next.sort !== "date") qs.set("sort", next.sort);
  if (next.dir !== "desc") qs.set("dir", next.dir);
  const s = qs.toString();
  return s ? `/admin/stories?${s}` : "/admin/stories";
}

/** From here on, sponsors get a pitch. */
const SUBSCRIBER_GOAL = 500;

/**
 * The one number that counts. Founders who apply are added automatically, so they are named separately.
 * Null when the lookup fails: then only this line is missing.
 */
async function subscriberCounts() {
  const count = async (confirmed: boolean, applied?: boolean) => {
    let q = getAdminClient().from("subscribers").select("id", { count: "exact", head: true }).eq("confirmed", confirmed);
    if (applied) q = q.eq("source", "apply");
    const { count: n, error } = await q;
    if (error || n == null) throw new Error(error?.message || "no count");
    return n;
  };
  try {
    const [total, applied, unconfirmed] = await Promise.all([count(true), count(true, true), count(false)]);
    return { total, applied, unconfirmed };
  } catch (e) {
    console.error("[admin] subscriber count failed (non-fatal):", e);
    return null;
  }
}

async function Stories({ searchParams }: { searchParams: PageProps<"/admin/stories">["searchParams"] }) {
  await requireAdmin();
  const p = parseParams(await searchParams);

  let rows: Row[] = [];
  let total: number | null = null;
  let loadError: string | null = null;
  /** Application id -> its article, if that is online now or was before (then it is hidden). */
  let articles = new Map<string, { slug: string; live: boolean }>();
  const subscribers = isSupabaseConfigured() ? await subscriberCounts() : null;
  if (!isSupabaseConfigured()) {
    loadError = "Supabase is not configured: SUPABASE_SERVICE_ROLE_KEY is missing in .env.local.";
  } else {
    let q = getAdminClient()
      .from("applications")
      .select(
        "id, name, email, product_name, revenue_monthly_usd, status, created_at, questionnaire_completed_at, product_type, first_customer_channel",
        { count: "exact" },
      )
      .order(SORTS[p.sort], { ascending: p.dir === "asc", nullsFirst: false })
      .order("created_at", { ascending: false })
      .limit(500);
    if (p.status) q = q.eq("status", p.status);
    if (p.type) q = q.eq("product_type", p.type);
    if (p.channel) q = q.eq("first_customer_channel", p.channel);
    if (p.tool) q = q.contains("tools", [p.tool]);
    if (p.q) {
      // Strip characters that have meaning in a PostgREST filter string.
      const term = p.q.replace(/[,()%*\\"']/g, " ").trim();
      if (term) q = q.or(`name.ilike.%${term}%,product_name.ilike.%${term}%,email.ilike.%${term}%`);
    }
    const { data, error, count } = await q;
    if (error) loadError = error.message;
    rows = (data ?? []) as Row[];
    total = count;

    const posts = await getAdminClient().from("posts").select("application_id, slug, status").not("published_at", "is", null);
    if (posts.error) loadError ??= `Could not check which stories are live: ${posts.error.message}`;
    articles = new Map((posts.data ?? []).map((post) => [post.application_id, { slug: post.slug, live: post.status === "published" }]));
  }

  const statusFilters = [{ label: "All", value: null }, ...STATUSES.map((s) => ({ label: s, value: s }))];
  const filtered = Boolean(p.type || p.channel || p.tool || p.q);

  const columns: { key: SortKey; label: string }[] = [
    { key: "name", label: "Name" },
    { key: "product", label: "Product" },
    { key: "type", label: "Type" },
    { key: "channel", label: "First customer via" },
    { key: "revenue", label: "Revenue" },
    { key: "completed", label: "Completed" },
    { key: "status", label: "Status" },
    { key: "date", label: "Date" },
  ];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-extrabold">
          Stories{total != null && <span className="ml-3 text-lg font-semibold text-purple-900/75">{total}</span>}
        </h1>
        <div className="flex items-center gap-6">
          <Link href="/admin/board" className="btn-secondary px-5 py-2">
            Storyboard
          </Link>
          <form action={logout}>
            <button className="text-base text-purple-900/75 underline hover:text-purple-600">Log out</button>
          </form>
        </div>
      </div>

      {subscribers && (
        <p className="mt-2 text-base text-purple-900/75">
          <strong className="font-bold text-purple-900">{subscribers.total} of {SUBSCRIBER_GOAL} subscribers</strong>
          {" · "}
          {subscribers.total - subscribers.applied} signed up, {subscribers.applied} came with an application
          {subscribers.unconfirmed > 0 && ` · ${subscribers.unconfirmed} not confirmed yet`}
        </p>
      )}

      <nav className="mt-6 flex flex-wrap gap-2" aria-label="Filter by status">
        {statusFilters.map((f) => {
          const active = f.value === p.status;
          return (
            <Link
              key={f.label}
              href={href(p, { status: f.value })}
              className={`rounded-full border-2 px-4 py-1.5 text-base font-semibold capitalize ${
                active ? "border-purple-600 bg-purple-600 text-white" : "border-purple-900/20 bg-white text-purple-900 hover:bg-lime-300"
              }`}
            >
              {f.label}
            </Link>
          );
        })}
      </nav>

      {/* Plain GET form: filters end up in the URL, so every view can be bookmarked. */}
      <form method="get" action="/admin/stories" className="mt-4 flex flex-wrap items-end gap-3 text-base">
        {p.status && <input type="hidden" name="status" value={p.status} />}
        {p.sort !== "date" && <input type="hidden" name="sort" value={p.sort} />}
        {p.dir !== "desc" && <input type="hidden" name="dir" value={p.dir} />}
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-purple-900/75">Search</span>
          <input
            name="q"
            defaultValue={p.q}
            placeholder="Name, product, email"
            className="field w-72 max-w-full py-2.5"
          />
        </label>
        <button className="btn-primary px-5 py-2.5">Search</button>
        <details className="w-full" open={Boolean(p.type || p.channel || p.tool)}>
          <summary className="cursor-pointer font-semibold text-purple-600">More filters</summary>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            <Select name="type" label="Type" value={p.type} options={PRODUCT_TYPES} />
            <Select name="channel" label="First customer via" value={p.channel} options={CHANNELS} />
            <Select name="tool" label="Built with" value={p.tool} options={TOOLS} />
            <button className="btn-secondary px-5 py-2">Apply</button>
          </div>
        </details>
        {filtered && (
          <Link href={href(p, { type: null, channel: null, tool: null, q: "" })} className="py-2 text-purple-900/75 underline hover:text-purple-600">
            Reset
          </Link>
        )}
      </form>

      {loadError && <p className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-base text-red-800">{loadError}</p>}

      <div className="mt-6 overflow-x-auto rounded-2xl border-2 border-purple-900/20 bg-white">
        <table className="w-full min-w-[900px] text-left text-base">
          <thead className="border-b-2 border-purple-900/10 bg-mist text-sm text-purple-900/75">
            <tr>
              {columns.flatMap((c) => {
                const active = p.sort === c.key;
                // First click: newest / biggest / Z first for date, revenue, completed; A first for text.
                const firstDir = c.key === "date" || c.key === "revenue" || c.key === "completed" ? "desc" : "asc";
                const dir = active ? (p.dir === "asc" ? "desc" : "asc") : firstDir;
                const header = (
                  <th key={c.key} className="px-4 py-4" aria-sort={active ? (p.dir === "asc" ? "ascending" : "descending") : undefined}>
                    <Link href={href(p, { sort: c.key, dir })} className={`hover:text-purple-600 ${active ? "text-purple-900" : ""}`}>
                      {c.label}
                      {active && <span aria-hidden> {p.dir === "asc" ? "↑" : "↓"}</span>}
                    </Link>
                  </th>
                );
                // The Show/Hide button sits right after the name, so it is visible without scrolling sideways.
                return c.key === "name" ? [header, <th key="site" className="px-4 py-4 whitespace-nowrap">On the site</th>] : [header];
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const article = articles.get(r.id);
              return (
              <tr key={r.id} className="border-b border-purple-900/10 last:border-0 hover:bg-lime-50">
                <td className="px-4 py-4">
                  <Link href={`/admin/stories/${r.id}`} className="text-lg font-bold text-purple-600 hover:underline">
                    {r.name}
                  </Link>
                  {article?.live && <LiveBadge slug={article.slug} name={r.name} />}
                  <div className="text-sm text-purple-900/75">{r.email}</div>
                </td>
                <td className="px-4 py-4 whitespace-nowrap">
                  {article ? <VisibilityButton id={r.id} live={article.live} /> : <span className="text-purple-900/75">Not published</span>}
                </td>
                <td className="px-4 py-4">{r.product_name}</td>
                <td className="px-4 py-4">{labelOf(PRODUCT_TYPES, r.product_type) ?? "n/a"}</td>
                <td className="px-4 py-4">{labelOf(CHANNELS, r.first_customer_channel) ?? "n/a"}</td>
                <td className="px-4 py-4 whitespace-nowrap">{revenueRange(r.revenue_monthly_usd)}</td>
                <td className="px-4 py-4">{r.questionnaire_completed_at ? "Yes" : "No"}</td>
                <td className="px-4 py-4"><StatusBadge status={r.status} /></td>
                <td className="px-4 py-4 whitespace-nowrap">{r.created_at.slice(0, 10)}</td>
              </tr>
              );
            })}
            {rows.length === 0 && !loadError && (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-purple-900/75">
                  {filtered || p.status ? "No applications match these filters." : "No applications yet."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Takes a story off the site or puts it back, without deleting anything. */
function VisibilityButton({ id, live }: { id: string; live: boolean }) {
  return (
    <form action={setPostVisible} className="flex items-center gap-3">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="show" value={live ? "0" : "1"} />
      <span className={live ? "font-semibold" : "text-purple-900/75"}>{live ? "Shown" : "Hidden"}</span>
      <SubmitButton pendingText="…" className="btn-secondary px-4 py-1.5" confirm={live ? undefined : "Put this story back on the site?"}>
        {live ? "Hide" : "Show"}
      </SubmitButton>
    </form>
  );
}

/** Shown next to the name once the article is published. Opens the public story. */
function LiveBadge({ slug, name }: { slug: string; name: string }) {
  return (
    <Link
      href={`/stories/${slug}`}
      target="_blank"
      title="Published. Open the live story"
      aria-label={`Published: open ${name}'s live story`}
      className="ml-2 inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-lime-300 px-2.5 py-0.5 align-middle text-xs font-semibold text-purple-900 hover:bg-lime-500"
    >
      <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M3 8.5l3.5 3.5L13 4.5" />
      </svg>
      Live
    </Link>
  );
}

function Select({
  name,
  label,
  value,
  options,
}: {
  name: string;
  label: string;
  value: string | null;
  options: readonly { value: string; label: string }[];
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-sm font-semibold text-purple-900/75">{label}</span>
      <select name={name} defaultValue={value ?? ""} className="field py-2.5">
        <option value="">All</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
