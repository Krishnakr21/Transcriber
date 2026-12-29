import type { Metadata } from 'next';
import TextPage from '../../components/TextPage';

export const metadata: Metadata = { title: 'Terms', alternates: { canonical: '/terms' } };

export default function TermsPage() {
  return (
    <TextPage
      title="Terms"
      sections={[
        ['Use it fairly', 'The tools are free, with a daily limit. Please do not try to get around the limit or overload the service.'],
        ['Other people’s content', 'Videos belong to the people who made them. Only use transcripts in ways the law or the owner allows, and only upload recordings you have the right to use.'],
        ['Mistakes can happen', 'Captions and AI text can be wrong. Please check important parts against the original.'],
        ['No guarantee', 'We offer the service as it is, and it may sometimes be slow or not available.'],
        ['Not connected', 'We are not connected to YouTube, Instagram, WhatsApp, Telegram, Microsoft or Zoom.'],
      ]}
    />
  );
}
