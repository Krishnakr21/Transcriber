import type { MetadataRoute } from 'next';
import { pageLocales } from '../lib/i18n';
import { localePath } from '../lib/i18n/locales';
import { GUIDES } from '../lib/guides';
import { SITE_URL } from '../lib/site';
import { TOOLS } from '../lib/tools';

/** Every page in every language, each with links to its other languages. */
export default function sitemap(): MetadataRoute.Sitemap {
  const translated: [path: string, slug?: string][] = [['/'], ['/tools'], ...TOOLS.map((t): [string, string] => [`/tools/${t.slug}`, t.slug])];
  const english = ['/guides', ...GUIDES.map((g) => `/guides/${g.slug}`), '/about', '/faq', '/privacy', '/terms'];
  const full = (path: string) => SITE_URL + (path === '/' ? '' : path);
  return [
    ...translated.flatMap(([path, slug]) => {
      const locales = pageLocales(slug);
      const languages = Object.fromEntries([...locales.map((l) => [l, full(localePath(l, path))]), ['x-default', full(path)]]);
      return locales.map((l) => ({ url: full(localePath(l, path)), alternates: { languages } }));
    }),
    ...english.map((path) => ({ url: full(path) })),
  ];
}
