import { ImageResponse } from "@vercel/og";
import { NextRequest } from "next/server";
import { buildPortfolioProfile } from "@/lib/roblox";
import { formatNumber } from "@/lib/utils";

/* eslint-disable @next/next/no-img-element -- @vercel/og requires native img elements */

export const runtime = "edge";

export async function GET(request: NextRequest) {
  const username = request.nextUrl.searchParams.get("username");

  if (!username) {
    return new Response("Missing username", { status: 400 });
  }

  const profile = await buildPortfolioProfile(username);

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
          background: "linear-gradient(135deg, #0a0e14 0%, #151b24 50%, #0f1419 100%)",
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
              background: "rgba(0, 212, 170, 0.15)",
              border: "1px solid rgba(0, 212, 170, 0.25)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#00d4aa",
              fontSize: "14px",
              fontWeight: 700,
            }}
          >
            DF
          </div>
          <span style={{ color: "#8b9cb0", fontSize: "18px" }}>DevFolio</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "24px" }}>
            {profile.avatarUrl && (
              <img
                src={profile.avatarUrl}
                alt=""
                width={80}
                height={80}
                style={{ borderRadius: "50%", border: "3px solid #1a2230" }}
              />
            )}
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span
                style={{
                  fontSize: "48px",
                  fontWeight: 700,
                  color: "#eef2f6",
                }}
              >
                {profile.displayName}
              </span>
              <span style={{ fontSize: "20px", color: "#5a6b7d" }}>
                @{profile.robloxUsername}
              </span>
            </div>
          </div>

          {profile.tagline && (
            <span style={{ fontSize: "22px", color: "#b4c1d0" }}>
              {profile.tagline}
            </span>
          )}
        </div>

        <div style={{ display: "flex", gap: "40px" }}>
          <StatBlock
            label="Total Visits"
            value={formatNumber(profile.stats.totalVisits)}
          />
          <StatBlock
            label="Games"
            value={String(profile.stats.totalGames)}
          />
          <StatBlock
            label="Avg Rating"
            value={
              profile.stats.avgRating > 0
                ? `${profile.stats.avgRating}%`
                : "—"
            }
          />
          <StatBlock
            label="Live Players"
            value={formatNumber(profile.stats.livePlayers)}
          />
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}

function StatBlock({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
      <span style={{ fontSize: "32px", fontWeight: 700, color: "#00d4aa" }}>
        {value}
      </span>
      <span
        style={{
          fontSize: "14px",
          color: "#5a6b7d",
          textTransform: "uppercase",
          letterSpacing: "0.05em",
        }}
      >
        {label}
      </span>
    </div>
  );
}
