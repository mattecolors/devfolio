import { ImageResponse } from "@vercel/og";
import { LOGO_SVG, loadOgFonts } from "@/lib/og-assets";

/* eslint-disable @next/next/no-img-element -- @vercel/og requires native img */

export const runtime = "nodejs";
export const alt = "DevFolio: the portfolio for Roblox developers";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OgImage() {
  const fonts = await loadOgFonts();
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
          position: "relative",
          background: "#0b0c10",
          color: "#f4f5f8",
          fontFamily: fonts.length ? "Geist" : "sans-serif",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            backgroundImage:
              "linear-gradient(0deg, rgba(255,255,255,0.07) 0px, rgba(255,255,255,0.07) 1px, rgba(0,0,0,0) 1px, rgba(0,0,0,0) 48px), linear-gradient(90deg, rgba(255,255,255,0.07) 0px, rgba(255,255,255,0.07) 1px, rgba(0,0,0,0) 1px, rgba(0,0,0,0) 48px)",
            backgroundSize: "48px 48px",
                      }}
        />
        <div
          style={{
            position: "absolute",
            top: -300,
            left: 150,
            width: 900,
            height: 700,
            display: "flex",
            background: "radial-gradient(rgba(51,95,255,0.42) 0%, rgba(51,95,255,0.12) 40%, rgba(11,12,16,0) 70%)",
          }}
        />
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 44 }}>
          <img src={LOGO_SVG} width={56} height={56} alt="" />
          <span style={{ fontSize: 36, fontWeight: 600, letterSpacing: "-0.03em" }}>
            Dev<span style={{ color: "#a3a9b8" }}>Folio</span>
          </span>
        </div>
        <div style={{ display: "flex", fontSize: 76, fontWeight: 700, letterSpacing: "-0.045em", lineHeight: 1.05 }}>
          Your games deserve
        </div>
        <div style={{ display: "flex", fontSize: 76, fontWeight: 700, letterSpacing: "-0.045em", lineHeight: 1.05 }}>
          <span>a real&nbsp;</span>
          <span style={{ color: "#5b7cff" }}>portfolio.</span>
        </div>
        <div style={{ display: "flex", fontSize: 26, color: "#a3a9b8", marginTop: 30 }}>
          Live stats, verified contributions and one link to share.
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 40,
            padding: "12px 26px",
            borderRadius: 999,
            border: "1px solid rgba(255,255,255,0.12)",
            background: "rgba(255,255,255,0.04)",
            fontSize: 22,
            color: "#c9d2ea",
          }}
        >
          devfolio.lol
        </div>
      </div>
    ),
    { ...size, fonts }
  );
}
