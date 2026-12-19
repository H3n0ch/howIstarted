import "server-only";
import { cacheLife } from "next/cache";
import sharp from "sharp";

/** Average brightness (0 black, 1 white) from which a product image counts as light. */
const LIGHT_FROM = 0.6;

/**
 * True when the part of the image a board note shows (2:1, cut from the top, see NoteImage.tsx) is mostly light.
 * Never fatal: an image that can't be read counts as not light. Every upload gets a new URL, so the result can be kept.
 */
export async function isLightImage(url: string): Promise<boolean> {
  "use cache";
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const pixels = await sharp(Buffer.from(await res.arrayBuffer()))
      .resize(80, 40, { fit: "cover", position: "top" })
      .flatten({ background: "#fff" })
      .toColourspace("srgb")
      .removeAlpha()
      .raw()
      .toBuffer();
    let sum = 0;
    for (let i = 0; i < pixels.length; i += 3) sum += 0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2];
    cacheLife("max");
    return sum / (pixels.length / 3) / 255 >= LIGHT_FROM;
  } catch (e) {
    console.error("[image-tone] could not read image (non-fatal):", e);
    cacheLife("minutes"); // try again soon
    return false;
  }
}
