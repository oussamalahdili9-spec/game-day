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
| `/dashboard` | Plan badge, Upgrade button, set usage meter, My Question Sets (create, paste a list, AI generate, add pictures, edit, delete), Create from Lesson / Course, and game modes with Pro modes locked behind an upgrade modal |
| `/play/[setId]` | Game setup (pick a mode, 2 to 8 teams, team names), then the game. `/play/demo` is the public demo |

All six modes are playable: Classic Tile Grid, Tug of War and Mystery Box (Free), and Bomb Defusal, Castle Siege and Connect 4 Grid (Pro).

## Picture questions (photos, PNGs and GIFs)

Any question can have a picture, with or without question text. In the set editor:

- click the picture box on a row to **upload** a file (or drag one onto the box), **paste a link** to a picture or GIF on the web, or pick one of the built-in **samples**;
- use **Add pictures** (or drop several files on the list) to add many at once. A file named `elephant.png` goes on the card whose answer is "elephant"; other files become new "What is this?" cards.

Uploads stay in the teacher's browser (IndexedDB). Photos over 1600 px are shrunk and re-saved as WebP (PNG when they have see-through parts), so big photos don't fill the browser's storage. GIFs are never changed, so they keep their animation. Every game shows the picture large and centred, with a full-screen button for projectors, and the answer stays hidden until **Show answer**.

## Create from Lesson / Course

On the dashboard, **Create from Lesson / Course** reads a PDF, Word (.docx), CSV or text file, or pasted text. It finds the lessons or units (Unit 1, Lesson 2, Chapter 3, Week 4…), their vocabulary (with meanings when given), sentence patterns and question–answer pairs. Course-outline tables in PDFs and Word files are read row by row, so each unit keeps its own words.

- **Generate games** writes questions and saves one set per lesson or one combined set. With no AI key it uses the built-in generator, which only uses the lesson's own words and patterns: missing letters, unscramble, odd one out, "how do you answer…", meanings, and sample pictures for words like *cat* or *sunny*.
- **Open in editor** makes one card per word, ready for the teacher's own pictures. With several lessons it opens them one after another.

The same import is available inside the editor (**Import from lesson**) to add to an existing set.

### Switching on AI

Add one of these in Vercel (**Settings → Environment Variables**), then redeploy:

| Variable | Value |
| --- | --- |
| `ANTHROPIC_API_KEY` | Your Claude API key (from console.anthropic.com) |
| `OPENAI_API_KEY` | Or an OpenAI key |
| `AI_PROVIDER` | Optional: `anthropic` or `openai`, if you add both keys |
| `AI_MODEL` | Optional: model name. Defaults to `claude-sonnet-5-5` (Claude) or `gpt-5-mini` (OpenAI) |

The key stays on the server (`src/app/api/generate-questions/route.ts`). If the AI service fails, the built-in generator is used instead, so teachers always get questions.

## Folder structure

```
src/
  app/                      Routes (App Router)
    layout.tsx              Fonts, global styles, providers
    page.tsx                Homepage
    login/ signup/          Auth pages
    dashboard/              Teacher dashboard
    play/[setId]/           Game setup and play
    api/generate-questions/ AI question writer (only used when an AI key is set)
    not-found.tsx
    globals.css             Tailwind theme: colours, fonts, shadows
  components/
    home/                   Homepage sections
    auth/                   Auth screen and brand panel
    dashboard/              Dashboard and question-set editor
    media/                  Picture box, picture picker and picture display
    lesson/                 Create from Lesson / Course window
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
    sets.tsx                Question sets, saved in the browser (IndexedDB)
    idb.ts                  Small IndexedDB helper
    media/                  Picture storage, compression and built-in sample pictures
    lesson/                 Lesson import: read PDF/Word/CSV, find units and words, generate questions, AI client
    ai.ts                   Question generator stub for "Generate with AI"
```

`public/pdfjs/` holds Mozilla's PDF reader (pdf.js, Apache-2.0 licence, from the `pdfjs-dist` package). It only downloads when a teacher opens a PDF. `public/media/presets/` holds the built-in sample pictures.

## Change the brand, prices and limits

Everything is in `src/lib/config.ts`:

- `FREE_LAUNCH`: while `true`, every teacher gets all Pro features for free and the site shows a launch offer. Set it to `false` when you start charging.
- `BRAND_NAME`, `BRAND_TAGLINE`, `SUPPORT_EMAIL`
- `PRICING`: currency, monthly and yearly Pro price. The yearly saving badge is worked out from these (9 a month and 79 a year is a 27% saving).
- `LIMITS`: question sets and teams for Free and Pro
- `TESTIMONIAL`: set a real teacher quote to show it on the login page. While it is `null` the page shows a feature list instead, so no made-up review appears.

Colours and fonts live in `src/app/globals.css` under `@theme`.

## What is mocked

So every flow works with no backend, these parts are simulated in the browser:

- **Accounts** (`src/lib/auth.tsx`): log in, sign up, Google and guest sign-in save a user in `localStorage`. Any email and password work.
- **Question sets and pictures** (`src/lib/sets.tsx`, `src/lib/media/`): saved in the browser's IndexedDB, so they stay in one browser. Sets saved by the older version (in `localStorage`) are moved over automatically.
- **Upgrading to Pro**: switches the plan instantly. No payment is taken.
- **AI Question Generator** (`src/lib/ai.ts`): returns questions from small built-in banks for English, Maths, Science and General.
- **Forgot password**: shows the confirmation but sends no email.

## Before going live

1. Replace mock auth with a real provider (for example Auth.js, Clerk or Supabase Auth). Keep the same `useAuth()` shape and the pages won't need to change.
2. Store users, question sets and pictures in a database and file storage instead of the browser, so teachers see their sets on every device.
3. Take payments for Pro (for example Stripe Checkout with webhooks that set the user's plan).
4. Add an AI key (see "Switching on AI") for lesson imports, and connect `src/lib/ai.ts` to the same route if you want the editor's "Generate with AI" button to use it too.
5. Add privacy policy and terms pages and link them from the footer, since the site collects teacher emails.
6. Set `SUPPORT_EMAIL` to a real address.
7. Deploy on Vercel (see DEPLOY.md). Vercel's free Hobby plan is for non-commercial use; move to a paid plan before charging teachers.
8. If you add your own domain, set `NEXT_PUBLIC_SITE_URL` in Vercel's Environment Variables so share previews and the sitemap use it.
