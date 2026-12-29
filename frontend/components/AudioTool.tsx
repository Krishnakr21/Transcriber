'use client';

import { useEffect, useRef, useState } from 'react';
import { audioURL, createLinkJob, type Job, waitForJob } from '../lib/api';
import type { Tool } from '../lib/tools';
import { useI18n } from './I18n';
import LinkInput from './LinkInput';
import { Problem, Progress } from './Status';
import TranscribeTool from './TranscribeTool';

/** Saves the sound of a public video as an MP3. */
export default function AudioTool({ tool }: { tool: Tool }) {
  const { ui, fill, errorText } = useI18n();
  const [link, setLink] = useState('');
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const [job, setJob] = useState<Job | null>(null);
  const [wantText, setWantText] = useState(false);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => () => abort.current?.abort(), []);

  const start = async () => {
    setError('');
    if (!link.trim()) return setError(ui.errors.needLink);
    abort.current?.abort();
    const current = (abort.current = new AbortController());
    setJob(null);
    setWantText(false);
    setProgress(ui.progress.checking);
    try {
      const created = await createLinkJob(link.trim(), tool.slug, { audio: true });
      setJob(await waitForJob(created.job_id, (j) => setProgress(j.status === 'processing' ? ui.progress.audio : ui.progress.waiting), current.signal));
    } catch (err) {
      if (!current.signal.aborted) setError(errorText(err));
    } finally {
      if (!current.signal.aborted) setProgress('');
    }
  };

  return (
    <div className="w-full text-start">
      <div className="glass-panel rounded-3xl p-5 sm:p-8 mb-8">
        <LinkInput platform={tool.platform} value={link} onChange={setLink} onEnter={() => !progress && start()} />
        {error && <Problem text={error} />}
        <button type="button" onClick={start} disabled={Boolean(progress)} className="mt-6 w-full px-8 py-3.5 rounded-2xl btn-primary-gradient text-sm font-bold disabled:opacity-50">
          {progress ? ui.form.working : ui.form.startAudio}
        </button>
        {progress && <Progress text={progress} />}

        {job && (
          <div className="mt-6 pt-6 border-t border-slate-800">
            <h2 className="text-lg font-bold text-slate-100">{ui.result.audioReady}</h2>
            <p dir="auto" className="text-sm text-slate-300 mb-4 break-words">
              {job.title}
            </p>
            {Boolean(job.partial_minutes) && <p className="mb-3 text-sm text-amber-200">{fill(ui.result.partial, { n: job.partial_minutes! })}</p>}
            <audio controls preload="metadata" src={audioURL(job.job_id)} className="w-full mb-4" />
            <div className="flex flex-wrap gap-3">
              <a href={audioURL(job.job_id, true)} className="flex-1 min-w-48 text-center px-6 py-3 rounded-2xl btn-primary-gradient text-sm font-bold">
                {ui.result.audioDownload}
              </a>
              <button type="button" onClick={() => setWantText(true)} disabled={wantText} className="flex-1 min-w-48 px-6 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sm font-semibold text-slate-200 disabled:opacity-50">
                {ui.result.audioToText}
              </button>
            </div>
            <p className="text-xs text-slate-400 mt-4">
              {ui.result.audioExpires} {ui.result.audioRights}
            </p>
          </div>
        )}
      </div>
      {wantText && job && <TranscribeTool key={job.job_id} tool={{ ...tool, kind: 'text' }} startWith={link.trim()} />}
    </div>
  );
}
