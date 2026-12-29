import { SITE_NAME } from '../lib/site';
import type { Segment, Transcript } from '../lib/api';
import { linesToText } from '../lib/library';

export interface ExportData {
  title: string;
  transcript: Transcript;
  times: boolean;
  headings: { summary: string; text: string; translation: string };
}

export function formatTime(seconds: number): string {
  const s = Math.floor(seconds);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return s >= 3600 ? `${Math.floor(s / 3600)}:${mm}:${ss}` : `${mm}:${ss}`;
}

function subtitleTime(seconds: number, separator: ',' | '.'): string {
  const ms = Math.round(seconds * 1000);
  const pad = (n: number, width = 2) => String(n).padStart(width, '0');
  return `${pad(Math.floor(ms / 3600000))}:${pad(Math.floor((ms % 3600000) / 60000))}:${pad(Math.floor((ms % 60000) / 1000))}${separator}${pad(ms % 1000, 3)}`;
}

const spoken = (s: Segment) => (s.speaker ? `${s.speaker}: ${s.text}` : s.text);

export function toSRT(segments: Segment[]): string {
  return segments
    .map((s, i) => `${i + 1}\n${subtitleTime(s.start, ',')} --> ${subtitleTime(s.end, ',')}\n${spoken(s)}\n`)
    .join('\n');
}

export function toVTT(segments: Segment[]): string {
  const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `WEBVTT\n\n${segments
    .map((s) => `${subtitleTime(s.start, '.')} --> ${subtitleTime(s.end, '.')}\n${escape(spoken(s))}\n`)
    .join('\n')}`;
}

/** The transcript as text, with times when it has them and the visitor wants them. */
export function plainText({ segments, text }: Transcript, times: boolean): string {
  if (!segments?.length) return text;
  return times ? segments.map((s) => `[${formatTime(s.start)}] ${spoken(s)}`).join('\n') : linesToText(segments);
}

function sections({ transcript, times, headings }: ExportData): [string, string][] {
  const all: [string, string | undefined][] = [
    [headings.summary, transcript.summary],
    [headings.text, plainText(transcript, times)],
    [headings.translation, transcript.translated_text],
  ];
  return all.filter((s): s is [string, string] => Boolean(s[1]));
}

export const asTXT = (data: ExportData) => `${data.title}\n\n${sections(data).map(([name, text]) => `${name.toUpperCase()}\n${text}`).join('\n\n')}\n`;

const asMarkdown = (data: ExportData) =>
  `# ${data.title}\n\n${sections(data).map(([name, text]) => `## ${name}\n\n${text.replace(/\n/g, '  \n')}`).join('\n\n')}\n`;

export const exporters = {
  txt: (data: ExportData) => download(asTXT(data), 'text/plain', data.title, 'txt'),
  srt: (data: ExportData) => download(toSRT(data.transcript.segments ?? []), 'application/x-subrip', data.title, 'srt'),
  vtt: (data: ExportData) => download(toVTT(data.transcript.segments ?? []), 'text/vtt', data.title, 'vtt'),
  md: (data: ExportData) => download(asMarkdown(data), 'text/markdown', data.title, 'md'),
  async docx(data: ExportData) {
    const { makeDocx } = await import('../lib/docx');
    download(makeDocx(data.title, sections(data)), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', data.title, 'docx');
  },
  pdf(data: ExportData) {
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(printPage(data));
    win.document.close();
    win.focus();
    win.print();
  },
};

function printPage(data: ExportData): string {
  const body = sections(data).map(([name, text]) => `<h2>${escapeHTML(name)}</h2><p dir="auto">${escapeHTML(text).replace(/\n/g, '<br>')}</p>`).join('');
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHTML(data.title)}</title>
<style>body{font-family:Arial,sans-serif;margin:32px;color:#1e293b;line-height:1.6}h1{color:#0f766e;font-size:22px}h2{color:#0f766e;font-size:16px;margin-top:24px}footer{color:#64748b;font-size:12px;margin-top:32px}</style>
</head><body><h1 dir="auto">${escapeHTML(data.title)}</h1>${body}<footer>${escapeHTML(SITE_NAME)}</footer></body></html>`;
}

export function copyToClipboard(text: string): Promise<boolean> {
  return navigator.clipboard.writeText(text).then(
    () => true,
    () => false,
  );
}

export function download(content: BlobPart, type: string, title: string, extension: string) {
  const text = typeof content === 'string';
  saveBlob(new Blob([content], { type: text ? `${type};charset=utf-8` : type }), `${fileName(title)}.${extension}`);
}

export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Keeps letters of every language, so Hindi titles still give a readable name. */
export function fileName(title: string): string {
  return title.replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'transcript';
}

function escapeHTML(text: string): string {
  const map: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' };
  return text.replace(/[&<>'"]/g, (c) => map[c]);
}
