import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const alt = "Pinned: real people building with AI and making money from their laptop";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const poppins = await readFile(join(process.cwd(), "assets/Poppins-ExtraBold.ttf"));
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#F8FFED",
          color: "#2E0860",
          fontFamily: "Poppins",
        }}
      >
        <div style={{ fontSize: 22, letterSpacing: 7, color: "#6A1BC2", fontWeight: 700 }}>
          NEW STORIES · REAL PEOPLE · REAL NUMBERS
        </div>
        <div style={{ display: "flex", alignItems: "center", marginTop: 28 }}>
          <svg width="150" height="150" viewBox="0 0 74 74">
            <rect width="74" height="58" rx="13" fill="#6A1BC2" />
            <path d="M15 55 L15 72 L31 55 Z" fill="#6A1BC2" />
            <path d="M25 12.5h14a11 11 0 0 1 0 22h-6v11h-8z" fill="#B8FF4A" />
            <circle cx="39" cy="23.5" r="4.75" fill="#6A1BC2" />
          </svg>
          <div style={{ fontSize: 118, fontWeight: 800, marginLeft: 32, lineHeight: 1 }}>Pinned</div>
        </div>
        <div style={{ fontSize: 56, marginTop: 30, fontWeight: 800, color: "#6A1BC2" }}>
          A laptop, new tech, real income.
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Poppins", data: poppins, weight: 800, style: "normal" }] },
  );
}
