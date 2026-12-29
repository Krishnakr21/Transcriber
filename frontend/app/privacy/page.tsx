import type { Metadata } from 'next';
import TextPage from '../../components/TextPage';

export const metadata: Metadata = { title: 'Privacy', alternates: { canonical: '/privacy' } };

export default function PrivacyPage() {
  return (
    <TextPage
      title="Privacy"
      sections={[
        ['Your files', 'We delete the audio or video you upload from our server as soon as the transcript is made, or if making it fails.'],
        ['Your transcripts', 'We store the finished transcript and the link you pasted on our server. A transcript can only be opened with its long random ID, which only your browser gets.'],
        ['Services we use', 'When a video has no captions, or you upload or record sound, we send the sound to a speech-to-text company (AssemblyAI, Deepgram or OpenAI). When you use an AI button, we send the text to OpenAI or Anthropic.'],
        ['Your IP address', 'We count how many transcripts each IP address makes per day, to keep the service free and fair. These counts are deleted after about a day.'],
        ['Saved in your browser', 'Your last 20 transcripts are saved in your own browser, so you can open them under History. You can clear them there at any time.'],
        ['YouTube player', 'When you open a YouTube transcript, the page shows the video in a player from YouTube, which has its own privacy policy.'],
      ]}
    />
  );
}
