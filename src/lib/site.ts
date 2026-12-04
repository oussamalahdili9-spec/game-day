/**
 * The site's public address, used for share previews, the sitemap and robots.txt.
 * On Vercel it is filled in automatically from your production .vercel.app address.
 * If you add your own domain later, set NEXT_PUBLIC_SITE_URL in Vercel's
 * Environment Variables (for example https://gameday.school).
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")
).replace(/\/$/, "");
