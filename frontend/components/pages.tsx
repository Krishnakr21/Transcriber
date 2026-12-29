// The pages that exist in every language. app/(en) and app/[lang] only choose the language.
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { alternates, getDictionary, getToolText } from '../lib/i18n';
import { type Locale, localePath } from '../lib/i18n/locales';
import { GUIDES } from '../lib/guides';
import { SITE_NAME, SITE_URL } from '../lib/site';
import { findTool, hasAds, HOME_TOOL, type Tool, TOOLS } from '../lib/tools';
import AdSlot from './AdSlot';
import InstallCard from './InstallCard';
import LibraryView from './LibraryView';
import ToolBox from './ToolBox';
import ToolCatalog, { ToolCard } from './ToolCatalog';

/** Facts for search engines. "<" is escaped, so that no text can end the script. */
function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}

export function homeMetadata(locale: Locale): Metadata {
  return { alternates: alternates(locale, '/') };
}

export function HomePage({ locale }: { locale: Locale }) {
  const { home } = getDictionary(locale).ui;
  return (
    <>
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, url: SITE_URL + localePath(locale, '/'), inLanguage: locale }} />
      <section className="px-4 sm:px-6 pt-10 sm:pt-14 pb-6">
        <div className="max-w-3xl mx-auto text-center">
          <h1 className="text-3xl sm:text-5xl font-black text-slate-100 tracking-tight leading-tight text-balance mb-4">
            {home.title} <span className="gradient-text-emerald">{home.titleHighlight}</span>
          </h1>
          <p className="text-base sm:text-lg text-slate-300 text-balance mb-8">{home.subtitle}</p>
          <ToolBox tool={HOME_TOOL} />
          <AdSlot />
        </div>
      </section>

      <section className="px-4 sm:px-6 py-12 max-w-6xl mx-auto">
        <h2 className="text-2xl font-extrabold text-slate-100 text-center mb-10">{home.toolsTitle}</h2>
        <ToolCatalog locale={locale} />
      </section>

      <section className="px-4 sm:px-6 py-12 bg-slate-950/60 border-y border-slate-800">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl font-extrabold text-slate-100 text-center mb-8">{home.howTitle}</h2>
          <ol className="grid md:grid-cols-3 gap-6">
            {home.steps.map(([title, text], i) => (
              <li key={title} className="glass-panel rounded-2xl p-6">
                <span className="text-emerald-400 font-bold">{i + 1}</span>
                <h3 className="text-base font-bold text-slate-100 mt-1 mb-2">{title}</h3>
                <p className="text-sm text-slate-300">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="px-4 sm:px-6 py-14 max-w-5xl mx-auto">
        <h2 className="text-2xl font-extrabold text-slate-100 text-center mb-8">{home.whyTitle}</h2>
        <dl className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-7">
          {home.why.map(([title, text]) => (
            <div key={title}>
              <dt className="text-base font-bold text-slate-100 mb-1">{title}</dt>
              <dd className="text-sm text-slate-300 leading-relaxed">{text}</dd>
            </div>
          ))}
        </dl>
        <InstallCard />
      </section>
    </>
  );
}

export function toolsMetadata(locale: Locale): Metadata {
  const { toolsPage } = getDictionary(locale).ui;
  return { title: toolsPage.metaTitle, description: toolsPage.metaDescription, alternates: alternates(locale, '/tools') };
}

export function ToolsPage({ locale }: { locale: Locale }) {
  const { toolsPage } = getDictionary(locale).ui;
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
      <h1 className="text-3xl sm:text-4xl font-black text-slate-100 mb-3">{toolsPage.title}</h1>
      <p className="text-slate-300 mb-10">{toolsPage.intro}</p>
      <ToolCatalog locale={locale} />
    </div>
  );
}

/** Tools of the same group first, then the most used ones. */
function relatedTools(tool: Tool): Tool[] {
  const popular = ['voice-typing', 'youtube-transcript', 'whatsapp-voice-to-text', 'instagram-reel-to-text', 'transcribe-audio-to-text', 'meeting-recorder'];
  const others = TOOLS.filter((t) => t.slug !== tool.slug);
  const same = others.filter((t) => t.category === tool.category).slice(0, 3);
  return [...same, ...others.filter((t) => popular.includes(t.slug) && !same.includes(t))].slice(0, 6);
}

export const toolSlugs = (locale: Locale) => TOOLS.filter((t) => getToolText(locale, t.slug)).map((t) => ({ slug: t.slug }));

export function toolMetadata(locale: Locale, slug: string): Metadata {
  const text = getToolText(locale, slug);
  if (!text) return {};
  const path = `/tools/${slug}`;
  return {
    title: text.title,
    description: text.meta,
    alternates: alternates(locale, path, slug),
    openGraph: { title: text.title, description: text.meta, type: 'website', url: localePath(locale, path), siteName: SITE_NAME },
  };
}

export function ToolPage({ locale, slug }: { locale: Locale; slug: string }) {
  const tool = findTool(slug);
  const text = getToolText(locale, slug);
  if (!tool || !text) notFound();
  const { ui } = getDictionary(locale);
  const url = (path: string) => SITE_URL + localePath(locale, path);
  const guides = locale === 'en' ? GUIDES.filter((g) => g.tools.some((t) => t === slug)) : [];

  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'WebApplication',
              name: text.name,
              description: text.meta,
              url: url(`/tools/${slug}`),
              inLanguage: locale,
              applicationCategory: 'MultimediaApplication',
              operatingSystem: 'Any',
              offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                [ui.nav.home, '/'],
                [ui.nav.tools, '/tools'],
                [text.name, `/tools/${slug}`],
              ].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: url(path) })),
            },
            { '@type': 'FAQPage', mainEntity: text.faqs.map(([name, answer]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text: answer } })) },
          ],
        }}
      />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <nav className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-6">
          <Link href={localePath(locale, '/')} className="hover:text-emerald-400">
            {ui.nav.home}
          </Link>
          <span>/</span>
          <Link href={localePath(locale, '/tools')} className="hover:text-emerald-400">
            {ui.nav.tools}
          </Link>
        </nav>
        <header className="text-center max-w-3xl mx-auto mb-8">
          <h1 className="text-3xl sm:text-5xl font-black text-slate-100 tracking-tight text-balance mb-3">{text.name}</h1>
          <p className="text-base text-slate-300 leading-relaxed text-balance">{text.short}</p>
        </header>

        <ToolBox tool={tool} />
        {hasAds(tool) && <AdSlot />}

        <section className="mb-12">
          <h2 className="text-xl font-bold text-slate-100 mb-4">{ui.toolPage.howTo}</h2>
          <ol className="space-y-3">
            {text.steps.map((step, i) => (
              <li key={step} className="flex gap-3 text-sm sm:text-base text-slate-200 leading-relaxed">
                <span className="shrink-0 w-7 h-7 rounded-full bg-emerald-500/15 text-emerald-300 text-sm font-bold flex items-center justify-center">{i + 1}</span>
                {step}
              </li>
            ))}
          </ol>
        </section>

        <section className="mb-12">
          <h2 className="text-xl font-bold text-slate-100 mb-4">{ui.toolPage.about}</h2>
          {text.about.map((p) => (
            <p key={p} className="text-sm sm:text-base text-slate-300 leading-relaxed mb-4">
              {p}
            </p>
          ))}
        </section>

        <section className="mb-12">
          <h2 className="text-xl font-bold text-slate-100 mb-4">{ui.toolPage.faq}</h2>
          <dl className="space-y-5">
            {text.faqs.map(([question, answer]) => (
              <div key={question}>
                <dt className="text-base font-semibold text-emerald-300 mb-1">{question}</dt>
                <dd className="text-sm sm:text-base text-slate-300 leading-relaxed">{answer}</dd>
              </div>
            ))}
          </dl>
        </section>
        {hasAds(tool) && <AdSlot />}

        {guides.length > 0 && (
          <section className="mb-12">
            <h2 className="text-xl font-bold text-slate-100 mb-4">{ui.nav.guides}</h2>
            <ul className="space-y-2">
              {guides.map((guide) => (
                <li key={guide.slug}>
                  <Link href={`/guides/${guide.slug}`} className="text-sm sm:text-base text-emerald-400 hover:underline">
                    {guide.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <h2 className="text-xl font-bold text-slate-100 mb-5">{ui.toolPage.related}</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {relatedTools(tool).map((t) => (
              <ToolCard key={t.slug} tool={t} locale={locale} />
            ))}
          </div>
        </section>
        <InstallCard />
      </div>
    </>
  );
}

export function libraryMetadata(locale: Locale): Metadata {
  return { title: getDictionary(locale).ui.library.title, robots: { index: false }, alternates: alternates(locale, '/library') };
}

export function LibraryPage({ locale }: { locale: Locale }) {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
      <h1 className="text-3xl font-black text-slate-100 mb-2">{getDictionary(locale).ui.library.title}</h1>
      <LibraryView />
    </div>
  );
}
