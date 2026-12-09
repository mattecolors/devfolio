import { ImageResponse } from "@vercel/og";
import { getShareCard } from "@/lib/share-card";
import { formatNumber } from "@/lib/utils";
import { BLANK_AVATAR_SVG, LOGO_SVG, loadOgFonts, toDataUri } from "@/lib/og-assets";

/* eslint-disable @next/next/no-img-element -- @vercel/og requires native img */

export const runtime = "nodejs";

interface RouteProps {
  params: Promise<{ slug: string }>;
}

const C = {
  bg: "#0b0c10",
  panel: "rgba(255,255,255,0.04)",
  line: "rgba(255,255,255,0.09)",
  text1: "#f4f5f8",
  text2: "#a3a9b8",
  text3: "#6b7285",
  accent: "#335fff",
  accentLt: "#8aa3ff",
};

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        padding: "18px 22px",
        borderRadius: 20,
        background: C.panel,
        border: `1px solid ${C.line}`,
        minWidth: 150,
      }}
    >
      <span style={{ fontSize: 38, fontWeight: 600, color: C.text1, letterSpacing: "-0.03em" }}>{value}</span>
      <span style={{ fontSize: 17, color: C.text3, marginTop: 2 }}>{label}</span>
    </div>
  );
}

export async function GET(_request: Request, { params }: RouteProps) {
  const { slug } = await params;
  const card = await getShareCard(slug);

  if (!card) {
    return new Response("Profile not found", { status: 404 });
  }

  const [fonts, avatar, ...icons] = await Promise.all([
    loadOgFonts(),
    toDataUri(card.avatarUrl),
    ...card.topGames.map((g) => toDataUri(g.thumbnailUrl)),
  ]);

  const games = card.topGames
    .map((g, i) => ({ ...g, icon: icons[i] }))
    .filter((g) => g.icon);

  const sameName = card.displayName.toLowerCase() === card.username.toLowerCase();
  const nameSize = card.displayName.length > 16 ? 52 : 64;

  const stats: { value: string; label: string }[] = [];
  if (card.totalVisits !== null) stats.push({ value: formatNumber(card.totalVisits), label: "total visits" });
  if (card.totalGames !== null) stats.push({ value: String(card.totalGames), label: "games" });
  if (card.livePlayers) stats.push({ value: formatNumber(card.livePlayers), label: "playing now" });

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: C.bg,
          fontFamily: fonts.length ? "Geist" : "sans-serif",
          color: C.text1,
        }}
      >
        {/* grid + glow */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            backgroundImage: "linear-gradient(0deg, rgba(255,255,255,0.07) 0px, rgba(255,255,255,0.07) 1px, rgba(0,0,0,0) 1px, rgba(0,0,0,0) 48px), linear-gradient(90deg, rgba(255,255,255,0.07) 0px, rgba(255,255,255,0.07) 1px, rgba(0,0,0,0) 1px, rgba(0,0,0,0) 48px)",
            backgroundSize: "48px 48px",
                      }}
        />
        <div
          style={{
            position: "absolute",
            top: -260,
            right: -160,
            width: 900,
            height: 700,
            display: "flex",
            background: "radial-gradient(rgba(51,95,255,0.42) 0%, rgba(51,95,255,0.12) 40%, rgba(11,12,16,0) 70%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            background: "linear-gradient(180deg, rgba(11,12,16,0) 55%, rgba(11,12,16,0.9) 100%)",
          }}
        />

        <div style={{ position: "relative", display: "flex", width: "100%", padding: "56px 64px", gap: 48 }}>
          {/* left */}
          <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <img src={LOGO_SVG} width={40} height={40} alt="" />
              <span style={{ fontSize: 26, fontWeight: 600, letterSpacing: "-0.03em" }}>
                Dev<span style={{ color: C.text2 }}>Folio</span>
              </span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
              <div
                style={{
                  display: "flex",
                  padding: 5,
                  borderRadius: 40,
                  background: `linear-gradient(135deg, ${C.accentLt}, ${C.accent})`,
                }}
              >
                <img
                  src={avatar ?? BLANK_AVATAR_SVG}
                  width={150}
                  height={150}
                  alt=""
                  style={{ borderRadius: 36, background: "#1b1e26" }}
                />
              </div>
              <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                <span style={{ fontSize: nameSize, fontWeight: 700, letterSpacing: "-0.04em", lineHeight: 1.02 }}>
                  {card.displayName}
                </span>
                <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 12 }}>
                  {!sameName && (
                    <span style={{ fontSize: 24, color: C.text2 }}>@{card.username}</span>
                  )}
                  <span
                    style={{
                      display: "flex",
                      fontSize: 17,
                      fontWeight: 500,
                      padding: "6px 14px",
                      borderRadius: 999,
                      color: card.claimed ? "#fff" : C.accentLt,
                      background: card.claimed ? C.accent : "rgba(51,95,255,0.14)",
                      border: card.claimed ? "none" : "1px solid rgba(51,95,255,0.35)",
                    }}
                  >
                    {card.claimed ? "Verified developer" : "Roblox developer"}
                  </span>
                </div>
              </div>
            </div>

            {stats.length > 0 ? (
              <div style={{ display: "flex", gap: 14 }}>
                {stats.map((s) => (
                  <Stat key={s.label} value={s.value} label={s.label} />
                ))}
              </div>
            ) : (
              <span style={{ fontSize: 26, color: C.text2 }}>Games, visits and live stats on one page.</span>
            )}

            <span style={{ fontSize: 20, color: C.text3, letterSpacing: "0.01em" }}>
              devfolio.lol/users/{card.username}
            </span>
          </div>

          {/* right: top games */}
          {games.length > 0 && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                width: 380,
                gap: 14,
              }}
            >
              <span style={{ fontSize: 17, color: C.text3, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 4 }}>
                Top games
              </span>
              {games.map((g) => (
                <div
                  key={g.title}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 18,
                    padding: 14,
                    borderRadius: 24,
                    background: "rgba(19,21,27,0.85)",
                    border: `1px solid ${C.line}`,
                  }}
                >
                  <img src={g.icon!} width={84} height={84} alt="" style={{ borderRadius: 18 }} />
                  <div style={{ display: "flex", flexDirection: "column", minWidth: 0, flex: 1 }}>
                    <span
                      style={{
                        fontSize: 22,
                        fontWeight: 600,
                        letterSpacing: "-0.02em",
                        overflow: "hidden",
                        whiteSpace: "nowrap",
                        textOverflow: "ellipsis",
                        maxWidth: 240,
                      }}
                    >
                      {g.title}
                    </span>
                    <span style={{ fontSize: 18, color: C.accentLt, marginTop: 4 }}>
                      {formatNumber(g.visits)} visits
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts,
      headers: { "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400" },
    }
  );
}
