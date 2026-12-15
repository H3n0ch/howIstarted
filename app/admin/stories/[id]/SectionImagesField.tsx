"use client";

import { useRouter } from "next/navigation";
import { startTransition, useState } from "react";
import { SectionImages } from "../../../components/SectionImages";
import { IMAGE_SECTIONS, type ImageSectionKey, type ShownSectionImage } from "../../../lib/section-images";
import { createAdminImageUploadUrl, setSectionImages } from "../../actions";

/** Admin: the founder's pictures per article section. Add, caption or remove them. */
export function SectionImagesField({
  applicationId,
  initialImages,
  missingSections,
}: {
  applicationId: string;
  initialImages: ShownSectionImage[];
  /** Sections the current article does not have, so their pictures are not shown. */
  missingSections: ImageSectionKey[];
}) {
  const router = useRouter();
  const [images, setImages] = useState(initialImages);
  return (
    <div className="mt-5 grid gap-8 sm:grid-cols-2">
      {IMAGE_SECTIONS.map((section) => {
        const own = images.filter((i) => i.section === section.key);
        return (
          <div key={section.key} className="flex flex-col gap-3">
            <h3 className="font-bold">{section.heading}</h3>
            {own.length > 0 && missingSections.includes(section.key) && (
              <p className="rounded-xl bg-lime-100 px-3 py-2 text-base">
                Not shown: the article has no section with the heading &quot;{section.heading}&quot;.
              </p>
            )}
            <SectionImages
              section={section}
              images={own}
              getUploadUrl={(file) => createAdminImageUploadUrl(applicationId, "section", file)}
              save={(next) => setSectionImages(applicationId, section.key, next)}
              onChange={(next) => {
                setImages((all) => [...all.filter((i) => i.section !== section.key), ...next]);
                // Updates the article preview and the picture count. Unsaved text in the article form stays.
                startTransition(() => router.refresh());
              }}
            />
          </div>
        );
      })}
    </div>
  );
}
