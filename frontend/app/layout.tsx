import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Navigation from "../components/Navigation";
import Link from "next/link";
import { TOOLS, CATEGORIES } from "../components/tools-config";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "SpeakApp AI - AI-Powered Voice & Audio Transcription Platform",
  description: "Free AI-powered transcription tools for Instagram Reels, WhatsApp voice notes, lectures, and meetings. Transcribe speech to text instantly with SpeakApp AI.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-gradient-to-br from-slate-50 to-blue-50/30 text-slate-900">
        <Navigation />
        <main className="flex-1">{children}</main>
        
        {/* Dynamic Footer matching SpeakApp AI */}
        <footer className="bg-white border-t border-slate-200 py-16 px-4 sm:px-6">
          <div className="container mx-auto max-w-7xl">
            {/* Top Download banner */}
            <div className="text-center pb-12 mb-12 border-b border-slate-100 flex flex-col items-center">
              <h3 className="text-2xl font-bold text-slate-800 mb-2">Transcribe voice on the go</h3>
              <p className="text-slate-500 mb-6 max-w-md text-sm">Download our desktop or mobile companion apps to record system-level meetings and voice memos instantly.</p>
              <div className="flex flex-col sm:flex-row gap-3">
                <Link href="#" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition">
                  📱 Get Mobile App
                </Link>
                <Link href="#" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition">
                  💻 Get Desktop App
                </Link>
              </div>
            </div>

            {/* Links Columns */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-8 mb-16">
              {/* Category columns dynamically generated for maximum extensibility */}
              {CATEGORIES.map((category) => (
                <div key={category} className="flex flex-col gap-3">
                  <h4 className="text-xs font-semibold text-slate-400 tracking-wider uppercase">
                    {category}
                  </h4>
                  <ul className="flex flex-col gap-2">
                    {TOOLS.filter((t) => t.category === category).map((tool) => (
                      <li key={tool.slug}>
                        <Link
                          href={`/tools/${tool.slug}`}
                          className="text-xs text-slate-600 hover:text-indigo-600 transition"
                        >
                          {tool.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}

              {/* Product links */}
              <div className="flex flex-col gap-3">
                <h4 className="text-xs font-semibold text-slate-400 tracking-wider uppercase">Product</h4>
                <ul className="flex flex-col gap-2">
                  <li><Link href="/tools" className="text-xs text-slate-600 hover:text-indigo-600 transition">All Tools</Link></li>
                  <li><Link href="#" className="text-xs text-slate-600 hover:text-indigo-600 transition">iPhone App</Link></li>
                  <li><Link href="#" className="text-xs text-slate-600 hover:text-indigo-600 transition">Android App</Link></li>
                  <li><Link href="#" className="text-xs text-slate-600 hover:text-indigo-600 transition">Desktop App</Link></li>
                  <li><Link href="/login" className="text-xs text-slate-600 hover:text-indigo-600 transition">Login / Sign Up</Link></li>
                </ul>
              </div>

              {/* Company links */}
              <div className="flex flex-col gap-3">
                <h4 className="text-xs font-semibold text-slate-400 tracking-wider uppercase">Company</h4>
                <ul className="flex flex-col gap-2">
                  <li><Link href="#" className="text-xs text-slate-600 hover:text-indigo-600 transition">About SpeakApp</Link></li>
                  <li><Link href="#" className="text-xs text-slate-600 hover:text-indigo-600 transition">Privacy Policy</Link></li>
                  <li><Link href="#" className="text-xs text-slate-600 hover:text-indigo-600 transition">Terms of Service</Link></li>
                </ul>
              </div>
            </div>

            {/* Bottom Copyright */}
            <div className="flex flex-col md:flex-row items-center justify-between pt-8 border-t border-slate-100 gap-4 text-center md:text-left">
              <Link href="/" className="flex items-center gap-2">
                <div className="w-6 h-6 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-black text-sm">S</span>
                </div>
                <span className="text-lg font-black tracking-tight text-slate-800">SPEAKAPP</span>
              </Link>
              <p className="text-xs text-slate-400">
                © {new Date().getFullYear()} SpeakApp. All rights reserved.
              </p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
