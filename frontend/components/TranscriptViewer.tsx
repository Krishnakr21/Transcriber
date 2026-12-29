'use client';

import React, { useMemo, useState } from 'react';
import type { Segment, Transcript } from '../lib/api';
import { languageName } from '../lib/languages';
import CopyButton from './CopyButton';
import { formatTime, plainText } from './exportUtils';
import { SMALL_BUTTON } from './ExportButtons';
import { useI18n } from './I18n';

const PAGE = 300; // a 3-hour video has thousands of lines

interface TranscriptViewerProps {
  transcript: Transcript;
  times: boolean;
  onTimes: (show: boolean) => void;
  onSeek?: (seconds: number) => void;
  /** Leave these out to make the text read-only. */
  onEdit?: (change: { segments?: Segment[]; text?: string }) => void;
  onRestore?: () => void;
}

export default function TranscriptViewer({ transcript, times, onTimes, onSeek, onEdit, onRestore }: TranscriptViewerProps) {
  const { ui, locale, fill } = useI18n();
  const [query, setQuery] = useState('');
  const [visible, setVisible] = useState(PAGE);
  const [editing, setEditing] = useState(false);

  const segments = useMemo(() => transcript.segments ?? [], [transcript]);
  const needle = query.trim().toLowerCase();
  const lines = useMemo(() => {
    const all = segments.map((segment, index) => ({ segment, index }));
    return needle ? all.filter(({ segment }) => segment.text.toLowerCase().includes(needle)) : all;
  }, [segments, needle]);
  const timed = segments.length > 0;

  const editLine = (index: number, text: string) => {
    if (text === segments[index].text) return;
    // An emptied line is removed, so that it doesn't leave a gap in the subtitles.
    onEdit?.({ segments: text ? segments.map((s, i) => (i === index ? { ...s, text } : s)) : segments.filter((_, i) => i !== index) });
  };
  const rename = (name: string) => {
    const next = window.prompt(fill(ui.viewer.renameSpeaker, { name }), name)?.trim().slice(0, 60);
    if (next && next !== name) onEdit?.({ segments: segments.map((s) => (s.speaker === name ? { ...s, speaker: next } : s)) });
  };

  return (
    <section className="glass-panel rounded-2xl p-4 sm:p-6 mb-8">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 mb-4">
        <h3 className="text-lg font-bold text-slate-100">{ui.viewer.title}</h3>
        <span className="text-xs text-slate-400">
          {[languageName(transcript.language, locale), transcript.source === 'captions' ? ui.viewer.captions : transcript.source !== 'note' && ui.viewer.ai]
            .filter(Boolean)
            .join(' · ')}
        </span>
        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto lg:ms-auto">
          {timed && (
            <label className="flex items-center gap-1.5 text-xs text-slate-300 whitespace-nowrap py-2">
              <input type="checkbox" checked={times} onChange={(e) => onTimes(e.target.checked)} className="accent-emerald-400" />
              {ui.viewer.times}
            </label>
          )}
          {timed && (
            <input
              type="search"
              aria-label={ui.viewer.search}
              placeholder={ui.viewer.search}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisible(PAGE);
              }}
              className="glass-input px-3 py-2 rounded-xl text-sm flex-1 min-w-28 sm:w-44"
            />
          )}
          {onEdit && (
            <button
              type="button"
              onClick={() => {
                (document.activeElement as HTMLElement | null)?.blur(); // saves the line that is being typed
                setEditing(!editing);
              }}
              aria-pressed={editing}
              className={SMALL_BUTTON}
            >
              {editing ? ui.viewer.done : ui.viewer.edit}
            </button>
          )}
          {onRestore && (
            <button type="button" onClick={onRestore} className={SMALL_BUTTON}>
              {ui.viewer.original}
            </button>
          )}
          <CopyButton
            text={() => plainText(transcript, times)}
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold whitespace-nowrap"
          />
        </div>
      </div>

      <div className="max-h-[520px] overflow-y-auto pe-2 text-[15px] text-slate-200 leading-relaxed">
        {!timed && !editing && (
          <p dir="auto" className="whitespace-pre-wrap">
            {transcript.text}
          </p>
        )}
        {!timed && editing && (
          <textarea
            dir="auto"
            aria-label={ui.viewer.title}
            defaultValue={transcript.text}
            onBlur={(e) => e.target.value !== transcript.text && onEdit?.({ text: e.target.value })}
            className="w-full min-h-64 glass-input rounded-xl p-3"
          />
        )}
        {timed && lines.length === 0 && <p className="text-slate-400 text-sm py-6 text-center">{ui.viewer.noMatch}</p>}
        {lines.slice(0, visible).map(({ segment, index }, i) => {
          const newSpeaker = segment.speaker && (needle || segment.speaker !== lines[i - 1]?.segment.speaker);
          return (
            <div key={`${index}-${segment.start}`} className="py-1">
              {newSpeaker && (
                <button
                  type="button"
                  disabled={!onEdit}
                  onClick={() => rename(segment.speaker!)}
                  title={onEdit && fill(ui.viewer.renameSpeaker, { name: segment.speaker! })}
                  className="block text-xs font-bold text-teal-300 mt-3 mb-0.5 enabled:hover:underline"
                >
                  {segment.speaker} {onEdit && '✎'}
                </button>
              )}
              <div className="flex gap-3">
                {times && (
                  <button
                    type="button"
                    disabled={!onSeek}
                    onClick={() => onSeek?.(segment.start)}
                    title={onSeek && ui.viewer.playHere}
                    className="shrink-0 w-14 text-start font-mono text-xs leading-6 text-emerald-400 enabled:hover:underline"
                  >
                    {formatTime(segment.start)}
                  </button>
                )}
                {editing ? (
                  <p
                    dir="auto"
                    role="textbox"
                    tabIndex={0}
                    contentEditable="plaintext-only"
                    suppressContentEditableWarning
                    onKeyDown={(e) => {
                      if (e.key !== 'Enter') return;
                      e.preventDefault();
                      e.currentTarget.blur();
                    }}
                    onBlur={(e) => editLine(index, e.currentTarget.innerText.replace(/\s+/g, ' ').trim())}
                    className="flex-1 min-w-0 rounded-lg px-2 -mx-2 bg-slate-950/60 outline outline-1 outline-slate-700 focus:outline-emerald-500"
                  >
                    {segment.text}
                  </p>
                ) : (
                  <p dir="auto" className="flex-1 min-w-0 break-words">
                    {highlight(segment.text, needle)}
                  </p>
                )}
              </div>
            </div>
          );
        })}
        {lines.length > visible && (
          <button
            type="button"
            onClick={() => setVisible((v) => v + PAGE * 3)}
            className="w-full my-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
          >
            {fill(ui.viewer.more, { n: lines.length - visible })}
          </button>
        )}
      </div>
    </section>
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
