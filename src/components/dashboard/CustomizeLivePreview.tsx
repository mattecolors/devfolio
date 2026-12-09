"use client";

import Image from "next/image";
import type { LayoutType, CardStyle, FontPair, ProfileTheme } from "@/types";
import {
  cardStyleClass,
  layoutGridClass,
  layoutItemClass,
  themeToCssVars,
  type StoredTheme,
} from "@/lib/theme";
import { cn } from "@/lib/utils";

interface CustomizeLivePreviewProps {
  theme: ProfileTheme & { bgColor?: string; preset?: string };
  bio: string;
  tagline: string;
  slug: string;
  avatarUrl: string;
  displayName: string;
}

const SAMPLE_GAMES = [
  { title: "Jailbreak", genre: "Action" },
  { title: "Pet Sim", genre: "Simulation" },
  { title: "Brookhaven", genre: "Town" },
];

// Colors come from the theme's CSS variables so every preset (light or dark) stays readable.
function previewTextColor(_bgColor?: string) {
  return "var(--text-1)";
}

function previewMutedColor(_bgColor?: string) {
  return "var(--text-2)";
}

function PreviewGameCard({
  title,
  genre,
  layout,
  cardStyle,
  accentColor,
  bgColor,
  index,
}: {
  title: string;
  genre: string;
  layout: LayoutType;
  cardStyle: CardStyle;
  accentColor: string;
  bgColor: string;
  index: number;
}) {
  const text = previewTextColor(bgColor);
  const muted = previewMutedColor(bgColor);

  if (layout === "minimal") {
    return (
      <div
        className={cn(
          "flex items-center gap-2 rounded-xl p-2",
          cardStyleClass(cardStyle)
        )}
      >
        <div className="w-10 h-10 rounded-md bg-[var(--bg-subtle)] shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold truncate" style={{ color: text }}>
            {title}
          </p>
          <p className="text-[10px]" style={{ color: muted }}>
            {genre}
          </p>
        </div>
      </div>
    );
  }

  if (layout === "magazine") {
    return (
      <div
        className={cn("flex rounded-xl overflow-hidden", cardStyleClass(cardStyle))}
      >
        <div className="w-20 shrink-0 bg-[var(--bg-subtle)] min-h-[72px]" />
        <div className="p-2 flex-1 min-w-0">
          <p className="text-xs font-semibold truncate" style={{ color: text }}>
            {title}
          </p>
          <p className="text-[10px] mt-1" style={{ color: muted }}>
            {genre} · Verified
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-xl overflow-hidden flex flex-col",
        cardStyleClass(cardStyle),
        layout === "bento" && index === 0 && "min-h-[120px]"
      )}
    >
      <div
        className={cn(
          "bg-[var(--bg-subtle)]",
          layout === "bento" && index === 0 ? "h-16" : "h-12"
        )}
      />
      <div className="p-2">
        <p className="text-xs font-semibold truncate" style={{ color: text }}>
          {title}
        </p>
        <p className="text-[10px] mt-0.5" style={{ color: "var(--accent)" }}>
          Verified
        </p>
      </div>
    </div>
  );
}

export function CustomizeLivePreview({
  theme,
  bio,
  tagline,
  slug,
  avatarUrl,
  displayName,
}: CustomizeLivePreviewProps) {
  const bgColor = theme.bgColor ?? "#09090b";
  const vars = themeToCssVars(theme as StoredTheme);
  const text = previewTextColor(bgColor);
  const muted = previewMutedColor(bgColor);
  const layout = theme.layout ?? "grid";
  const cardStyle = theme.cardStyle ?? "default";
  const fontPair = theme.fontPair ?? "default";
  const games = SAMPLE_GAMES.slice(0, layout === "minimal" ? 2 : 3);

  return (
    <div
      data-profile-theme=""
      data-font-pair={fontPair}
      style={vars}
      className="rounded-2xl border border-[var(--border)] overflow-hidden transition-colors duration-500"
    >
      <div className="p-5">
        <div className="flex items-center gap-3 mb-3">
          {avatarUrl && (
            <Image
              src={avatarUrl}
              alt=""
              width={40}
              height={40}
              className="rounded-full"
              unoptimized
            />
          )}
          <div className="min-w-0">
            <p className="font-display font-semibold tracking-[-0.02em] text-base truncate" style={{ color: text }}>
              {displayName}
            </p>
            <p className="text-[10px] truncate" style={{ color: muted }}>
              devfolio.lol/users/{slug}
            </p>
          </div>
        </div>

        {tagline && (
          <p className="text-xs mb-3 line-clamp-2" style={{ color: muted }}>
            {tagline}
          </p>
        )}
        {bio && (
          <p className="text-[11px] mb-3 line-clamp-2 lg:hidden" style={{ color: muted }}>
            {bio}
          </p>
        )}

        <p
          className="text-[10px] uppercase tracking-wider mb-2"
          style={{ color: muted }}
        >
          Games · {layout}
        </p>

        <div className={layoutGridClass(layout)}>
          {games.map((game, index) => (
            <div key={game.title} className={layoutItemClass(layout, index)}>
              <PreviewGameCard
                title={game.title}
                genre={game.genre}
                layout={layout}
                cardStyle={cardStyle}
                accentColor={theme.accentColor}
                bgColor={bgColor}
                index={index}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
