import type { Metadata } from 'next';
import ToolCatalog from '../components/ToolCatalog';
import ToolContainer from '../components/ToolContainer';
import { HOME_TOOL } from '../components/tools-config';

export const metadata: Metadata = { alternates: { canonical: '/' } };

const STEPS = [
  ['Add your video or audio', 'Paste a YouTube or Instagram link, upload a file, or record your voice.'],
  ['Get the text', 'YouTube videos with captions take a few seconds. For everything else, our AI listens and writes.'],
  ['Use it your way', 'Copy it, search it, or download it as TXT, Word, PDF or SRT subtitles.'],
];

export default function HomePage() {
  return (
    <>
      <section className="px-4 sm:px-6 pt-12 sm:pt-16 pb-10">
        <div className="max-w-3xl mx-auto text-center">
          <h1 className="text-3xl sm:text-5xl font-black text-slate-100 tracking-tight leading-tight text-balance mb-4">
            Turn any video or voice note <span className="gradient-text-emerald">into text</span>
          </h1>
          <p className="text-base sm:text-lg text-slate-300 text-balance mb-8">
            Free transcripts for YouTube, Instagram Reels, WhatsApp voice notes and your own files. No sign-up.
          </p>
          <ToolContainer tool={HOME_TOOL} />
        </div>
      </section>

      <section className="px-4 sm:px-6 py-12 bg-slate-950/60 border-y border-slate-800">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl font-extrabold text-slate-100 text-center mb-8">How it works</h2>
          <ol className="grid md:grid-cols-3 gap-6">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="glass-panel rounded-2xl p-6">
                <span className="text-emerald-400 font-bold">{i + 1}</span>
                <h3 className="text-base font-bold text-slate-100 mt-1 mb-2">{title}</h3>
                <p className="text-sm text-slate-400">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="tools-catalog" className="px-4 sm:px-6 py-14 max-w-6xl mx-auto scroll-mt-16">
        <h2 className="text-2xl font-extrabold text-slate-100 text-center mb-10">Choose a tool</h2>
        <ToolCatalog />
      </section>
    </>
  );
}
