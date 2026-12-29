'use client';

import { useEffect, useState } from 'react';
import { useI18n } from './I18n';

interface InstallEvent extends Event {
  prompt(): Promise<void>;
}

/** Offers to install the site as an app, where the browser allows it. */
export default function InstallCard() {
  const { ui } = useI18n();
  const [offer, setOffer] = useState<InstallEvent | null>(null);
  const [iPhone, setIPhone] = useState(false);

  useEffect(() => {
    navigator.serviceWorker?.register('/sw.js').catch(() => {});
    if (window.matchMedia('(display-mode: standalone)').matches) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only the browser knows which phone this is
    setIPhone(/iPhone|iPad/.test(navigator.userAgent));
    const keep = (e: Event) => {
      e.preventDefault();
      setOffer(e as InstallEvent);
    };
    window.addEventListener('beforeinstallprompt', keep);
    return () => window.removeEventListener('beforeinstallprompt', keep);
  }, []);

  if (!offer && !iPhone) return null;
  return (
    <section className="glass-panel rounded-3xl p-6 max-w-3xl mx-auto my-10 flex flex-wrap items-center gap-4">
      <span className="text-3xl">📲</span>
      <div className="flex-1 min-w-56">
        <h2 className="text-base font-bold text-slate-100">{ui.install.title}</h2>
        <p className="text-sm text-slate-300 mt-1">{offer ? ui.install.text : ui.install.ios}</p>
      </div>
      {offer && (
        <button
          type="button"
          onClick={async () => {
            await offer.prompt();
            setOffer(null);
          }}
          className="px-6 py-3 rounded-2xl btn-primary-gradient text-sm font-bold"
        >
          {ui.install.button}
        </button>
      )}
    </section>
  );
}
