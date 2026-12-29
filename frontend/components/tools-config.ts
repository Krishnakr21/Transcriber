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
  instructions: string[];
  faqs: ToolFAQ[];
}

export const CATEGORIES = [
  'YouTube',
  'Instagram',
  'Messaging',
  'Convert & Transcribe',
  'Transcribe Meetings',
  'Education',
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
        answer: 'Your audio file is deleted from our server as soon as the transcript is made. A speech-to-text service processes it for us. See our Privacy page for details.',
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
    instructions: [
      'Save the Telegram voice message to your device files.',
      'Upload the file here.',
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
    description: 'Upload any speech or voice note and translate it into another language.',
    seoTitle: 'Voice Message Translator | Transcribe & Translate Audio',
    metaDescription: 'Transcribe audio and translate voice messages to English, Hindi, Spanish, French, German and more.',
    icon: '🌍',
    category: 'Messaging',
    inputType: 'upload',
    defaultOptions: { diarize: false, summarize: false, translate_to: 'English' },
    instructions: [
      'Upload any voice recording in any language.',
      'Select your target translation language.',
      'Get the original transcript and the translation.',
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
    metaDescription: 'Turn any public Instagram Reel into text. Paste the link, get the transcript with times, and download it as text or subtitles.',
    icon: '📱',
    category: 'Instagram',
    inputType: 'url',
    defaultOptions: { diarize: false, summarize: true },
    acceptedSources: ['instagram.com'],
    instructions: [
      'Open Instagram and copy the link to any public Reel.',
      'Paste the link in the box above and press Get Transcript.',
      'Copy the text, or download it as TXT, Word, PDF or subtitles.',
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
    instructions: [
      'Copy the link of the Instagram video post.',
      'Paste the link into the URL input field.',
      'Get full transcript with timestamps in seconds.',
    ],
    faqs: [
      {
        question: 'Can I download the transcript as a PDF or Word file?',
        answer: 'Yes. You can download it as PDF, Word, TXT, Markdown, or as SRT and VTT subtitles.',
      },
    ],
  },

  // --- YouTube ---
  {
    slug: 'youtube-transcript',
    name: 'YouTube Transcript Generator',
    description: 'Paste a YouTube link and get the full transcript with times. Free, with no sign-up.',
    seoTitle: 'Free YouTube Transcript Generator | Transcribe YouTube Videos',
    metaDescription: 'Get the transcript of any public YouTube video for free. Copy it, search it, or download it as TXT, Word, PDF, SRT or VTT. No sign-up.',
    icon: '▶️',
    category: 'YouTube',
    inputType: 'url',
    defaultOptions: { diarize: false, summarize: false },
    acceptedSources: ['youtube.com', 'youtu.be'],
    instructions: [
      'Copy the YouTube video link from your browser or app.',
      'Paste it above and press Get Transcript.',
      'Click a time to play that part, search the text, or download it.',
    ],
    faqs: [
      {
        question: 'Does this work on long YouTube videos?',
        answer: 'Yes. If the video has captions, any length works, from Shorts to lectures of several hours. If it has no captions, our AI can listen to videos of up to 60 minutes.',
      },
      {
        question: 'Can I download subtitles?',
        answer: 'Yes. You can download the transcript as an SRT or VTT subtitle file, or as TXT, Word, PDF or Markdown.',
      },
      {
        question: 'Which languages work?',
        answer: 'You get the transcript in the language spoken in the video, including Hindi, English, Spanish and many more.',
      },
      {
        question: 'Is it free?',
        answer: 'Yes, with a fair daily limit. You do not need an account.',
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
    instructions: [
      'Record your voice memo on iPhone or Android.',
      'Upload the .m4a or .mp3 file directly.',
      'Get speaker-labeled transcripts and action items.',
    ],
    faqs: [
      {
        question: 'How does speaker detection work?',
        answer: 'The AI compares the voices and marks them as Speaker A, Speaker B and so on. It does not know their names.',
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
    metaDescription: 'Automatic speaker identification for interviews and podcasts. Separates Speaker A and Speaker B, with times.',
    icon: '🏷️',
    category: 'Transcribe Meetings',
    inputType: 'upload',
    defaultOptions: { diarize: true, summarize: true },
    instructions: [
      'Upload any multi-person audio file.',
      'Speaker labels are already turned on.',
      'View speaker turn-taking and timestamped segments.',
    ],
    faqs: [
      {
        question: 'How many speakers can it detect?',
        answer: 'It works best with a small group of people who do not talk at the same time.',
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
    instructions: [
      'Tap the microphone to record in your browser.',
      'Tap stop at the end, then press Get Transcript.',
      'Make flashcards, a quiz or a summary from it.',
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
    instructions: [
      'Choose your .mp3 file.',
      'Press Get Transcript.',
      'Copy the text or download it.',
    ],
    faqs: [
      {
        question: 'What is the maximum MP3 file size?',
        answer: 'Up to 25 MB and 60 minutes per file.',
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
    instructions: [
      'Upload your video file (MP4, MOV, AVI, WEBM).',
      'The engine automatically extracts the audio track and transcribes speech.',
      'Search keywords, jump to timestamps, or export PDF notes.',
    ],
    faqs: [
      {
        question: 'Does video resolution affect speed?',
        answer: 'No. We only use the sound of the video.',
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
    instructions: [
      'Select any speech recording from your device.',
      'Press Get Transcript.',
      'Refine grammar, change tone, or translate text.',
    ],
    faqs: [
      {
        question: 'Does it support accented English and regional accents?',
        answer: 'Yes. Clear speech with little background noise gives the best result.',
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
    instructions: [
      'Upload your audio file in any supported format.',
      'Wait while the AI listens to it.',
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

// Used by the box on the home page. It accepts every kind of link.
export const HOME_TOOL: ToolConfig = {
  slug: 'home',
  name: 'Transcript',
  description: '',
  seoTitle: '',
  metaDescription: '',
  icon: '',
  category: '',
  inputType: 'url',
  defaultOptions: {},
  instructions: [],
  faqs: [],
};

// Old addresses, sent on to the page that replaced them
export const COMPAT_MAPPINGS: Record<string, string> = {
  'instagram-reel': 'instagram-reel-to-text',
  'instagram-audio-download': 'instagram-reel-to-text',
  'whatsapp-voice': 'whatsapp-voice-to-text',
  'transcribe-youtube-video': 'youtube-transcript',
};
