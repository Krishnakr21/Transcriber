import type { Metadata } from 'next';
import TextPage from '../../../components/TextPage';
import { ADSENSE_CLIENT, GA_ID } from '../../../lib/site';

export const metadata: Metadata = { title: 'Privacy', alternates: { canonical: '/privacy' } };

const sections: [string, string][] = [
  ['Your files', 'With Fast, your audio or video goes to our server. We delete it as soon as the text is ready, or if making the text fails. With Unlimited, your browser does all the work and the file never leaves your device.'],
  ['Unlimited needs one download', 'The first time you use Unlimited, your browser gets a speech model from huggingface.co and a small program from jsdelivr.net, and keeps them. These companies can see your IP address during the download, but never your file or your text.'],
  ['Voice typing', 'Your browser turns your speech into text. In most browsers, the company that makes the browser does this on its own servers, for example Google for Chrome. We never receive your voice. The text you dictate is saved only in your browser.'],
  ['Meeting recordings', 'The recording is made inside your browser. It is only sent to us if you then choose Fast.'],
  ['Audio downloads', 'When you save the sound of a video as MP3, the file stays on our server for about one hour, so that you can download it.'],
  ['Your transcripts on our server', 'If our server made the text, we store it together with the link you pasted. It can only be opened with its long random address. If you share that address, everybody who has it can read the text. Texts made with Unlimited are not stored on our server.'],
  ['My transcripts', 'Your list of transcripts, your folders and your own AI buttons are saved in your browser, not in an account. You can delete them there at any time.'],
  ['Services we use', 'When a video has no captions, or you use Fast, we send the sound to a speech-to-text company (AssemblyAI, Deepgram or OpenAI). When you use an AI button, a question or a translation, we send the text to OpenAI or Anthropic.'],
  ['Your IP address', 'We count how much each IP address uses per day, to keep the service free and fair. These counts are deleted after about a day.'],
  ['YouTube player', 'When you open a YouTube transcript, the page shows the video in a player from YouTube, which has its own privacy policy.'],
];
if (ADSENSE_CLIENT) {
  sections.push([
    'Advertising',
    'Google shows ads on this site. Google and its partners use cookies to show ads based on your visits to this and other websites. You can turn off personal ads at adssettings.google.com, or read how Google uses this data at policies.google.com/technologies/partner-sites. In Europe and the United Kingdom, you are asked for your choice first.',
  ]);
}
if (GA_ID) {
  sections.push(['Statistics', 'We use Google Analytics to see how many people visit which pages. It uses cookies. We never send your files or texts to it.']);
}

export default function PrivacyPage() {
  return <TextPage title="Privacy" sections={sections} />;
}
