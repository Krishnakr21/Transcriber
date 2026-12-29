import type { ToolSlug } from './i18n/en';

export type Category = 'voice' | 'social' | 'messaging' | 'convert' | 'meetings' | 'education';
export type Mode = 'link' | 'file' | 'record' | 'meeting';
export type Platform = 'youtube' | 'instagram' | 'tiktok' | 'twitter' | 'facebook';

/** Everything about a tool except its words, which are in lib/i18n. */
export interface Tool {
  slug: ToolSlug | 'home';
  icon: string;
  category: Category;
  kind: 'text' | 'audio' | 'dictation';
  mode: Mode;
  platform?: Platform;
  speakers?: boolean;
  summary?: boolean;
  translate?: boolean;
  dictation?: string; // spoken language that is chosen at the start
  highlight?: string[]; // AI buttons that matter most here
}

export const CATEGORIES: Category[] = ['voice', 'social', 'messaging', 'convert', 'meetings', 'education'];

const text = (slug: ToolSlug, icon: string, category: Category, mode: Mode, more: Partial<Tool> = {}): Tool => ({ slug, icon, category, kind: 'text', mode, ...more });
const audio = (slug: ToolSlug, icon: string, platform: Platform): Tool => ({ slug, icon, category: 'social', kind: 'audio', mode: 'link', platform });

export const TOOLS: Tool[] = [
  { slug: 'voice-typing', icon: '⌨️', category: 'voice', kind: 'dictation', mode: 'record' },
  { slug: 'hindi-voice-typing', icon: '🇮🇳', category: 'voice', kind: 'dictation', mode: 'record', dictation: 'hi-IN' },
  text('youtube-transcript', '▶️', 'social', 'link', { platform: 'youtube', highlight: ['summary', 'chapters'] }),
  text('instagram-reel-to-text', '📱', 'social', 'link', { platform: 'instagram', highlight: ['captions'] }),
  text('instagram-video-transcript', '📹', 'social', 'link', { platform: 'instagram' }),
  audio('instagram-audio-download', '🎧', 'instagram'),
  text('tiktok-transcript', '🎵', 'social', 'link', { platform: 'tiktok', highlight: ['captions'] }),
  audio('tiktok-audio-download', '🎶', 'tiktok'),
  text('twitter-video-transcript', '🐦', 'social', 'link', { platform: 'twitter' }),
  audio('twitter-audio-download', '🔉', 'twitter'),
  text('facebook-video-transcript', '👍', 'social', 'link', { platform: 'facebook' }),
  text('whatsapp-voice-to-text', '💬', 'messaging', 'file'),
  text('telegram-voice-to-text', '✈️', 'messaging', 'file'),
  text('translate-voice-message', '🌍', 'messaging', 'file', { translate: true }),
  text('speech-to-text', '🗣️', 'convert', 'file'),
  text('transcribe-audio-to-text', '🔊', 'convert', 'file'),
  text('convert-mp3-to-text', '🗂️', 'convert', 'file'),
  text('convert-m4a-to-text', '🍏', 'convert', 'file'),
  text('convert-audio-to-word', '📝', 'convert', 'file'),
  text('convert-video-to-text', '🎬', 'convert', 'file'),
  text('podcast-transcript', '🎤', 'convert', 'file', { speakers: true, highlight: ['chapters', 'titles'] }),
  text('meeting-recorder', '🔴', 'meetings', 'meeting', { speakers: true, highlight: ['minutes', 'action_items'] }),
  text('teams-meeting-transcript', '👥', 'meetings', 'file', { speakers: true, highlight: ['minutes', 'action_items'] }),
  text('voice-memo-transcribe', '🎙️', 'meetings', 'file', { highlight: ['action_items'] }),
  text('speaker-labels', '🏷️', 'meetings', 'file', { speakers: true }),
  text('record-lecture', '🎓', 'education', 'record', { highlight: ['study_notes', 'quiz', 'flashcards'] }),
];

/** The box on the home page. It accepts every kind of link. */
export const HOME_TOOL: Tool = { slug: 'home', icon: '', category: 'convert', kind: 'text', mode: 'link' };

export const findTool = (slug: string) => TOOLS.find((t) => t.slug === slug);

/**
 * Google's ad rules do not allow ads next to tools that download from sites which
 * forbid it. These pages bring visitors, and the other pages earn from them.
 */
export const hasAds = (tool: Tool) => tool.kind !== 'audio';
