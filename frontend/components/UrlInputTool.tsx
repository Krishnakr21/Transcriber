'use client';

import { useState } from 'react';

interface UrlInputToolProps {
  toolSlug: string;
  acceptedSources: string[];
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

export default function UrlInputTool({
  toolSlug,
  acceptedSources,
  defaultDiarize = false,
  defaultSummarize = false,
  defaultTranslateTo = '',
}: UrlInputToolProps) {
  const [url, setUrl] = useState('');
  const [diarize, setDiarize] = useState(defaultDiarize);
  const [translateTo, setTranslateTo] = useState(defaultTranslateTo);
  const [summarize, setSummarize] = useState(defaultSummarize);
  const [loading, setLoading] = useState(false);
  const [jobId, setJobId] = useState<number | null>(null);
  const [jobStatus, setJobStatus] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<JobDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<Record<string, boolean>>({});

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopied({ ...copied, [key]: true });
    setTimeout(() => {
      setCopied((prev) => ({ ...prev, [key]: false }));
    }, 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setJobId(null);
    setJobStatus(null);
    setTranscript(null);

    try {
      const options: JobOptions = {};
      if (diarize) options.diarize = true;
      if (translateTo) options.translate_to = translateTo;
      if (summarize) options.summarize = true;

      const response = await fetch('http://localhost:8000/api/jobs/url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url,
          tool_slug: toolSlug,
          options,
        }),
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
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Audio/Video URL
              </label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://..."
                required
                disabled={isProcessing}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white outline-none transition text-sm disabled:opacity-60"
              />
              {acceptedSources && acceptedSources.length > 0 && (
                <p className="text-xs text-slate-400 mt-2 font-medium">
                  Supported domains: {acceptedSources.join(', ')}
                </p>
              )}
            </div>



            <button
              type="submit"
              disabled={isProcessing}
              className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white py-3.5 px-4 rounded-xl font-bold transition disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-indigo-100"
            >
              {loading ? 'Creating Job...' : jobStatus === 'pending' || jobStatus === 'processing' ? 'Processing Job...' : 'Start Web Processing'}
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
              setUrl('');
            }}
            className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 py-3.5 px-4 rounded-xl font-bold transition text-sm"
          >
            Start New Job
          </button>
        </div>
      )}
    </div>
  );
}
