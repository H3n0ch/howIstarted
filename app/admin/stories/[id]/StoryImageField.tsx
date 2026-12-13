"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ImageUpload } from "../../../components/ImageUpload";
import type { ImageKind } from "../../../story/questions";
import { createAdminImageUploadUrl, setStoryImage } from "../../actions";

/** Admin: shows the founder's upload and lets you replace or remove it. */
export function StoryImageField({
  applicationId,
  kind,
  label,
  currentUrl,
}: {
  applicationId: string;
  kind: ImageKind;
  label: string;
  currentUrl: string | null;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  async function save(path: string | null) {
    setError(null);
    const res = await setStoryImage(applicationId, kind, path);
    if (!res.ok) {
      setError(res.error);
      throw new Error(res.error);
    }
    startTransition(() => router.refresh());
  }

  return (
    <div className="flex flex-col gap-2">
      <ImageUpload
        // Remount after a save, so the preview shows the stored image again.
        key={currentUrl ?? "none"}
        label={label}
        hint="PNG, JPG or WebP, max 5 MB. Replaces the current one."
        currentUrl={currentUrl}
        round={kind === "founder"}
        disabled={pending}
        getUploadUrl={(file) => createAdminImageUploadUrl(applicationId, kind, file)}
        onUploaded={save}
      />
      {currentUrl && (
        <div className="flex items-center gap-4 text-base">
          <a href={currentUrl} target="_blank" rel="noreferrer" className="text-purple-600 underline">
            Open full size
          </a>
          <button
            type="button"
            disabled={pending}
            className="text-purple-900/75 underline disabled:opacity-50"
            onClick={() => {
              if (!confirm("Remove this image? It disappears from the published story too.")) return;
              save(null).catch(() => {});
            }}
          >
            Remove
          </button>
        </div>
      )}
      {error && <p className="text-base text-red-700">{error}</p>}
    </div>
  );
}
