'use client';

import { useState, useRef } from 'react';

interface FileUploadToolProps {
  toolSlug: string;
  acceptedFormats: string[];
  defaultDiarize?: boolean;
  defaultSummarize?: boolean;
  defaultTranslateTo?: string;
}

interface JobOptions {
  diarize?: boolean;
  translate_to?: string;
  summarize?: boolean;
}

interface CreateJobResponse {
  job_id: number;
  status: string;
}

interface JobDetail {
  job_id: number;
  status: string;
  error_message?: string;
  created_at: string;
  completed_at?: string;
  transcript?: {
    text?: string;
    language?: string;
    diarized_text?: string;
    translated_text?: string;
    translated_lang?: string;
    summary?: string;
  };
}

export default function FileUploadTool({
  toolSlug,
  acceptedFormats,
  defaultDiarize = false,
  defaultSummarize = false,
  defaultTranslateTo = '',
}: FileUploadToolProps) {
  const [file, setFile] = useState<File | null>(null);
  const [diarize, setDiarize] = useState(defaultDiarize);
  const [translateTo, setTranslateTo] = useState(defaultTranslateTo);
  const [summarize, setSummarize] = useState(defaultSummarize);
  const [loading, setLoading] = useState(false);
  const [jobId, setJobId] = useState<number | null>(null);
  const [jobStatus, setJobStatus] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<JobDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<Record<string, boolean>>({});
  const [isDragActive, setIsDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopied({ ...copied, [key]: true });
    setTimeout(() => {
      setCopied((prev) => ({ ...prev, [key]: false }));
    }, 2000);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      validateAndSetFile(droppedFile);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      validateAndSetFile(selectedFile);
    }
  };

  const validateAndSetFile = (selectedFile: File) => {
    // Validate file size (25MB limit)
    if (selectedFile.size > 25 * 1024 * 1024) {
      setError('File size exceeds 25MB free tier limit');
      setFile(null);
      return;
    }
    setFile(selectedFile);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a file');
      return;
    }

    setLoading(true);
    setError(null);
    setJobId(null);
    setJobStatus(null);
    setTranscript(null);

    try {
      const formData = new FormData();
      formData.append('audio', file);
      formData.append('tool_slug', toolSlug);

      const options: JobOptions = {};
      if (diarize) options.diarize = true;
      if (translateTo) options.translate_to = translateTo;
      if (summarize) options.summarize = true;
      formData.append('options', JSON.stringify(options));

      const response = await fetch('http://localhost:8000/api/jobs/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create job');
      }

      const data: CreateJobResponse = await response.json();
      setJobId(data.job_id);
      setJobStatus(data.status);
      pollJobStatus(data.job_id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const pollJobStatus = async (id: number) => {
    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch(`http://localhost:8000/api/jobs/${id}`);
        if (!response.ok) throw new Error('Failed to fetch job status');

        const data: JobDetail = await response.json();
        setJobStatus(data.status);
        setTranscript(data);

        if (data.status === 'completed' || data.status === 'failed') {
          clearInterval(pollInterval);
          if (data.status === 'failed') {
            setError(data.error_message || 'Job failed');
          }
        }
      } catch (err) {
        clearInterval(pollInterval);
        setError(err instanceof Error ? err.message : 'Failed to fetch job status');
      }
    }, 2000);
  };

  const isProcessing = loading || jobStatus === 'pending' || jobStatus === 'processing';
  const showResults = jobStatus === 'completed' || jobStatus === 'failed';

  return (
    <div className="p-6 sm:p-8">
      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3.5 rounded-xl mb-6 text-sm font-medium flex items-center gap-2">
          ⚠️ {error}
        </div>
      )}

      {!showResults ? (
        <>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Drag & Drop Area */}
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              onClick={() => !isProcessing && fileInputRef.current?.click()}
              className={`w-full py-10 px-6 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center transition ${
                isProcessing ? 'border-slate-100 bg-slate-50/20 cursor-not-allowed opacity-50' :
                isDragActive
                  ? 'border-indigo-500 bg-indigo-50/20 cursor-pointer'
                  : 'border-slate-200 hover:border-indigo-400 bg-slate-50/50 hover:bg-slate-50 cursor-pointer'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept={acceptedFormats.join(',')}
                onChange={handleFileChange}
                disabled={isProcessing}
                className="hidden"
              />
              <span className="text-4xl mb-3">📁</span>
              {file ? (
                <div className="text-center">
                  <p className="text-sm font-bold text-slate-800 mb-1 max-w-xs truncate">
                    {file.name}
                  </p>
                  <p className="text-xs text-indigo-600 font-semibold">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
              ) : (
                <div className="text-center">
                  <p className="text-sm font-bold text-slate-700 mb-1">
                    Drag and drop your audio/video file here
                  </p>
                  <p className="text-xs text-slate-400 font-medium">
                    Supports MP3, WAV, M4A, MP4, WebM (Max 25MB)
                  </p>
                </div>
              )}
            </div>



            <button
              type="submit"
              disabled={isProcessing || !file}
              className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white py-3.5 px-4 rounded-xl font-bold transition disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-indigo-100"
            >
              {loading ? 'Uploading File...' : isProcessing ? 'Processing Job...' : 'Start Web Processing'}
            </button>
          </form>

          {isProcessing && jobId && (
            <div className="mt-8 flex flex-col items-center justify-center p-6 bg-slate-50 rounded-2xl border border-slate-200/50">
              <div className="relative w-12 h-12 flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-4 border-indigo-200 border-t-indigo-600"></div>
              </div>
              <p className="mt-3 text-sm font-bold text-slate-750">
                {jobStatus === 'processing' ? 'Transcribing and analyzing...' : 'Job queued...'}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {jobStatus === 'processing' 
                  ? 'Extracting media track and running AI pipelines' 
                  : `Job ID #${jobId} is currently in the processing queue`}
              </p>
            </div>
          )}
        </>
      ) : (
        <div className="space-y-6">
          {jobStatus === 'completed' && (
            <div className="bg-emerald-50 border border-emerald-100 text-emerald-800 px-4 py-3.5 rounded-xl font-semibold flex items-center gap-2 text-sm">
              ✨ Processing complete!
            </div>
          )}
          {jobStatus === 'failed' && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3.5 rounded-xl font-semibold flex items-center gap-2 text-sm">
              ⚠️ Job Failed: {error || 'An error occurred during processing'}
            </div>
          )}

          {transcript && transcript.transcript && (
            <div className="space-y-6">
              {/* Full Transcript */}
              <div className="bg-slate-50 rounded-2xl border border-slate-200/50 p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Transcription Result</h3>
                  <button
                    onClick={() => copyToClipboard(transcript.transcript?.text || '', 'raw')}
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition"
                  >
                    {copied['raw'] ? 'Copied! ✓' : 'Copy'}
                  </button>
                </div>
                <p className="text-slate-600 text-sm leading-relaxed whitespace-pre-wrap max-h-60 overflow-y-auto pr-2">
                  {transcript.transcript.text}
                </p>
              </div>
            </div>
          )}

          <button
            onClick={() => {
              setTranscript(null);
              setJobId(null);
              setJobStatus(null);
              setFile(null);
              if (fileInputRef.current) {
                fileInputRef.current.value = '';
              }
            }}
            className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 py-3.5 px-4 rounded-xl font-bold transition text-sm"
          >
            Upload Another File
          </button>
        </div>
      )}
    </div>
  );
}
// Added drag active visual indicator feedback
