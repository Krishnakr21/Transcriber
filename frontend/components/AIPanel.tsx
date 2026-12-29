'use client';

import { useState } from 'react';
import { runAI, type Transcript } from '../lib/api';
import { languageName, TRANSLATE_TO } from '../lib/languages';
import type { UI } from '../lib/i18n/en';
import CopyButton from './CopyButton';
import { plainText } from './exportUtils';
import { useI18n } from './I18n';

type ActionName = keyof UI['ai']['actions'];
const GROUPS: [keyof UI['ai']['groups'], ActionName[]][] = [
  ['notes', ['summary', 'minutes', 'action_items', 'chapters', 'faq']],
  ['study', ['study_notes', 'quiz', 'flashcards', 'words']],
  ['posts', ['blog', 'captions', 'titles', 'tweet', 'linkedin', 'email']],
  ['rewrite', ['grammar', 'shorter', 'tone_professional', 'tone_casual']],
];

interface OwnAction {
  name: string;
  prompt: string;
}
const OWN_KEY = 'own_ai_actions';

function loadOwn(): OwnAction[] {
  try {
    const own = JSON.parse(localStorage.getItem(OWN_KEY) || '[]');
    return Array.isArray(own) ? own : [];
  } catch {
    return [];
  }
}

interface AIPanelProps {
  transcript: Transcript;
  results: Record<string, string>;
  onResult: (label: string, result: string) => void;
  highlight?: string[];
}

/** AI buttons, translation, questions, and the visitor's own buttons. */
export default function AIPanel({ transcript, results, onResult, highlight = [] }: AIPanelProps) {
  const { ui, locale, fill, errorText } = useI18n();
  const [active, setActive] = useState(() => Object.keys(results).at(-1) ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [language, setLanguage] = useState(locale === 'en' && transcript.language === 'en' ? 'es' : locale);
  const [question, setQuestion] = useState('');
  const [own, setOwn] = useState<OwnAction[]>(loadOwn);
  const [draft, setDraft] = useState<OwnAction | null>(null);

  const run = async (label: string, type: string, extra: Parameters<typeof runAI>[2] = {}) => {
    setError('');
    setActive(label);
    if (results[label]) return;
    setLoading(true);
    try {
      const { result } = await runAI(plainText(transcript, type === 'chapters'), type, extra);
      onResult(label, result);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  };

  const changeOwn = (next: OwnAction[]) => {
    setOwn(next);
    try {
      localStorage.setItem(OWN_KEY, JSON.stringify(next));
    } catch {
      // Private window: the buttons last until the page is closed.
    }
  };

  const button = (label: string, important = false) =>
    `px-3 py-2 rounded-xl text-xs font-medium border transition disabled:opacity-50 ${
      active === label
        ? 'bg-emerald-500 text-slate-950 border-emerald-500'
        : important
          ? 'bg-emerald-500/15 text-emerald-200 border-emerald-500/50 hover:border-emerald-400'
          : 'bg-slate-900/60 text-slate-200 border-slate-700 hover:border-emerald-500/60'
    }`;
  const translation = fill(ui.ai.translation, { language: languageName(language, locale) });
  const timed = Boolean(transcript.segments?.length);

  return (
    <section className="glass-panel rounded-2xl p-4 sm:p-6 mb-8">
      <h3 className="text-lg font-bold text-slate-100 mb-4">{ui.ai.title}</h3>
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400 w-20">{ui.ai.translate}</span>
          <select aria-label={ui.form.translateTo} value={language} onChange={(e) => setLanguage(e.target.value as typeof language)} className="glass-input px-3 py-2 rounded-xl text-xs">
            {Object.keys(TRANSLATE_TO).map((code) => (
              <option key={code} value={code} suppressHydrationWarning className="bg-slate-900">
                {languageName(code, locale)}
              </option>
            ))}
          </select>
          <button type="button" disabled={loading} onClick={() => run(translation, 'translate', { target_lang: TRANSLATE_TO[language] })} className={button(translation)}>
            {ui.ai.translate}
          </button>
        </div>
        {GROUPS.map(([group, actions]) => (
          <div key={group} className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-400 w-20">{ui.ai.groups[group]}</span>
            {actions
              .filter((action) => action !== 'chapters' || timed)
              .map((action) => (
                <button key={action} type="button" disabled={loading} onClick={() => run(ui.ai.actions[action], action)} className={button(ui.ai.actions[action], highlight.includes(action))}>
                  {ui.ai.actions[action]}
                </button>
              ))}
          </div>
        ))}

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400 basis-full">{ui.ai.ownTitle}</span>
          {own.map((action) => (
            <span key={action.name} className="inline-flex">
              <button type="button" disabled={loading} title={action.prompt} onClick={() => run(action.name, 'custom', { instruction: action.prompt })} className={`${button(action.name)} rounded-e-none`}>
                {action.name}
              </button>
              <button
                type="button"
                aria-label={fill(ui.ai.ownDelete, { name: action.name })}
                onClick={() => changeOwn(own.filter((a) => a.name !== action.name))}
                className="px-2.5 rounded-e-xl border border-s-0 border-slate-700 text-xs text-slate-400 hover:text-rose-300"
              >
                ✕
              </button>
            </span>
          ))}
          {!draft && (
            <button type="button" onClick={() => setDraft({ name: '', prompt: '' })} className={button('+')}>
              + {ui.ai.ownAdd}
            </button>
          )}
          {draft && (
            <form
              className="basis-full grid sm:grid-cols-[180px_1fr_auto] gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const action = { name: draft.name.trim(), prompt: draft.prompt.trim() };
                if (!action.name || !action.prompt) return;
                changeOwn([...own.filter((a) => a.name !== action.name), action]);
                setDraft(null);
              }}
            >
              <input required maxLength={40} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder={ui.ai.ownName} aria-label={ui.ai.ownName} className="glass-input px-3 py-2 rounded-xl text-sm" />
              <input required maxLength={900} value={draft.prompt} onChange={(e) => setDraft({ ...draft, prompt: e.target.value })} placeholder={ui.ai.ownExample} aria-label={ui.ai.ownPrompt} className="glass-input px-3 py-2 rounded-xl text-sm" />
              <button className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-bold">{ui.ai.ownAdd}</button>
            </form>
          )}
        </div>

        <form
          className="flex gap-2 pt-1"
          onSubmit={(e) => {
            e.preventDefault();
            if (question.trim()) run(question.trim(), 'ask', { instruction: question.trim() });
          }}
        >
          <input
            value={question}
            maxLength={900}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={ui.ai.askPlaceholder}
            aria-label={ui.ai.askTitle}
            className="glass-input flex-1 min-w-0 px-4 py-2.5 rounded-xl text-sm"
          />
          <button disabled={loading} className="px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-bold disabled:opacity-50">
            {ui.ai.ask}
          </button>
        </form>
      </div>

      {(loading || error || results[active]) && (
        <div className="mt-5 p-4 rounded-xl bg-slate-950/70 border border-slate-800" aria-live="polite">
          {loading ? (
            <p className="flex items-center gap-3 text-sm text-slate-300">
              <span className="w-4 h-4 rounded-full border-2 border-emerald-400 border-t-transparent animate-spin" />
              {ui.ai.working}
            </p>
          ) : error ? (
            <p role="alert" className="text-sm text-rose-200">
              {error}
            </p>
          ) : (
            <>
              <div className="flex items-start justify-between gap-3 mb-3">
                <span dir="auto" className="text-sm font-semibold text-emerald-400 break-words min-w-0">
                  {active}
                </span>
                <CopyButton text={() => results[active]} className="shrink-0 text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200" />
              </div>
              <div dir="auto" className="text-sm text-slate-200 leading-relaxed whitespace-pre-wrap break-words">
                {results[active]}
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
