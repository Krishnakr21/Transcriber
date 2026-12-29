'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { type Locale, LOCALES, localePath } from '../lib/i18n/locales';
import { SITE_NAME } from '../lib/site';
import { useI18n } from './I18n';

/** `languages` lists the languages of pages that don't exist in all of them. */
export default function Navigation({ languages }: { languages: Record<string, Locale[]> }) {
  const { ui, locale, path } = useI18n();
  const pathname = usePathname();
  const page = locale === 'en' ? pathname : pathname.slice(locale.length + 1) || '/';
  const available = Object.entries(languages).find(([prefix]) => page === prefix || page.startsWith(`${prefix}/`))?.[1];
  const link = 'text-xs font-semibold text-slate-300 hover:text-emerald-400 py-2';

  return (
    <header className="sticky top-0 z-40 w-full glass-panel border-b border-emerald-500/15">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <Link href={path('/')} className="flex items-center gap-2.5 min-w-0">
          <span aria-hidden className="shrink-0 w-9 h-9 rounded-xl bg-slate-950 border border-emerald-500/50 flex items-center justify-center">
            🎙️
          </span>
          <span className="font-extrabold text-lg text-slate-100 tracking-tight truncate">{SITE_NAME}</span>
        </Link>
        <nav className="flex items-center gap-4 sm:gap-6">
          <Link href={path('/tools')} className={link}>
            {ui.nav.tools}
          </Link>
          <Link href={path('/library')} className={link}>
            <span className="hidden sm:inline">{ui.nav.library}</span>
            <span className="sm:hidden" aria-label={ui.nav.library}>
              📚
            </span>
          </Link>
          {locale === 'en' && (
            <Link href="/guides" className={`${link} hidden sm:inline`}>
              {ui.nav.guides}
            </Link>
          )}
          <select
            aria-label={ui.nav.language}
            value={locale}
            onChange={(e) => {
              const next = e.target.value as Locale;
              // Pages in another language have their own layout, so this is a normal page load.
              window.location.href = localePath(next, !available || available.includes(next) ? page : '/');
            }}
            className="glass-input rounded-lg px-1.5 py-1.5 text-xs max-w-24 sm:max-w-none"
          >
            {(Object.keys(LOCALES) as Locale[]).map((code) => (
              <option key={code} value={code} className="bg-slate-900">
                {LOCALES[code].name}
              </option>
            ))}
          </select>
        </nav>
      </div>
    </header>
  );
}
