const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '');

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
  diarized_text?: string;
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
}

export interface JobOptions {
  diarize: boolean;
  summarize: boolean;
  translate_to: string;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api${path}`, init);
  } catch {
    throw new Error("We can't reach the server. Please check your internet and try again.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new Error(data?.error || 'Something went wrong. Please try again.');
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

export const getJob = (id: string) => request<Job>(`/jobs/${id}`);

export const runAI = (text: string, transformType: string, targetLang?: string) =>
  postJSON<{ result: string }>('/ai/transform', { text, transform_type: transformType, target_lang: targetLang });
