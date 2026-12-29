import type { Metadata } from 'next';
import TextPage from '../../../components/TextPage';
import { SITE_NAME } from '../../../lib/site';

export const metadata: Metadata = {
  title: 'About',
  description: `What ${SITE_NAME} does, how it works and how it stays free.`,
  alternates: { canonical: '/about' },
};

export default function AboutPage() {
  return (
    <TextPage
      title={`About ${SITE_NAME}`}
      sections={[
        ['What it is', `${SITE_NAME} turns speech into text. Paste a video link, upload a recording, record a meeting, or speak and watch your words appear. Then edit the text, translate it, or save it for Word, PDF or subtitles.`],
        ['Why we made it', 'Many transcript sites show you two minutes of text and then ask for a card number. We think that a student with a lecture or somebody with a long voice message should simply get the whole text.'],
        ['How it stays free', 'Computers that listen to speech cost money for every minute. We keep that cost low in three ways. We use the captions a video already has. Your browser does the voice typing. And with Unlimited, your own phone or computer writes the text. Advertising pays for the rest.'],
        ['How good is it?', 'With a clear voice and little noise, very good. With noise, strong accents, several people at once or rare names, there are mistakes. Please check important parts against the recording.'],
        ['Your files', 'We delete uploaded files as soon as the text is ready. With Unlimited, your file never leaves your device. The Privacy page explains everything.'],
      ]}
    />
  );
}
