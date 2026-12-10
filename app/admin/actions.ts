"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { endAdminSession, requireAdmin, startAdminSession } from "../lib/admin";
import { getAdminClient } from "../lib/supabase";
import { STATUSES } from "../lib/story";
import { UUID_RE } from "../story/schema";

export async function login(_prev: { error?: string }, form: FormData): Promise<{ error?: string }> {
  if (!process.env.ADMIN_PASSWORD) return { error: "ADMIN_PASSWORD is not set on the server." };
  const ok = await startAdminSession(String(form.get("password") ?? ""));
  if (!ok) {
    await new Promise((r) => setTimeout(r, 800)); // slow down guessing
    return { error: "Wrong password." };
  }
  redirect("/admin/stories");
}

export async function logout() {
  await endAdminSession();
  redirect("/admin/login");
}

const statusInput = z.object({
  id: z.string().regex(UUID_RE),
  status: z.enum(STATUSES),
});

export async function setStatus(form: FormData) {
  await requireAdmin();
  const parsed = statusInput.safeParse({ id: form.get("id"), status: form.get("status") });
  if (!parsed.success) throw new Error("Invalid status update");

  const { id, status } = parsed.data;
  const { error } = await getAdminClient().from("applications").update({ status }).eq("id", id);
  if (error) throw new Error(`Status update failed: ${error.message}`);
  redirect(`/admin/stories/${id}?updated=${status}`);
}
