"use client";

import { useEffect, useState } from "react";
import { shrinkImage, UNREADABLE_IMAGE } from "../lib/shrink-image";
import { IMAGE_MAX_BYTES, IMAGE_MIME_TYPES } from "../story/questions";

export type UploadUrlResult = { ok: true; signedUrl: string; path: string } | { ok: false; error: string };

type State =
  | { state: "idle" }
  | { state: "uploading" }
  | { state: "done"; path: string }
  | { state: "error"; message: string };

/**
 * Picks one image, shrinks big phone photos, uploads it straight to Supabase Storage through a signed URL from the server
 * (no file passes through a server action), and shows a preview. Used in the questionnaire and in the admin.
 */
export function ImageUpload({
  label,
  hint,
  currentUrl,
  round = false,
  disabled = false,
  preview = false,
  getUploadUrl,
  onUploaded,
  onBusyChange,
}: {
  label: string;
  hint: string;
  /** Image already on file, shown until a new one is picked. */
  currentUrl?: string | null;
  /** Round preview, for a face. */
  round?: boolean;
  disabled?: boolean;
  /** Local-only: shows the picked image, uploads nothing. */
  preview?: boolean;
  getUploadUrl: (file: { type: string; size: number }) => Promise<UploadUrlResult>;
  onUploaded: (path: string) => void | Promise<void>;
  onBusyChange?: (busy: boolean) => void;
}) {
  const [upload, setUpload] = useState<State>({ state: "idle" });
  const [localUrl, setLocalUrl] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => () => {
    if (localUrl) URL.revokeObjectURL(localUrl);
  }, [localUrl]);

  async function onFile(picked: File | undefined) {
    if (!picked) return;
    setUpload({ state: "uploading" });
    onBusyChange?.(true);
    try {
      const file = await shrinkImage(picked, IMAGE_MIME_TYPES);
      if (!IMAGE_MIME_TYPES[file.type]) return setUpload({ state: "error", message: UNREADABLE_IMAGE });
      if (file.size > IMAGE_MAX_BYTES) return setUpload({ state: "error", message: "The image must be 5 MB or smaller." });

      setLocalUrl(URL.createObjectURL(file));
      if (preview) return setUpload({ state: "done", path: "" });

      const res = await getUploadUrl({ type: file.type, size: file.size });
      if (!res.ok) {
        setLocalUrl(null);
        return setUpload({ state: "error", message: res.error });
      }
      const body = new FormData();
      body.append("cacheControl", "31536000"); // paths are unique per upload, so cache for a year
      body.append("", file);
      const put = await fetch(res.signedUrl, { method: "PUT", headers: { "x-upsert": "false" }, body });
      if (!put.ok) throw new Error(`Upload failed with ${put.status}`);
      await onUploaded(res.path);
      setUpload({ state: "done", path: res.path });
    } catch (err) {
      console.error(err);
      setLocalUrl(null);
      setUpload({ state: "error", message: "Upload failed. Please try again." });
    } finally {
      onBusyChange?.(false);
    }
  }

  const shown = localUrl ?? currentUrl ?? null;
  const busy = upload.state === "uploading";
  const blocked = busy || disabled;

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-semibold">{label}</span>
      <label
        className={`flex cursor-pointer items-center gap-4 rounded-2xl border-2 border-dashed px-4 py-4 text-sm hover:border-purple-600 ${dragging ? "border-purple-600 bg-purple-600/10" : "border-purple-900/20 bg-mist"}`}
        onDragOver={(e) => {
          if (!e.dataTransfer.types.includes("Files")) return;
          e.preventDefault(); // allows the drop
          e.dataTransfer.dropEffect = blocked ? "none" : "copy";
          if (!blocked) setDragging(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault(); // keeps the browser from opening the image
          setDragging(false);
          if (!blocked) void onFile(e.dataTransfer.files?.[0]);
        }}
      >
        {shown ? (
          // eslint-disable-next-line @next/next/no-img-element -- blob: preview, next/image can't optimize it
          <img
            src={shown}
            alt=""
            className={`h-16 shrink-0 object-cover ${round ? "w-16 rounded-full" : "w-24 rounded-lg"}`}
          />
        ) : (
          <span
            aria-hidden
            className={`flex h-16 shrink-0 items-center justify-center bg-purple-900/5 text-2xl text-purple-900/30 ${round ? "w-16 rounded-full" : "w-24 rounded-lg"}`}
          >
            +
          </span>
        )}
        <span className="flex flex-col gap-0.5">
          <span className="font-semibold text-purple-600">
            {busy
              ? "Uploading…"
              : dragging
                ? "Drop it here"
                : shown
                  ? "Drop or choose another image"
                  : "Drop or choose an image"}
          </span>
          <span className="text-xs text-purple-900/60">{hint}</span>
        </span>
        <input
          type="file"
          accept={Object.keys(IMAGE_MIME_TYPES).join(",")}
          className="sr-only"
          disabled={blocked}
          onChange={(e) => {
            void onFile(e.target.files?.[0]);
            e.target.value = ""; // picking the same file again still fires onChange
          }}
        />
      </label>
      {upload.state === "done" && (
        <p className="text-sm font-medium text-purple-700">✓ {preview ? "Picked (preview, not saved)" : "Uploaded"}</p>
      )}
      {upload.state === "error" && <p className="text-sm text-red-700">{upload.message}</p>}
    </div>
  );
}
