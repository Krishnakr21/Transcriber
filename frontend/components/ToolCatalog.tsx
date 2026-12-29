import Link from 'next/link';
import { getDictionary, getToolText } from '../lib/i18n';
import { type Locale, localePath } from '../lib/i18n/locales';
import { CATEGORIES, type Tool, TOOLS } from '../lib/tools';

export function ToolCard({ tool, locale }: { tool: Tool; locale: Locale }) {
  const text = getToolText(locale, tool.slug);
  if (!text) return null;
  return (
    <Link href={localePath(locale, `/tools/${tool.slug}`)} className="glass-panel glass-panel-hover rounded-2xl p-5 flex gap-4">
      <span className="text-2xl">{tool.icon}</span>
      <span>
        <span className="block text-sm font-bold text-slate-100 mb-1">{text.name}</span>
        <span className="block text-xs text-slate-400 leading-relaxed">{text.short}</span>
      </span>
    </Link>
  );
}

export default function ToolCatalog({ locale }: { locale: Locale }) {
  const { ui } = getDictionary(locale);
  return (
    <div className="space-y-10">
      {CATEGORIES.map((category) => (
        <section key={category}>
          <h2 className="text-sm font-semibold text-emerald-400 mb-3">{ui.categories[category]}</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {TOOLS.filter((t) => t.category === category).map((tool) => (
              <ToolCard key={tool.slug} tool={tool} locale={locale} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
