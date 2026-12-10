import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "his_admin";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

/** The cookie holds an HMAC derived from ADMIN_PASSWORD, never the password itself. Changing the password logs everyone out. */
function sessionValue() {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) return null;
  return createHmac("sha256", pw).update("howistarted-admin-session-v1").digest("hex");
}

function safeEqual(a: string, b: string) {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export async function isAdmin() {
  const expected = sessionValue();
  if (!expected) return false;
  const value = (await cookies()).get(COOKIE)?.value;
  return Boolean(value) && safeEqual(value!, expected);
}

export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}

/** Server functions only (cookies can't be set while rendering). */
export async function startAdminSession(password: string) {
  const pw = process.env.ADMIN_PASSWORD;
  const value = sessionValue();
  if (!pw || !value || !safeEqual(password, pw)) return false;
  (await cookies()).set(COOKIE, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
  return true;
}

export async function endAdminSession() {
  (await cookies()).delete(COOKIE);
}
