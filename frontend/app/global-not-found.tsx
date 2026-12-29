import './globals.css';
import type { Metadata } from 'next';
import { getDictionary } from '../lib/i18n';

const { notFound } = getDictionary('en').ui;

export const metadata: Metadata = { title: notFound.title };

export default function NotFound() {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col items-center justify-center gap-6 p-6 text-center">
        <h1 className="text-2xl font-black text-slate-100">{notFound.title}</h1>
        {/* A plain link, because this page is outside the layouts of the site. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className="px-8 py-3.5 rounded-2xl btn-primary-gradient text-sm font-bold">
          {notFound.back}
        </a>
      </body>
    </html>
  );
}
