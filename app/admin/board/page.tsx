import Link from "next/link";
import { Suspense } from "react";
import { autoLineText, boardMap, boardNotes, type Note } from "../../components/PinBoard";
import { requireAdmin } from "../../lib/admin";
import { getCardLines, loadBoardSlots } from "../../lib/board";
import { forBoard, getPublishedPosts } from "../../lib/posts";
import { getAdminClient, isSupabaseConfigured } from "../../lib/supabase";
import { Notice } from "../stories/[id]/Notice";
import { BoardEditor, type StoryOption } from "./BoardEditor";

export default function AdminBoardPage() {
  return (
    <Suspense fallback={<p className="text-purple-900/75">Loading…</p>}>
      <Board />
    </Suspense>
  );
}

function noteName(note: Note) {
  if (note.kind === "story") return note.post.product_name;
  if (note.kind === "newsletter") return "Newsletter";
  if (note.kind === "pick") return "Featured this week";
  return note.title;
}

async function Board() {
  await requireAdmin();
  if (!isSupabaseConfigured()) return <Notice error="Supabase is not configured." />;

  const [{ slots, error }, posts, lines, stories] = await Promise.all([
    loadBoardSlots(),
    getPublishedPosts(),
    getCardLines(),
    getAdminClient()
      .from("posts")
      .select("id, status, applications(name, product_name)")
      .not("published_at", "is", null)
      .order("published_at", { ascending: false }),
  ]);
  const notes = await boardNotes(forBoard(posts), slots, lines);

  type Row = { id: string; status: string; applications: { name: string; product_name: string } | null };
  const options: StoryOption[] = ((stories.data ?? []) as unknown as Row[]).map((s) => ({
    id: s.id,
    label: s.applications ? `${s.applications.product_name} (${s.applications.name})` : s.id,
    live: s.status === "published",
  }));

  return (
    <div>
      <Link href="/admin/stories" className="text-base text-purple-900/75 underline hover:text-purple-600">
        ← Stories
      </Link>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-extrabold">Storyboard</h1>
        <Link href="/" target="_blank" className="font-semibold text-purple-600 underline">
          View home page →
        </Link>
      </div>
      <p className="mt-2 mb-6 text-base text-purple-900/75"><strong className="text-purple-900">Drag</strong> a card onto another place to swap the two.{" "}
        <strong className="text-purple-900">Click</strong> a card to change its text or what hangs there.</p>
      <Notice error={error ?? stories.error?.message} />
      <BoardEditor
        map={boardMap.map((spot, i) => {
          const note = notes[i];
          return {
            ...spot,
            name: noteName(note),
            isVideo: note.kind === "video",
            // Placeholders live in the code, so they can be replaced but not moved.
            movable: note.kind === "story" || slots.some((s) => s.slot === spot.place && s.kind === "video"),
            card:
              note.kind === "story"
                ? { slug: note.post.slug, title: note.post.title, line: note.line ?? "", autoLine: autoLineText(note.post) }
                : null,
          };
        })}
        slots={slots}
        stories={options}
      />
    </div>
  );
}
