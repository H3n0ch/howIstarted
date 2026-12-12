"use client";

import Image from "next/image";
import { useState } from "react";

/**
 * The YouTube thumbnail of an interview. Goes through next/image, so the visitor's browser
 * never contacts YouTube here. The HD version only exists for HD uploads: fall back to the one every video has.
 */
export function VideoThumb({ id, sizes }: { id: string; sizes: string }) {
  const [file, setFile] = useState("maxresdefault");
  return (
    <Image
      src={`https://i.ytimg.com/vi/${id}/${file}.jpg`}
      alt=""
      fill
      sizes={sizes}
      onError={() => setFile("hqdefault")}
      className="object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transform-none"
    />
  );
}
