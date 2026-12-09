import { ImageResponse } from "@vercel/og";
import { buildProfileFromDb } from "@/lib/profile-db";
import { buildPortfolioProfile } from "@/lib/roblox";
import { formatNumber } from "@/lib/utils";

/* eslint-disable @next/next/no-img-element -- @vercel/og requires native img */

export const runtime = "nodejs";

interface RouteProps {
  params: Promise<{ slug: string }>;
}

export async function GET(
  _request: Request,
  { params }: RouteProps
) {
  const { slug } = await params;

  const profile =
    (await buildProfileFromDb(slug)) ??
    (await buildPortfolioProfile(slug));

  if (!profile) {
    return new Response("Profile not found", { status: 404 });
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "radial-gradient(900px 500px at 80% 0%, rgba(51,95,255,0.35), transparent), linear-gradient(135deg, #0b0c10 0%, #13151b 100%)",
          padding: "60px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <svg width="44" height="44" viewBox="0 0 32 32">
            <rect x="3.6" y="3.2" width="15.5" height="21" rx="4.2" fill="#335fff" opacity=".32" transform="rotate(-16 11.35 13.7)" />
            <rect x="6.6" y="4.6" width="15.5" height="21" rx="4.2" fill="#335fff" opacity=".62" transform="rotate(-6 14.35 15.1)" />
            <g transform="rotate(5 17.6 16.8)">
              <rect x="9.8" y="6.3" width="15.6" height="21" rx="4.2" fill="#4268ff" />
              <rect x="13.3" y="17.6" width="2.3" height="5.4" rx="1.15" fill="#fff" />
              <rect x="16.45" y="14" width="2.3" height="9" rx="1.15" fill="#fff" />
              <rect x="19.6" y="10.4" width="2.3" height="12.6" rx="1.15" fill="#fff" />
            </g>
          </svg>
          <span style={{ color: "#f4f5f8", fontSize: "22px", fontWeight: 600 }}>DevFolio</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "24px" }}>
            {profile.avatarUrl && (
              <img
                src={profile.avatarUrl}
                alt=""
                width={120}
                height={120}
                style={{ borderRadius: "60px", border: "3px solid #335fff" }}
              />
            )}
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span
                style={{ fontSize: "56px", fontWeight: 700, color: "#fafafa" }}
              >
                {profile.displayName}
              </span>
              <span style={{ fontSize: "24px", color: "#335fff" }}>
                {formatNumber(profile.stats.totalVisits)} visits
              </span>
              <span style={{ fontSize: "20px", color: "#a1a1aa" }}>
                {profile.stats.totalGames} games on DevFolio
              </span>
            </div>
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
