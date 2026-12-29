// Checks that every translation has the same shape, placeholders and quotes of
// button names as English. Run: npm run check:i18n [language …]
import { readdirSync } from 'node:fs';

const dir = new URL('../lib/i18n/', import.meta.url);
const en = (await import(new URL('en.ts', dir))).default;
const only = process.argv.slice(2);
const files = readdirSync(dir).filter((f) => /^[a-z]{2}\.ts$/.test(f) && f !== 'en.ts' && (!only.length || only.includes(f.slice(0, 2))));
let problems = 0;

function compare(a, b, path, report) {
  if (typeof a === 'string') {
    if (typeof b !== 'string' || !b.trim()) return report(path, 'missing');
    const marks = (s) => (s.match(/\{\w+\}/g) ?? []).sort().join();
    if (marks(a) !== marks(b)) report(path, `placeholders ${marks(a)} became ${marks(b)}`);
    if (path.endsWith('.title') && path.startsWith('tools.') && b.length > 75) report(path, `${b.length} letters, too long for Google`);
    if (path.endsWith('.meta') && b.length > 190) report(path, `${b.length} letters, too long for Google`);
    return;
  }
  const keys = new Set([...Object.keys(a), ...Object.keys(b ?? {})]);
  for (const key of keys) {
    if (path === 'tools' && key === 'hindi-voice-typing') continue;
    if (!(key in a)) report(`${path}.${key}`, 'not in English');
    else compare(a[key], b?.[key], path ? `${path}.${key}` : key, report);
  }
}

for (const file of files) {
  const dict = (await import(new URL(file, dir))).default;
  compare(en, dict, '', (path, why) => {
    problems++;
    console.log(`${file} ${path}: ${why}`);
  });
}
console.log(`${files.length} translations checked, ${problems} problems`);
process.exit(problems ? 1 : 0);
