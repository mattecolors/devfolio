# DevFolio

DevFolio is a portfolio platform for Roblox developers. Claim a profile, sync games from Roblox with live stats, customize your page, and share a canonical URL at [devfolio.lol](https://devfolio.lol).

---

## Routes

| Route | Description |
|-------|-------------|
| `/` | Landing page with hero, featured profiles, and claim CTA |
| `/preview/[username]` | Read-only preview for unclaimed Roblox accounts |
| `/users/[slug]` | Public claimed profile (canonical URL) |
| `/explore` | Browse public developer portfolios |
| `/claim` | Claim flow entry (redirects to login or dashboard) |
| `/login` | Roblox OAuth or bio verification sign-in |
| `/onboard` | First-time game sync wizard |
| `/dashboard` | Overview — visits, profile views, sync status |
| `/dashboard/games` | Drag-and-drop game list, visibility toggles, resync |
| `/dashboard/customize` | Theme presets, layout, bio, tagline |
| `/dashboard/settings` | Slug, social connections, account |

Legacy `/[username]` URLs redirect to `/users/[slug]`.

---

## Motivation

Roblox developers scatter their work across DevForum posts, Discord bios, and static link trees. Game stats live on Roblox but rarely appear on a personal portfolio. DevFolio pulls solo and group games automatically, verifies ownership where possible, and gives each developer a shareable page with live metrics and OG previews for Discord and X.

---

## Authentication

Sign in with **Roblox OAuth** (OIDC via Auth.js) or **bio verification** when OAuth is unavailable.

```text
1. User visits /login
2a. Roblox OAuth → upsert User row → JWT session (30 days)
2b. Bio verify → paste code in Roblox bio → credentials provider → session
3. /claim or /onboard → /dashboard
```

Production requires `AUTH_URL`, `AUTH_SECRET`, and `ROBLOX_CLIENT_ID` / `ROBLOX_CLIENT_SECRET` from the [Roblox Creator Dashboard](https://create.roblox.com/dashboard/credentials).

---

## Profiles

Claimed profiles live at `/users/{slug}`. Slugs are generated from the Roblox username and deduplicated (`user`, `user-1`, …). Reserved slugs (`dashboard`, `explore`, `api`, etc.) cannot be claimed.

- **Preview** — anyone can look up a Roblox username and view `/preview/{username}` before claiming.
- **Claimed** — synced games, custom theme, social links, and profile view analytics.
- **OG images** — `GET /api/og?username=` generates share cards for social embeds.

Profile lookup resolves by slug or Roblox username so older links keep working after a slug change.

---

## Dashboard

After onboarding, the dashboard manages the full portfolio lifecycle.

| Area | What it does |
|------|----------------|
| **Games** | Sync from Roblox (solo + group games), drag-and-drop reorder, show/hide on public profile |
| **Customize** | Layout (grid, bento, magazine, minimal), card style, font pair, accent color, bio, tagline |
| **Settings** | Custom slug, social connections, profile visibility |
| **Overview** | Total visits, game count, 7-day / 30-day / all-time profile views |

Games are never deleted from the database — hiding sets `isVisible: false`. Re-sync upserts stats and preserves visibility. Sync is rate-limited to once per 10 minutes per user.

---

## Social connections

Settings exposes a Discord-style connection grid for GitHub, Discord, X, YouTube, and a personal website.

| Platform | Verification |
|----------|--------------|
| GitHub | OAuth (`GITHUB_CLIENT_ID` / `SECRET`) — verified badge |
| Discord | OAuth (`DISCORD_CLIENT_ID` / `SECRET`) — verified badge |
| X, YouTube, Website | Manual URL — stored link, no OAuth badge |

OAuth callbacks:

- `https://devfolio.lol/api/social/callback/github`
- `https://devfolio.lol/api/social/callback/discord`

---

## Game verification

Group and solo games can be verified against Roblox ownership data. When `ANTHROPIC_API_KEY` is set, Claude assesses contribution confidence from group roles and game metadata. Without the key, games are auto-verified with a lower confidence score.

---

## Tech stack

| Layer | Choice |
|-------|--------|
| Framework | Next.js 16 (App Router) + TypeScript |
| Styling | Tailwind CSS + Framer Motion |
| Auth | Auth.js v5 (NextAuth) — JWT sessions, Roblox OIDC + bio credentials |
| Database | PostgreSQL + Prisma |
| Cache | Upstash Redis (optional; falls back to in-memory) |
| OG images | `@vercel/og` |
| Deploy | Vercel |

---

## Getting started

```sh
npm install
cp .env.example .env
# Fill DATABASE_URL, AUTH_SECRET, ROBLOX_CLIENT_ID, ROBLOX_CLIENT_SECRET
npm run db:push
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_APP_URL` | Yes | Public app URL (`https://devfolio.lol` in production) |
| `AUTH_URL` | Yes | Auth.js canonical URL (same as app URL, no trailing slash) |
| `AUTH_SECRET` | Yes | `openssl rand -base64 32` |
| `DATABASE_URL` | Yes | PostgreSQL — use Supabase pooler (`:6543`) on serverless |
| `ROBLOX_CLIENT_ID` | Yes | Roblox OAuth app ID |
| `ROBLOX_CLIENT_SECRET` | Yes | Roblox OAuth secret |
| `UPSTASH_REDIS_REST_URL` | No | API response caching |
| `UPSTASH_REDIS_REST_TOKEN` | No | Redis auth token |
| `GITHUB_CLIENT_ID` / `SECRET` | No | Verified GitHub connections |
| `DISCORD_CLIENT_ID` / `SECRET` | No | Verified Discord connections |
| `ANTHROPIC_API_KEY` | No | AI game verification |

---

## API routes

| Route | Method | Description |
|-------|--------|-------------|
| `/api/profile/[username]` | GET | Portfolio data (cached) |
| `/api/profile/claimed` | GET | Claimed profile by slug |
| `/api/profile/view` | POST | Record profile view |
| `/api/sync` | POST | Trigger Roblox game sync |
| `/api/sync-status/[username]` | GET | Sync progress stream |
| `/api/games` | GET | User's games |
| `/api/games/[id]` | PATCH | Toggle visibility |
| `/api/games/reorder` | POST | Update sort order |
| `/api/verify-game` | POST | Run verification on a game |
| `/api/user/slug` | PATCH | Update profile slug |
| `/api/user/social` | GET/PATCH | Social links |
| `/api/social/connect/[platform]` | GET | Start OAuth flow |
| `/api/social/callback/[platform]` | GET | OAuth callback |
| `/api/explore` | GET | Public profile search |
| `/api/og` | GET | Dynamic OG image |
| `/api/auth/[...nextauth]` | * | Auth.js handlers |
| `/api/auth/bio/start` | POST | Start bio verification |

Roblox API calls are centralized in `src/lib/roblox.ts` with 30-minute caching.

---

## Project structure

```
src/
├── app/
│   ├── page.tsx              # Landing
│   ├── users/[slug]/         # Claimed public profiles
│   ├── preview/[username]/   # Unclaimed previews
│   ├── explore/              # Browse profiles
│   ├── login/                # Sign in
│   ├── onboard/              # First sync wizard
│   ├── dashboard/            # Overview, games, customize, settings
│   └── api/                  # Backend routes
├── components/
│   ├── landing/              # Hero, ticker, featured, footer
│   ├── profile/              # Profile view, sidebar, game cards
│   ├── dashboard/            # Games manager, customize, social editor
│   ├── explore/              # Search and filters
│   ├── layout/               # App chrome, nav, mobile nav
│   └── ui/                   # Design system primitives
├── lib/
│   ├── roblox.ts             # Roblox API integration
│   ├── game-sync.ts          # Sync + visibility preservation
│   ├── game-verification.ts  # Ownership verification
│   ├── profile-db.ts         # DB → portfolio mapping
│   ├── profile-path.ts       # Slug routes and reserved names
│   ├── social-links.ts       # Platform config + validation
│   ├── social-oauth.ts       # GitHub / Discord OAuth
│   └── cache.ts              # Redis + memory cache
├── auth.ts                   # Auth.js config
└── types/                    # Shared TypeScript types
```

---

## Development

```sh
npm run dev          # Start dev server
npm run build        # prisma generate + next build
npm run lint         # ESLint (src/)
npm run db:push      # Push schema to database
npm run db:migrate   # Run migrations (dev)
npm run db:studio    # Prisma Studio
```

Production checklist:

1. Set all required env vars on Vercel.
2. Use the Supabase **connection pooler** URL for `DATABASE_URL`.
3. Set `AUTH_URL` and `NEXT_PUBLIC_APP_URL` to `https://devfolio.lol`.
4. Register OAuth redirect URIs for Roblox, GitHub, and Discord against the production domain.

---

## License

Private — all rights reserved.
