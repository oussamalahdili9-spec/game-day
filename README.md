# Game Day

Shared-screen classroom quiz games built around **Create Once, Play Any Way**: a teacher makes one question set and plays it in any of six team game modes on a projector. Students don't need devices.

Built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Lucide icons and Framer Motion.

## Put it online

See **DEPLOY.md** for a step-by-step guide to a free Vercel deployment (no Terminal needed).

## Run it locally

You need **Node.js 20.9 or newer** (`node -v` to check).

```bash
npm install
npm run dev
```

Open http://localhost:3000.

For a production build:

```bash
npm run build
npm start
```

## Single-file preview

`npm run build:preview` (needs Python 3) bundles the whole app into one HTML file at `artifact/build/index.html`, with Next.js routing swapped for a small in-memory router. Open it in any browser, no server needed. It's handy for showing the site on a phone.

## What's inside

| Page | What it does |
| --- | --- |
| `/` | Homepage: sticky navbar, hero with a playable tile-grid board, 6 game modes with filter and "How to play" modals, how it works, library, pricing with a Monthly/Yearly toggle and comparison table, FAQ accordion, footer |
| `/login`, `/signup` | Split-screen auth: switch between Log In and Create Account, Continue with Google, email and password checks, Forgot Password, Continue as Guest (Demo), and a Pro plan badge when you arrive from "Upgrade to Pro" |
| `/dashboard` | Plan badge, Upgrade button, set usage meter, My Question Sets (create, paste a list, AI generate, edit, delete), and game modes with Pro modes locked behind an upgrade modal |
| `/play/[setId]` | Game setup (pick a mode, 2 to 8 teams, team names), then the game. `/play/demo` is the public demo |

All six modes are playable: Classic Tile Grid, Tug of War and Mystery Box (Free), and Bomb Defusal, Castle Siege and Connect 4 Grid (Pro).

## Folder structure

```
src/
  app/                      Routes (App Router)
    layout.tsx              Fonts, global styles, providers
    page.tsx                Homepage
    login/ signup/          Auth pages
    dashboard/              Teacher dashboard
    play/[setId]/           Game setup and play
    not-found.tsx
    globals.css             Tailwind theme: colours, fonts, shadows
  components/
    home/                   Homepage sections
    auth/                   Auth screen and brand panel
    dashboard/              Dashboard and question-set editor
    play/                   Game setup screen
    game/                   The six games, mode artwork, shared game parts
    layout/                 Navbar and footer
    upgrade/                Upgrade-to-Pro modal (available anywhere)
    providers/              App-wide providers
    ui/                     Button, Badge, Modal, Logo, billing toggle
  lib/
    config.ts               Brand name, prices, limits, testimonial
    site.ts                 Public site address for share previews and the sitemap
    modes.ts                The six game modes
    plans.ts                Free and Pro feature lists
    sample-sets.ts          Library question sets
    auth.tsx                Mock authentication (browser storage)
    sets.tsx                Mock question-set database (browser storage)
    ai.ts                   Question generator stub for "Generate with AI"
```

## Change the brand, prices and limits

Everything is in `src/lib/config.ts`:

- `BRAND_NAME`, `BRAND_TAGLINE`, `SUPPORT_EMAIL`
- `PRICING`: currency, monthly and yearly Pro price. The yearly saving badge is worked out from these (9 a month and 79 a year is a 27% saving).
- `LIMITS`: question sets and teams for Free and Pro
- `TESTIMONIAL`: set a real teacher quote to show it on the login page. While it is `null` the page shows a feature list instead, so no made-up review appears.

Colours and fonts live in `src/app/globals.css` under `@theme`.

## What is mocked

So every flow works with no backend, these parts are simulated in the browser:

- **Accounts** (`src/lib/auth.tsx`): log in, sign up, Google and guest sign-in save a user in `localStorage`. Any email and password work.
- **Question sets** (`src/lib/sets.tsx`): saved in `localStorage`, so they stay in one browser.
- **Upgrading to Pro**: switches the plan instantly. No payment is taken.
- **AI Question Generator** (`src/lib/ai.ts`): returns questions from small built-in banks for English, Maths, Science and General.
- **Forgot password**: shows the confirmation but sends no email.

## Before going live

1. Replace mock auth with a real provider (for example Auth.js, Clerk or Supabase Auth). Keep the same `useAuth()` shape and the pages won't need to change.
2. Store users and question sets in a database instead of `localStorage`.
3. Take payments for Pro (for example Stripe Checkout with webhooks that set the user's plan).
4. Connect a real AI model in `src/lib/ai.ts` through a server route so your API key stays private.
5. Add privacy policy and terms pages and link them from the footer, since the site collects teacher emails.
6. Set `SUPPORT_EMAIL` to a real address.
7. Deploy on Vercel (see DEPLOY.md). Vercel's free Hobby plan is for non-commercial use; move to a paid plan before charging teachers.
8. If you add your own domain, set `NEXT_PUBLIC_SITE_URL` in Vercel's Environment Variables so share previews and the sitemap use it.
