/** Allowed images up to this size are uploaded as they are. */
const KEEP_BYTES = 1.5 * 1024 * 1024;
/** Limits the area, not the longest side, so tall phone screenshots stay readable. Safely below the iOS canvas limit. */
const MAX_PIXELS = 6_000_000;

/** Shown when the browser can't turn the picked photo into a format we accept (e.g. HEIC on Android). */
export const UNREADABLE_IMAGE =
  "This photo format can't be read here. Take a screenshot of the photo and upload that instead.";

/**
 * Browser only: turns a big phone photo into a smaller JPEG before the upload. Returns the original
 * when it is already small enough, is not a still image, or can't be read; the caller still checks type and size.
 */
export async function shrinkImage(file: File, allowedTypes: Record<string, string>): Promise<File> {
  if (file.type === "application/pdf" || file.type === "image/gif") return file;
  const allowed = Boolean(allowedTypes[file.type]);
  if (allowed && file.size <= KEEP_BYTES) return file;

  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("The browser can't read this image"));
      img.src = url;
    });

    const { naturalWidth: width, naturalHeight: height } = img; // already turned the right way up
    const scale = Math.min(1, Math.sqrt(MAX_PIXELS / (width * height)));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.fillStyle = "#fff"; // JPEG has no transparency
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!blob || (allowed && blob.size >= file.size)) return file;
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.jpg`, { type: "image/jpeg" });
  } catch (err) {
    console.error(err);
    return file;
  } finally {
    URL.revokeObjectURL(url);
  }
}
