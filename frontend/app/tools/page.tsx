import type { Metadata } from 'next';
import ToolCatalog from '../../components/ToolCatalog';

export const metadata: Metadata = {
  title: 'All Free Transcription Tools',
  description:
    'Free tools that turn YouTube videos, Instagram Reels, WhatsApp and Telegram voice notes, lectures and meetings into text. No sign-up.',
  alternates: { canonical: '/tools' },
};

export default function ToolsPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
      <h1 className="text-3xl sm:text-4xl font-black text-slate-100 mb-3">All tools</h1>
      <p className="text-slate-300 mb-10">Free to use, with a fair daily limit. No sign-up.</p>
      <ToolCatalog />
    </div>
  );
}
