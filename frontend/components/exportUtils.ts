import { SITE_NAME } from '../lib/site';
import type { Segment, Transcript } from '../lib/api';

export interface ExportData {
  title: string;
  transcript: Transcript;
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

function timedLines({ segments, text }: Transcript): string {
  return segments?.length ? segments.map((s) => `[${formatTime(s.start)}] ${spoken(s)}`).join('\n') : text;
}

export function exportToTXT({ title, transcript }: ExportData) {
  const summary = transcript.summary ? `SUMMARY\n${transcript.summary}\n\n` : '';
  const translation = transcript.translated_text ? `\n\nTRANSLATION\n${transcript.translated_text}` : '';
  download(`${title}\n\n${summary}TRANSCRIPT\n${timedLines(transcript)}${translation}\n`, 'text/plain', title, 'txt');
}

export function exportToSRT({ title, transcript }: ExportData) {
  download(toSRT(transcript.segments ?? []), 'application/x-subrip', title, 'srt');
}

export function exportToVTT({ title, transcript }: ExportData) {
  download(toVTT(transcript.segments ?? []), 'text/vtt', title, 'vtt');
}

export function exportToMarkdown({ title, transcript }: ExportData) {
  const summary = transcript.summary ? `## Summary\n\n${transcript.summary}\n\n` : '';
  const translation = transcript.translated_text ? `\n\n## Translation\n\n${transcript.translated_text}` : '';
  download(`# ${title}\n\n${summary}## Transcript\n\n${timedLines(transcript).replace(/\n/g, '  \n')}${translation}\n`, 'text/markdown', title, 'md');
}

// Word opens web pages saved as .doc. Named .docx, the same file is reported as damaged.
export function exportToWord({ title, transcript }: ExportData) {
  download('\ufeff' + documentHTML(title, transcript), 'application/msword', title, 'doc');
}

export function exportToPDF({ title, transcript }: ExportData) {
  const win = window.open('', '_blank');
  if (!win) return;
  win.document.write(documentHTML(title, transcript));
  win.document.close();
  win.focus();
  win.print();
}

function documentHTML(title: string, transcript: Transcript): string {
  const section = (heading: string, body?: string) =>
    body ? `<h2>${heading}</h2><p>${escapeHTML(body).replace(/\n/g, '<br/>')}</p>` : '';
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHTML(title)}</title>
<style>body{font-family:Arial,sans-serif;margin:32px;color:#1e293b;line-height:1.6}h1{color:#0f766e;font-size:22px}h2{color:#0f766e;font-size:16px;margin-top:24px}footer{color:#64748b;font-size:12px;margin-top:32px}</style>
</head><body><h1>${escapeHTML(title)}</h1>
${section('Summary', transcript.summary)}
${section('Transcript', timedLines(transcript))}
${section('Translation', transcript.translated_text)}
<footer>Made with ${escapeHTML(SITE_NAME)}</footer></body></html>`;
}

export function copyToClipboard(text: string): Promise<boolean> {
  return navigator.clipboard.writeText(text).then(
    () => true,
    () => false,
  );
}

function download(content: string, type: string, title: string, extension: string) {
  const url = URL.createObjectURL(new Blob([content], { type: `${type};charset=utf-8` }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${fileName(title)}.${extension}`;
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
