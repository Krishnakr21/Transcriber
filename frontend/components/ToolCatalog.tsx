import Link from 'next/link';
import { CATEGORIES, TOOLS } from './tools-config';

export default function ToolCatalog() {
  return (
    <div className="space-y-10">
      {CATEGORIES.map((category) => (
        <section key={category}>
          <h2 className="text-sm font-semibold text-emerald-400 mb-3">{category}</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {TOOLS.filter((t) => t.category === category).map((tool) => (
              <Link key={tool.slug} href={`/tools/${tool.slug}`} className="glass-panel glass-panel-hover rounded-2xl p-5 flex gap-4">
                <span className="text-2xl">{tool.icon}</span>
                <span>
                  <span className="block text-sm font-bold text-slate-100 mb-1">{tool.name}</span>
                  <span className="block text-xs text-slate-400 leading-relaxed">{tool.description}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
