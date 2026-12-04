import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { BRAND_NAME, BRAND_TAGLINE, SUPPORT_EMAIL } from "@/lib/config";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { href: "/#modes", label: "Game modes" },
      { href: "/#library", label: "Library" },
      { href: "/#pricing", label: "Pricing" },
      { href: "/play/demo", label: "Live demo" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/login", label: "Log in" },
      { href: "/signup", label: "Create account" },
      { href: "/dashboard", label: "Dashboard" },
    ],
  },
  {
    title: "Help",
    links: [
      { href: "/#faq", label: "FAQ" },
      { href: `mailto:${SUPPORT_EMAIL}`, label: SUPPORT_EMAIL },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="flex flex-col items-start gap-3">
          <Logo />
          <p className="max-w-xs text-ink-soft">{BRAND_TAGLINE} Team quiz games for one classroom screen.</p>
        </div>
        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="font-display text-sm font-black uppercase tracking-wider text-ink">{col.title}</h2>
            <ul className="mt-4 flex flex-col gap-2.5">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="break-all text-ink-soft transition hover:text-brand-700">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-slate-100">
        <p className="mx-auto max-w-7xl px-5 py-6 text-sm text-ink-soft sm:px-8">
          © {new Date().getFullYear()} {BRAND_NAME}. Made for teachers.
        </p>
      </div>
    </footer>
  );
}
