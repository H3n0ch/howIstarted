import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "../../lib/admin";
import { getAdminClient, isSupabaseConfigured } from "../../lib/supabase";
import { revenueRange, STATUSES, type Application } from "../../lib/story";
import { logout } from "../actions";
import { CHANNELS, labelOf, PRODUCT_TYPES, TOOLS, values } from "../../lib/taxonomy";
import { StatusBadge } from "./StatusBadge";

export default function AdminStoriesPage({ searchParams }: PageProps<"/admin/stories">) {
  return (
    <Suspense fallback={<p className="text-purple-900/60">Loading…</p>}>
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

async function Stories({ searchParams }: { searchParams: PageProps<"/admin/stories">["searchParams"] }) {
  await requireAdmin();
  const p = parseParams(await searchParams);

  let rows: Row[] = [];
  let total: number | null = null;
  let loadError: string | null = null;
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
          Stories{total != null && <span className="ml-3 text-lg font-semibold text-purple-900/50">{total}</span>}
        </h1>
        <form action={logout}>
          <button className="text-sm text-purple-900/60 underline hover:text-purple-600">Log out</button>
        </form>
      </div>

      <nav className="mt-6 flex flex-wrap gap-2" aria-label="Filter by status">
        {statusFilters.map((f) => {
          const active = f.value === p.status;
          return (
            <Link
              key={f.label}
              href={href(p, { status: f.value })}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold capitalize ${
                active ? "bg-purple-600 text-white" : "bg-white text-purple-900 hover:bg-lime-300"
              }`}
            >
              {f.label}
            </Link>
          );
        })}
      </nav>

      {/* Plain GET form: filters end up in the URL, so every view can be bookmarked. */}
      <form method="get" action="/admin/stories" className="mt-4 flex flex-wrap items-end gap-3 text-sm">
        {p.status && <input type="hidden" name="status" value={p.status} />}
        {p.sort !== "date" && <input type="hidden" name="sort" value={p.sort} />}
        {p.dir !== "desc" && <input type="hidden" name="dir" value={p.dir} />}
        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold uppercase tracking-wider text-purple-900/60">Search</span>
          <input
            name="q"
            defaultValue={p.q}
            placeholder="Name, product, email"
            className="w-56 rounded-xl border border-purple-900/15 bg-white px-3 py-2"
          />
        </label>
        <Select name="type" label="Type" value={p.type} options={PRODUCT_TYPES} />
        <Select name="channel" label="First customer via" value={p.channel} options={CHANNELS} />
        <Select name="tool" label="Built with" value={p.tool} options={TOOLS} />
        <button className="rounded-xl bg-purple-600 px-4 py-2 font-semibold text-white hover:bg-purple-700">Apply</button>
        {filtered && (
          <Link href={href(p, { type: null, channel: null, tool: null, q: "" })} className="py-2 text-purple-900/60 underline hover:text-purple-600">
            Reset
          </Link>
        )}
      </form>

      {loadError && <p className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{loadError}</p>}

      <div className="mt-6 overflow-x-auto rounded-2xl bg-white shadow-sm">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="border-b border-purple-900/10 text-xs uppercase tracking-wider text-purple-900/60">
            <tr>
              {columns.map((c) => {
                const active = p.sort === c.key;
                // First click: newest / biggest / Z first for date, revenue, completed; A first for text.
                const firstDir = c.key === "date" || c.key === "revenue" || c.key === "completed" ? "desc" : "asc";
                const dir = active ? (p.dir === "asc" ? "desc" : "asc") : firstDir;
                return (
                  <th key={c.key} className="px-4 py-3" aria-sort={active ? (p.dir === "asc" ? "ascending" : "descending") : undefined}>
                    <Link href={href(p, { sort: c.key, dir })} className={`hover:text-purple-600 ${active ? "text-purple-900" : ""}`}>
                      {c.label}
                      {active && <span aria-hidden> {p.dir === "asc" ? "↑" : "↓"}</span>}
                    </Link>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-purple-900/5 last:border-0 hover:bg-lime-50">
                <td className="px-4 py-3">
                  <Link href={`/admin/stories/${r.id}`} className="font-semibold hover:text-purple-600 hover:underline">
                    {r.name}
                  </Link>
                  <div className="text-xs text-purple-900/50">{r.email}</div>
                </td>
                <td className="px-4 py-3">{r.product_name}</td>
                <td className="px-4 py-3">{labelOf(PRODUCT_TYPES, r.product_type) ?? "n/a"}</td>
                <td className="px-4 py-3">{labelOf(CHANNELS, r.first_customer_channel) ?? "n/a"}</td>
                <td className="px-4 py-3 whitespace-nowrap">{revenueRange(r.revenue_monthly_usd)}</td>
                <td className="px-4 py-3">{r.questionnaire_completed_at ? "Yes" : "No"}</td>
                <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                <td className="px-4 py-3 whitespace-nowrap">{r.created_at.slice(0, 10)}</td>
              </tr>
            ))}
            {rows.length === 0 && !loadError && (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-purple-900/60">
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
      <span className="text-xs font-semibold uppercase tracking-wider text-purple-900/60">{label}</span>
      <select name={name} defaultValue={value ?? ""} className="rounded-xl border border-purple-900/15 bg-white px-3 py-2">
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
