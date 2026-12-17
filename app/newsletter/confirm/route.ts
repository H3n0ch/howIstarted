import { NextResponse, type NextRequest } from "next/server";
import { addNewsletterContact } from "../../lib/email";
import { getAdminClient, isSupabaseConfigured } from "../../lib/supabase";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") ?? "";
  const done = new URL("/newsletter/confirmed", req.url);
  const failed = new URL("/newsletter/invalid", req.url);

  if (!UUID_RE.test(token)) return NextResponse.redirect(failed);
  if (!isSupabaseConfigured()) return NextResponse.redirect(done);

  const confirm_ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || null;
  const { data, error } = await getAdminClient()
    .from("subscribers")
    .update({ confirmed: true, confirmed_at: new Date().toISOString(), confirm_token: null, confirm_ip })
    .eq("confirm_token", token)
    .select("email");

  if (error || !data?.length) return NextResponse.redirect(failed);
  await addNewsletterContact(data[0].email);
  return NextResponse.redirect(done);
}
