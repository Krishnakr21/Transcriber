import type { Metadata } from 'next';
import TextPage from '../../../components/TextPage';

export const metadata: Metadata = { title: 'Terms', alternates: { canonical: '/terms' } };

export default function TermsPage() {
  return (
    <TextPage
      title="Terms"
      sections={[
        ['Use it fairly', 'The tools are free, with a daily limit for the work our server does. Please do not try to get around the limit or overload the service.'],
        ['Other people’s content', 'Videos, voices and music belong to the people who made them. Only use text and audio from this site in ways that the law or the owner allows, and only upload recordings you have the right to use.'],
        ['Audio downloads', 'Only save the sound of videos that you made yourself or have permission to use. If you own a video and think somebody uses this site against your rights, please tell us.'],
        ['Recording people', 'Before you record a meeting, a call or a lecture, ask everybody who can be heard. In many places the law says that you must.'],
        ['Mistakes can happen', 'Captions and AI text can be wrong. Please check important parts against the original.'],
        ['No guarantee', 'We offer the service as it is, and it may sometimes be slow or not available.'],
        ['Not connected', 'We are not connected to YouTube, Google, Instagram, Facebook, WhatsApp, TikTok, X, Telegram, Microsoft, Zoom or Apple.'],
      ]}
    />
  );
}
