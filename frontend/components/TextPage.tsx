import { CONTACT_EMAIL } from '../lib/site';

export default function TextPage({ title, sections }: { title: string; sections: [heading: string, text: string][] }) {
  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-14">
      <h1 className="text-3xl font-black text-slate-100 mb-8">{title}</h1>
      {sections.map(([heading, text]) => (
        <section key={heading} className="mb-6">
          <h2 className="text-lg font-bold text-slate-100 mb-2">{heading}</h2>
          <p className="text-sm text-slate-300 leading-relaxed">{text}</p>
        </section>
      ))}
      {CONTACT_EMAIL && (
        <p className="text-sm text-slate-300">
          Questions? Write to{' '}
          <a href={`mailto:${CONTACT_EMAIL}`} className="text-emerald-400 hover:underline">
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      )}
    </article>
  );
}
