"use client";

import { useState } from "react";
import { CAPTION_MAX_LENGTH, IMAGES_PER_SECTION, type ImageSection, type ShownSectionImage } from "../lib/section-images";
import { ImageUpload, type UploadUrlResult } from "./ImageUpload";

export type SaveSectionImages = (
  images: { path: string; caption: string }[],
) => Promise<{ ok: true; images: ShownSectionImage[] } | { ok: false; error: string }>;

/**
 * Up to three pictures with captions for one section of the article. Every change is saved right away.
 * Used in the questionnaire below the matching question, and in the admin.
 */
export function SectionImages({
  section,
  images,
  disabled = false,
  preview = false,
  getUploadUrl,
  save,
  onChange,
  onBusyChange,
}: {
  section: ImageSection;
  images: ShownSectionImage[];
  disabled?: boolean;
  preview?: boolean;
  getUploadUrl: (file: { type: string; size: number }) => Promise<UploadUrlResult>;
  save: SaveSectionImages;
  onChange: (images: ShownSectionImage[]) => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const locked = disabled || saving;

  async function store(next: { path: string; caption: string }[]) {
    setError(null);
    setSaving(true);
    onBusyChange?.(true);
    try {
      const res = await save(next.map(({ path, caption }) => ({ path, caption })));
      if (!res.ok) {
        setError(res.error);
        return false;
      }
      onChange(res.images);
      return true;
    } catch (e) {
      console.error(e);
      setError("Saving failed. Please try again.");
      return false;
    } finally {
      setSaving(false);
      onBusyChange?.(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {images.map((image) => (
        <div key={image.path} className="flex items-start gap-4 rounded-2xl border border-purple-900/10 bg-white p-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- small thumbnail of a fresh upload */}
          <img src={image.url} alt="" className="h-20 w-28 shrink-0 rounded-lg object-cover" />
          <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
            <input
              type="text"
              defaultValue={image.caption}
              maxLength={CAPTION_MAX_LENGTH}
              disabled={locked}
              placeholder="What do we see here?"
              aria-label={`Caption for a picture of: ${section.label}`}
              className="field w-full text-sm"
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                e.preventDefault(); // saves the caption instead of sending the form
                e.currentTarget.blur();
              }}
              onBlur={(e) => {
                const caption = e.currentTarget.value.trim();
                if (caption === image.caption) return;
                void store(images.map((i) => (i.path === image.path ? { ...i, caption } : i)));
              }}
            />
            <button
              type="button"
              disabled={locked}
              className="text-sm text-purple-900/60 underline disabled:opacity-50"
              onClick={() => void store(images.filter((i) => i.path !== image.path))}
            >
              Remove
            </button>
          </div>
        </div>
      ))}
      {images.length < IMAGES_PER_SECTION && (
        <ImageUpload
          // Empty again after each picture, ready for the next one.
          key={images.length}
          label={images.length === 0 ? section.label : `${section.label}: one more`}
          hint={section.ask}
          disabled={locked}
          preview={preview}
          getUploadUrl={getUploadUrl}
          onUploaded={async (path) => {
            if (!(await store([...images, { path, caption: "" }]))) throw new Error("Saving the picture failed");
          }}
          onBusyChange={onBusyChange}
        />
      )}
      {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
    </div>
  );
}
