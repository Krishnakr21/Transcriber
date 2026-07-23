'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ToolConfig } from './tools-config';
import AudioPlayer from './AudioPlayer';
import TranscriptViewer from './TranscriptViewer';
import AIEnhancements from './AIEnhancements';
import { exportToTXT, exportToMarkdown, exportToDOCX, exportToPDF } from './exportUtils';

interface ToolContainerProps {
  tool: ToolConfig;
}

const STEPS = [
  'Uploading media...',
  'Extracting audio track...',
  'Running AI Whisper model...',
  'Generating transcripts & speaker labels...',
  'Almost done...',
];

export default function ToolContainer({ tool }: ToolContainerProps) {
  const [activeTab, setActiveTab] = useState<'upload' | 'url' | 'record'>(tool.inputType);
  const [file, setFile] = useState<File | null>(null);
  const [urlInput, setUrlInput] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Job processing states
  const [status, setStatus] = useState<'idle' | 'processing' | 'completed' | 'error'>('idle');
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [jobId, setJobId] = useState<number | null>(null);
  const [result, setResult] = useState<any>(null);
  const [seekTime, setSeekTime] = useState<number | undefined>(undefined);

  // Options toggles
  const [diarize, setDiarize] = useState<boolean>(Boolean(tool.defaultOptions.diarize));
  const [summarize, setSummarize] = useState<boolean>(tool.defaultOptions.summarize ?? true);
  const [translateLang, setTranslateLang] = useState<string>(tool.defaultOptions.translate_to || '');

  // Reset states on tool change
  useEffect(() => {
    setActiveTab(tool.inputType);
    setFile(null);
    setUrlInput('');
    setStatus('idle');
    setResult(null);
    setErrorMessage('');
  }, [tool.slug]);

  // Audio Recording Handlers
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      const chunks: Blob[] = [];

      mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        setRecordedBlob(blob);
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);

      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      setErrorMessage('Microphone access denied. Please grant permission in browser settings.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  // Submit Job Handler
  const handleStartProcess = async () => {
    setErrorMessage('');
    if (activeTab === 'upload' && !file) {
      setErrorMessage('Please upload an audio or video file.');
      return;
    }
    if (activeTab === 'url' && !urlInput.trim()) {
      setErrorMessage('Please enter a valid video or Reel URL.');
      return;
    }
    if (activeTab === 'record' && !recordedBlob) {
      setErrorMessage('Please record audio first.');
      return;
    }

    // Client-side file size check (25MB limit)
    if (file && file.size > 25 * 1024 * 1024) {
      setErrorMessage('Maximum upload size exceeded. Free tier limit is 25MB.');
      return;
    }

    setStatus('processing');
    setCurrentStepIdx(0);

    // Simulate animated progress steps
    const stepTimer = setInterval(() => {
      setCurrentStepIdx((prev) => (prev < STEPS.length - 1 ? prev + 1 : prev));
    }, 1800);

    try {
      let createdJobId: number;

      if (activeTab === 'url') {
        const res = await fetch('http://localhost:8000/api/jobs/url', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            url: urlInput,
            tool_slug: tool.slug,
            options: { diarize, summarize, translate_to: translateLang },
          }),
        });

        if (!res.ok) {
          const errData = await res.json();
          throw new Error(errData.error || 'Failed to submit URL job.');
        }
        const data = await res.json();
        createdJobId = data.job_id;
      } else {
        const formData = new FormData();
        const uploadFile = activeTab === 'record' ? new File([recordedBlob!], 'recording.webm', { type: 'audio/webm' }) : file!;
        formData.append('audio', uploadFile);
        formData.append('tool_slug', tool.slug);
        formData.append('options', JSON.stringify({ diarize, summarize, translate_to: translateLang }));

        const res = await fetch('http://localhost:8000/api/jobs/upload', {
          method: 'POST',
          body: formData,
        });

        if (!res.ok) {
          const errData = await res.json();
          throw new Error(errData.error || 'Failed to submit file upload.');
        }
        const data = await res.json();
        createdJobId = data.job_id;
      }

      setJobId(createdJobId);
      pollJobStatus(createdJobId, stepTimer);
    } catch (err: any) {
      clearInterval(stepTimer);
      setStatus('error');
      setErrorMessage(err.message || 'An error occurred during processing.');
    }
  };

  // Poll GET /api/jobs/{id}
  const pollJobStatus = (id: number, stepTimer: NodeJS.Timeout) => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`http://localhost:8000/api/jobs/${id}`);
        if (!res.ok) return;

        const data = await res.json();
        if (data.status === 'completed') {
          clearInterval(interval);
          clearInterval(stepTimer);
          setStatus('completed');
          setResult(data.transcript);

          // Store in LocalStorage History
          saveToHistory({
            id,
            toolSlug: tool.slug,
            toolName: tool.name,
            createdAt: new Date().toISOString(),
            transcript: data.transcript?.text || '',
            summary: data.transcript?.summary || '',
          });
        } else if (data.status === 'failed') {
          clearInterval(interval);
          clearInterval(stepTimer);
          setStatus('error');
          setErrorMessage(data.error_message || 'Transcription processing failed.');
        }
      } catch (e) {
        // Retry silently
      }
    }, 2000);
  };

  return (
    <div className="w-full">
      {/* Input Selection & Mode Container */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 mb-8 border border-emerald-500/20 shadow-2xl shadow-emerald-950/30">
        <div className="flex items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-800 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-emerald-400 animate-pulse" />
            <h2 className="text-lg font-bold text-slate-100">{tool.name} Input</h2>
          </div>

          {/* Mode Tabs */}
          <div className="flex items-center gap-1 bg-slate-950/80 p-1 rounded-2xl border border-slate-800">
            <button
              onClick={() => setActiveTab('upload')}
              className={`px-4 py-1.5 rounded-xl text-xs font-semibold transition ${
                activeTab === 'upload' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              📁 File Upload
            </button>
            <button
              onClick={() => setActiveTab('url')}
              className={`px-4 py-1.5 rounded-xl text-xs font-semibold transition ${
                activeTab === 'url' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              🔗 Paste URL
            </button>
            <button
              onClick={() => setActiveTab('record')}
              className={`px-4 py-1.5 rounded-xl text-xs font-semibold transition ${
                activeTab === 'record' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              🎙️ Record Voice
            </button>
          </div>
        </div>

        {/* Tab 1: File Upload */}
        {activeTab === 'upload' && (
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (e.dataTransfer.files?.[0]) setFile(e.dataTransfer.files[0]);
            }}
            className="border-2 border-dashed border-emerald-500/30 hover:border-emerald-400/60 rounded-2xl p-8 text-center bg-slate-950/40 hover:bg-slate-900/40 transition cursor-pointer"
          >
            <input
              type="file"
              id="file-upload"
              accept="audio/*,video/*"
              onChange={(e) => e.target.files?.[0] && setFile(e.target.files[0])}
              className="hidden"
            />
            <label htmlFor="file-upload" className="cursor-pointer block">
              <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 text-2xl">
                📂
              </div>
              {file ? (
                <div>
                  <p className="text-sm font-bold text-emerald-300">{file.name}</p>
                  <p className="text-xs text-slate-400 mt-1">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
                </div>
              ) : (
                <div>
                  <p className="text-sm font-semibold text-slate-200">Drag & drop your file here, or click to browse</p>
                  <p className="text-xs text-slate-400 mt-1">Supported: MP3, WAV, M4A, AAC, OGG, MP4, MOV, WEBM (Max 25MB)</p>
                </div>
              )}
            </label>
          </div>
        )}

        {/* Tab 2: URL Input */}
        {activeTab === 'url' && (
          <div className="space-y-3">
            <label className="text-xs font-semibold text-slate-300 block">Paste Video or Audio URL:</label>
            <div className="relative">
              <input
                type="url"
                placeholder="e.g. https://www.instagram.com/reel/... or https://youtu.be/..."
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                className="w-full glass-input px-4 py-3.5 rounded-2xl text-sm border-slate-700/80 pr-24"
              />
              <span className="absolute right-4 top-3.5 text-xs text-slate-400 font-mono">YouTube / IG</span>
            </div>
            <p className="text-xs text-slate-400">Supports public YouTube videos, Instagram Reels, and direct media URLs.</p>
          </div>
        )}

        {/* Tab 3: Record Voice */}
        {activeTab === 'record' && (
          <div className="text-center py-6 bg-slate-950/40 rounded-2xl border border-slate-800">
            <div className="mb-4">
              <button
                onClick={isRecording ? stopRecording : startRecording}
                className={`w-20 h-20 rounded-full mx-auto flex items-center justify-center text-3xl font-bold transition transform hover:scale-105 ${
                  isRecording
                    ? 'bg-rose-500 text-white animate-pulse shadow-lg shadow-rose-500/40'
                    : 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-lg shadow-emerald-500/30'
                }`}
              >
                {isRecording ? '⏹' : '🎙️'}
              </button>
            </div>
            <p className="text-sm font-semibold text-slate-200">
              {isRecording ? `Recording... (${recordingTime}s)` : recordedBlob ? 'Recording captured!' : 'Click to start recording'}
            </p>
          </div>
        )}

        {/* Error Alert */}
        {errorMessage && (
          <div className="mt-4 p-3.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs font-medium flex items-center gap-2">
            <span>⚠️</span>
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Options & Action Button */}
        <div className="mt-6 pt-4 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4 flex-wrap text-xs text-slate-300">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={diarize}
                onChange={(e) => setDiarize(e.target.checked)}
                className="accent-emerald-400 rounded"
              />
              <span>Speaker Labels (Diarization)</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={summarize}
                onChange={(e) => setSummarize(e.target.checked)}
                className="accent-emerald-400 rounded"
              />
              <span>Auto Summary</span>
            </label>
          </div>

          <button
            onClick={handleStartProcess}
            disabled={status === 'processing'}
            className="w-full sm:w-auto px-8 py-3.5 rounded-2xl btn-primary-gradient text-slate-950 font-bold text-sm hover:scale-105 transition disabled:opacity-50"
          >
            {status === 'processing' ? 'Processing...' : 'Start AI Transcription →'}
          </button>
        </div>
      </div>

      {/* Progress State */}
      {status === 'processing' && (
        <div className="glass-panel rounded-2xl p-6 mb-8 text-center border border-emerald-500/30">
          <div className="w-12 h-12 mx-auto mb-4 rounded-full border-4 border-emerald-400 border-t-transparent animate-spin" />
          <h3 className="text-base font-bold text-slate-100">{STEPS[currentStepIdx]}</h3>
          <div className="w-full max-w-md mx-auto h-2 bg-slate-800 rounded-full mt-4 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-500"
              style={{ width: `${((currentStepIdx + 1) / STEPS.length) * 100}%` }}
            />
          </div>
          <p className="text-xs text-slate-400 mt-2">Estimated time remaining: ~5-15 seconds</p>
        </div>
      )}

      {/* Completed Results Display */}
      {status === 'completed' && result && (
        <div>
          {/* Export Action Bar */}
          <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
            <h3 className="text-lg font-bold text-slate-100">Analysis Results</h3>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => exportToPDF({ title: tool.name, transcript: result.text, summary: result.summary, diarizedText: result.diarized_text })}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 font-medium border border-slate-700"
              >
                📄 PDF Export
              </button>
              <button
                onClick={() => exportToDOCX({ title: tool.name, transcript: result.text, summary: result.summary, diarizedText: result.diarized_text })}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 font-medium border border-slate-700"
              >
                📘 Word (DOCX)
              </button>
              <button
                onClick={() => exportToMarkdown({ title: tool.name, transcript: result.text, summary: result.summary, diarizedText: result.diarized_text })}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 font-medium border border-slate-700"
              >
                🏷️ Markdown
              </button>
              <button
                onClick={() => exportToTXT({ title: tool.name, transcript: result.text, summary: result.summary, diarizedText: result.diarized_text })}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 font-medium border border-slate-700"
              >
                📝 Text (TXT)
              </button>
            </div>
          </div>

          <AudioPlayer title={tool.name} currentTime={seekTime} />

          <TranscriptViewer
            transcriptText={result.text || ''}
            diarizedText={result.diarized_text}
            language={result.language}
            onTimestampClick={(sec) => setSeekTime(sec)}
          />

          <AIEnhancements
            transcriptText={result.text || ''}
            initialSummary={result.summary}
            initialTranslation={result.translated_text}
          />
        </div>
      )}
    </div>
  );
}

function saveToHistory(item: { id: number; toolSlug: string; toolName: string; createdAt: string; transcript: string; summary: string }) {
  try {
    const existing = JSON.parse(localStorage.getItem('speakapp_history') || '[]');
    const updated = [item, ...existing.filter((h: any) => h.id !== item.id)].slice(0, 20);
    localStorage.setItem('speakapp_history', JSON.stringify(updated));
  } catch (e) {}
}
