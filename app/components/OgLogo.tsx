import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { site } from "../lib/site";

/** The logo mark for generated preview images (next/og): fixed colors, because CSS variables don't work there. */
export function OgLogo({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 74 74">
      <rect width="74" height="58" rx="13" fill="#6A1BC2" />
      <path d="M15 55 L15 72 L31 55 Z" fill="#6A1BC2" />
      <path d="M25 12.5h14a11 11 0 0 1 0 22h-6v11h-8z" fill="#B8FF4A" />
      <circle cx="39" cy="23.5" r="4.75" fill="#6A1BC2" />
    </svg>
  );
}

/** Inter ExtraBold, the font of the site's logo. next/og can't use the one from next/font. */
export async function ogFonts() {
  const data = await readFile(join(process.cwd(), "assets/Inter-ExtraBold.ttf"));
  return [{ name: "Inter", data, weight: 800 as const, style: "normal" as const }];
}

/** SiteName from Logo.tsx for next/og: the leaning "i" with the Storyboard pin as its dot. Keep the two in step. */
export function OgSiteName({ size }: { size: number }) {
  const [before, after] = site.name.split("i");
  const em = (n: number) => n * size;
  return (
    <div style={{ display: "flex", fontFamily: "Inter", fontWeight: 800, fontSize: size, lineHeight: 1, letterSpacing: em(-0.025), color: "#2E0860" }}>
      <div>{before}</div>
      {/* Margins differ from Logo.tsx: matched by eye to the browser, which places the letter slightly differently */}
      <div style={{ display: "flex", position: "relative", marginTop: em(0.035), marginLeft: em(0.01), marginRight: em(0.04), transform: "rotate(10deg)" }}>
        <div>ı</div>
        {/* Centered on the letter: half of its advance width (0.29em with the letter spacing) minus half the pin */}
        <div style={{ position: "absolute", display: "flex", top: em(0.05), left: em(0.04), width: em(0.21), height: em(0.21), borderRadius: em(0.105), background: "#B8FF4A", boxShadow: `0 ${em(0.035)}px ${em(0.06)}px rgba(0,0,0,0.4), 0 0 0 1px rgba(0,0,0,0.1)` }}>
          <div style={{ position: "absolute", top: em(0.046), left: em(0.046), width: em(0.076), height: em(0.076), borderRadius: em(0.038), background: "rgba(255,255,255,0.7)" }} />
        </div>
      </div>
      <div>{after}</div>
    </div>
  );
}
