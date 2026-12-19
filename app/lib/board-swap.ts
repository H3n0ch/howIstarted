import "server-only";
import { boardMap, boardNotes } from "../components/PinBoard";
import { loadBoardSlots } from "./board";
import { forBoard, getPublishedPosts } from "./posts";
import { getAdminClient } from "./supabase";

type SlotRow = {
  slot: number;
  kind: "story" | "video";
  post_id: string | null;
  video_path: string | null;
  title: string | null;
  label: string | null;
};

/**
 * Swaps what two places show right now and pins both, also what got there automatically. Placeholders can't be
 * pinned: a place that would get one becomes automatic. Returns an error message, or null when done.
 */
export async function swapBoardPlaces(from: number, to: number): Promise<string | null> {
  const [{ slots, error }, posts] = await Promise.all([loadBoardSlots(), getPublishedPosts()]);
  if (error) return error;
  const notes = await boardNotes(forBoard(posts), slots);
  const db = getAdminClient();

  /** What hangs on `place`, as a row for `target`. Null for a placeholder. */
  async function rowFor(place: number, target: number): Promise<SlotRow | null> {
    const pin = slots.find((s) => s.slot === place);
    if (pin?.kind === "video") {
      return { slot: target, kind: "video", post_id: pin.post_id, video_path: pin.video_path, title: pin.title, label: pin.label };
    }
    const note = notes[boardMap.findIndex((s) => s.place === place)];
    if (note?.kind !== "story") return null;
    const { data } = await db.from("posts").select("id").eq("slug", note.post.slug).maybeSingle();
    return data && { slot: target, kind: "story", post_id: data.id, video_path: null, title: null, label: null };
  }

  const [moved, back] = await Promise.all([rowFor(from, to), rowFor(to, from)]);
  if (!moved) return "A placeholder can't be moved.";

  // Delete first: a story may only be on one place, so the two rows can't simply be overwritten.
  const removed = await db
    .from("board_slots")
    .delete()
    .in("slot", [from, to])
    .select("slot, kind, post_id, video_path, title, label");
  if (removed.error) {
    console.error("[board] swap failed:", removed.error);
    return "Moving failed. Try again.";
  }
  const added = await db.from("board_slots").insert(back ? [moved, back] : [moved]);
  if (added.error) {
    console.error("[board] swap failed, restoring:", added.error);
    if (removed.data.length > 0) await db.from("board_slots").insert(removed.data);
    return "Moving failed. Try again.";
  }
  return null;
}
