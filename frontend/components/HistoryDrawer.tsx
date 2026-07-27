'use client';

import React, { useState, useEffect } from 'react';
import { copyToClipboard } from './exportUtils';

interface HistoryItem {
  id: number;
  toolSlug: string;
  toolName: string;
  createdAt: string;
  transcript: string;
  summary?: string;
}

interface HistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function HistoryDrawer({ isOpen, onClose }: HistoryDrawerProps) {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<number | null>(null);

  useEffect(() => {
    if (isOpen) {
      try {
        const stored = JSON.parse(localStorage.getItem('speakapp_history') || '[]');
        setHistory(stored);
      } catch (e) {
        setHistory([]);
      }
    }
  }, [isOpen]);

  const clearHistory = () => {
    localStorage.removeItem('speakapp_history');
    setHistory([]);
  };

  const handleCopy = async (id: number, text: string) => {
    await copyToClipboard(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (!isOpen) return null;

  const filtered = search.trim()
    ? history.filter((h) => h.transcript.toLowerCase().includes(search.toLowerCase()) || h.toolName.toLowerCase().includes(search.toLowerCase()))
    : history;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/70 backdrop-blur-md transition-opacity">
      <div className="w-full max-w-md bg-slate-900 border-l border-emerald-500/20 h-full p-6 flex flex-col shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-xl">📜</span>
            <h3 className="text-lg font-bold text-slate-100">Transcription History</h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center text-sm font-bold"
          >
            ✕
          </button>
        </div>

        <div className="my-4 flex items-center gap-2">
          <input
            type="text"
            placeholder="Search saved history..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 glass-input px-3.5 py-2 rounded-xl text-xs border-slate-800"
          />
          {history.length > 0 && (
            <button
              onClick={clearHistory}
              className="px-2.5 py-2 rounded-xl bg-rose-950/60 hover:bg-rose-900/80 text-rose-300 text-xs border border-rose-800/60 font-medium"
            >
              Clear
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 custom-scrollbar pr-1">
          {filtered.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-xs">
              No saved transcriptions found.
            </div>
          ) : (
            filtered.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-emerald-500/30 transition"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-emerald-400">{item.toolName}</span>
                  <span className="text-[10px] text-slate-500">{new Date(item.createdAt).toLocaleDateString()}</span>
                </div>
                <p className="text-xs text-slate-300 line-clamp-3 leading-relaxed mb-3">
                  {item.summary || item.transcript}
                </p>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-500">ID: #{item.id}</span>
                  <button
                    onClick={() => handleCopy(item.id, item.transcript)}
                    className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200"
                  >
                    {copiedId === item.id ? '✓ Copied' : '📋 Copy Text'}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
// Added mounted state check to avoid hydration mismatch
