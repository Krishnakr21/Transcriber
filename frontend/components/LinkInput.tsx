'use client';

import type { Platform } from '../lib/tools';
import { useI18n } from './I18n';

const EXAMPLES: Record<Platform, string> = {
  youtube: 'https://www.youtube.com/watch?v=…',
  instagram: 'https://www.instagram.com/reel/…',
  tiktok: 'https://www.tiktok.com/@name/video/…',
  twitter: 'https://x.com/name/status/…',
  facebook: 'https://www.facebook.com/reel/…',
};

interface LinkInputProps {
  platform?: Platform;
  value: string;
  onChange: (link: string) => void;
  onEnter: () => void;
}

export default function LinkInput({ platform, value, onChange, onEnter }: LinkInputProps) {
  const { ui } = useI18n();
  return (
    <div>
      <label htmlFor="video-link" className="text-sm font-semibold text-slate-200 block mb-2">
        {platform ? ui.form.linkLabel : ui.form.linkAny}
      </label>
      <div className="flex gap-2">
        <input
          id="video-link"
          type="url"
          inputMode="url"
          dir="ltr"
          autoComplete="off"
          placeholder={EXAMPLES[platform ?? 'youtube']}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && onEnter()}
          className="flex-1 min-w-0 glass-input px-4 py-3.5 rounded-2xl text-base"
        />
        <button
          type="button"
          onClick={() => navigator.clipboard?.readText().then((text) => onChange(text.trim()), () => {})}
          className="px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sm font-semibold text-slate-200"
        >
          {ui.form.paste}
        </button>
      </div>
      <p className="text-xs text-slate-400 mt-2">{ui.form.publicOnly}</p>
    </div>
  );
}
