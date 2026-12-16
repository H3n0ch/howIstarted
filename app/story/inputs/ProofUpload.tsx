"use client";

import { useEffect, useState } from "react";
import type { UploadUrlResult } from "../../components/ImageUpload";
import { shrinkImage, UNREADABLE_IMAGE } from "../../lib/shrink-image";
import { PROOF_MAX_BYTES, PROOF_MIME_TYPES } from "../questions";

type State =
  | { state: "idle" }
  | { state: "uploading"; name: string }
  | { state: "done"; name: string }
  | { state: "error"; message: string };

/** Private file (image or PDF) straight to the revenue-proofs bucket through a signed URL. */
export function ProofUpload({
  label,
  hint,
  existingText = "A file is already on file. Upload again to replace it.",
  hasFile = false,
  disabled = false,
  preview = false,
  getUploadUrl,
  onUploaded,
  onBusyChange,
}: {
  label: string;
  hint: string;
  /** Shown while nothing new is picked and a file from an earlier visit exists. */
  existingText?: string;
  hasFile?: boolean;
  disabled?: boolean;
  /** Local-only: accepts the file, uploads nothing. */
  preview?: boolean;
  getUploadUrl: (file: { type: string; size: number }) => Promise<UploadUrlResult>;
  onUploaded: (path: string) => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const [upload, setUpload] = useState<State>({ state: "idle" });
  // Local thumbnail of the picked file: an image shows itself, a PDF (or an image the browser
  // can't draw, like HEIC outside Safari) shows a file tile with its type.
  const [thumb, setThumb] = useState<{ url: string | null; kind: string } | null>(null);

  useEffect(() => () => {
    if (thumb?.url) URL.revokeObjectURL(thumb.url);
  }, [thumb]);

  async function onFile(picked: File | undefined) {
    if (!picked) return;
    setUpload({ state: "uploading", name: picked.name });
    onBusyChange?.(true);
    try {
      const file = await shrinkImage(picked, PROOF_MIME_TYPES);
      if (!PROOF_MIME_TYPES[file.type]) return setUpload({ state: "error", message: UNREADABLE_IMAGE });
      if (file.size > PROOF_MAX_BYTES) return setUpload({ state: "error", message: "The file must be 5 MB or smaller." });
      setThumb({
        url: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
        kind: PROOF_MIME_TYPES[file.type].toUpperCase(),
      });
      if (preview) return setUpload({ state: "done", name: `${picked.name} (preview, not saved)` });

      const res = await getUploadUrl({ type: file.type, size: file.size });
      if (!res.ok) {
        setThumb(null);
        return setUpload({ state: "error", message: res.error });
      }

      const body = new FormData();
      body.append("cacheControl", "3600");
      body.append("", file);
      const put = await fetch(res.signedUrl, { method: "PUT", headers: { "x-upsert": "false" }, body });
      if (!put.ok) throw new Error(`Upload failed with ${put.status}`);
      setUpload({ state: "done", name: picked.name });
      onUploaded(res.path);
    } catch (err) {
      console.error(err);
      setThumb(null);
      setUpload({ state: "error", message: "Upload failed. Please try again, or skip it." });
    } finally {
      onBusyChange?.(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-semibold">{label}</span>
      <label className="flex cursor-pointer items-center gap-4 rounded-2xl border-2 border-dashed border-purple-900/20 bg-mist px-4 py-4 text-sm hover:border-purple-600">
        {thumb?.url ? (
          // eslint-disable-next-line @next/next/no-img-element -- blob: preview, next/image can't optimize it
          <img
            src={thumb.url}
            alt=""
            className="h-16 w-24 shrink-0 rounded-lg object-cover"
            onError={() => setThumb({ url: null, kind: thumb.kind })}
          />
        ) : (
          <span
            aria-hidden
            className={`flex h-16 w-24 shrink-0 items-center justify-center rounded-lg bg-purple-900/5 font-semibold text-purple-900/40 ${thumb ? "text-xs" : "text-2xl"}`}
          >
            {thumb ? thumb.kind : "+"}
          </span>
        )}
        <span className="flex flex-col gap-0.5">
          <span className="font-semibold text-purple-600">
            {upload.state === "uploading" ? "Uploading…" : thumb ? "Choose another file" : "Choose a file"}
          </span>
          <span className="text-xs text-purple-900/60">{hint}</span>
        </span>
        <input
          type="file"
          accept={Object.keys(PROOF_MIME_TYPES).join(",")}
          className="sr-only"
          disabled={upload.state === "uploading" || disabled}
          onChange={(e) => {
            void onFile(e.target.files?.[0]);
            e.target.value = ""; // picking the same file again still fires onChange
          }}
        />
      </label>
      {upload.state === "done" && <p className="text-sm font-medium text-purple-700">✓ Uploaded: {upload.name}</p>}
      {upload.state === "idle" && hasFile && <p className="text-sm text-purple-900/60">{existingText}</p>}
      {upload.state === "error" && <p className="text-sm text-red-700">{upload.message}</p>}
    </div>
  );
}
