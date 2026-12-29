export const MODELS = {
  normal: { id: 'onnx-community/whisper-base', size: 80 },
  better: { id: 'onnx-community/whisper-small', size: 250 },
} as const;
export type Quality = keyof typeof MODELS;

/** The normal model is only good in these. In Hindi, for example, it writes nonsense in Urdu letters. */
const NORMAL_IS_ENOUGH = ['en', 'es', 'pt', 'fr', 'de', 'it'];
export const needsBetter = (language: string) => !NORMAL_IS_ENOUGH.includes(language);
