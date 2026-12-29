'use client';

import { useState } from 'react';
import type { Segment } from '../lib/api';
import { fill as fillText } from '../lib/i18n/locales';
import { type Item, linesToText, saveItem } from '../lib/library';
import { SITE_URL } from '../lib/site';
import AIPanel from './AIPanel';
import CopyButton from './CopyButton';
import ExportButtons, { SMALL_BUTTON } from './ExportButtons';
import { useI18n } from './I18n';
import MediaPlayer from './MediaPlayer';
import TranscriptViewer from './TranscriptViewer';

interface ResultViewProps {
  item: Item;
  source?: { file?: Blob & { name?: string }; link?: string };
  highlight?: string[];
  onChange?: (item: Item) => void;
}

/** A finished transcript: player, text, downloads, sharing and AI. Every change is saved in this browser. */
export default function ResultView({ item: first, source, highlight, onChange }: ResultViewProps) {
  const { ui } = useI18n();
  const [item, setItem] = useState(first);
  const [seek, setSeek] = useState<{ time: number } | undefined>();
  const [times, setTimes] = useState(true);
  const { transcript } = item;

  const [results, setResults] = useState<Record<string, string>>(() => ({
    ...(transcript.summary && { [ui.ai.actions.summary]: transcript.summary }),
    ...(transcript.translated_text && { [fillText(ui.ai.translation, { language: transcript.translated_lang ?? '' })]: transcript.translated_text }),
    ...item.ai,
  }));

  const change = (patch: Partial<Item>) => {
    const next = { ...item, ...patch };
    setItem(next);
    saveItem(next);
    onChange?.(next);
  };
  const edit = ({ segments, text }: { segments?: Segment[]; text?: string }) =>
    change({
      original: item.original ?? transcript.segments ?? undefined,
      transcript: segments ? { ...transcript, segments, text: linesToText(segments) } : { ...transcript, text: text ?? transcript.text },
    });
  const restore = () => change({ original: undefined, transcript: { ...transcript, segments: item.original!, text: linesToText(item.original!) } });

  const link = item.jobId && `${SITE_URL}/t/${item.jobId}`;
  const whatsapp = () => {
    const text = transcript.text.length > 1500 ? `${transcript.text.slice(0, 1500)}…` : transcript.text;
    return `https://wa.me/?text=${encodeURIComponent(`*${item.title}*\n\n${text}${link ? `\n\n${link}` : ''}`)}`;
  };

  return (
    <div>
      <h2 dir="auto" className="text-lg font-bold text-slate-100 mb-3 break-words">
        {item.title}
      </h2>
      {Boolean(item.partialMinutes) && (
        <p className="mb-4 p-3 rounded-xl bg-amber-950/50 border border-amber-500/30 text-amber-200 text-sm">{fillText(ui.result.partial, { n: item.partialMinutes! })}</p>
      )}
      <MediaPlayer file={source?.file} link={source?.link} seek={seek} />
      <TranscriptViewer
        transcript={transcript}
        times={times}
        onTimes={setTimes}
        onSeek={source ? (time) => setSeek({ time }) : undefined}
        onEdit={edit}
        onRestore={item.original ? restore : undefined}
      />
      <div className="glass-panel rounded-2xl p-4 sm:p-6 mb-8 space-y-3">
        <ExportButtons title={item.title} transcript={transcript} times={times} />
        <div className="flex items-center gap-2 flex-wrap">
          <a href={whatsapp()} target="_blank" rel="noopener noreferrer" className={SMALL_BUTTON}>
            {ui.result.whatsapp}
          </a>
          {link && <CopyButton text={() => link} label={ui.result.share} className={SMALL_BUTTON} />}
          {link && <span className="text-xs text-slate-400">{ui.result.shareHelp}</span>}
        </div>
      </div>
      <AIPanel
        transcript={transcript}
        highlight={highlight}
        results={results}
        onResult={(label, result) => {
          const next = { ...results, [label]: result };
          setResults(next);
          change({ ai: next });
        }}
      />
    </div>
  );
}
