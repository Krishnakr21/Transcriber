/// <reference lib="webworker" />
// Writes speech as text on the visitor's own device. Nothing is sent anywhere;
// only the speech model (huggingface.co) and its engine (jsdelivr.net) are downloaded, once.
import { AutoProcessor, AutoTokenizer, env, Tensor, WhisperForConditionalGeneration, type PreTrainedTokenizer, type Processor } from '@huggingface/transformers';
import { endOfPiece, hasSound, loudnessOf, parseTimestamps, SAMPLE_RATE } from './chunks';
import type { FromWorker, ToWorker } from './index';
import { MODELS, needsBetter, type Quality } from './models';

// The engine without graphics card support: half the download, and faster on the processor.
const engine = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${env.backends.onnx.versions!.web}/dist/ort-wasm-simd-threaded`;
env.backends.onnx.wasm!.wasmPaths = { mjs: `${engine}.mjs`, wasm: `${engine}.wasm` };

const post = (message: FromWorker) => self.postMessage(message);

interface Loaded {
  quality: Quality;
  model: WhisperForConditionalGeneration;
  processor: Processor;
  tokenizer: PreTrainedTokenizer;
}
let loaded: Loaded | undefined;

async function load(quality: Quality, forLanguage = false): Promise<Loaded> {
  if (loaded?.quality === quality) return loaded;
  await loaded?.model.dispose();
  loaded = undefined;
  const { id } = MODELS[quality];
  const files = new Map<string, { loaded: number; total: number }>();
  const progress_callback = (info: { status: string; file?: string; loaded?: number; total?: number }) => {
    if (info.status !== 'progress' || !info.file || !info.total) return;
    files.set(info.file, { loaded: info.loaded ?? 0, total: info.total });
    const all = [...files.values()].filter((f) => f.total > 1e6);
    const total = all.reduce((sum, f) => sum + f.total, 0);
    if (all.length > 1) post({ type: 'download', forLanguage, percent: Math.round((100 * all.reduce((sum, f) => sum + f.loaded, 0)) / total) });
  };
  const [model, processor, tokenizer] = await Promise.all([
    WhisperForConditionalGeneration.from_pretrained(id, { device: 'wasm', dtype: 'q8', progress_callback }),
    AutoProcessor.from_pretrained(id),
    AutoTokenizer.from_pretrained(id),
  ]);
  loaded = { quality, model: model as WhisperForConditionalGeneration, processor, tokenizer };
  return loaded;
}

/** The library always assumes English, so we ask the model which language it hears. */
async function detectLanguage({ model }: Loaded, input_features: Tensor): Promise<string> {
  const config = model.generation_config as unknown as { decoder_start_token_id: number; lang_to_id: Record<string, number> };
  const decoder_input_ids = new Tensor('int64', BigInt64Array.from([BigInt(config.decoder_start_token_id)]), [1, 1]);
  const { logits } = (await model({ input_features, decoder_input_ids })) as { logits: Tensor };
  const scores = logits.data as Float32Array;
  let best = 'en';
  let score = -Infinity;
  for (const [token, id] of Object.entries(config.lang_to_id)) {
    if (scores[id] > score) [best, score] = [token.slice(2, -2), scores[id]];
  }
  return best;
}

self.onmessage = async ({ data }: MessageEvent<ToWorker>) => {
  try {
    const { samples } = data;
    let { language } = data;
    let whisper = await load(language && needsBetter(language) ? 'better' : data.quality);
    const loudness = loudnessOf(samples);
    for (let from = 0; from < loudness.length; ) {
      const to = endOfPiece(loudness, from);
      let next = to;
      if (hasSound(loudness, from, to)) {
        const { input_features } = await whisper.processor(samples.subarray((from * SAMPLE_RATE) / 10, (to * SAMPLE_RATE) / 10));
        if (!language) {
          language = await detectLanguage(whisper, input_features);
          if (needsBetter(language)) whisper = await load('better', true);
        }
        const output = (await whisper.model.generate({ inputs: input_features, language, task: 'transcribe', return_timestamps: true, max_new_tokens: 400 } as never)) as Tensor;
        const text = whisper.tokenizer.decode(output.tolist()[0], { skip_special_tokens: false, decode_with_timestamps: true } as never);
        const segments = parseTimestamps(text, from / 10, to / 10);
        if (segments.length) post({ type: 'segments', segments });

        // Sometimes the model stops before the end of the piece. Then the next piece starts where it stopped.
        const heard = Math.floor((segments.at(-1)?.end ?? 0) * 10);
        const missed = to - heard;
        if (heard - from > 50 && missed > (to === loudness.length ? 20 : 10) && hasSound(loudness, heard, to)) next = heard;
      }
      from = next;
      post({ type: 'progress', percent: Math.round((100 * from) / loudness.length) });
    }
    post({ type: 'done', language: language ?? '' });
  } catch (err) {
    post({ type: 'error', message: String(err) });
  }
};
