"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";

/** Product image on a pin board note. If it fails to load, the area disappears and the note stays short. */
export function NoteImage({ src, children }: { src: string; children?: ReactNode }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <div className="relative aspect-2/1 border-b border-line">
      <Image src={src} alt="" fill sizes="(max-width: 639px) 76vw, 220px" className="object-cover object-top" onError={() => setFailed(true)} />
      {children}
    </div>
  );
}
