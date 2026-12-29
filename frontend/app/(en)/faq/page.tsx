import type { Metadata } from 'next';
import TextPage from '../../../components/TextPage';

export const metadata: Metadata = {
  title: 'Common Questions',
  description: 'Limits, languages, file types, privacy and what to do when something does not work.',
  alternates: { canonical: '/faq' },
};

export default function FaqPage() {
  return (
    <TextPage
      title="Common questions"
      sections={[
        ['Is it really free?', 'Yes. You do not need an account or a card. Each visitor has a daily limit for the work our server does. Voice typing and Unlimited have no limit.'],
        ['What is the difference between Fast and Unlimited?', 'Fast sends the file to our server, which writes the first minutes of it in a few seconds. Unlimited uses a small AI model inside your browser. It is slower, but it has no length limit, and the file stays on your device.'],
        ['Why does Unlimited download something first?', 'Your browser needs the speech model once: about 80 MB for Normal and about 250 MB for Better. Languages such as Hindi and Arabic always use Better, because Normal makes too many mistakes there. Use Wi-Fi for this. After that it is kept in your browser and starts faster.'],
        ['Is my computer fast enough for Unlimited?', 'Any laptop of the last few years is fine, and Chrome and Edge are the fastest browsers for it. A new phone works too, but slowly with long files. If it stops, close other tabs, choose Normal, or use Fast.'],
        ['Which languages work?', 'For uploads and links, choose from the list or let the tool find the language. Voice typing has more than 60 languages and dialects. Results are best in languages that many people speak.'],
        ['Which files can I use?', 'Almost every audio and video type: MP3, M4A, WAV, OGG, OPUS, AAC, FLAC, MP4, MOV, WEBM and more. Files for Fast can have up to 25 MB.'],
        ['Why does my link not work?', 'The video must be public. Private accounts, closed groups, videos with an age limit and live videos cannot be opened. If the link is right, wait a few minutes and try again, because video sites sometimes limit us.'],
        ['Why are there mistakes in the text?', 'Noise, music, distance from the microphone and people speaking at once are the usual reasons. Choose the spoken language yourself if the tool found the wrong one.'],
        ['Where are my old transcripts?', 'Under My transcripts, in the same browser on the same device. We do not have accounts, so they do not move to your other devices. If you clear your browser data, they are gone.'],
        ['Can other people see my transcripts?', 'Only if you send them the link of a transcript. Search engines are told not to list these pages.'],
        ['Can I save the audio of a YouTube video?', 'No. YouTube does not allow it. You can get the text of the video.'],
      ]}
    />
  );
}
