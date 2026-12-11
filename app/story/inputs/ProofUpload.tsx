"use client";

import { useState } from "react";
import type { UploadUrlResult } from "../../components/ImageUpload";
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

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (!PROOF_MIME_TYPES[file.type]) {
      return setUpload({ state: "error", message: "Please upload an image (PNG, JPG, WebP, GIF, HEIC) or a PDF." });
    }
    if (file.size > PROOF_MAX_BYTES) return setUpload({ state: "error", message: "The file must be 5 MB or smaller." });
    if (preview) return setUpload({ state: "done", name: `${file.name} (preview, not saved)` });

    setUpload({ state: "uploading", name: file.name });
    onBusyChange?.(true);
    try {
      const res = await getUploadUrl({ type: file.type, size: file.size });
      if (!res.ok) return setUpload({ state: "error", message: res.error });

      const body = new FormData();
      body.append("cacheControl", "3600");
      body.append("", file);
      const put = await fetch(res.signedUrl, { method: "PUT", headers: { "x-upsert": "false" }, body });
      if (!put.ok) throw new Error(`Upload failed with ${put.status}`);
      setUpload({ state: "done", name: file.name });
      onUploaded(res.path);
    } catch (err) {
      console.error(err);
      setUpload({ state: "error", message: "Upload failed. Please try again, or skip it." });
    } finally {
      onBusyChange?.(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-semibold">{label}</span>
      <label className="flex cursor-pointer flex-col items-center gap-1 rounded-2xl border-2 border-dashed border-purple-900/20 bg-lime-50 px-4 py-6 text-center text-sm hover:border-purple-600">
        <span className="font-semibold text-purple-600">
          {upload.state === "uploading" ? "Uploading…" : "Choose a file"}
        </span>
        <span className="text-xs text-purple-900/60">{hint}</span>
        <input
          type="file"
          accept={Object.keys(PROOF_MIME_TYPES).join(",")}
          className="sr-only"
          disabled={upload.state === "uploading" || disabled}
          onChange={(e) => onFile(e.target.files?.[0])}
        />
      </label>
      {upload.state === "done" && <p className="text-sm font-medium text-purple-700">✓ Uploaded: {upload.name}</p>}
      {upload.state === "idle" && hasFile && <p className="text-sm text-purple-900/60">{existingText}</p>}
      {upload.state === "error" && <p className="text-sm text-red-700">{upload.message}</p>}
    </div>
  );
}
