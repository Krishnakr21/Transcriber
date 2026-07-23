'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { TOOLS, CATEGORIES } from './tools-config';
import HistoryDrawer from './HistoryDrawer';

export default function Navigation() {
  const [isToolsOpen, setIsToolsOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 w-full glass-panel border-b border-emerald-500/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 via-teal-500 to-cyan-500 p-0.5 shadow-lg shadow-emerald-500/20 group-hover:scale-105 transition">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center font-bold text-emerald-400 text-base">
                🎙️
              </div>
            </div>
            <span className="font-extrabold text-lg text-slate-100 tracking-tight">
              SpeakApp<span className="gradient-text-emerald">.ai</span>
            </span>
          </Link>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-6">
            <Link href="/" className="text-xs font-semibold text-slate-300 hover:text-emerald-400 transition">
              Home
            </Link>

            {/* Tools Dropdown */}
            <div className="relative" onMouseEnter={() => setIsToolsOpen(true)} onMouseLeave={() => setIsToolsOpen(false)}>
              <button className="text-xs font-semibold text-slate-300 hover:text-emerald-400 transition flex items-center gap-1 py-2">
                <span>AI Tools Toolkit</span>
                <span className="text-[10px]">▼</span>
              </button>

              {isToolsOpen && (
                <div className="absolute top-full left-0 w-[540px] glass-panel rounded-2xl p-5 border border-emerald-500/20 shadow-2xl shadow-slate-950 grid grid-cols-2 gap-4">
                  {CATEGORIES.map((cat) => {
                    const catTools = TOOLS.filter((t) => t.category === cat).slice(0, 3);
                    return (
                      <div key={cat} className="space-y-1">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 mb-1">{cat}</div>
                        {catTools.map((tool) => (
                          <Link
                            key={tool.slug}
                            href={`/tools/${tool.slug}`}
                            className="block p-1.5 rounded-lg hover:bg-slate-800/60 transition group"
                          >
                            <div className="text-xs font-semibold text-slate-200 group-hover:text-emerald-300 flex items-center gap-1.5">
                              <span>{tool.icon}</span>
                              <span>{tool.name}</span>
                            </div>
                          </Link>
                        ))}
                      </div>
                    );
                  })}
                  <div className="col-span-2 pt-2 border-t border-slate-800 text-center">
                    <Link href="/#tools-catalog" className="text-xs font-bold text-teal-400 hover:underline">
                      View All 20+ Specialized AI Tools →
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <Link href="/#tools-catalog" className="text-xs font-semibold text-slate-300 hover:text-emerald-400 transition">
              Browse Tools
            </Link>
          </nav>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsHistoryOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-300 border border-slate-800 flex items-center gap-1.5 transition"
            >
              <span>📜</span>
              <span className="hidden sm:inline">History</span>
            </button>

            <Link
              href="/tools/whatsapp-voice-to-text"
              className="px-4 py-2 rounded-xl btn-primary-gradient text-slate-950 font-bold text-xs hover:scale-105 transition"
            >
              Start Free ✨
            </Link>
          </div>
        </div>
      </header>

      <HistoryDrawer isOpen={isHistoryOpen} onClose={() => setIsHistoryOpen(false)} />
    </>
  );
}
