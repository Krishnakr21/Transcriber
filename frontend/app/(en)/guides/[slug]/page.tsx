import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import AdSlot from '../../../../components/AdSlot';
import { ToolCard } from '../../../../components/ToolCatalog';
import { GUIDES } from '../../../../lib/guides';
import { findTool } from '../../../../lib/tools';

interface Props {
  params: Promise<{ slug: string }>;
}

const findGuide = async ({ params }: Props) => {
  const { slug } = await params;
  return GUIDES.find((guide) => guide.slug === slug);
};

export const dynamicParams = false;
export const generateStaticParams = () => GUIDES.map(({ slug }) => ({ slug }));

export async function generateMetadata(props: Props): Promise<Metadata> {
  const guide = await findGuide(props);
  return guide ? { title: guide.title, description: guide.meta, alternates: { canonical: `/guides/${guide.slug}` } } : {};
}

export default async function Page(props: Props) {
  const guide = await findGuide(props);
  if (!guide) notFound();
  const tools = guide.tools.flatMap((slug) => findTool(slug) ?? []);
  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <Link href="/guides" className="text-xs text-slate-400 hover:text-emerald-400">
        Guides
      </Link>
      <h1 className="text-3xl sm:text-4xl font-black text-slate-100 leading-tight text-balance mt-4 mb-4">{guide.title}</h1>
      <p className="text-lg text-slate-300 leading-relaxed mb-8">{guide.intro}</p>
      <div className="grid sm:grid-cols-2 gap-4 mb-10">
        {tools.map((tool) => (
          <ToolCard key={tool.slug} tool={tool} locale="en" />
        ))}
      </div>
      {guide.sections.map(([heading, ...content], i) => (
        <section key={heading} className="mb-9">
          <h2 className="text-xl font-bold text-slate-100 mb-3">{heading}</h2>
          {content.map((part) =>
            typeof part === 'string' ? (
              <p key={part} className="text-base text-slate-300 leading-relaxed mb-4">
                {part}
              </p>
            ) : (
              <ol key={part[0]} className="list-decimal ps-6 space-y-2 text-base text-slate-300 leading-relaxed mb-4 marker:text-emerald-400">
                {part.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            ),
          )}
          {i === 1 && <AdSlot />}
        </section>
      ))}
    </article>
  );
}
