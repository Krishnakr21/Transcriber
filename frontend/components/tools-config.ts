export interface ToolFAQ {
  question: string;
  answer: string;
}

export interface ToolConfig {
  slug: string;
  name: string;
  description: string;
  seoTitle: string;
  metaDescription: string;
  icon: string;
  category: string;
  inputType: 'url' | 'upload' | 'record';
  defaultOptions: {
    diarize?: boolean;
    summarize?: boolean;
    translate_to?: string;
  };
  acceptedSources?: string[];
  acceptedFormats?: string[];
  themeColor: string; // Gradient Tailwind class
  accentColor: string; // Text/Border/Bg Tailwind color
  instructions: string[];
  faqs: ToolFAQ[];
}

export const CATEGORIES = [
  'Convert & Transcribe',
  'Transcribe Meetings',
  'Education',
  'YouTube',
  'Instagram',
  'Messaging',
] as const;

export const TOOLS: ToolConfig[] = [
  // --- Messaging ---
  {
    slug: 'whatsapp-voice-to-text',
    name: 'WhatsApp Voice to Text',
    description: 'Convert WhatsApp voice messages into clean, accurate text instantly.',
    seoTitle: 'Free WhatsApp Voice to Text Converter | AI Transcriber',
    metaDescription: 'Upload any WhatsApp voice note (ogg, m4a, mp3) and convert it to clean text with AI summarization and speaker labels.',
    icon: '💬',
    category: 'Messaging',
    inputType: 'upload',
    defaultOptions: { diarize: false, summarize: false },
    acceptedFormats: ['audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/ogg', 'audio/x-m4a', 'audio/aac'],
    themeColor: 'from-emerald-500 to-teal-500',
    accentColor: 'emerald',
    instructions: [
      'Export the voice note from WhatsApp (tap & hold, select Share/Save).',
      'Upload the audio file here using the drag & drop zone.',
      'Get your instant transcript, summary, and action items in seconds.',
    ],
    faqs: [
      {
        question: 'How do I export a WhatsApp voice message?',
        answer: 'Long-press the voice message in WhatsApp, tap Share or Export, and save the .opus, .ogg, or .m4a file to your device.',
      },
      {
        question: 'Is my WhatsApp voice message private?',
        answer: 'Yes! Your audio is processed securely in memory and deleted immediately after transcription is completed.',
      },
    ],
  },
  {
    slug: 'telegram-voice-to-text',
    name: 'Telegram Voice to Text',
    description: 'Upload Telegram voice notes and receive accurate transcripts.',
    seoTitle: 'Telegram Voice Message Transcriber | Instant AI Converter',
    metaDescription: 'Convert Telegram voice recordings to text. Fast, accurate, and privacy-first transcription with AI summaries.',
    icon: '✈️',
    category: 'Messaging',
    inputType: 'upload',
    defaultOptions: { diarize: false, summarize: false },
    acceptedFormats: ['audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/ogg', 'audio/x-m4a'],
    themeColor: 'from-cyan-500 to-blue-500',
    accentColor: 'cyan',
    instructions: [
      'Save the Telegram voice message to your device files.',
      'Upload the file into SpeakApp AI.',
      'Read and copy your finished transcript.',
    ],
    faqs: [
      {
        question: 'What audio formats does Telegram use?',
        answer: 'Telegram voice messages are usually saved as .oga or .ogg files, both of which are fully supported.',
      },
    ],
  },
  {
    slug: 'translate-voice-message',
    name: 'Translate Voice Message',
    description: 'Upload any speech or voice note and translate it into 50+ languages.',
    seoTitle: 'Voice Message Translator | Transcribe & Translate Audio',
    metaDescription: 'Transcribe audio and translate voice messages to English, Spanish, French, German, Hindi, and 50+ languages.',
    icon: '🌍',
    category: 'Messaging',
    inputType: 'upload',
    defaultOptions: { diarize: false, summarize: false, translate_to: 'es' },
    acceptedFormats: ['audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/ogg', 'audio/x-m4a'],
    themeColor: 'from-teal-500 to-emerald-600',
    accentColor: 'teal',
    instructions: [
      'Upload any voice recording in any language.',
      'Select your target translation language.',
      'Get original transcript and translated text side-by-side.',
    ],
    faqs: [
      {
        question: 'Can it auto-detect the original spoken language?',
        answer: 'Yes! The AI automatically detects the original language before performing translation.',
      },
    ],
  },

  // --- Instagram ---
  {
    slug: 'instagram-reel-to-text',
    name: 'Instagram Reel to Text',
    description: 'Paste any Instagram Reel URL and receive a clean transcript.',
    seoTitle: 'Instagram Reel to Text Converter | Transcribe Reels Online',
    metaDescription: 'Extract captions and transcribe any public Instagram Reel URL to text. Includes AI summary and action items.',
    icon: '📱',
    category: 'Instagram',
    inputType: 'url',
    defaultOptions: { diarize: false, summarize: true },
    acceptedSources: ['instagram.com'],
    themeColor: 'from-emerald-400 via-teal-500 to-cyan-500',
    accentColor: 'emerald',
    instructions: [
      'Open Instagram and copy the link to any public Reel.',
      'Paste the URL in the box above and click Transcribe.',
      'View transcript, generate blog posts, or export to PDF.',
    ],
    faqs: [
      {
        question: 'Does this work with private Instagram Reels?',
        answer: 'Only public Reels and posts can be fetched for transcription.',
      },
    ],
  },
  {
    slug: 'instagram-video-transcript',
    name: 'Instagram Video Transcript',
    description: 'Paste any Instagram video link and get an accurate transcript.',
    seoTitle: 'Instagram Video Transcriber | Get Video Text Online',
    metaDescription: 'Convert Instagram videos into text. Paste video URL to generate complete timestamps, summaries, and social posts.',
    icon: '📹',
    category: 'Instagram',
    inputType: 'url',
    defaultOptions: { diarize: false, summarize: true },
    acceptedSources: ['instagram.com'],
    themeColor: 'from-teal-400 to-cyan-600',
    accentColor: 'teal',
    instructions: [
      'Copy the link of the Instagram video post.',
      'Paste the link into the URL input field.',
      'Get full transcript with timestamps in seconds.',
    ],
    faqs: [
      {
        question: 'Can I download the transcript as a PDF or Word file?',
        answer: 'Yes, you can export your transcript as PDF, DOCX, TXT, or Markdown.',
      },
    ],
  },
  {
    slug: 'instagram-audio-download',
    name: 'Instagram Audio Extractor',
    description: 'Extract and download high-quality audio from any public Instagram video.',
    seoTitle: 'Instagram Audio Extractor & Transcriber | MP3 Converter',
    metaDescription: 'Extract MP3 audio track from any public Instagram video or Reel and get an instant text transcript.',
    icon: '🎵',
    category: 'Instagram',
    inputType: 'url',
    defaultOptions: { diarize: false, summarize: false },
    acceptedSources: ['instagram.com'],
    themeColor: 'from-cyan-500 to-emerald-500',
    accentColor: 'cyan',
    instructions: [
      'Paste any public Instagram Reel or Video URL.',
      'Click Extract & Transcribe.',
      'Download extracted audio or copy the text transcript.',
    ],
    faqs: [
      {
        question: 'What audio format is extracted?',
        answer: 'Audio is extracted in high-fidelity MP3 format for maximum compatibility.',
      },
    ],
  },

  // --- YouTube ---
  {
    slug: 'youtube-transcript',
    name: 'YouTube Video Transcript',
    description: 'Convert YouTube video speech into clean, timestamped text transcripts.',
    seoTitle: 'Free YouTube Transcript Generator | Transcribe YouTube Videos',
    metaDescription: 'Paste any YouTube URL to generate text transcripts with timestamps, AI summaries, bullet points, and social posts.',
    icon: '▶️',
    category: 'YouTube',
    inputType: 'url',
    defaultOptions: { diarize: false, summarize: true },
    acceptedSources: ['youtube.com', 'youtu.be'],
    themeColor: 'from-emerald-500 to-green-600',
    accentColor: 'emerald',
    instructions: [
      'Copy the YouTube video link from your browser or app.',
      'Paste the URL above and hit Start.',
      'Browse timestamps, search keywords, and export notes.',
    ],
    faqs: [
      {
        question: 'Does this work on long YouTube videos?',
        answer: 'Yes! It handles videos of all lengths, from short Shorts to multi-hour lectures.',
      },
    ],
  },

  // --- Transcribe Meetings ---
  {
    slug: 'voice-memo-transcribe',
    name: 'Voice Memo Transcribe',
    description: 'Turn voice memos into clean text with automatic speaker identification.',
    seoTitle: 'Voice Memo to Text Transcriber | Speaker Labels & Summary',
    metaDescription: 'Upload Apple or Android Voice Memos (m4a, mp3) to get accurate text, speaker diarization, and meeting summaries.',
    icon: '🎙️',
    category: 'Transcribe Meetings',
    inputType: 'upload',
    defaultOptions: { diarize: true, summarize: true },
    acceptedFormats: ['audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/ogg', 'audio/x-m4a'],
    themeColor: 'from-teal-500 to-cyan-500',
    accentColor: 'teal',
    instructions: [
      'Record your voice memo on iPhone or Android.',
      'Upload the .m4a or .mp3 file directly.',
      'Get speaker-labeled transcripts and action items.',
    ],
    faqs: [
      {
        question: 'How does speaker detection work?',
        answer: 'Our AI analyzes voice characteristics to identify Speaker 1, Speaker 2, etc., throughout the recording.',
      },
    ],
  },
  {
    slug: 'teams-meeting-transcript',
    name: 'Teams Meeting Transcript',
    description: 'Transcribe Microsoft Teams, Zoom, or Google Meet recordings with action items.',
    seoTitle: 'Teams & Zoom Meeting Transcriber | Action Items & Summaries',
    metaDescription: 'Upload meeting audio or video recordings. Get accurate transcripts, speaker labels, action items, and executive summaries.',
    icon: '👥',
    category: 'Transcribe Meetings',
    inputType: 'upload',
    defaultOptions: { diarize: true, summarize: true },
    acceptedFormats: ['audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/ogg', 'audio/x-m4a', 'video/mp4', 'video/webm'],
    themeColor: 'from-emerald-600 to-teal-700',
    accentColor: 'emerald',
    instructions: [
      'Download your Zoom, Teams, or Google Meet recording file.',
      'Upload the audio or video file into the tool.',
      'Review action items, meeting summary, and speaker timeline.',
    ],
    faqs: [
      {
        question: 'Can I upload video files like MP4 or WebM?',
        answer: 'Yes! Video files are accepted, and the audio track is extracted automatically.',
      },
    ],
  },
  {
    slug: 'speaker-labels',
    name: 'Speaker Labels Transcriber',
    description: 'Identify every speaker automatically in multi-person interviews and meetings.',
    seoTitle: 'Multi-Speaker Diarization & Transcription Tool',
    metaDescription: 'Automatic speaker identification for interviews and podcasts. Separates Speaker 1, Speaker 2 with exact timestamps.',
    icon: '🏷️',
    category: 'Transcribe Meetings',
    inputType: 'upload',
    defaultOptions: { diarize: true, summarize: true },
    acceptedFormats: ['audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/ogg', 'audio/x-m4a'],
    themeColor: 'from-cyan-600 to-teal-500',
    accentColor: 'cyan',
    instructions: [
      'Upload any multi-person audio file.',
      'Speaker Diarization is enabled by default.',
      'View speaker turn-taking and timestamped segments.',
    ],
    faqs: [
      {
        question: 'How many speakers can it detect?',
        answer: 'The diarization engine can accurately differentiate between up to 10 distinct speakers in one recording.',
      },
    ],
  },

  // --- Education ---
  {
    slug: 'record-lecture',
    name: 'Record & Transcribe Lecture',
    description: 'Record live lectures or upload class audio to generate notes, summaries, and flashcards.',
    seoTitle: 'Lecture Transcriber & Note Generator | Free AI Study Tool',
    metaDescription: 'Record live classroom lectures or upload recordings to generate study notes, summaries, quizzes, and flashcards.',
    icon: '🎓',
    category: 'Education',
    inputType: 'record',
    defaultOptions: { diarize: false, summarize: true },
    themeColor: 'from-emerald-500 to-cyan-500',
    accentColor: 'emerald',
    instructions: [
      'Click Start Recording to capture lecture speech live from your browser.',
      'Click Stop and Transcribe when the lecture finishes.',
      'Generate revision flashcards, key points, and export PDF study notes.',
    ],
    faqs: [
      {
        question: 'Can I also upload existing lecture recordings?',
        answer: 'Yes! You can switch to file upload mode to process pre-recorded MP3 or M4A lecture files.',
      },
    ],
  },

  // --- Convert & Transcribe ---
  {
    slug: 'convert-mp3-to-text',
    name: 'Convert MP3 to Text',
    description: 'Convert MP3 files into accurate, readable text transcripts instantly.',
    seoTitle: 'Free MP3 to Text Converter | Fast Online AI Transcriber',
    metaDescription: 'Upload MP3 files and receive fast, accurate speech-to-text transcripts with AI summaries and multi-format exports.',
    icon: '🗂️',
    category: 'Convert & Transcribe',
    inputType: 'upload',
    defaultOptions: { diarize: false, summarize: false },
    acceptedFormats: ['audio/mpeg'],
    themeColor: 'from-teal-500 to-emerald-500',
    accentColor: 'teal',
    instructions: [
      'Select or drag and drop your .mp3 audio file.',
      'Click Upload & Transcribe.',
      'Copy output or export to Word/PDF.',
    ],
    faqs: [
      {
        question: 'What is the maximum MP3 file size?',
        answer: 'The free tier supports up to 25MB per file.',
      },
    ],
  },
  {
    slug: 'convert-video-to-text',
    name: 'Convert Video to Text',
    description: 'Upload MP4, MOV, AVI, or WEBM video files and transcribe speech to text.',
    seoTitle: 'Video to Text Converter | Transcribe MP4, MOV, WEBM Online',
    metaDescription: 'Extract speech from video files and convert to clean text. Supports MP4, MOV, AVI, MKV, and WEBM video formats.',
    icon: '🎬',
    category: 'Convert & Transcribe',
    inputType: 'upload',
    defaultOptions: { diarize: true, summarize: true },
    acceptedFormats: ['audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/ogg', 'audio/x-m4a', 'video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm', 'video/x-matroska'],
    themeColor: 'from-cyan-500 to-teal-600',
    accentColor: 'cyan',
    instructions: [
      'Upload your video file (MP4, MOV, AVI, WEBM).',
      'The engine automatically extracts the audio track and transcribes speech.',
      'Search keywords, jump to timestamps, or export PDF notes.',
    ],
    faqs: [
      {
        question: 'Does video resolution affect speed?',
        answer: 'No, because only the audio track is processed, keeping transcription ultra-fast.',
      },
    ],
  },
  {
    slug: 'speech-to-text',
    name: 'Speech to Text Online',
    description: 'Convert spoken voice into written text with high precision.',
    seoTitle: 'Speech to Text Converter Online | Free Voice Transcriber',
    metaDescription: 'High-accuracy AI speech to text converter. Upload any voice recording and get instant transcript, translation, and summary.',
    icon: '🗣️',
    category: 'Convert & Transcribe',
    inputType: 'upload',
    defaultOptions: { diarize: false, summarize: false },
    acceptedFormats: ['audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/ogg', 'audio/x-m4a'],
    themeColor: 'from-emerald-400 to-cyan-500',
    accentColor: 'emerald',
    instructions: [
      'Select any speech recording from your device.',
      'Click Upload & Transcribe.',
      'Refine grammar, change tone, or translate text.',
    ],
    faqs: [
      {
        question: 'Does it support accented English and regional accents?',
        answer: 'Yes! Our advanced AI models are trained on diverse global accents for maximum accuracy.',
      },
    ],
  },
  {
    slug: 'transcribe-audio-to-text',
    name: 'Transcribe Audio to Text',
    description: 'Transcribe any audio file format to text effortlessly.',
    seoTitle: 'Universal Audio to Text Converter | Transcribe Any Audio',
    metaDescription: 'Transcribe MP3, WAV, M4A, AAC, OGG audio files to text. Fast, reliable, and secure online AI transcriber.',
    icon: '🔊',
    category: 'Convert & Transcribe',
    inputType: 'upload',
    defaultOptions: { diarize: false, summarize: false },
    acceptedFormats: ['audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/ogg', 'audio/x-m4a', 'audio/aac'],
    themeColor: 'from-teal-400 to-emerald-600',
    accentColor: 'teal',
    instructions: [
      'Upload your audio file in any supported format.',
      'Wait for real-time AI processing.',
      'Export finished text as PDF, Word, or Markdown.',
    ],
    faqs: [
      {
        question: 'Can I copy the transcript directly?',
        answer: 'Yes, click the Copy button to copy the entire transcript to your clipboard with one click.',
      },
    ],
  },
];

// Backwards compatibility mappings for older routes
export const COMPAT_MAPPINGS: Record<string, string> = {
  'instagram-reel': 'instagram-reel-to-text',
  'whatsapp-voice': 'whatsapp-voice-to-text',
  'record-lecture': 'record-lecture',
  'transcribe-youtube-video': 'youtube-transcript',
};
