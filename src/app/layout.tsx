import "@fontsource-variable/nunito";
import "@fontsource-variable/inter";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import { AppProviders } from "@/components/providers/AppProviders";
import { BRAND_NAME } from "@/lib/config";
import { SITE_URL } from "@/lib/site";

const description =
  "Create one question set and play it as a tile grid, tug of war, mystery box and more. Shared-screen team games for the classroom, no student devices needed.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${BRAND_NAME}: classroom team games on one screen`,
    template: `%s | ${BRAND_NAME}`,
  },
  description,
  applicationName: BRAND_NAME,
  keywords: ["classroom games", "quiz games for teachers", "ESL games", "review games", "team games", "projector games"],
  openGraph: {
    type: "website",
    siteName: BRAND_NAME,
    title: `${BRAND_NAME}: classroom team games on one screen`,
    description,
    url: "/",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: `${BRAND_NAME}: classroom team games on one screen`,
    description,
  },
  appleWebApp: { capable: true, title: BRAND_NAME, statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#5b3ff5",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
