"use client";

import { useRef, useState, useSyncExternalStore, type MouseEvent, type PointerEvent, type ReactNode } from "react";

/** x is the note's left edge in px from the middle of the hero, y its top in px. */
type Spot = { x: number; y: number };
/**
 * One note: its tilt and frame classes, and the server-rendered card. With `resetOnLoad` it can be
 * dragged too, but is back in its default spot on every page load.
 */
type Item = { className: string; card: ReactNode; resetOnLoad?: boolean };

/** Just inside half the board's width (max-w-7xl), so a note is never cut off on a narrower screen. */
const HALF_BOARD = 620;
const TOP_GAP = 12;
/** Moving the mouse less than this still counts as a click on the note. */
const DRAG_START_PX = 6;

// The visitor's own layout lives in their browser only: spot index -> new position.
// Change the key when notes swap spots in the plan, or old layouts land on the wrong notes.
const STORAGE_KEY = "his_board_2";
const listeners = new Set<() => void>();
/** Used when the browser blocks localStorage: the layout then lasts until the page is reloaded. */
let fallback: string | null = null;

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function readStored() {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? fallback;
  } catch {
    return fallback;
  }
}

function store(moved: Record<number, Spot> | null) {
  fallback = moved && JSON.stringify(moved);
  try {
    if (fallback === null) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, fallback);
    fallback = null;
  } catch {
    // Keep the in-memory copy.
  }
  listeners.forEach((l) => l());
}

function parseStored(raw: string | null): Record<number, Spot> {
  const moved: Record<number, Spot> = {};
  try {
    for (const [i, spot] of Object.entries(JSON.parse(raw ?? "{}") ?? {})) {
      const { x, y } = (spot ?? {}) as Partial<Spot>;
      if (Number.isFinite(x) && Number.isFinite(y)) moved[Number(i)] = { x: x!, y: y! };
    }
  } catch {
    // Unreadable: default layout.
  }
  return moved;
}

/**
 * The notes around the hero text (xl and up). Anyone can drag a note to a new spot with the
 * mouse; a plain click still opens it. The layout is remembered per spot, not per note, so it
 * stays when the notes are swapped for newer ones.
 */
export function BoardCanvas({ items, spots }: { items: Item[]; spots: Spot[] }) {
  const raw = useSyncExternalStore(subscribe, readStored, () => null);
  /** Moves of `resetOnLoad` notes: kept until the next page load, never stored. */
  const [movedForNow, setMovedForNow] = useState<Record<number, Spot>>({});
  const stored = parseStored(raw);
  const moved = { ...stored, ...movedForNow };
  const [drag, setDrag] = useState<{ i: number; spot: Spot } | null>(null);
  const press = useRef<{ i: number; startX: number; startY: number; spot: Spot } | null>(null);
  /** Same as `drag`, but never a render behind: the release reads the exact last position. */
  const latest = useRef<typeof drag>(null);
  const justDragged = useRef(false);

  const spotOf = (i: number) => (drag?.i === i ? drag.spot : (moved[i] ?? spots[i]));

  function onPointerDown(i: number, e: PointerEvent<HTMLLIElement>) {
    justDragged.current = false;
    // Touch keeps scrolling the page.
    if (e.button !== 0 || e.pointerType === "touch") return;
    // In the newsletter note, dragging inside the form selects text instead of moving the note.
    if ((e.target as Element).closest("input, button, label")) return;
    press.current = { i, startX: e.pageX, startY: e.pageY, spot: spotOf(i) };
  }

  function onPointerMove(i: number, e: PointerEvent<HTMLLIElement>) {
    const p = press.current;
    if (!p || p.i !== i) return;
    if (e.buttons === 0) {
      // Released outside the note before a drag began.
      press.current = null;
      return;
    }
    const dx = e.pageX - p.startX;
    const dy = e.pageY - p.startY;
    if (!latest.current) {
      if (Math.hypot(dx, dy) < DRAG_START_PX) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      justDragged.current = true;
    }
    const el = e.currentTarget;
    const maxY = (el.parentElement?.offsetHeight ?? 980) - el.offsetHeight - TOP_GAP;
    latest.current = {
      i,
      spot: {
        x: Math.round(Math.min(Math.max(p.spot.x + dx, -HALF_BOARD), HALF_BOARD - el.offsetWidth)),
        y: Math.round(Math.max(Math.min(p.spot.y + dy, maxY), TOP_GAP)),
      },
    };
    setDrag(latest.current);
  }

  function onRelease() {
    press.current = null;
    const end = latest.current;
    if (!end) return;
    latest.current = null;
    if (items[end.i].resetOnLoad) setMovedForNow({ ...movedForNow, [end.i]: end.spot });
    else store({ ...stored, [end.i]: end.spot });
    setDrag(null);
  }

  /** The click that ends a drag must not open the note. */
  function onClickCapture(e: MouseEvent) {
    if (!justDragged.current) return;
    justDragged.current = false;
    e.preventDefault();
    e.stopPropagation();
  }

  return (
    <>
      {/* z-10: above the hero text, so a note dropped there can be picked up again; below the sticky header. */}
      <ul className="pointer-events-none absolute inset-0 z-10 hidden xl:block" aria-label="Stories on the board">
        {items.map((item, i) => {
          const spot = spotOf(i);
          return (
            <li
              key={i}
              className={`pointer-events-auto absolute w-48 select-none ${item.className} ${
                drag?.i === i ? "z-30 cursor-grabbing [&_a]:cursor-grabbing" : ""
              }`}
              style={{ left: `calc(50% + ${spot.x}px)`, top: spot.y }}
              onPointerDown={(e) => onPointerDown(i, e)}
              onPointerMove={(e) => onPointerMove(i, e)}
              onPointerUp={onRelease}
              onLostPointerCapture={onRelease}
              onClickCapture={onClickCapture}
              // The browser's own link and image dragging would take over the mouse.
              onDragStart={(e) => e.preventDefault()}
            >
              {item.card}
            </li>
          );
        })}
      </ul>
      {Object.keys(moved).length > 0 && (
        <button
          type="button"
          onClick={() => {
            store(null);
            setMovedForNow({});
          }}
          className="absolute top-4 left-1/2 z-10 hidden -translate-x-1/2 rounded-full bg-white/70 px-3.5 py-1.5 text-xs font-semibold text-purple-900/70 ring-1 ring-purple-900/10 hover:bg-white hover:text-purple-900 xl:block"
        >
          Reset notes
        </button>
      )}
    </>
  );
}
