'use client';

import React from 'react';
import { Transcript } from '../lib/api';
import { exportToMarkdown, exportToPDF, exportToSRT, exportToTXT, exportToVTT, exportToWord } from './exportUtils';

export default function ExportButtons({ title, transcript }: { title: string; transcript: Transcript }) {
  const timed = Boolean(transcript.segments?.length);
  const formats = [
    { label: 'TXT', run: exportToTXT, show: true },
    { label: 'Word', run: exportToWord, show: true },
    { label: 'PDF', run: exportToPDF, show: true },
    { label: 'SRT subtitles', run: exportToSRT, show: timed },
    { label: 'VTT subtitles', run: exportToVTT, show: timed },
    { label: 'Markdown', run: exportToMarkdown, show: true },
  ];
  return (
    <div className="flex items-center gap-2 flex-wrap mb-5">
      <span className="text-xs text-slate-400">Download:</span>
      {formats
        .filter((f) => f.show)
        .map((f) => (
          <button
            key={f.label}
            onClick={() => f.run({ title, transcript })}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 font-medium border border-slate-700"
          >
            {f.label}
          </button>
        ))}
    </div>
  );
}
