import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Navigation from '../../../components/Navigation';
import ToolContainer from '../../../components/ToolContainer';
import { TOOLS, COMPAT_MAPPINGS, ToolConfig } from '../../../components/tools-config';
import { Metadata } from 'next';

interface ToolPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const slugs = TOOLS.map((t) => ({ slug: t.slug }));
  // Add compatibility mappings
  Object.keys(COMPAT_MAPPINGS).forEach((compatSlug) => {
    slugs.push({ slug: compatSlug });
  });
  return slugs;
}

export async function generateMetadata({ params }: ToolPageProps): Promise<Metadata> {
  const { slug } = await params;
  const resolvedSlug = COMPAT_MAPPINGS[slug] || slug;
  const tool = TOOLS.find((t) => t.slug === resolvedSlug);

  if (!tool) {
    return { title: 'Tool Not Found | SpeakApp AI' };
  }

  return {
    title: tool.seoTitle || `${tool.name} | SpeakApp AI Toolkit`,
    description: tool.metaDescription || tool.description,
    openGraph: {
      title: tool.name,
      description: tool.description,
      type: 'website',
    },
  };
}

export default async function ToolPage({ params }: ToolPageProps) {
  const { slug } = await params;
  const resolvedSlug = COMPAT_MAPPINGS[slug] || slug;
  const tool = TOOLS.find((t) => t.slug === resolvedSlug);

  if (!tool) {
    notFound();
  }

  const relatedTools = TOOLS.filter((t) => t.slug !== tool.slug && t.category === tool.category).slice(0, 3);

  // JSON-LD Structured Data Schema
  const jsonLdSchema = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: tool.name,
    description: tool.description,
    applicationCategory: 'MultimediaApplication',
    operatingSystem: 'All',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: tool.faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };

  return (
    <div className="min-h-screen bg-[#070d19] text-slate-100 flex flex-col selection:bg-emerald-500 selection:text-slate-950">
      {/* Inject JSON-LD Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <Navigation />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full flex-1">
        {/* Breadcrumbs */}
        <div className="flex items-center gap-2 text-xs text-slate-400 mb-8">
          <Link href="/" className="hover:text-emerald-400">Home</Link>
          <span>/</span>
          <Link href="/#tools-catalog" className="hover:text-emerald-400">Tools</Link>
          <span>/</span>
          <span className="text-emerald-400 font-semibold">{tool.name}</span>
        </div>

        {/* Tool Header */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-3xl mx-auto mb-4">
            {tool.icon}
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-slate-100 tracking-tight mb-4">
            {tool.name}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl mx-auto">
            {tool.description}
          </p>
        </div>

        {/* Main Interactive Tool Container */}
        <ToolContainer tool={tool} />

        {/* Instructions & How to Use */}
        <div className="glass-panel rounded-3xl p-6 sm:p-8 mb-12 border border-slate-800">
          <h3 className="text-lg font-bold text-slate-100 mb-4 flex items-center gap-2">
            <span>📋</span> How to Use {tool.name}
          </h3>
          <ol className="space-y-3 pl-4 list-decimal text-xs sm:text-sm text-slate-300">
            {tool.instructions.map((inst, idx) => (
              <li key={idx} className="leading-relaxed">
                {inst}
              </li>
            ))}
          </ol>
        </div>

        {/* FAQs Section */}
        {tool.faqs && tool.faqs.length > 0 && (
          <div className="glass-panel rounded-3xl p-6 sm:p-8 mb-12 border border-slate-800">
            <h3 className="text-lg font-bold text-slate-100 mb-6 flex items-center gap-2">
              <span>❓</span> Frequently Asked Questions
            </h3>
            <div className="space-y-4">
              {tool.faqs.map((faq, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800">
                  <h4 className="text-sm font-semibold text-emerald-300 mb-1">{faq.question}</h4>
                  <p className="text-xs text-slate-400 leading-relaxed">{faq.answer}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Related Tools Recommendation */}
        {relatedTools.length > 0 && (
          <div className="mt-12 pt-8 border-t border-slate-800">
            <h3 className="text-lg font-bold text-slate-100 mb-6">Related {tool.category} Tools</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {relatedTools.map((rel) => (
                <Link
                  key={rel.slug}
                  href={`/tools/${rel.slug}`}
                  className="glass-panel p-4 rounded-2xl border border-slate-800 hover:border-emerald-500/30 transition group"
                >
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-xl">{rel.icon}</span>
                    <span className="text-xs font-bold text-slate-200 group-hover:text-emerald-400 transition">{rel.name}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-2">{rel.description}</p>
                </Link>
              ))}
            </div>
          </div>
        )}
      </main>

      <footer className="py-6 border-t border-slate-800 text-center text-xs text-slate-500">
        <p>© 2026 SpeakApp AI Toolkit. All rights reserved.</p>
      </footer>
    </div>
  );
}
