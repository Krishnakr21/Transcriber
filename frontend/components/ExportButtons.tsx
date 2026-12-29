'use client';

import type { Transcript } from '../lib/api';
import { exporters } from './exportUtils';
import { useI18n } from './I18n';

export const SMALL_BUTTON =
  'px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 font-medium border border-slate-700 disabled:opacity-50';

export default function ExportButtons({ title, transcript, times }: { title: string; transcript: Transcript; times: boolean }) {
  const { ui, fill } = useI18n();
  const formats: [keyof typeof exporters, string][] = [
    ['txt', 'TXT'],
    ['docx', ui.result.word],
    ['pdf', ui.result.fullPdf],
    ['md', 'Markdown'],
  ];
  if (transcript.segments?.length) {
    formats.splice(3, 0, ['srt', fill(ui.result.subtitles, { type: 'SRT' })], ['vtt', fill(ui.result.subtitles, { type: 'VTT' })]);
  }
  const headings = { summary: ui.ai.actions.summary, text: ui.viewer.title, translation: ui.ai.translate };
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="text-xs text-slate-400">{ui.result.download}:</span>
      {formats.map(([format, label]) => (
        <button key={format} type="button" onClick={() => exporters[format]({ title, transcript, times, headings })} className={SMALL_BUTTON}>
          {label}
        </button>
      ))}
    </div>
  );
}
