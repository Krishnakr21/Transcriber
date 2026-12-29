import '../app/globals.css';
import Link from 'next/link';
import Script from 'next/script';
import type { Metadata, Viewport } from 'next';
import { getDictionary, getToolText } from '../lib/i18n';
import { type Locale, LOCALES, localePath } from '../lib/i18n/locales';
import { ADSENSE_CLIENT, CONTACT_EMAIL, GA_ID, SITE_NAME, SITE_URL } from '../lib/site';
import { CATEGORIES, TOOLS } from '../lib/tools';
import { I18nProvider } from './I18n';
import Navigation from './Navigation';

export const viewport: Viewport = { themeColor: '#070d19' };

export function siteMetadata(locale: Locale): Metadata {
  const { ui } = getDictionary(locale);
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: `${ui.home.metaTitle} | ${SITE_NAME}`, template: `%s | ${SITE_NAME}` },
    description: ui.home.metaDescription,
    openGraph: { siteName: SITE_NAME, type: 'website', locale },
    applicationName: SITE_NAME,
    appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: 'black-translucent' },
    ...(ADSENSE_CLIENT && { other: { 'google-adsense-account': ADSENSE_CLIENT } }),
  };
}

// In Europe, Google may only use cookies after the visitor agrees. AdSense's own
// consent message (Privacy & messaging) then changes these to "granted".
const CONSENT = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}
gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500,region:['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IS','IT','LV','LI','LT','LU','MT','NL','NO','PL','PT','RO','SK','SI','ES','SE','GB','CH']});`;

/** The frame around every page: <html>, menu and footer in the right language. */
export default function RootShell({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const { ui, serverErrors } = getDictionary(locale);
  const footerLink = 'text-xs text-slate-400 hover:text-emerald-400';
  return (
    <html lang={locale} dir={LOCALES[locale].dir} className="antialiased">
      <body className="min-h-screen flex flex-col selection:bg-emerald-500 selection:text-slate-950">
        {(ADSENSE_CLIENT || GA_ID) && <script dangerouslySetInnerHTML={{ __html: CONSENT }} />}
        {GA_ID && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
            <Script id="ga">{`gtag('js',new Date());gtag('config',${JSON.stringify(GA_ID)});`}</Script>
          </>
        )}
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:p-3 focus:bg-emerald-500 focus:text-slate-950">
          {ui.nav.skip}
        </a>
        <I18nProvider value={{ locale, ui, serverErrors }}>
          <Navigation languages={{ '/tools/hindi-voice-typing': ['en'], '/guides': ['en'], '/about': ['en'], '/faq': ['en'], '/privacy': ['en'], '/terms': ['en'], '/t': ['en'] }} />
          <main id="main" className="flex-1">
            {children}
          </main>
        </I18nProvider>

        <footer className="border-t border-slate-800 bg-slate-950/60 py-12 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8 mb-10">
              {CATEGORIES.map((category) => (
                <div key={category}>
                  <h2 className="text-xs font-semibold text-slate-300 mb-3">{ui.categories[category]}</h2>
                  <ul className="space-y-2">
                    {TOOLS.filter((t) => t.category === category).map((tool) => {
                      const text = getToolText(locale, tool.slug);
                      return (
                        text && (
                          <li key={tool.slug}>
                            <Link href={localePath(locale, `/tools/${tool.slug}`)} className={footerLink}>
                              {text.name}
                            </Link>
                          </li>
                        )
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
            <nav className="py-5 border-t border-slate-800 flex flex-wrap gap-x-5 gap-y-2">
              {(Object.keys(LOCALES) as Locale[]).map((l) => (
                // A plain link: each language has its own layout, which needs a full page load.
                <a key={l} href={localePath(l, '/')} hrefLang={l} lang={l} className={footerLink}>
                  {LOCALES[l].name}
                </a>
              ))}
            </nav>
            <div className="pt-5 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
              <p>
                © {new Date().getFullYear()} {SITE_NAME}
              </p>
              <nav className="flex flex-wrap gap-5">
                <Link href="/about" className={footerLink}>{ui.footer.about}</Link>
                <Link href="/guides" className={footerLink}>{ui.nav.guides}</Link>
                <Link href="/faq" className={footerLink}>{ui.footer.faq}</Link>
                <Link href="/privacy" className={footerLink}>{ui.footer.privacy}</Link>
                <Link href="/terms" className={footerLink}>{ui.footer.terms}</Link>
                {CONTACT_EMAIL && <a href={`mailto:${CONTACT_EMAIL}`} className={footerLink}>{ui.footer.contact}</a>}
              </nav>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
