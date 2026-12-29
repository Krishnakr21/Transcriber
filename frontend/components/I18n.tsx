'use client';

import { createContext, useContext } from 'react';
import { AppError } from '../lib/api';
import type { Dictionary, UI } from '../lib/i18n/en';
import { fill, type Locale, localePath } from '../lib/i18n/locales';

interface Texts {
  locale: Locale;
  ui: UI;
  serverErrors: Dictionary['serverErrors'];
}

const Context = createContext<Texts | null>(null);

export const I18nProvider = Context.Provider;

export function useI18n() {
  const texts = useContext(Context);
  if (!texts) throw new Error('I18nProvider is missing');
  const { locale, ui, serverErrors } = texts;
  return {
    locale,
    ui,
    fill,
    path: (path: string) => localePath(locale, path),
    /** What to show the visitor for any error. */
    errorText(err: unknown): string {
      const message = err instanceof Error ? err.message : '';
      if (err instanceof AppError || message === 'generic') return (ui.errors as Record<string, string>)[message] ?? ui.errors.generic;
      return (serverErrors as Record<string, string>)[message] ?? (message || ui.errors.generic);
    },
  };
}
