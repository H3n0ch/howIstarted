import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const alt = "How I Started: real people building with AI and making money from their laptop";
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
          background: "radial-gradient(circle at 50% 45%, #E4F9A8 0%, #D2F76E 40%, #C2EC4C 100%)",
          color: "#2E0860",
          fontFamily: "Poppins",
        }}
      >
        <div style={{ fontSize: 22, letterSpacing: 7, color: "#6A1BC2", fontWeight: 700 }}>
          NEW SHOW · REAL PEOPLE · REAL NUMBERS
        </div>
        <div style={{ display: "flex", alignItems: "center", marginTop: 28 }}>
          <svg width="150" height="150" viewBox="0 0 74 74">
            <rect width="74" height="58" rx="13" fill="#6A1BC2" />
            <path d="M15 55 L15 72 L31 55 Z" fill="#6A1BC2" />
            <path d="M14 18h5.5v9.5h7V18H32v22h-5.5v-8h-7v8H14z" fill="#FFFFFF" />
            <rect x="35" y="18" width="5" height="22" rx="1" fill="#C8F560" />
            <path
              d="M58.5 23.5C56.5 19.5 46 19.5 46 25.2C46 30.6 58.5 28.4 58.5 34.2C58.5 40.2 47.5 40.2 45.5 35.8"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="5"
              strokeLinecap="round"
            />
          </svg>
          <div style={{ fontSize: 118, fontWeight: 800, marginLeft: 32, lineHeight: 1 }}>How I Started</div>
        </div>
        <div style={{ fontSize: 56, marginTop: 30, fontWeight: 800, color: "#6A1BC2" }}>
          A laptop, new tech, real income.
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Poppins", data: poppins, weight: 800, style: "normal" }] },
  );
}
