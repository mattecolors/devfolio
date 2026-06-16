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
          background: "linear-gradient(135deg, #09090b 0%, #18181b 100%)",
          padding: "60px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div
            style={{
              width: "36px",
              height: "36px",
              borderRadius: "8px",
              background: "rgba(52, 211, 153, 0.15)",
              border: "1px solid rgba(52, 211, 153, 0.25)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#34d399",
              fontSize: "14px",
              fontWeight: 700,
            }}
          >
            DF
          </div>
          <span style={{ color: "#a1a1aa", fontSize: "18px" }}>DevFolio</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "24px" }}>
            {profile.avatarUrl && (
              <img
                src={profile.avatarUrl}
                alt=""
                width={120}
                height={120}
                style={{ borderRadius: "60px", border: "3px solid #27272a" }}
              />
            )}
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span
                style={{ fontSize: "56px", fontWeight: 700, color: "#fafafa" }}
              >
                {profile.displayName}
              </span>
              <span style={{ fontSize: "24px", color: "#34d399" }}>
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
