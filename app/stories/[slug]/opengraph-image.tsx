import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { OgLogo } from "../../components/OgLogo";
import { getPublishedPost } from "../../lib/posts";
import { site } from "../../lib/site";

export const alt = `A founder story on ${site.name}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// At the top, because X puts its own text over the bottom left corner.
const BAR_HEIGHT = 96;
const SHOT_HEIGHT = size.height - BAR_HEIGHT;

/** The product image cropped like on the story tiles, as JPEG because next/og can't be relied on for WebP. Null when it can't be loaded. */
async function loadShot(url: string) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const jpeg = await sharp(await res.arrayBuffer())
      .rotate()
      .resize(size.width, SHOT_HEIGHT, { fit: "cover", position: "top" })
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: 90 })
      .toBuffer();
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  } catch (error) {
    console.error("[og] product image failed, showing the name instead:", error);
    return null;
  }
}

/** What X, LinkedIn and others show for a shared story: the product with our logo above it. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) return new Response("Not found", { status: 404 });

  const [poppins, shot] = await Promise.all([
    readFile(join(process.cwd(), "assets/Poppins-ExtraBold.ttf")),
    post.product_image ? loadShot(post.product_image) : null,
  ]);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#F8FFED", color: "#2E0860", fontFamily: "Poppins" }}>
        <div style={{ height: BAR_HEIGHT, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 56px" }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <OgLogo size={60} />
            <div style={{ fontSize: 46, marginLeft: 16, lineHeight: 1 }}>{site.name}</div>
          </div>
          <div style={{ fontSize: 30, color: "#6A1BC2" }}>{new URL(site.url).host}</div>
        </div>
        {shot ? (
          // eslint-disable-next-line @next/next/no-img-element -- next/og draws plain img elements only
          <img src={shot} alt="" width={size.width} height={SHOT_HEIGHT} />
        ) : (
          <div style={{ height: SHOT_HEIGHT, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 80px", background: "#ECFFD1", color: "#6A1BC2", fontSize: 104, lineHeight: 1.1, textAlign: "center" }}>
            {post.product_name}
          </div>
        )}
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Poppins", data: poppins, weight: 800, style: "normal" }],
      // Short, so a replaced product image gets through.
      headers: { "Cache-Control": "public, max-age=3600" },
    },
  );
}
