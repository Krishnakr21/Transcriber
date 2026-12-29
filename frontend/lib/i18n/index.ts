import type { Metadata } from 'next';
import en, { type Dictionary, type ToolSlug, type ToolText } from './en';
import ar from './ar';
import de from './de';
import es from './es';
import fr from './fr';
import hi from './hi';
import id from './id';
import pt from './pt';
import { localePath, type Locale, LOCALES } from './locales';

// Only server components may import this file, or every language would be sent to the browser.
const dictionaries: Record<Locale, Dictionary> = { en, hi, es, pt, fr, de, id, ar };

export const getDictionary = (locale: Locale) => dictionaries[locale];

/** The text of a tool, or undefined when it doesn't exist in this language. */
export function getToolText(locale: Locale, slug: string): ToolText | undefined {
  return (dictionaries[locale].tools as Partial<Record<ToolSlug, ToolText>>)[slug as ToolSlug];
}

/** Languages a page exists in. `slug` is set for tool pages. */
export const pageLocales = (slug?: string) => (Object.keys(LOCALES) as Locale[]).filter((l) => !slug || getToolText(l, slug));

/** Tells Google which address is which language, so each visitor finds their own. */
export function alternates(locale: Locale, path: string, slug?: string): Metadata['alternates'] {
  const languages = Object.fromEntries(pageLocales(slug).map((l) => [l, localePath(l, path)]));
  return { canonical: localePath(locale, path), languages: { ...languages, 'x-default': path } };
}
