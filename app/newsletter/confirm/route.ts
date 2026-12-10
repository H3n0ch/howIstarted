import { NextResponse, type NextRequest } from "next/server";
import { getAdminClient, isSupabaseConfigured } from "../../lib/supabase";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") ?? "";
  const done = new URL("/newsletter/confirmed", req.url);
  const failed = new URL("/newsletter/invalid", req.url);

  if (!UUID_RE.test(token)) return NextResponse.redirect(failed);
  if (!isSupabaseConfigured()) return NextResponse.redirect(done);

  const { data, error } = await getAdminClient()
    .from("subscribers")
    .update({ confirmed: true, confirmed_at: new Date().toISOString(), confirm_token: null })
    .eq("confirm_token", token)
    .select("id");

  if (error || !data?.length) return NextResponse.redirect(failed);
  return NextResponse.redirect(done);
}
