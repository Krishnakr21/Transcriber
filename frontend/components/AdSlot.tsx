'use client';

import Script from 'next/script';
import { useEffect, useRef } from 'react';
import { ADSENSE_CLIENT, ADSENSE_SLOT } from '../lib/site';
import { useI18n } from './I18n';

/** One ad. Shows nothing until the AdSense number and ad unit are set. The space is reserved, so the page never jumps. */
export default function AdSlot() {
  const { ui } = useI18n();
  const asked = useRef(false);
  useEffect(() => {
    if (!ADSENSE_CLIENT || !ADSENSE_SLOT || asked.current) return;
    asked.current = true;
    const queue = ((window as unknown as { adsbygoogle?: unknown[] }).adsbygoogle ??= []);
    queue.push({});
  }, []);
  if (!ADSENSE_CLIENT || !ADSENSE_SLOT) return null;
  return (
    <aside aria-label={ui.ads.label} className="my-8 min-h-[280px] text-center">
      <p className="text-[11px] text-slate-500 mb-1">{ui.ads.label}</p>
      <ins className="adsbygoogle block" data-ad-client={ADSENSE_CLIENT} data-ad-slot={ADSENSE_SLOT} data-ad-format="auto" data-full-width-responsive="true" />
      <Script
        id="adsense"
        async
        strategy="afterInteractive"
        crossOrigin="anonymous"
        src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
      />
    </aside>
  );
}
