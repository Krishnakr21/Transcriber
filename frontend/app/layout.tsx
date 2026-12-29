import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import Navigation from "../components/Navigation";
import { CATEGORIES, TOOLS } from "../components/tools-config";
import { CONTACT_EMAIL, SITE_NAME, SITE_URL } from "../lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `Free Video and Audio to Text Transcripts | ${SITE_NAME}`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "Turn YouTube videos, Instagram Reels, WhatsApp voice notes and recordings into text. Free, with times and subtitles. No sign-up.",
  openGraph: { siteName: SITE_NAME, type: "website" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="antialiased">
      <body className="min-h-screen flex flex-col selection:bg-emerald-500 selection:text-slate-950">
        <Navigation />
        <main className="flex-1">{children}</main>

        <footer className="border-t border-slate-800 bg-slate-950/60 py-12 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8 mb-10">
              {CATEGORIES.map((category) => (
                <div key={category}>
                  <h2 className="text-xs font-semibold text-slate-300 mb-3">{category}</h2>
                  <ul className="space-y-2">
                    {TOOLS.filter((t) => t.category === category).map((tool) => (
                      <li key={tool.slug}>
                        <Link href={`/tools/${tool.slug}`} className="text-xs text-slate-400 hover:text-emerald-400">
                          {tool.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div className="pt-6 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
              <p>
                © {new Date().getFullYear()} {SITE_NAME}
              </p>
              <nav className="flex gap-5">
                <Link href="/tools" className="hover:text-emerald-400">All tools</Link>
                <Link href="/privacy" className="hover:text-emerald-400">Privacy</Link>
                <Link href="/terms" className="hover:text-emerald-400">Terms</Link>
                {CONTACT_EMAIL && (
                  <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-emerald-400">Contact</a>
                )}
              </nav>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
