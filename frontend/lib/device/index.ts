import type { Segment, Transcript } from '../api';
import { SAMPLE_RATE } from './chunks';
import type { Quality } from './models';

export interface ToWorker {
  quality: Quality;
  samples: Float32Array;
  language?: string;
}

export type FromWorker =
  | { type: 'ready' }
  /** forLanguage: the visitor chose the normal model, but this language needs the better one. */
  | { type: 'download'; percent: number; forLanguage: boolean }
  | { type: 'progress'; percent: number }
  | { type: 'segments'; segments: Segment[] }
  | { type: 'done'; language: string }
  | { type: 'error'; message: string };

export type DeviceStep = { step: 'reading' } | { step: 'download'; percent: number; forLanguage: boolean } | { step: 'progress'; percent: number; lines: Segment[] };

/** Reasons that the page can explain. */
export class DeviceError extends Error {
  constructor(public reason: 'cannotRead' | 'failed' | 'noSpeech') {
    super(reason);
  }
}

/** The hidden page that does the work (app/(device)/on-device). */
export const FRAME_PATH = '/on-device';
let frame: { element: HTMLIFrameElement; ready: Promise<void> } | undefined;

const isFromFrame = (event: MessageEvent) => event.origin === location.origin && event.source === frame?.element.contentWindow;

/**
 * Browsers only let a page use several processor cores if it is cut off from other sites, and
 * ads don't work on such a page. So the speech model runs in a hidden page of its own.
 */
function openFrame() {
  if (frame) return frame;
  const element = document.createElement('iframe');
  element.hidden = true;
  element.src = FRAME_PATH;
  const ready = new Promise<void>((resolve, reject) => {
    const onMessage = (event: MessageEvent<FromWorker>) => {
      if (!isFromFrame(event) || event.data.type !== 'ready') return;
      window.removeEventListener('message', onMessage);
      resolve();
    };
    window.addEventListener('message', onMessage);
    setTimeout(() => reject(new DeviceError('failed')), 30_000);
  });
  frame = { element, ready };
  document.body.append(element);
  return frame;
}

function closeFrame() {
  frame?.element.remove();
  frame = undefined;
}

async function readSound(file: Blob): Promise<Float32Array> {
  try {
    // An audio context with this rate also changes the sound to the rate that the model needs.
    const sound = await new OfflineAudioContext(1, 1, SAMPLE_RATE).decodeAudioData(await file.arrayBuffer());
    const mix = sound.getChannelData(0).slice();
    for (let c = 1; c < sound.numberOfChannels; c++) {
      const channel = sound.getChannelData(c);
      for (let i = 0; i < mix.length; i++) mix[i] += channel[i];
    }
    if (sound.numberOfChannels > 1) for (let i = 0; i < mix.length; i++) mix[i] /= sound.numberOfChannels;
    return mix;
  } catch {
    throw new DeviceError('cannotRead');
  }
}

export async function transcribeOnDevice(
  file: Blob,
  { quality, language, signal, onStep }: { quality: Quality; language?: string; signal: AbortSignal; onStep: (step: DeviceStep) => void },
): Promise<Transcript> {
  onStep({ step: 'reading' });
  const [samples] = await Promise.all([
    readSound(file),
    openFrame().ready.catch((err) => {
      closeFrame();
      throw err;
    }),
  ]);
  if (signal.aborted) throw new Error('Cancelled');

  const lines: Segment[] = [];
  return new Promise((resolve, reject) => {
    const finish = () => {
      window.removeEventListener('message', onMessage);
      signal.removeEventListener('abort', onAbort);
    };
    const stop = (err: Error) => {
      // The model cannot be interrupted, so its whole page is closed. The next one starts from the saved model.
      finish();
      closeFrame();
      reject(err);
    };
    const onAbort = () => stop(new Error('Cancelled'));
    const onMessage = (event: MessageEvent<FromWorker>) => {
      if (!isFromFrame(event)) return;
      const { data } = event;
      if (data.type === 'segments') lines.push(...data.segments);
      else if (data.type === 'download') onStep({ step: 'download', percent: data.percent, forLanguage: data.forLanguage });
      else if (data.type === 'progress') onStep({ step: 'progress', percent: data.percent, lines: [...lines] });
      else if (data.type === 'error') {
        console.error(data.message);
        stop(new DeviceError('failed'));
      } else if (data.type === 'done') {
        finish();
        // For a noise without words, the model writes only "you".
        if (lines.every((l) => /^[^\p{L}\p{N}]*(you)?[^\p{L}\p{N}]*$/iu.test(l.text))) return reject(new DeviceError('noSpeech'));
        resolve({ text: lines.map((l) => l.text).join(' '), segments: lines, source: 'device', language: data.language });
      }
    };
    signal.addEventListener('abort', onAbort);
    window.addEventListener('message', onMessage);
    const message: ToWorker = { quality, samples, language };
    frame!.element.contentWindow!.postMessage(message, location.origin, [samples.buffer]);
  });
}
