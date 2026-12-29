'use client';

import { useEffect } from 'react';
import type { FromWorker, ToWorker } from '../../../lib/device';

/** A hidden page that runs the speech model. lib/device opens it and explains why it exists. */
export default function OnDevice() {
  useEffect(() => {
    const send = (message: FromWorker) => window.parent.postMessage(message, location.origin);
    const worker = new Worker(new URL('../../../lib/device/worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }: MessageEvent<FromWorker>) => send(data);
    worker.onerror = (event) => send({ type: 'error', message: event.message });
    const onMessage = ({ origin, data }: MessageEvent<ToWorker>) => {
      if (origin === location.origin && data?.samples) worker.postMessage(data, [data.samples.buffer]);
    };
    window.addEventListener('message', onMessage);
    send({ type: 'ready' });
    return () => {
      window.removeEventListener('message', onMessage);
      worker.terminate();
    };
  }, []);
  return null;
}
