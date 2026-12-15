import { ImageResponse } from "next/og";
import { OgLogo, OgSiteName, ogFonts } from "./components/OgLogo";

export const alt = "Pinned: real people building with AI and making money from their laptop";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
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
          fontFamily: "Inter",
        }}
      >
        <div style={{ fontSize: 22, letterSpacing: 7, color: "#6A1BC2", fontWeight: 700 }}>
          NEW STORIES · REAL PEOPLE · REAL NUMBERS
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 40, marginTop: 28 }}>
          <OgLogo size={150} />
          <OgSiteName size={118} />
        </div>
        <div style={{ fontSize: 56, marginTop: 30, fontWeight: 800, color: "#6A1BC2" }}>
          A laptop, new tech, real income.
        </div>
      </div>
    ),
    { ...size, fonts: await ogFonts() },
  );
}
