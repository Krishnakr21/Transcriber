'use client';

import React, { useState } from 'react';
import { runAI, Transcript } from '../lib/api';
import { LANGUAGES } from '../lib/languages';
import { copyToClipboard } from './exportUtils';

const GROUPS = [
  { name: 'Notes', actions: [['summary', 'Summary'], ['action_items', 'To-do list'], ['faq', 'Questions & answers'], ['words', 'Difficult words']] },
  { name: 'Posts', actions: [['blog', 'Blog post'], ['tweet', 'X thread'], ['linkedin', 'LinkedIn post']] },
  { name: 'Rewrite', actions: [['grammar', 'Fix grammar'], ['tone_professional', 'Professional'], ['tone_casual', 'Casual']] },
  { name: 'Study', actions: [['quiz', 'Quiz'], ['flashcards', 'Flashcards']] },
] as const;

export default function AIEnhancements({ transcript }: { transcript: Transcript }) {
  const [results, setResults] = useState<Record<string, string>>(() => ({
    ...(transcript.summary && { Summary: transcript.summary }),
    ...(transcript.translated_text && { [`${transcript.translated_lang} translation`]: transcript.translated_text }),
  }));
  const [active, setActive] = useState(() => Object.keys(results).at(-1) ?? '');
  const [loading, setLoading] = useState('');
  const [error, setError] = useState('');
  const [language, setLanguage] = useState('English');
  const [copied, setCopied] = useState(false);

  const run = async (type: string, label: string) => {
    setError('');
    setActive(label);
    if (results[label]) return;
    setLoading(label);
    try {
      const { result } = await runAI(transcript.text, type, type === 'translate' ? language : undefined);
      setResults((prev) => ({ ...prev, [label]: result }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading('');
    }
  };

  const copy = async () => {
    if (await copyToClipboard(results[active])) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const button = (label: string) =>
    `px-3 py-1.5 rounded-xl text-xs font-medium border transition disabled:opacity-50 ${
      active === label ? 'bg-emerald-500 text-slate-950 border-emerald-500' : 'bg-slate-900/60 text-slate-200 border-slate-700 hover:border-emerald-500/60'
    }`;

  return (
    <section className="glass-panel rounded-2xl p-4 sm:p-6 mb-8">
      <h3 className="text-lg font-bold text-slate-100 mb-4">Do more with AI</h3>
      <div className="space-y-3">
        {GROUPS.map((group) => (
          <div key={group.name} className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-400 w-16">{group.name}</span>
            {group.actions.map(([type, label]) => (
              <button key={type} disabled={Boolean(loading)} onClick={() => run(type, label)} className={button(label)}>
                {label}
              </button>
            ))}
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400 w-16">Translate</span>
          <select
            aria-label="Language"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="glass-input px-3 py-1.5 rounded-xl text-xs"
          >
            {LANGUAGES.map((l) => (
              <option key={l} value={l} className="bg-slate-900">
                {l}
              </option>
            ))}
          </select>
          <button disabled={Boolean(loading)} onClick={() => run('translate', `${language} translation`)} className={button(`${language} translation`)}>
            Translate
          </button>
        </div>
      </div>

      {(loading || error || results[active]) && (
        <div className="mt-5 p-4 rounded-xl bg-slate-950/70 border border-slate-800">
          {loading ? (
            <p role="status" className="flex items-center gap-3 text-sm text-slate-300">
              <span className="w-4 h-4 rounded-full border-2 border-emerald-400 border-t-transparent animate-spin" />
              Working on it…
            </p>
          ) : error ? (
            <p role="alert" className="text-sm text-rose-200">
              {error}
            </p>
          ) : (
            <>
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-semibold text-emerald-400">{active}</span>
                <button onClick={copy} className="text-xs px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200">
                  {copied ? '✓ Copied' : 'Copy'}
                </button>
              </div>
              <div className="text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">{results[active]}</div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
