'use client';

export function Progress({ text, percent, children }: { text: string; percent?: number; children?: React.ReactNode }) {
  return (
    <div role="status" className="mt-6 text-sm text-slate-200">
      <div className="flex items-center justify-center gap-3">
        <span className="w-5 h-5 shrink-0 rounded-full border-2 border-emerald-400 border-t-transparent animate-spin" />
        {text}
      </div>
      {percent !== undefined && (
        <div className="mt-3 h-2 rounded-full bg-slate-800 overflow-hidden">
          <div className="h-full bg-emerald-500 transition-all" style={{ width: `${percent}%` }} />
        </div>
      )}
      {children}
    </div>
  );
}

export function Problem({ text, children }: { text: string; children?: React.ReactNode }) {
  return (
    <div role="alert" className="mt-4 p-3.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-sm">
      {text}
      {children}
    </div>
  );
}
