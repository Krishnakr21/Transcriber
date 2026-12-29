export const API_BASE = `${(process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '')}/api`;

export interface Segment {
  start: number;
  end: number;
  speaker?: string;
  text: string;
}

export interface Transcript {
  text: string;
  segments: Segment[] | null;
  source: string;
  language?: string;
  translated_text?: string;
  translated_lang?: string;
  summary?: string;
}

export interface Job {
  job_id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  title?: string;
  error_message?: string;
  transcript?: Transcript;
  audio_ready?: boolean;
  partial_minutes?: number;
}

export interface JobOptions {
  diarize?: boolean;
  summarize?: boolean;
  translate_to?: string;
  language?: string;
  audio?: boolean;
}

/** An error whose text is one of our own keys in ui.errors. */
export class AppError extends Error {}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(API_BASE + path, init);
  } catch {
    throw new AppError('offline');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new Error(data?.error || 'generic');
  return data as T;
}

const postJSON = <T>(path: string, body: unknown) =>
  request<T>(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

export const createLinkJob = (url: string, toolSlug: string, options: JobOptions) =>
  postJSON<Job>('/jobs/url', { url, tool_slug: toolSlug, options });

export function createUploadJob(file: File, toolSlug: string, options: JobOptions) {
  const form = new FormData();
  form.append('audio', file);
  form.append('tool_slug', toolSlug);
  form.append('options', JSON.stringify(options));
  return request<Job>('/jobs/upload', { method: 'POST', body: form });
}

export const getJob = (id: string) => request<Job>(`/jobs/${encodeURIComponent(id)}`);

export const audioURL = (id: string, save = false) => `${API_BASE}/jobs/${id}/audio${save ? '?download=1' : ''}`;

export const runAI = (text: string, type: string, extra: { target_lang?: string; instruction?: string } = {}) =>
  postJSON<{ result: string }>('/ai/transform', { text, transform_type: type, ...extra });

const POLL_MS = 1500;
const GIVE_UP_AFTER_MS = 35 * 60 * 1000;

/** Waits for the job, and forgives a few failed checks in a row (weak mobile internet). */
export async function waitForJob(id: string, onUpdate: (job: Job) => void, signal: AbortSignal): Promise<Job> {
  const started = Date.now();
  let failures = 0;
  while (!signal.aborted) {
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
    try {
      const job = await getJob(id);
      failures = 0;
      if (job.status === 'failed') throw Object.assign(new Error(job.error_message || 'generic'), { final: true });
      if (job.status === 'completed') return job;
      onUpdate(job);
    } catch (err) {
      if ((err as { final?: boolean }).final || ++failures >= 8) throw err;
    }
    if (Date.now() - started > GIVE_UP_AFTER_MS) throw new AppError('tooLong');
  }
  throw new Error('Cancelled');
}
