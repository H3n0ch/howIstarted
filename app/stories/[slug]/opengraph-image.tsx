import { ImageResponse } from "next/og";
import sharp from "sharp";
import { OgLogo, OgSiteName, ogFonts } from "../../components/OgLogo";
import { getPublishedPost } from "../../lib/posts";
import { site } from "../../lib/site";

export const alt = `A founder story on ${site.name}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Logo and title are at the top, because X puts its own text over the bottom left corner.
const BAR_HEIGHT = 96;
const TITLE_HEIGHT = 148;
const MARGIN = 56;
const CARD_GAP = 26;
const CARD_WIDTH = size.width - 2 * MARGIN;
/** The card runs off the bottom edge, like a note that is longer than the picture. */
const CARD_HEIGHT = size.height - BAR_HEIGHT - TITLE_HEIGHT - CARD_GAP;
const CARD_RADIUS = "24px 24px 0 0";

/** Longer titles are set smaller, so they fit on two lines. What still doesn't fit is cut off with "…". */
function titleSize(title: string) {
  if (title.length <= 54) return 62;
  if (title.length <= 68) return 54;
  return 46;
}

/** The product image cropped like on the story tiles, as JPEG because next/og can't be relied on for WebP. Null when it can't be loaded. */
async function loadShot(url: string) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const jpeg = await sharp(await res.arrayBuffer())
      .rotate()
      .resize(CARD_WIDTH, CARD_HEIGHT, { fit: "cover", position: "top" })
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: 90 })
      .toBuffer();
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  } catch (error) {
    console.error("[og] product image failed, showing the name instead:", error);
    return null;
  }
}

/** What X, LinkedIn and others show for a shared story: our logo, the title, and the product as a pinned note. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) return new Response("Not found", { status: 404 });

  const [fonts, shot] = await Promise.all([
    ogFonts(),
    post.product_image ? loadShot(post.product_image) : null,
  ]);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#F8FFED", color: "#2E0860", fontFamily: "Inter" }}>
        <div style={{ height: BAR_HEIGHT, display: "flex", alignItems: "center", justifyContent: "space-between", padding: `0 ${MARGIN}px` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <OgLogo size={64} />
            <OgSiteName size={48} />
          </div>
          <div style={{ fontSize: 30, color: "#6A1BC2" }}>{new URL(site.url).host}</div>
        </div>
        <div style={{ height: TITLE_HEIGHT, display: "flex", alignItems: "center", padding: `0 ${MARGIN}px` }}>
          <div style={{ display: "block", width: CARD_WIDTH, fontSize: titleSize(post.title), lineHeight: 1.12, letterSpacing: "-0.025em", lineClamp: 2 }}>
            {post.title}
          </div>
        </div>
        <div style={{ position: "relative", display: "flex", width: CARD_WIDTH, height: CARD_HEIGHT, margin: `${CARD_GAP}px ${MARGIN}px 0`, borderRadius: CARD_RADIUS, boxShadow: "0 8px 28px rgba(46,8,96,0.28)" }}>
          {shot ? (
            // eslint-disable-next-line @next/next/no-img-element -- next/og draws plain img elements only
            <img src={shot} alt="" width={CARD_WIDTH} height={CARD_HEIGHT} style={{ borderRadius: CARD_RADIUS }} />
          ) : (
            <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", padding: "0 80px", borderRadius: CARD_RADIUS, background: "#6A1BC2", color: "#B8FF4A", fontSize: 96, lineHeight: 1.1, textAlign: "center" }}>
              {post.product_name}
            </div>
          )}
          {/* The Storyboard pin */}
          <div style={{ position: "absolute", display: "flex", top: -17, left: CARD_WIDTH / 2 - 17, width: 34, height: 34, borderRadius: 17, background: "#B8FF4A", boxShadow: "0 4px 7px rgba(0,0,0,0.4), 0 0 0 1px rgba(0,0,0,0.1)" }}>
            <div style={{ position: "absolute", top: 7, left: 7, width: 12, height: 12, borderRadius: 6, background: "rgba(255,255,255,0.7)" }} />
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts,
      // Short, so a replaced product image gets through.
      headers: { "Cache-Control": "public, max-age=3600" },
    },
  );
}
