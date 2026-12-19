"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { BoardSlot } from "../../lib/board";
import { BOARD_LABEL_MAX, BOARD_TITLE_MAX, BOARD_VIDEO_MAX_BYTES, BOARD_VIDEO_TYPE, CARD_LINE_MAX } from "../../lib/board-places";
import { clearBoardSlot, createBoardVideoUploadUrl, saveBoardSlot, saveCardLine, swapBoardSlots } from "../actions";
import { Notice } from "../stories/[id]/Notice";

export type StoryOption = { id: string; label: string; live: boolean };
/** The text of the story card on a spot. line: written by the admin, empty when automatic. */
type Card = { slug: string; title: string; line: string; autoLine: string };
/** One spot of the home page board. place null: fixed, can't be changed here. card null: no story hangs there. */
type MapSpot = { place: number | null; x: number; y: number; name: string; isVideo: boolean; movable: boolean; card: Card | null };

/** Size of the board on the home page in px, and of a note on it. */
const BOARD = { width: 1280, height: 980, note: 192 };
const percent = (part: number, whole: number) => `${(part / whole) * 100}%`;

/** The board in small, and below it the one place that was clicked. */
export function BoardEditor({ map, slots, stories }: { map: MapSpot[]; slots: BoardSlot[]; stories: StoryOption[] }) {
  const [selected, setSelected] = useState<number | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragged, setDragged] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [moving, setMoving] = useState(false);
  const slot = slots.find((s) => s.slot === selected) ?? null;
  const selectedSpot = selected == null ? undefined : map.find((s) => s.place === selected);

  function select(place: number) {
    setSelected(place);
    setSaved(null);
    setError(null);
  }

  async function drop(to: number) {
    const from = dragged;
    setDragged(null);
    setOver(null);
    if (from == null || from === to) return;
    setSelected(null);
    setSaved(null);
    setError(null);
    setMoving(true);
    try {
      const res = await swapBoardSlots(from, to);
      if (res.ok) setSaved(`✓ Moved from place ${from} to place ${to}. It's on the home page.`);
      else setError(res.error);
    } catch (err) {
      console.error(err);
      setError("Moving failed. Try again.");
    } finally {
      setMoving(false);
    }
  }

  return (
    <>
      <div
        aria-busy={moving}
        className={`relative w-full max-w-3xl rounded-2xl border-2 border-purple-900/20 bg-mist ${moving ? "pointer-events-none opacity-60" : ""}`}
        style={{ aspectRatio: `${BOARD.width} / ${BOARD.height}` }}
      >
        {map.map((spot, i) => {
          const style = {
            left: percent(spot.x + BOARD.width / 2, BOARD.width),
            top: percent(spot.y, BOARD.height),
            width: percent(BOARD.note, BOARD.width),
          };
          const name = <span className="line-clamp-2 text-xs leading-tight max-sm:hidden">{spot.name}</span>;
          const { place } = spot;
          if (place == null) {
            return (
              <div key={i} style={{ ...style, height: "11%" }} className="absolute overflow-hidden rounded-lg bg-purple-900/10 p-1.5 text-purple-900/75">
                {name}
              </div>
            );
          }
          const isSelected = place === selected;
          const isPinned = slots.some((s) => s.slot === place);
          return (
            // Not a <button>: Firefox doesn't let those be dragged.
            <div
              key={i}
              role="button"
              tabIndex={0}
              draggable={spot.movable}
              onDragStart={(e) => {
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", String(place)); // Firefox needs some data
                setDragged(place);
              }}
              onDragEnd={() => {
                setDragged(null);
                setOver(null);
              }}
              onDragOver={(e) => {
                if (dragged == null || dragged === place) return;
                e.preventDefault(); // allows the drop
                setOver(place);
              }}
              onDragLeave={() => setOver((o) => (o === place ? null : o))}
              onDrop={(e) => {
                e.preventDefault();
                void drop(place);
              }}
              onKeyDown={(e) => {
                if (e.key !== "Enter" && e.key !== " ") return;
                e.preventDefault();
                select(place);
              }}
              aria-pressed={isSelected}
              aria-label={`Place ${place}: ${spot.name}${isPinned ? ", chosen by you" : ", automatic"}`}
              onClick={() => select(place)}
              style={{ ...style, height: "17%" }}
              className={`absolute flex flex-col items-start gap-0.5 overflow-hidden rounded-lg border-2 p-1.5 text-left select-none ${
                spot.movable ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"
              } ${dragged === place ? "opacity-40" : ""} ${
                isPinned ? "bg-lime-300" : "bg-white hover:bg-lime-50"
              } ${isSelected || over === place ? "border-purple-600 ring-2 ring-purple-600" : "border-purple-900/20"}`}
            >
              {spot.movable && (
                <svg viewBox="0 0 10 16" className="absolute top-2 right-2 h-3.5 text-purple-900/50 max-sm:hidden" fill="currentColor" aria-hidden="true">
                  {[2, 8, 14].flatMap((y) => [2, 8].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.5" />))}
                </svg>
              )}
              <span className="text-lg leading-none font-extrabold">
                {place}
                {spot.isVideo && <span className="ml-1.5 text-xs font-semibold max-sm:hidden">Video</span>}
              </span>
              {name}
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-sm text-purple-900/75">
        Green: chosen by you. White: automatic. Gray: always stays there. On phones, places 1 to 8 come one after the other.
      </p>

      <div className="mt-6 max-w-3xl">
        <Notice text={moving ? "Moving…" : (saved ?? undefined)} error={error ?? undefined} />
        {selectedSpot?.card && (
          <CardTextForm
            key={`${selectedSpot.card.slug}-${selectedSpot.card.line}`}
            name={selectedSpot.name}
            card={selectedSpot.card}
            onSaved={setSaved}
          />
        )}
        {selected != null && (
          <PlaceForm
            // Starts fresh for another place and after every save.
            key={`${selected}-${slot?.updated_at ?? "auto"}`}
            place={selected}
            slot={slot}
            stories={stories}
            onSaved={setSaved}
          />
        )}
      </div>
    </>
  );
}

/** The big line on the card of the story that hangs on the clicked place. It belongs to the story, so it moves along. */
function CardTextForm({ name, card, onSaved }: { name: string; card: Card; onSaved: (message: string | null) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const line = String(new FormData(e.currentTarget).get("line") ?? "").trim();
    setError(null);
    onSaved(null);
    setBusy(true);
    try {
      const res = await saveCardLine(card.slug, line);
      if (res.ok) onSaved(line ? `✓ The card of ${name} now says "${line}".` : `✓ The card of ${name} is automatic.`);
      else setError(res.error);
    } catch (err) {
      console.error(err);
      setError("Saving failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mb-5 flex flex-col items-start gap-5 rounded-2xl border-2 border-purple-900/20 bg-white p-6">
      <h2 className="text-xl font-extrabold">Text on the card: {name}</h2>
      <div className="rounded-xl bg-mist px-4 py-3">
        <p className="text-sm text-purple-900/75">On the card now</p>
        <p className="text-xl font-extrabold break-words text-purple-600">{card.line || card.autoLine || "No big line"}</p>
        <p className="text-sm font-bold">{card.title}</p>
      </div>
      <label className="flex w-full flex-col gap-1">
        <span className="text-sm font-semibold">Your own big line</span>
        <input name="line" maxLength={CARD_LINE_MAX} defaultValue={card.line} placeholder={card.autoLine} className="field py-2.5" />
        <span className="text-sm text-purple-900/75">
          Replaces the whole purple line. Short is best: about 15 characters fit in one row. Leave empty for automatic
          {card.autoLine && <>: {card.autoLine}</>}.
        </span>
      </label>
      {error && (
        <p role="alert" className="w-full rounded-xl bg-red-50 px-4 py-3 text-base text-red-800">
          {error}
        </p>
      )}
      <button className="btn-primary px-5 py-2.5" disabled={busy}>
        {busy ? "Saving…" : "Save text"}
      </button>
    </form>
  );
}

type Kind = "auto" | "story" | "video";
const KINDS: { value: Kind; label: string }[] = [
  { value: "auto", label: "Automatic" },
  { value: "story", label: "Story" },
  { value: "video", label: "Video" },
];

function PlaceForm({
  place,
  slot,
  stories,
  onSaved,
}: {
  place: number;
  slot: BoardSlot | null;
  stories: StoryOption[];
  onSaved: (message: string | null) => void;
}) {
  const [kind, setKind] = useState<Kind>(slot?.kind ?? "auto");
  const [file, setFile] = useState<{ file: File; url: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => {
    if (file) URL.revokeObjectURL(file.url);
  }, [file]);

  // A hidden story stays in the list only where it is already chosen.
  const options = stories.filter((s) => s.live || s.id === slot?.post_id);
  const videoUrl = file?.url ?? slot?.video_url;

  function pick(input: HTMLInputElement) {
    const picked = input.files?.[0];
    if (!picked) return;
    const problem =
      picked.type !== BOARD_VIDEO_TYPE
        ? "Please choose an MP4 video."
        : picked.size > BOARD_VIDEO_MAX_BYTES
          ? "The video must be 10 MB or smaller."
          : null;
    setError(problem);
    if (problem) input.value = "";
    setFile(problem ? null : { file: picked, url: URL.createObjectURL(picked) });
  }

  /** Uploads the picked file, or keeps the one that is already there. */
  async function videoPath(): Promise<string> {
    if (!file) {
      if (slot?.video_path) return slot.video_path;
      throw new Error("Choose a video first.");
    }
    setBusy("Uploading…");
    const res = await createBoardVideoUploadUrl({ type: file.file.type, size: file.file.size });
    if (!res.ok) throw new Error(res.error);
    const body = new FormData();
    body.append("cacheControl", "31536000"); // paths are unique per upload, so cache for a year
    body.append("", file.file);
    const put = await fetch(res.signedUrl, { method: "PUT", headers: { "x-upsert": "false" }, body });
    if (!put.ok) throw new Error("The upload failed. Try again.");
    return res.path;
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "");
    setError(null);
    onSaved(null);
    setBusy("Saving…");
    try {
      const res =
        kind === "auto"
          ? await clearBoardSlot(place)
          : kind === "story"
            ? await saveBoardSlot({ place, kind, postId: text("story") })
            : await saveBoardSlot({
                place,
                kind,
                path: await videoPath(),
                title: text("title"),
                label: text("label"),
                postId: text("opens") || null,
              });
      if (!res.ok) throw new Error(res.error);
      onSaved(kind === "auto" ? `✓ Place ${place} is automatic.` : `✓ Place ${place} is saved and on the home page.`);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Saving failed. Try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col items-start gap-5 rounded-2xl border-2 border-purple-900/20 bg-white p-6">
      <h2 className="text-xl font-extrabold">Place {place}</h2>
      <fieldset className="flex flex-wrap gap-5" disabled={busy != null}>
        <legend className="sr-only">What hangs here</legend>
        {KINDS.map((k) => (
          <label key={k.value} className="flex cursor-pointer items-center gap-2 text-base font-semibold">
            <input
              type="radio"
              name="kind"
              value={k.value}
              checked={kind === k.value}
              onChange={() => setKind(k.value)}
              className="h-4 w-4 accent-purple-600"
            />
            {k.label}
          </label>
        ))}
      </fieldset>

      {kind === "story" && (
        <label className="flex w-full flex-col gap-1">
          <span className="text-sm font-semibold">Story</span>
          <select name="story" required defaultValue={slot?.kind === "story" ? (slot.post_id ?? "") : ""} className="field py-2.5">
            <option value="">Choose a story</option>
            <StoryOptions options={options} />
          </select>
        </label>
      )}

      {kind === "video" && (
        <>
          <label className="flex w-full flex-col gap-1">
            <span className="text-sm font-semibold">Video file</span>
            <input type="file" accept={BOARD_VIDEO_TYPE} onChange={(e) => pick(e.target)} className="text-base" />
            <span className="text-sm text-purple-900/75">MP4, landscape, 5 to 15 seconds, at most 10 MB. It plays without sound.</span>
          </label>
          {videoUrl && <video key={videoUrl} src={videoUrl} muted loop autoPlay playsInline className="aspect-video w-64 rounded-lg object-cover" />}
          <label className="flex w-full flex-col gap-1">
            <span className="text-sm font-semibold">Title</span>
            <input name="title" required maxLength={BOARD_TITLE_MAX} defaultValue={slot?.title ?? ""} className="field py-2.5" />
          </label>
          <label className="flex w-full flex-col gap-1">
            <span className="text-sm font-semibold">Small line above the title (optional)</span>
            <input name="label" maxLength={BOARD_LABEL_MAX} defaultValue={slot?.label ?? ""} placeholder="Laptop life" className="field py-2.5" />
          </label>
          <label className="flex w-full flex-col gap-1">
            <span className="text-sm font-semibold">A click opens</span>
            <select name="opens" defaultValue={slot?.kind === "video" ? (slot.post_id ?? "") : ""} className="field py-2.5">
              <option value="">All stories</option>
              <StoryOptions options={options} />
            </select>
          </label>
        </>
      )}

      {error && (
        <p role="alert" className="w-full rounded-xl bg-red-50 px-4 py-3 text-base text-red-800">
          {error}
        </p>
      )}
      <button className="btn-primary px-5 py-2.5" disabled={busy != null}>
        {busy ?? "Save"}
      </button>
    </form>
  );
}

function StoryOptions({ options }: { options: StoryOption[] }) {
  return options.map((s) => (
    <option key={s.id} value={s.id}>
      {s.live ? s.label : `${s.label}, hidden`}
    </option>
  ));
}
