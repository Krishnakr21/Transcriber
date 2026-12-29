'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ToolConfig } from './tools-config';
import MediaPlayer from './MediaPlayer';
import TranscriptViewer from './TranscriptViewer';
import AIEnhancements from './AIEnhancements';
import ExportButtons from './ExportButtons';
import { saveToHistory } from './history';
import { createLinkJob, createUploadJob, getJob, Job, Transcript } from '../lib/api';
import { LANGUAGES } from '../lib/languages';

type Mode = 'url' | 'upload' | 'record';

const MODES: { id: Mode; label: string }[] = [
  { id: 'url', label: '🔗 Paste Link' },
  { id: 'upload', label: '📁 Upload File' },
  { id: 'record', label: '🎙️ Record' },
];

const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
const POLL_MS = 1500;
const GIVE_UP_AFTER_MS = 35 * 60 * 1000;

interface Result {
  title: string;
  transcript: Transcript;
  source: { file?: File; link?: string };
  summaryMissing: boolean;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Waits for the job, and forgives a few failed checks in a row (weak mobile internet). */
async function waitForJob(id: string, onUpdate: (job: Job) => void, signal: AbortSignal): Promise<Job> {
  const started = Date.now();
  let failures = 0;
  while (!signal.aborted) {
    await wait(POLL_MS);
    try {
      const job = await getJob(id);
      failures = 0;
      if (job.status === 'completed' || job.status === 'failed') return job;
      onUpdate(job);
    } catch (err) {
      if (++failures >= 8) throw err;
    }
    if (Date.now() - started > GIVE_UP_AFTER_MS) throw new Error('This is taking too long. Please try again later.');
  }
  throw new Error('Cancelled');
}

export default function ToolContainer({ tool }: { tool: ToolConfig }) {
  const [mode, setMode] = useState<Mode>(tool.inputType);
  const [file, setFile] = useState<File | null>(null);
  const [link, setLink] = useState('');
  const [recording, setRecording] = useState(false);
  const [recorded, setRecorded] = useState<File | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);

  const [diarize, setDiarize] = useState(Boolean(tool.defaultOptions.diarize));
  const [summarize, setSummarize] = useState(Boolean(tool.defaultOptions.summarize));
  const [translateTo, setTranslateTo] = useState(tool.defaultOptions.translate_to || '');

  const [progress, setProgress] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [seek, setSeek] = useState<{ time: number } | undefined>();
  const abortRef = useRef<AbortController | null>(null);
  const resultRef = useRef<HTMLDivElement | null>(null);

  useEffect(
    () => () => {
      abortRef.current?.abort();
      recorderRef.current?.stream.getTracks().forEach((track) => track.stop());
    },
    [],
  );

  useEffect(() => {
    if (!recording) return;
    const timer = setInterval(() => setRecordingTime((t) => t + 1), 1000);
    return () => clearInterval(timer);
  }, [recording]);

  useEffect(() => {
    if (result) resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [result]);

  const startRecording = async () => {
    setErrorMessage('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // 48 kbit/s keeps about an hour of speech under the upload limit.
      const recorder = new MediaRecorder(stream, { audioBitsPerSecond: 48000 });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = () => {
        // Safari records MP4, other browsers WebM.
        const type = recorder.mimeType || 'audio/webm';
        setRecorded(new File(chunks, type.includes('mp4') ? 'recording.m4a' : 'recording.webm', { type }));
        stream.getTracks().forEach((track) => track.stop());
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecorded(null);
      setRecordingTime(0);
      setRecording(true);
    } catch {
      setErrorMessage('We need permission to use your microphone. You can allow it in your browser settings.');
    }
  };

  const stopRecording = () => {
    recorderRef.current?.stop();
    setRecording(false);
  };

  const start = async () => {
    setErrorMessage('');
    const upload = mode === 'upload' ? file : mode === 'record' ? recorded : null;
    if (mode === 'url' && !link.trim()) return setErrorMessage('Please paste a video link first.');
    if (mode === 'upload' && !upload) return setErrorMessage('Please choose an audio or video file first.');
    if (mode === 'record' && !upload) return setErrorMessage('Please record something first.');
    if (upload && upload.size > MAX_UPLOAD_BYTES) return setErrorMessage('This file is too big. The limit is 25 MB.');

    abortRef.current?.abort();
    const abort = new AbortController();
    abortRef.current = abort;
    setResult(null);
    setSeek(undefined);
    setProgress(upload ? 'Uploading your file…' : 'Checking the link…');
    try {
      const options = { diarize, summarize, translate_to: translateTo };
      const created = upload ? await createUploadJob(upload, tool.slug, options) : await createLinkJob(link.trim(), tool.slug, options);
      setProgress('Waiting for a free slot…');
      const job = await waitForJob(
        created.job_id,
        (j) => setProgress(j.status === 'processing' ? 'Making your transcript…' : 'Waiting for a free slot…'),
        abort.signal,
      );
      if (abort.signal.aborted) return;
      if (job.status === 'failed' || !job.transcript) throw new Error(job.error_message || 'Something went wrong. Please try again.');

      const title = job.title || (mode === 'upload' && upload ? upload.name.replace(/\.[^.]+$/, '') : tool.name);
      setResult({
        title,
        transcript: job.transcript,
        source: upload ? { file: upload } : { link: link.trim() },
        summaryMissing: (summarize && !job.transcript.summary) || (Boolean(translateTo) && !job.transcript.translated_text),
      });
      saveToHistory({
        id: job.job_id,
        toolName: title,
        createdAt: new Date().toISOString(),
        transcript: job.transcript.text,
        summary: job.transcript.summary || '',
      });
    } catch (err) {
      if (!abort.signal.aborted) setErrorMessage(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      if (!abort.signal.aborted) setProgress(null);
    }
  };

  const busy = progress !== null;

  return (
    <div className="w-full text-left">
      <div className="glass-panel rounded-3xl p-5 sm:p-8 mb-8">
        <div className="flex items-center gap-1 bg-slate-950/80 p-1 rounded-2xl border border-slate-800 mb-5 w-full sm:w-fit" role="tablist">
          {MODES.map((m) => (
            <button
              key={m.id}
              role="tab"
              aria-selected={mode === m.id}
              onClick={() => setMode(m.id)}
              className={`flex-1 sm:flex-none px-3 sm:px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                mode === m.id ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {mode === 'url' && (
          <div>
            <label htmlFor="video-link" className="text-sm font-semibold text-slate-200 block mb-2">
              {tool.acceptedSources?.[0] === 'instagram.com' ? 'Instagram link' : tool.acceptedSources ? 'YouTube link' : 'YouTube or Instagram link'}
            </label>
            <input
              id="video-link"
              type="url"
              inputMode="url"
              autoComplete="off"
              placeholder={tool.acceptedSources?.[0] === 'instagram.com' ? 'https://www.instagram.com/reel/…' : 'https://www.youtube.com/watch?v=…'}
              value={link}
              onChange={(e) => setLink(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !busy && start()}
              className="w-full glass-input px-4 py-3.5 rounded-2xl text-base"
            />
            <p className="text-xs text-slate-400 mt-2">Works with public videos only.</p>
          </div>
        )}

        {mode === 'upload' && (
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]);
            }}
            className="block border-2 border-dashed border-emerald-500/30 hover:border-emerald-400/60 focus-within:border-emerald-400 rounded-2xl p-8 text-center bg-slate-950/40 transition cursor-pointer"
          >
            <input
              type="file"
              accept="audio/*,video/*,.ogg,.oga,.opus,.m4a,.amr"
              onChange={(e) => e.target.files?.[0] && setFile(e.target.files[0])}
              className="sr-only"
            />
            <span className="block text-3xl mb-2">📂</span>
            {file ? (
              <>
                <span className="block text-sm font-bold text-emerald-300 break-all">{file.name}</span>
                <span className="block text-xs text-slate-400 mt-1">{(file.size / (1024 * 1024)).toFixed(2)} MB</span>
              </>
            ) : (
              <>
                <span className="block text-sm font-semibold text-slate-200">Drop a file here, or tap to choose one</span>
                <span className="block text-xs text-slate-400 mt-1">MP3, M4A, OGG, OPUS, WAV, AAC, MP4, MOV, WEBM. Up to 25 MB and 60 minutes.</span>
              </>
            )}
          </label>
        )}

        {mode === 'record' && (
          <div className="text-center py-6 bg-slate-950/40 rounded-2xl border border-slate-800">
            <button
              onClick={recording ? stopRecording : startRecording}
              aria-label={recording ? 'Stop recording' : 'Start recording'}
              className={`w-20 h-20 rounded-full mx-auto mb-4 flex items-center justify-center text-3xl transition ${
                recording ? 'bg-rose-500 text-white animate-pulse' : 'bg-emerald-500 text-slate-950'
              }`}
            >
              {recording ? '⏹' : '🎙️'}
            </button>
            <p className="text-sm font-semibold text-slate-200">
              {recording ? `Recording… ${recordingTime}s` : recorded ? `Recorded ${recordingTime}s. Ready to go.` : 'Tap to start recording'}
            </p>
          </div>
        )}

        {errorMessage && (
          <p role="alert" className="mt-4 p-3.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-sm">
            {errorMessage}
          </p>
        )}

        <div className="mt-6 pt-4 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-x-5 gap-y-3 flex-wrap text-xs text-slate-300">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={diarize} onChange={(e) => setDiarize(e.target.checked)} className="accent-emerald-400" />
              Speaker labels
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={summarize} onChange={(e) => setSummarize(e.target.checked)} className="accent-emerald-400" />
              Summary
            </label>
            {tool.defaultOptions.translate_to && (
              <label className="flex items-center gap-2">
                Translate to
                <select value={translateTo} onChange={(e) => setTranslateTo(e.target.value)} className="glass-input px-2 py-1.5 rounded-lg">
                  {LANGUAGES.map((l) => (
                    <option key={l} value={l} className="bg-slate-900">
                      {l}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <button
            onClick={start}
            disabled={busy || recording}
            className="w-full sm:w-auto px-8 py-3.5 rounded-2xl btn-primary-gradient text-sm font-bold disabled:opacity-50"
          >
            {busy ? 'Working…' : 'Get Transcript'}
          </button>
        </div>

        {busy && (
          <div role="status" className="mt-6 flex items-center justify-center gap-3 text-sm text-slate-200">
            <span className="w-5 h-5 rounded-full border-2 border-emerald-400 border-t-transparent animate-spin" />
            {progress}
          </div>
        )}
      </div>

      {result && (
        <div ref={resultRef} className="scroll-mt-20">
          <h2 className="text-lg font-bold text-slate-100 mb-3">{result.title}</h2>
          <ExportButtons title={result.title} transcript={result.transcript} />
          {result.summaryMissing && (
            <p className="mb-4 p-3 rounded-xl bg-amber-950/50 border border-amber-500/30 text-amber-200 text-sm">
              Your transcript is ready, but the AI service for summaries and translations isn&apos;t available right now.
            </p>
          )}
          <MediaPlayer file={result.source.file} link={result.source.link} seek={seek} />
          <TranscriptViewer transcript={result.transcript} onSeek={(time) => setSeek({ time })} />
          <AIEnhancements transcript={result.transcript} />
        </div>
      )}
    </div>
  );
}
