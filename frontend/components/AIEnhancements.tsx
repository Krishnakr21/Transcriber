'use client';

import React, { useState } from 'react';
import { copyToClipboard } from './exportUtils';

interface AIEnhancementsProps {
  transcriptText: string;
  initialSummary?: string;
  initialTranslation?: string;
}

const LANGUAGES = [
  'Spanish', 'French', 'German', 'Hindi', 'Japanese', 'Chinese',
  'Arabic', 'Portuguese', 'Russian', 'Italian', 'Korean', 'Dutch',
  'Turkish', 'Polish', 'Vietnamese', 'Indonesian', 'Thai', 'Swedish'
];

export default function AIEnhancements({
  transcriptText,
  initialSummary,
  initialTranslation,
}: AIEnhancementsProps) {
  const [activeTab, setActiveTab] = useState<'summary' | 'social' | 'refine' | 'translate' | 'study'>('summary');
  const [loading, setLoading] = useState(false);
  const [selectedLang, setSelectedLang] = useState('Spanish');
  const [results, setResults] = useState<Record<string, string>>({
    summary: initialSummary || '',
    translate: initialTranslation || '',
  });
  const [activeResultKey, setActiveResultKey] = useState<string>('summary');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const runAITransform = async (transformType: string, lang?: string) => {
    if (!transcriptText) return;
    setLoading(true);
    const key = transformType === 'translate' ? `translate_${lang || selectedLang}` : transformType;
    setActiveResultKey(key);

    try {
      const response = await fetch('http://localhost:8000/api/ai/transform', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: transcriptText,
          transform_type: transformType,
          target_lang: lang || selectedLang,
        }),
      });

      if (!response.ok) throw new Error('AI processing error');
      const data = await response.json();
      setResults((prev) => ({ ...prev, [key]: data.result }));
    } catch (err) {
      console.error('Failed to run AI transform:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (key: string) => {
    const content = results[key];
    if (content) {
      await copyToClipboard(content);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    }
  };

  return (
    <div className="glass-panel rounded-2xl p-4 sm:p-6 mb-8 border border-emerald-500/20">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <h3 className="text-xl font-bold text-slate-100 flex items-center gap-2">
          <span>✨</span> AI Post-Processing & Insights
        </h3>
        <span className="text-xs text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
          Powered by SpeakApp AI Engine
        </span>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-3 mb-6 overflow-x-auto custom-scrollbar">
        {[
          { id: 'summary', label: '📌 Summaries & Tasks', icon: '📋' },
          { id: 'social', label: '🚀 Blog & Social', icon: '📝' },
          { id: 'refine', label: '✨ Refine & Tone', icon: '✍️' },
          { id: 'translate', label: '🌍 Translation', icon: '🌐' },
          { id: 'study', label: '🎓 Quiz & Study', icon: '🎴' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition flex items-center gap-1.5 ${
              activeTab === tab.id
                ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'bg-slate-900/60 text-slate-300 hover:bg-slate-800 hover:text-slate-100'
            }`}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab 1: Summaries & Action Items */}
      {activeTab === 'summary' && (
        <div>
          <div className="flex gap-2 mb-4 flex-wrap">
            <button
              onClick={() => runAITransform('summary')}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-950/60 text-emerald-300 border border-emerald-500/30 text-xs font-medium hover:bg-emerald-500 hover:text-slate-950 transition"
            >
              Generate Summary
            </button>
            <button
              onClick={() => runAITransform('action_items')}
              className="px-3.5 py-1.5 rounded-xl bg-teal-950/60 text-teal-300 border border-teal-500/30 text-xs font-medium hover:bg-teal-500 hover:text-slate-950 transition"
            >
              Extract Action Items
            </button>
          </div>
        </div>
      )}

      {/* Tab 2: Blog & Social Posts */}
      {activeTab === 'social' && (
        <div>
          <div className="flex gap-2 mb-4 flex-wrap">
            <button
              onClick={() => runAITransform('blog')}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-950/60 text-emerald-300 border border-emerald-500/30 text-xs font-medium hover:bg-emerald-500 hover:text-slate-950 transition"
            >
              Generate Blog Post
            </button>
            <button
              onClick={() => runAITransform('tweet')}
              className="px-3.5 py-1.5 rounded-xl bg-cyan-950/60 text-cyan-300 border border-cyan-500/30 text-xs font-medium hover:bg-cyan-500 hover:text-slate-950 transition"
            >
              Generate Tweet Thread
            </button>
            <button
              onClick={() => runAITransform('linkedin')}
              className="px-3.5 py-1.5 rounded-xl bg-teal-950/60 text-teal-300 border border-teal-500/30 text-xs font-medium hover:bg-teal-500 hover:text-slate-950 transition"
            >
              Generate LinkedIn Post
            </button>
          </div>
        </div>
      )}

      {/* Tab 3: Refine & Tone */}
      {activeTab === 'refine' && (
        <div>
          <div className="flex gap-2 mb-4 flex-wrap">
            <button
              onClick={() => runAITransform('grammar')}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-950/60 text-emerald-300 border border-emerald-500/30 text-xs font-medium hover:bg-emerald-500 hover:text-slate-950 transition"
            >
              Improve Grammar
            </button>
            <button
              onClick={() => runAITransform('tone_professional')}
              className="px-3.5 py-1.5 rounded-xl bg-teal-950/60 text-teal-300 border border-teal-500/30 text-xs font-medium hover:bg-teal-500 hover:text-slate-950 transition"
            >
              Make Executive / Professional
            </button>
            <button
              onClick={() => runAITransform('tone_casual')}
              className="px-3.5 py-1.5 rounded-xl bg-cyan-950/60 text-cyan-300 border border-cyan-500/30 text-xs font-medium hover:bg-cyan-500 hover:text-slate-950 transition"
            >
              Make Casual
            </button>
          </div>
        </div>
      )}

      {/* Tab 4: Translation */}
      {activeTab === 'translate' && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-4">
          <select
            value={selectedLang}
            onChange={(e) => setSelectedLang(e.target.value)}
            className="glass-input px-3.5 py-2 rounded-xl text-xs font-medium text-slate-200 border-slate-700"
          >
            {LANGUAGES.map((lang) => (
              <option key={lang} value={lang} className="bg-slate-900 text-slate-200">
                Translate to {lang}
              </option>
            ))}
          </select>

          <button
            onClick={() => runAITransform('translate', selectedLang)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-bold text-xs hover:opacity-90 transition shadow-md shadow-emerald-500/20"
          >
            Translate Now
          </button>
        </div>
      )}

      {/* Tab 5: Study & Learning */}
      {activeTab === 'study' && (
        <div>
          <div className="flex gap-2 mb-4 flex-wrap">
            <button
              onClick={() => runAITransform('quiz')}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-950/60 text-emerald-300 border border-emerald-500/30 text-xs font-medium hover:bg-emerald-500 hover:text-slate-950 transition"
            >
              Generate Quiz
            </button>
            <button
              onClick={() => runAITransform('flashcards')}
              className="px-3.5 py-1.5 rounded-xl bg-teal-950/60 text-teal-300 border border-teal-500/30 text-xs font-medium hover:bg-teal-500 hover:text-slate-950 transition"
            >
              Generate Flashcards
            </button>
            <button
              onClick={() => runAITransform('faq')}
              className="px-3.5 py-1.5 rounded-xl bg-cyan-950/60 text-cyan-300 border border-cyan-500/30 text-xs font-medium hover:bg-cyan-500 hover:text-slate-950 transition"
            >
              Create FAQ
            </button>
            <button
              onClick={() => runAITransform('words')}
              className="px-3.5 py-1.5 rounded-xl bg-blue-950/60 text-blue-300 border border-blue-500/30 text-xs font-medium hover:bg-blue-500 hover:text-slate-950 transition"
            >
              Explain Vocabulary
            </button>
          </div>
        </div>
      )}

      {/* Display Result Box */}
      <div className="relative mt-4 p-4 rounded-xl bg-slate-950/70 border border-slate-800/80 min-h-[140px]">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="w-8 h-8 rounded-full border-2 border-emerald-400 border-t-transparent animate-spin mb-3" />
            <p className="text-xs text-slate-400 font-medium">Running SpeakApp AI Model...</p>
          </div>
        ) : results[activeResultKey] ? (
          <div>
            <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-800/80">
              <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wide">
                {activeResultKey.replace('_', ' ')} Output
              </span>
              <button
                onClick={() => handleCopy(activeResultKey)}
                className="text-xs px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
              >
                {copiedKey === activeResultKey ? '✓ Copied' : '📋 Copy Result'}
              </button>
            </div>
            <div className="text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">
              {results[activeResultKey]}
            </div>
          </div>
        ) : (
          <div className="text-center py-6 text-slate-400 text-xs">
            Select an AI enhancement action above to generate instant insights.
          </div>
        )}
      </div>
    </div>
  );
}
