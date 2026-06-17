# DevFolio

Portfolio platform for Roblox developers. Showcase your games with live stats at `devfolio.lol/username`.

## Tech Stack

- **Next.js 14** (App Router) + TypeScript
- **Tailwind CSS** + Framer Motion
- **PostgreSQL** + Prisma (Phase 2)
- **Upstash Redis** for API caching (30min TTL)
- **Anthropic Claude API** for contribution verification (Phase 2)
- **Vercel** deployment target

## Getting Started

```bash
npm install
cp .env.example .env
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## MVP Features (Phase 1)

- [x] Design system — dark slate + electric teal, custom scrollbar, noise texture
- [x] Landing page — animated ticker, bento grid, how-it-works, CTA
- [x] Username lookup → Roblox API → read-only preview at `/preview/[username]`
- [x] Grid layout with dark/teal theme
- [x] Game cards with live stats (visits, rating, concurrent, favorites)
- [x] Shareable public profile at `/[username]`
- [x] Dynamic OG images for Discord/Twitter previews
- [x] Skeleton loaders, animated counters, parallax tilt, page transitions
- [x] Mobile bottom nav, PWA manifest, 44px tap targets

## Phase 2 (Not Yet Built)

- Roblox OAuth 2.0 authentication
- Onboarding flow (`/onboard`)
- Dashboard with drag-and-drop, theme customization
- AI contribution verification via Claude API
- Explore page with search and filters
- Database persistence with Prisma

## API Routes

| Route | Description |
|-------|-------------|
| `GET /api/profile/[username]` | Fetch portfolio data (cached 30min) |
| `GET /api/og?username=` | Generate OG image |

## Roblox API Integration

All Roblox API calls go through the backend (`src/lib/roblox.ts`) with 30-minute caching via Upstash Redis (falls back to in-memory cache).

## Project Structure

```
src/
├── app/                  # Next.js App Router pages
│   ├── page.tsx          # Landing page
│   ├── preview/          # Preview flow
│   ├── [username]/       # Public shareable profiles
│   ├── explore/          # Browse profiles (Phase 2)
│   └── api/              # Backend API routes
├── components/
│   ├── landing/          # Landing page sections
│   ├── profile/          # Profile view components
│   ├── ui/               # Design system primitives
│   └── layout/           # Nav, transitions, mobile nav
├── lib/
│   ├── roblox.ts         # Roblox API integration
│   ├── cache.ts          # Redis + memory caching
│   └── utils.ts          # Formatting helpers
└── types/                # TypeScript interfaces
```
