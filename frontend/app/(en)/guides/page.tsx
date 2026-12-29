import type { Metadata } from 'next';
import Link from 'next/link';
import { GUIDES } from '../../../lib/guides';

export const metadata: Metadata = {
  title: 'Guides: Speech, Video and Meetings to Text',
  description: 'Short, practical guides about voice typing, transcripts, subtitles, meeting notes and study notes.',
  alternates: { canonical: '/guides' },
};

export default function Page() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
      <h1 className="text-3xl sm:text-4xl font-black text-slate-100 mb-8">Guides</h1>
      <ul className="grid sm:grid-cols-2 gap-4">
        {GUIDES.map((guide) => (
          <li key={guide.slug}>
            <Link href={`/guides/${guide.slug}`} className="block h-full glass-panel rounded-2xl p-5 hover:border-emerald-500/50">
              <h2 className="text-base font-bold text-slate-100 mb-2">{guide.title}</h2>
              <p className="text-sm text-slate-300 leading-relaxed">{guide.meta}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
