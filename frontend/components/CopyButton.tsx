'use client';

import { useState } from 'react';
import { copyToClipboard } from './exportUtils';
import { useI18n } from './I18n';

export default function CopyButton({ text, label, className }: { text: () => string; label?: string; className: string }) {
  const { ui } = useI18n();
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        if (!(await copyToClipboard(text()))) return;
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
    >
      {copied ? `✓ ${ui.viewer.copied}` : (label ?? ui.viewer.copy)}
    </button>
  );
}
