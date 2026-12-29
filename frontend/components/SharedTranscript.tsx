'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getJob, type Job } from '../lib/api';
import ExportButtons from './ExportButtons';
import { useI18n } from './I18n';
import { Problem } from './Status';
import TranscriptViewer from './TranscriptViewer';

/** What people see when somebody sends them the link of a transcript. */
export default function SharedTranscript({ id }: { id: string }) {
  const { ui, path } = useI18n();
  const [job, setJob] = useState<Job | null>(null);
  const [missing, setMissing] = useState(false);
  const [times, setTimes] = useState(true);

  useEffect(() => {
    getJob(id).then(
      (found) => (found.transcript ? setJob(found) : setMissing(true)),
      () => setMissing(true),
    );
  }, [id]);

  return (
    <>
      {missing && <Problem text={ui.errors.gone} />}
      {job?.transcript && (
        <>
          <h1 dir="auto" className="text-2xl font-black text-slate-100 mb-6 break-words">
            {job.title || ui.viewer.title}
          </h1>
          <TranscriptViewer transcript={job.transcript} times={times} onTimes={setTimes} />
          <ExportButtons title={job.title || ui.viewer.title} transcript={job.transcript} times={times} />
        </>
      )}
      <p className="mt-10 text-center">
        <Link href={path('/')} className="inline-block px-8 py-3.5 rounded-2xl btn-primary-gradient text-sm font-bold">
          {ui.home.title} {ui.home.titleHighlight}
        </Link>
      </p>
    </>
  );
}
