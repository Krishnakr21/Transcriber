import type { Segment } from '../api';

export const SAMPLE_RATE = 16000;
const WINDOW = SAMPLE_RATE / 10; // look at the loudness 10 times a second
const MAX = 28; // seconds. The model hears at most 30 at a time.
const MIN = 15;
const SILENCE = 0.003;

/** How loud the sound is in each tenth of a second. */
export function loudnessOf(samples: Float32Array): Float32Array {
  const loudness = new Float32Array(Math.ceil(samples.length / WINDOW));
  for (let w = 0; w < loudness.length; w++) {
    let sum = 0;
    const end = Math.min((w + 1) * WINDOW, samples.length);
    for (let i = w * WINDOW; i < end; i++) sum += samples[i] * samples[i];
    loudness[w] = Math.sqrt(sum / (end - w * WINDOW));
  }
  return loudness;
}

/** The model invents words when it hears nothing, so silent parts are skipped. */
export const hasSound = (loudness: Float32Array, from: number, to: number) => loudness.subarray(from, to).some((level) => level > SILENCE);

/** Where the piece that starts at `from` should end: at the quietest moment, so no word is cut in half. */
export function endOfPiece(loudness: Float32Array, from: number): number {
  if (loudness.length - from <= MAX * 10) return loudness.length;
  let to = from + MAX * 10;
  let quietest = Infinity;
  for (let w = from + MIN * 10; w < from + MAX * 10; w++) {
    // The average of three windows finds a real pause, not one quiet instant.
    const level = loudness[w - 1] + loudness[w] + loudness[w + 1];
    if (level <= quietest) [quietest, to] = [level, w + 1];
  }
  return to;
}

/** Reads "<|0.00|> Hello.<|2.40|><|2.40|> Bye.<|3.00|>" and moves the times to their place in the recording. */
export function parseTimestamps(raw: string, offset: number, end: number): Segment[] {
  const segments: Segment[] = [];
  let start: number | null = null;
  let text = '';
  const push = (stop: number) => {
    const line = text.replace(/<\|[^|]*\|>/g, '').replace(/\s+/g, ' ').trim();
    if (line && line !== segments.at(-1)?.text) segments.push({ start: start ?? offset, end: Math.min(Math.max(stop, start ?? offset), end), text: line });
    text = '';
  };
  for (const part of raw.split(/(<\|\d+\.\d+\|>)/)) {
    const time = part.match(/^<\|(\d+\.\d+)\|>$/);
    if (!time) {
      text += part;
      continue;
    }
    const at = offset + Number(time[1]);
    push(at);
    start = Math.min(at, end);
  }
  push(end);
  return segments;
}
