'use client';

import React, { useMemo, useState } from 'react';
import { Segment, Transcript } from '../lib/api';
import { languageLabel } from '../lib/languages';
import { copyToClipboard, formatTime } from './exportUtils';

const PAGE = 300; // a 3-hour video has thousands of lines

interface TranscriptViewerProps {
  transcript: Transcript;
  onSeek: (seconds: number) => void;
}

export default function TranscriptViewer({ transcript, onSeek }: TranscriptViewerProps) {
  const [query, setQuery] = useState('');
  const [showTimes, setShowTimes] = useState(true);
  const [visible, setVisible] = useState(PAGE);
  const [copied, setCopied] = useState(false);

  const segments = useMemo(() => transcript.segments ?? [], [transcript]);
  const needle = query.trim().toLowerCase();
  const matches = useMemo(() => (needle ? segments.filter((s) => s.text.toLowerCase().includes(needle)) : segments), [segments, needle]);
  const timed = segments.length > 0;

  const copy = async () => {
    const text =
      timed && showTimes
        ? segments.map((s) => `[${formatTime(s.start)}] ${s.speaker ? `${s.speaker}: ` : ''}${s.text}`).join('\n')
        : transcript.diarized_text || transcript.text;
    if (await copyToClipboard(text)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <section className="glass-panel rounded-2xl p-4 sm:p-6 mb-8">
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <h3 className="text-lg font-bold text-slate-100">Transcript</h3>
        <span className="text-xs text-slate-400">
          {[languageLabel(transcript.language), transcript.source === 'captions' ? "from the video's captions" : 'made by AI, may contain mistakes']
            .filter(Boolean)
            .join(' · ')}
        </span>
        <div className="flex items-center gap-3 w-full sm:w-auto sm:ml-auto">
          {timed && (
            <label className="flex items-center gap-1.5 text-xs text-slate-300 whitespace-nowrap">
              <input type="checkbox" checked={showTimes} onChange={(e) => setShowTimes(e.target.checked)} className="accent-emerald-400" />
              Times
            </label>
          )}
          {timed && (
            <input
              type="search"
              aria-label="Search transcript"
              placeholder="Search…"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisible(PAGE);
              }}
              className="glass-input px-3 py-2 rounded-xl text-sm flex-1 min-w-0 sm:w-44"
            />
          )}
          <button onClick={copy} className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold whitespace-nowrap">
            {copied ? '✓ Copied' : 'Copy'}
          </button>
        </div>
      </div>

      <div className="max-h-[520px] overflow-y-auto pr-2 text-[15px] text-slate-200 leading-relaxed">
        {!timed && <p className="whitespace-pre-wrap">{transcript.text}</p>}
        {timed && matches.length === 0 && <p className="text-slate-400 text-sm py-6 text-center">No matching text.</p>}
        {matches.slice(0, visible).map((s, i) => (
          <Line key={`${s.start}-${i}`} segment={s} previous={needle ? undefined : matches[i - 1]} query={needle} showTime={showTimes} onSeek={onSeek} />
        ))}
        {matches.length > visible && (
          <button
            onClick={() => setVisible((v) => v + PAGE * 3)}
            className="w-full my-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
          >
            Show more ({matches.length - visible} lines left)
          </button>
        )}
      </div>
    </section>
  );
}

interface LineProps {
  segment: Segment;
  previous?: Segment;
  query: string;
  showTime: boolean;
  onSeek: (seconds: number) => void;
}

function Line({ segment, previous, query, showTime, onSeek }: LineProps) {
  return (
    <div className="py-1">
      {segment.speaker && segment.speaker !== previous?.speaker && (
        <p className="text-xs font-bold text-teal-300 mt-3 mb-0.5">{segment.speaker}</p>
      )}
      <div className="flex gap-3">
        {showTime && (
          <button
            onClick={() => onSeek(segment.start)}
            title="Play from here"
            className="shrink-0 w-16 text-left font-mono text-xs leading-6 text-emerald-400 hover:underline"
          >
            {formatTime(segment.start)}
          </button>
        )}
        <p>{highlight(segment.text, query)}</p>
      </div>
    </div>
  );
}

function highlight(text: string, query: string): React.ReactNode {
  if (!query) return text;
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return text.split(new RegExp(`(${escaped})`, 'gi')).map((part, i) =>
    i % 2 === 1 ? (
      <mark key={i} className="bg-emerald-400 text-slate-950 rounded px-0.5">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}
