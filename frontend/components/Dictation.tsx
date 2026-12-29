'use client';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { Transcript } from '../lib/api';
import { applyCommands, joinSpeech } from '../lib/dictation';
import { defaultDictation, DICTATION, languageName } from '../lib/languages';
import { saveItem } from '../lib/library';
import type { Tool } from '../lib/tools';
import AIPanel from './AIPanel';
import CopyButton from './CopyButton';
import ExportButtons, { SMALL_BUTTON } from './ExportButtons';
import { useI18n } from './I18n';
import { Problem } from './Status';

// Browsers have this, but TypeScript doesn't know it yet.
interface Recognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: (event: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void;
  onend: () => void;
  onerror: (event: { error: string }) => void;
  start(): void;
  stop(): void;
}
const recognitionClass = () => {
  const w = window as unknown as Record<string, (new () => Recognition) | undefined>;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

const TEXT_KEY = 'voice_typing_text';
const LANGUAGE_KEY = 'voice_typing_language';
const read = (key: string) => {
  try {
    return localStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
};
const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private window: nothing is saved.
  }
};
const never = () => () => {};

/** Voice typing with the browser's own speech recognition. It costs us nothing and has no limit. */
export default function Dictation({ tool }: { tool: Tool }) {
  const { ui, locale, fill } = useI18n();
  const supported = useSyncExternalStore(never, () => Boolean(recognitionClass()), () => true);
  const [language, setLanguage] = useState(tool.dictation ?? defaultDictation(locale));
  const [text, setText] = useState('');
  const [heard, setHeard] = useState(''); // words the browser may still change
  const [listening, setListening] = useState(false);
  const [problem, setProblem] = useState('');
  const [past, setPast] = useState<string[]>([]);
  const [results, setResults] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  const recognition = useRef<Recognition | null>(null);
  const wanted = useRef(false);
  const area = useRef<HTMLTextAreaElement | null>(null);
  const latest = useRef({ text: '', caret: 0 });

  useEffect(() => {
    const draft = read(TEXT_KEY);
    latest.current = { text: draft, caret: draft.length };
    /* eslint-disable react-hooks/set-state-in-effect -- the draft exists only in this browser, not on the server */
    setText(draft);
    if (!tool.dictation && DICTATION.includes(read(LANGUAGE_KEY))) setLanguage(read(LANGUAGE_KEY));
    /* eslint-enable react-hooks/set-state-in-effect */
    return () => {
      wanted.current = false;
      recognition.current?.stop();
    };
  }, [tool.dictation]);

  const change = (next: string, caret = next.length) => {
    if (next !== latest.current.text) setPast((p) => [...p.slice(-49), latest.current.text]);
    latest.current = { text: next, caret };
    setText(next);
    setSaved(false);
    setResults({});
    write(TEXT_KEY, next);
  };

  const insert = (words: string) => {
    const { text: now, caret } = latest.current;
    const before = joinSpeech(now.slice(0, caret), applyCommands(words, language));
    change(before + now.slice(caret), before.length);
    requestAnimationFrame(() => {
      if (!area.current) return;
      area.current.setSelectionRange(before.length, before.length);
      if (before.length === latest.current.text.length) area.current.scrollTop = area.current.scrollHeight;
    });
  };

  const stop = () => {
    wanted.current = false;
    recognition.current?.stop();
    setListening(false);
  };

  const start = (spoken = language) => {
    const Class = recognitionClass();
    if (!Class) return;
    setProblem('');
    const r = new Class();
    r.lang = spoken;
    r.interimResults = true;
    // Chrome on Android repeats words in long sessions, so there we listen to one sentence at a time.
    r.continuous = !/Android/i.test(navigator.userAgent);
    r.onresult = (event) => {
      let open = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const words = event.results[i][0].transcript;
        if (event.results[i].isFinal) insert(words);
        else open += words;
      }
      setHeard(open);
    };
    r.onerror = ({ error }) => {
      if (error === 'no-speech' || error === 'aborted') return;
      wanted.current = false;
      setProblem(error === 'network' ? ui.dictation.network : error === 'not-allowed' || error === 'service-not-allowed' || error === 'audio-capture' ? ui.dictation.blocked : ui.errors.generic);
    };
    r.onend = () => {
      if (recognition.current !== r) return;
      setHeard('');
      // Browsers stop after a silence. The visitor didn't ask to stop, so listen again.
      if (wanted.current) setTimeout(() => wanted.current && recognition.current === r && r.start(), 250);
      else setListening(false);
    };
    recognition.current = r;
    wanted.current = true;
    r.start();
    setListening(true);
  };

  const pickLanguage = (next: string) => {
    setLanguage(next);
    write(LANGUAGE_KEY, next);
    if (!listening) return;
    recognition.current?.stop();
    start(next);
  };

  const words = useMemo(() => text.trim().split(/\s+/).filter(Boolean).length, [text]);
  const transcript: Transcript = { text, segments: null, source: 'note', language: language.split('-')[0] };
  const title = text.trim().split(/\s+/).slice(0, 6).join(' ') || ui.viewer.title;

  return (
    <div className="w-full text-start">
      <div className="glass-panel rounded-3xl p-5 sm:p-8 mb-8">
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <label className="flex items-center gap-2 text-sm text-slate-200">
            {ui.dictation.language}
            <select value={language} onChange={(e) => pickLanguage(e.target.value)} className="glass-input px-3 py-2.5 rounded-xl text-sm max-w-56">
              {DICTATION.map((code) => (
                <option key={code} value={code} suppressHydrationWarning className="bg-slate-900">
                  {languageName(code, locale)}
                </option>
              ))}
            </select>
          </label>
          <span className="text-xs text-slate-400 ms-auto">{fill(ui.dictation.words, { n: words })}</span>
        </div>

        <textarea
          ref={area}
          dir="auto"
          value={text}
          onChange={(e) => change(e.target.value, e.target.selectionStart)}
          onSelect={(e) => (latest.current.caret = e.currentTarget.selectionStart)}
          placeholder={ui.dictation.placeholder}
          aria-label={ui.viewer.title}
          className="w-full min-h-64 glass-input rounded-2xl p-4 text-lg leading-relaxed"
        />
        <p dir="auto" className="min-h-7 mt-1 text-base text-emerald-300 italic" aria-live="polite">
          {heard || (listening && ui.dictation.listening)}
        </p>

        {!supported && <Problem text={ui.dictation.unsupported} />}
        {problem && <Problem text={problem} />}

        <button
          type="button"
          disabled={!supported}
          onClick={() => (listening ? stop() : start())}
          className={`mt-3 w-full py-4 rounded-2xl text-base font-bold transition disabled:opacity-40 ${listening ? 'bg-rose-500 text-white' : 'btn-primary-gradient'}`}
        >
          {listening ? `⏹ ${ui.dictation.stop}` : `🎙️ ${ui.dictation.start}`}
        </button>

        <div className="flex flex-wrap gap-2 mt-4">
          <CopyButton text={() => text} className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold" />
          <a href={`https://wa.me/?text=${encodeURIComponent(text.slice(0, 3000))}`} target="_blank" rel="noopener noreferrer" className={SMALL_BUTTON}>
            {ui.result.whatsapp}
          </a>
          <button
            type="button"
            disabled={!text.trim() || saved}
            onClick={async () => setSaved(await saveItem({ id: crypto.randomUUID(), title, createdAt: new Date().toISOString(), transcript, ai: results }))}
            className={SMALL_BUTTON}
          >
            {saved ? `✓ ${ui.result.save}` : ui.dictation.saveToLibrary}
          </button>
          <button
            type="button"
            disabled={!past.length}
            onClick={() => {
              const last = past.at(-1)!;
              change(last);
              setPast(past.slice(0, -1));
            }}
            className={SMALL_BUTTON}
          >
            {ui.dictation.undo}
          </button>
          <button type="button" disabled={!text} onClick={() => change('')} className={SMALL_BUTTON}>
            {ui.dictation.clear}
          </button>
        </div>
        {text.trim() && (
          <div className="mt-3">
            <ExportButtons title={title} transcript={transcript} times={false} />
          </div>
        )}

        <details className="mt-5 text-sm text-slate-300">
          <summary className="cursor-pointer font-semibold">{ui.dictation.commandsTitle}</summary>
          <p className="mt-2">{ui.dictation.commands}</p>
        </details>
        <p className="mt-4 text-xs text-slate-400">
          {ui.dictation.privacy} {ui.dictation.savedHere}
        </p>
      </div>
      {text.trim().length > 20 && !listening && (
        <AIPanel transcript={transcript} results={results} highlight={['grammar', 'email']} onResult={(label, result) => setResults((r) => ({ ...r, [label]: result }))} />
      )}
    </div>
  );
}
