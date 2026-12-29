// AI can translate into these. The server gets the English name.
export const TRANSLATE_TO: Record<string, string> = {
  en: 'English', hi: 'Hindi', es: 'Spanish', fr: 'French', de: 'German', pt: 'Portuguese', ar: 'Arabic', id: 'Indonesian', bn: 'Bengali',
  zh: 'Chinese', nl: 'Dutch', fil: 'Filipino', gu: 'Gujarati', el: 'Greek', he: 'Hebrew', it: 'Italian', ja: 'Japanese', kn: 'Kannada',
  ko: 'Korean', ms: 'Malay', ml: 'Malayalam', mr: 'Marathi', ne: 'Nepali', fa: 'Persian', pl: 'Polish', pa: 'Punjabi', ro: 'Romanian',
  ru: 'Russian', sw: 'Swahili', sv: 'Swedish', ta: 'Tamil', te: 'Telugu', th: 'Thai', tr: 'Turkish', uk: 'Ukrainian', ur: 'Urdu', vi: 'Vietnamese',
};

// Languages a recording can be set to when AI guesses wrong.
export const SPOKEN = [
  'en', 'hi', 'es', 'fr', 'de', 'pt', 'ar', 'id', 'bn', 'zh', 'cs', 'da', 'nl', 'fi', 'el', 'gu', 'he', 'hu', 'it', 'ja', 'kn', 'ko', 'ms',
  'ml', 'mr', 'ne', 'no', 'fa', 'pl', 'pa', 'ro', 'ru', 'sw', 'sv', 'ta', 'te', 'th', 'tr', 'uk', 'ur', 'vi',
];

// Languages that browsers can type while you speak.
export const DICTATION = [
  'en-US', 'en-GB', 'en-IN', 'en-AU', 'hi-IN', 'bn-IN', 'bn-BD', 'ta-IN', 'te-IN', 'mr-IN', 'gu-IN', 'kn-IN', 'ml-IN', 'pa-Guru-IN', 'ur-IN',
  'ur-PK', 'ne-NP', 'si-LK', 'es-ES', 'es-MX', 'es-AR', 'es-CO', 'es-US', 'pt-BR', 'pt-PT', 'fr-FR', 'fr-CA', 'de-DE', 'de-AT', 'de-CH',
  'id-ID', 'jv-ID', 'su-ID', 'ms-MY', 'fil-PH', 'ar-EG', 'ar-SA', 'ar-AE', 'ar-MA', 'fa-IR', 'he-IL', 'tr-TR', 'it-IT', 'nl-NL', 'ja-JP',
  'ko-KR', 'zh-CN', 'zh-TW', 'yue-Hant-HK', 'vi-VN', 'th-TH', 'ru-RU', 'uk-UA', 'pl-PL', 'cs-CZ', 'sk-SK', 'hu-HU', 'ro-RO', 'bg-BG',
  'el-GR', 'sr-RS', 'hr-HR', 'sl-SI', 'sv-SE', 'da-DK', 'nb-NO', 'fi-FI', 'is-IS', 'lt-LT', 'lv-LV', 'ca-ES', 'eu-ES', 'gl-ES', 'sw-KE',
  'am-ET', 'zu-ZA', 'af-ZA', 'ka-GE', 'hy-AM', 'az-AZ', 'kk-KZ',
];

const DICTATION_FOR: Record<string, string> = { en: 'en-US', hi: 'hi-IN', es: 'es-MX', pt: 'pt-BR', fr: 'fr-FR', de: 'de-DE', id: 'id-ID', ar: 'ar-EG' };
export const defaultDictation = (locale: string) => DICTATION_FOR[locale] ?? 'en-US';

/** The name of a language, written in the language of the page. */
export function languageName(code: string | undefined, locale: string): string {
  if (!code) return '';
  try {
    return new Intl.DisplayNames([locale], { type: 'language' }).of(code) || code;
  } catch {
    return code;
  }
}

export const isRightToLeft = (text: string) => /^[^\p{L}]*[\u0590-\u08FF]/u.test(text);
