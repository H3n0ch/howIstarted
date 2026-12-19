import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { POSTS_TAG } from "./posts";
import { getAdminClient, isSupabaseConfigured } from "./supabase";

export const BOARD_BUCKET = "board-videos";
export const BOARD_MIGRATION = "supabase/migrations/20261219120000_board_slots.sql";

export type BoardSlot = {
  slot: number;
  kind: "story" | "video";
  post_id: string | null;
  /** Null while the story is hidden. */
  slug: string | null;
  video_path: string | null;
  video_url: string | null;
  title: string | null;
  label: string | null;
  updated_at: string;
};

type Row = Omit<BoardSlot, "slug" | "video_url"> & { posts: { slug: string; status: string } | null };

/** The table from BOARD_MIGRATION does not exist yet. */
export const isBoardTableMissing = (error: { code?: string }) => error.code === "PGRST205" || error.code === "42P01";

/** Uncached, for the admin. */
export async function loadBoardSlots(): Promise<{ slots: BoardSlot[]; error: string | null }> {
  const db = getAdminClient();
  const { data, error } = await db
    .from("board_slots")
    .select("slot, kind, post_id, video_path, title, label, updated_at, posts(slug, status)")
    .order("slot");
  if (error) {
    return {
      slots: [],
      error: isBoardTableMissing(error) ? `Run ${BOARD_MIGRATION} in the Supabase SQL editor first. Until then nothing can be saved here.` : error.message,
    };
  }
  const slots = (data as unknown as Row[]).map(({ posts, ...row }) => ({
    ...row,
    slug: posts?.status === "published" ? posts.slug : null,
    video_url: row.video_path && db.storage.from(BOARD_BUCKET).getPublicUrl(row.video_path).data.publicUrl,
  }));
  return { slots, error: null };
}

/** What is pinned to a fixed place. Never fatal: without data the board fills itself. */
export async function getBoardSlots(): Promise<BoardSlot[]> {
  "use cache";
  cacheTag(POSTS_TAG);
  cacheLife("hours");
  if (!isSupabaseConfigured()) return [];
  const { slots, error } = await loadBoardSlots();
  if (error) console.error("[board] lookup failed (non-fatal):", error);
  return slots;
}
