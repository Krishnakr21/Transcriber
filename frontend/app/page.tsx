'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Navigation from '../components/Navigation';
import { TOOLS, CATEGORIES } from '../components/tools-config';

export default function HomePage() {
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [searchFilter, setSearchFilter] = useState('');

  const filteredTools = TOOLS.filter((tool) => {
    const matchesCat = activeCategory === 'All' || tool.category === activeCategory;
    const matchesSearch =
      tool.name.toLowerCase().includes(searchFilter.toLowerCase()) ||
      tool.description.toLowerCase().includes(searchFilter.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-[#070d19] text-slate-100 flex flex-col selection:bg-emerald-500 selection:text-slate-950">
      <Navigation />

      {/* Hero Section */}
      <section className="relative pt-20 pb-24 px-4 sm:px-6 lg:px-8 overflow-hidden">
        {/* Animated Background Gradient Blobs */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-tr from-emerald-600/20 via-teal-500/15 to-cyan-500/20 rounded-full blur-[120px] pointer-events-none animate-pulse-glow" />
        <div className="absolute top-10 right-10 w-96 h-96 bg-emerald-500/10 rounded-full blur-[90px] pointer-events-none" />

        <div className="max-w-5xl mx-auto text-center relative z-10">
          {/* Badge Pill */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-panel border border-emerald-500/30 text-emerald-300 text-xs font-semibold mb-8 shadow-lg shadow-emerald-950/40 animate-float">
            <span>✨</span>
            <span>Next-Gen Multi-Tool AI Audio Toolkit</span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span className="text-slate-400">100% Backend Powered</span>
          </div>

          {/* Large Hero Headline */}
          <h1 className="text-4xl sm:text-6xl font-black text-slate-100 tracking-tight leading-[1.15] mb-6">
            AI Tools That Save <br className="hidden sm:inline" />
            <span className="gradient-text-emerald">Hours Every Single Day</span>
          </h1>

          {/* Subtitle */}
          <p className="text-base sm:text-xl text-slate-300 max-w-2xl mx-auto leading-relaxed mb-10">
            Instantly transcribe, summarize, translate and convert audio & video into text using advanced AI. Every tool is built into one seamless ecosystem.
          </p>

          {/* Dual CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
            <Link
              href="/tools/whatsapp-voice-to-text"
              className="w-full sm:w-auto px-8 py-4 rounded-2xl btn-primary-gradient text-slate-950 font-bold text-base hover:scale-105 transition shadow-xl shadow-emerald-500/25"
            >
              Start Free Now →
            </Link>
            <a
              href="#tools-catalog"
              className="w-full sm:w-auto px-8 py-4 rounded-2xl glass-panel hover:bg-slate-800 text-slate-200 font-semibold text-base border border-slate-700 transition"
            >
              Browse 20+ Free Tools
            </a>
          </div>

          {/* Floating Microphone & Interactive Mockup Preview */}
          <div className="relative max-w-3xl mx-auto glass-panel rounded-3xl p-6 sm:p-8 border border-emerald-500/25 shadow-2xl shadow-emerald-950/40">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-800 mb-6">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-rose-500/80" />
                <div className="w-3 h-3 rounded-full bg-amber-500/80" />
                <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
              </div>
              <span className="text-xs font-mono text-slate-400">SpeakApp AI Studio Engine</span>
            </div>

            {/* Live Audio Waveform Demo Visualizer */}
            <div className="flex items-center justify-center gap-1.5 h-16 my-4 px-4 bg-slate-950/70 rounded-2xl border border-slate-800">
              {Array.from({ length: 32 }).map((_, i) => (
                <div
                  key={i}
                  className="w-1.5 bg-gradient-to-t from-emerald-500 via-teal-400 to-cyan-400 rounded-full animate-pulse"
                  style={{
                    height: `${Math.sin(i * 0.5) * 40 + 50}%`,
                    animationDelay: `${i * 0.08}s`,
                  }}
                />
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 text-left border-t border-slate-800/80">
              <div className="p-3 rounded-xl bg-slate-900/50">
                <div className="text-[10px] text-slate-400 uppercase font-semibold">Speed</div>
                <div className="text-sm font-bold text-emerald-400">⚡ Real-Time</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/50">
                <div className="text-[10px] text-slate-400 uppercase font-semibold">Accuracy</div>
                <div className="text-sm font-bold text-teal-400">🎯 99.4% Whisper</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/50">
                <div className="text-[10px] text-slate-400 uppercase font-semibold">Languages</div>
                <div className="text-sm font-bold text-cyan-400">🌐 50+ Auto-Detect</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/50">
                <div className="text-[10px] text-slate-400 uppercase font-semibold">Exports</div>
                <div className="text-sm font-bold text-emerald-300">📄 PDF / Word / TXT</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Ecosystem Tools Section */}
      <section id="tools-catalog" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-100 mb-4">
            Specialized <span className="gradient-text-emerald">AI Tools Ecosystem</span>
          </h2>
          <p className="text-slate-400 text-sm sm:text-base">
            Every tool is designed for a specific platform or workflow, backed by our unified AI engine.
          </p>

          {/* Search Bar & Category Filter */}
          <div className="mt-8 space-y-4">
            <div className="max-w-md mx-auto relative">
              <input
                type="text"
                placeholder="Search tools (e.g. WhatsApp, Reel, YouTube, Meeting)..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="w-full glass-input px-4 py-3 rounded-2xl text-sm pl-10 border-slate-800"
              />
              <span className="absolute left-3.5 top-3.5 text-slate-400">🔍</span>
            </div>

            {/* Category Pills */}
            <div className="flex items-center justify-center gap-2 flex-wrap pt-2">
              {['All', ...CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
                    activeCategory === cat
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-bold shadow-md shadow-emerald-500/20'
                      : 'glass-panel text-slate-300 hover:bg-slate-800 hover:text-slate-100 border border-slate-800'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Tools Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTools.map((tool) => (
            <div
              key={tool.slug}
              className="glass-panel glass-panel-hover rounded-3xl p-6 flex flex-col justify-between border border-emerald-500/15"
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-2xl">
                    {tool.icon}
                  </div>
                  <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-900 text-emerald-400 border border-slate-800">
                    {tool.category}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-slate-100 mb-2">{tool.name}</h3>
                <p className="text-xs text-slate-400 leading-relaxed mb-6">{tool.description}</p>
              </div>

              <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                  <span>⚡</span>
                  <span>{tool.inputType === 'url' ? 'Paste URL' : tool.inputType === 'record' ? 'Record Voice' : 'Upload File'}</span>
                </span>

                <Link
                  href={`/tools/${tool.slug}`}
                  className="px-4 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500 hover:text-slate-950 text-emerald-300 text-xs font-bold border border-emerald-500/30 transition"
                >
                  Use Tool →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-slate-950/60 border-y border-emerald-500/10">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-extrabold text-slate-100">How It Works in 3 Simple Steps</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="glass-panel p-6 rounded-2xl text-center border border-slate-800">
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 font-bold text-lg flex items-center justify-center mx-auto mb-4">
                1
              </div>
              <h3 className="text-base font-bold text-slate-100 mb-2">Input Media</h3>
              <p className="text-xs text-slate-400">Upload audio/video files, paste YouTube or Instagram URLs, or record speech live.</p>
            </div>

            <div className="glass-panel p-6 rounded-2xl text-center border border-slate-800">
              <div className="w-12 h-12 rounded-full bg-teal-500/20 text-teal-400 font-bold text-lg flex items-center justify-center mx-auto mb-4">
                2
              </div>
              <h3 className="text-base font-bold text-slate-100 mb-2">AI Processing</h3>
              <p className="text-xs text-slate-400">Our Go worker pipeline extracts audio, runs Whisper AI models, and performs diarization.</p>
            </div>

            <div className="glass-panel p-6 rounded-2xl text-center border border-slate-800">
              <div className="w-12 h-12 rounded-full bg-cyan-500/20 text-cyan-400 font-bold text-lg flex items-center justify-center mx-auto mb-4">
                3
              </div>
              <h3 className="text-base font-bold text-slate-100 mb-2">Enhance & Export</h3>
              <p className="text-xs text-slate-400">Generate action items, blog posts, translations, and export formatted PDF or Word notes.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto py-8 border-t border-slate-800 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 SpeakApp AI Toolkit. All rights reserved.</p>
          <div className="flex items-center gap-4 text-slate-400">
            <Link href="/" className="hover:text-emerald-400">Privacy Policy</Link>
            <Link href="/" className="hover:text-emerald-400">Terms of Service</Link>
            <Link href="/#tools-catalog" className="hover:text-emerald-400">Tools Directory</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
