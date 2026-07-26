import { Metadata } from 'next';
import Link from 'next/link';
import { TOOLS, CATEGORIES } from '../../components/tools-config';

export const metadata: Metadata = {
  title: 'Free AI Transcription Tools | SpeakApp AI',
  description: 'Convert speech to text with SpeakApp AI. Free tools for WhatsApp voice notes, Telegram messages, Instagram Reels, lectures, and meetings. No signup required.',
};

export default function ToolsPage() {
  // Let's filter out the 10 main tools that go in the primary grid (matching the screenshot),
  // and then list the remaining tools categorized below, or show all categorized beautifully!
  // To match the screenshot perfectly, let's display the main 10 tools first in a prominent section.
  const featuredSlugs = [
    'whatsapp-voice-to-text',
    'telegram-voice-to-text',
    'instagram-reel-to-text',
    'transcribe-instagram-video',
    'instagram-audio-download',
    'voice-memo-transcribe',
    'translate-voice-message',
    'record-lecture',
    'teams-meeting-transcript',
    'speaker-labels',
  ];

  const featuredTools = featuredSlugs
    .map((slug) => TOOLS.find((t) => t.slug === slug))
    .filter((t): t is typeof TOOLS[number] => !!t);

  return (
    <div className="min-h-screen bg-slate-50/50 py-16 px-4 sm:px-6">
      <div className="container mx-auto max-w-7xl">
        {/* Page Header */}
        <div className="text-center mb-16">
          <h1 className="text-4xl sm:text-5xl font-black text-slate-900 tracking-tight mb-4">
            Free Tools by SpeakApp AI
          </h1>
          <p className="text-lg text-slate-500 font-medium">
            No sign-up required. Just use them.
          </p>
        </div>

        {/* Featured Tools Grid (Matching screenshot layout) */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto mb-20">
          {featuredTools.map((tool) => (
            <Link
              key={tool.slug}
              href={`/tools/${tool.slug}`}
              className="group block h-full"
            >
              <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-7 shadow-sm hover:shadow-xl hover:border-indigo-200 hover:-translate-y-1 transition duration-300 flex flex-col h-full justify-between">
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <span className="text-2xl">{tool.icon}</span>
                    <h2 className="text-lg font-bold text-slate-800 group-hover:text-indigo-600 transition-colors">
                      {tool.name}
                    </h2>
                  </div>
                  <p className="text-slate-500 text-sm leading-relaxed mb-6">
                    {tool.description}
                  </p>
                </div>
                <div className="text-indigo-600 text-sm font-semibold inline-flex items-center gap-1 group-hover:underline">
                  Try it free <span className="transition-transform group-hover:translate-x-1">→</span>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* Categorized Tools (Full Catalog) */}
        <div className="mt-24 border-t border-slate-200 pt-16 max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-2xl font-bold text-slate-800 mb-2">Explore All AI Services</h2>
            <p className="text-slate-500 text-sm">Browse our full suite of translation, extraction, and formatting utilities.</p>
          </div>

          <div className="space-y-12">
            {CATEGORIES.map((category) => {
              const categoryTools = TOOLS.filter((t) => t.category === category);
              if (categoryTools.length === 0) return null;

              return (
                <div key={category} className="space-y-4">
                  <h3 className="text-xs font-semibold text-slate-400 tracking-wider uppercase border-b border-slate-100 pb-2">
                    {category}
                  </h3>
                  <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {categoryTools.map((tool) => (
                      <Link
                        key={tool.slug}
                        href={`/tools/${tool.slug}`}
                        className="group flex items-center justify-between p-4 bg-white border border-slate-100 rounded-xl hover:border-indigo-100 hover:shadow-md transition"
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-xl">{tool.icon}</span>
                          <span className="text-sm font-semibold text-slate-700 group-hover:text-indigo-600 transition">
                            {tool.name}
                          </span>
                        </div>
                        <span className="text-slate-300 group-hover:text-indigo-500 transition text-sm">→</span>
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Feature Checkmarks bottom panel */}
        <div className="mt-20 text-center max-w-4xl mx-auto">
          <div className="bg-gradient-to-br from-slate-50 to-indigo-50/50 rounded-2xl border border-indigo-100/50 p-8 sm:p-10 shadow-sm">
            <h3 className="text-lg font-bold text-slate-800 mb-6">
              Features included in our Free SEO Tools
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-y-4 gap-x-6 text-left max-w-3xl mx-auto">
              <div className="flex items-center gap-2 text-sm text-slate-600">
                <span className="text-emerald-500 font-bold">✓</span> 5 free transcriptions per day
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-600">
                <span className="text-emerald-500 font-bold">✓</span> Support for MP3, WAV, M4A, OGG
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-600">
                <span className="text-emerald-500 font-bold">✓</span> Advanced Speaker Diarization
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-600">
                <span className="text-emerald-500 font-bold">✓</span> Translation to 50+ languages
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-600">
                <span className="text-emerald-500 font-bold">✓</span> Automatic summary generation
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-600">
                <span className="text-emerald-500 font-bold">✓</span> Powered by faster-whisper AI
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
