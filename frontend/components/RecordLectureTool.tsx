'use client';

import { useState, useRef } from 'react';

interface RecordLectureToolProps {
  toolSlug: string;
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

export default function RecordLectureTool({
  toolSlug,
  defaultDiarize = false,
  defaultSummarize = false,
  defaultTranslateTo = '',
}: RecordLectureToolProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [diarize, setDiarize] = useState(defaultDiarize);
  const [translateTo, setTranslateTo] = useState(defaultTranslateTo);
  const [summarize, setSummarize] = useState(defaultSummarize);
  const [loading, setLoading] = useState(false);
  const [jobId, setJobId] = useState<number | null>(null);
  const [jobStatus, setJobStatus] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<JobDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const [copied, setCopied] = useState<Record<string, boolean>>({});

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopied({ ...copied, [key]: true });
    setTimeout(() => {
      setCopied((prev) => ({ ...prev, [key]: false }));
    }, 2000);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      chunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorderRef.current.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
      setRecordingTime(0);

      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } catch {
      setError('Failed to access microphone. Please grant permission.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!audioBlob) {
      setError('Please record audio first');
      return;
    }

    setLoading(true);
    setError(null);
    setJobId(null);
    setJobStatus(null);
    setTranscript(null);

    try {
      const formData = new FormData();
      formData.append('audio', audioBlob, 'recording.webm');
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
            {/* Audio Recording Controls */}
            <div className="flex flex-col items-center justify-center p-8 bg-slate-50 rounded-2xl border border-slate-200/50">
              {isRecording ? (
                <div className="flex flex-col items-center">
                  {/* Recording Pulse Animation */}
                  <div className="relative flex items-center justify-center w-20 h-20 mb-4">
                    <div className="absolute inset-0 bg-rose-500/20 rounded-full animate-ping"></div>
                    <button
                      type="button"
                      onClick={stopRecording}
                      className="relative z-10 w-16 h-16 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center font-bold text-sm shadow-lg shadow-rose-200 transition"
                    >
                      STOP
                    </button>
                  </div>
                  <p className="text-xl font-mono font-bold text-slate-800 tracking-tight">
                    {formatTime(recordingTime)}
                  </p>
                  <p className="text-xs text-rose-500 font-semibold mt-1 animate-pulse">
                    Recording live speech...
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <button
                    type="button"
                    onClick={startRecording}
                    disabled={isProcessing}
                    className="w-16 h-16 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center font-bold text-2xl shadow-lg shadow-indigo-200 transition disabled:opacity-50"
                  >
                    🎙️
                  </button>
                  {audioBlob ? (
                    <div className="text-center mt-4">
                      <p className="text-sm font-bold text-emerald-600 mb-1 flex items-center gap-1 justify-center">
                        <span>✓</span> Audio capture ready
                      </p>
                      <p className="text-xs text-slate-400 font-semibold">
                        Length: {formatTime(recordingTime)}
                      </p>
                    </div>
                  ) : (
                    <div className="text-center mt-4">
                      <p className="text-sm font-bold text-slate-700 mb-1">
                        Click microphone to start recording
                      </p>
                      <p className="text-xs text-slate-400 font-medium">
                        Uses your web browser microphone (max 25MB)
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>



            <button
              type="submit"
              disabled={isProcessing || !audioBlob || isRecording}
              className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white py-3.5 px-4 rounded-xl font-bold transition disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-indigo-100"
            >
              {loading ? 'Uploading Recording...' : isProcessing ? 'Processing Job...' : 'Start Web Processing'}
            </button>
          </form>

          {isProcessing && jobId && (
            <div className="mt-8 flex flex-col items-center justify-center p-6 bg-slate-50 rounded-2xl border border-slate-200/50">
              <div className="relative w-12 h-12 flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-4 border-indigo-200 border-t-indigo-600"></div>
              </div>
              <p className="mt-3 text-sm font-bold text-slate-750">Uploading & processing audio...</p>
              <p className="text-xs text-slate-400 mt-1">Job ID #{jobId} is in the celery worker queue</p>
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
              setAudioBlob(null);
              setRecordingTime(0);
            }}
            className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 py-3.5 px-4 rounded-xl font-bold transition text-sm"
          >
            Record Again
          </button>
        </div>
      )}
    </div>
  );
}
