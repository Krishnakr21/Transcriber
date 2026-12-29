// Words you can say to write a sign. Spoken languages without a list write them as normal words.
const COMMANDS: Record<string, [said: string, written: string][]> = {
  en: [['new paragraph', '\n\n'], ['new line', '\n'], ['question mark', '?'], ['exclamation mark', '!'], ['full stop', '.'], ['comma', ',']],
  hi: [['नया पैराग्राफ', '\n\n'], ['नई लाइन', '\n'], ['प्रश्न चिह्न', '?'], ['प्रश्न चिन्ह', '?'], ['पूर्ण विराम', '।'], ['कॉमा', ',']],
  es: [['nuevo párrafo', '\n\n'], ['nueva línea', '\n'], ['signo de interrogación', '?'], ['punto', '.'], ['coma', ',']],
  pt: [['novo parágrafo', '\n\n'], ['nova linha', '\n'], ['ponto de interrogação', '?'], ['ponto final', '.'], ['vírgula', ',']],
  fr: [['nouveau paragraphe', '\n\n'], ['à la ligne', '\n'], ["point d'interrogation", '?'], ['point d’interrogation', '?'], ['point final', '.'], ['virgule', ',']],
  de: [['neuer absatz', '\n\n'], ['neue zeile', '\n'], ['fragezeichen', '?'], ['punkt', '.'], ['komma', ',']],
  id: [['paragraf baru', '\n\n'], ['baris baru', '\n'], ['tanda tanya', '?'], ['titik', '.'], ['koma', ',']],
  ar: [['فقرة جديدة', '\n\n'], ['سطر جديد', '\n'], ['علامة استفهام', '؟'], ['فاصلة', '،'], ['نقطة', '.']],
};

// Most of these are also normal words, as in "a new line of shoes" or "punto de vista".
// After (or before) one of these words, they stay words.
const NORMAL_AFTER: Record<string, string> = {
  en: 'a an the this that my your his her our their one another',
  hi: 'एक यह ये वह इस उस',
  es: 'el al del un mi tu su este ese aquel cada qué que no buen cierto primer último una la esta esa',
  pt: 'o um este esse meu seu uma a esta essa no ao do',
  fr: 'un le ce mon son une la cette',
  de: 'der dem den des ein eine einen einem eines dieser diesem diesen diese jeder jeden jedem erste ersten nächste nächsten letzte letzten wichtiger für zum am',
  id: 'satu setiap di ke dari sebuah suatu pada',
  ar: 'هذه كل أول آخر أهم من إلى في',
};
const NORMAL_BEFORE: Record<string, string> = { es: 'de débil fuerte clave medio', pt: 'de', id: 'temu awal', de: 'für', en: 'of' };

/** Changes "hello comma how are you question mark" into "hello, how are you?". */
export function applyCommands(words: string, language: string): string {
  const code = language.split('-')[0];
  const [after, before] = [NORMAL_AFTER, NORMAL_BEFORE].map((list) => new Set(list[code]?.split(' ')));
  let text = words;
  for (const [said, written] of COMMANDS[code] ?? []) {
    // \b doesn't know Hindi or Arabic letters, so the edges are checked by hand.
    text = text.replace(new RegExp(`(^|\\s+)${said}(?![\\p{L}\\p{M}])[.,]?`, 'giu'), (match: string, _gap: string, at: number, all: string) => {
      const previous = all.slice(0, at).split(/\s+/).at(-1)!.toLowerCase();
      const next = all.slice(at + match.length).trim().split(/\s+/)[0].toLowerCase();
      return after.has(previous) || before.has(next) ? match : written;
    });
  }
  return text.replace(/\n +/g, '\n');
}

/** Adds spoken words to the text: with a space, and a capital letter after the end of a sentence. */
export function joinSpeech(before: string, words: string): string {
  const capital = (part: string) => part.toUpperCase();
  let next = words.replace(/^ +| +$/g, '').replace(/([.!?।؟]\s+|\n)\p{Ll}/gu, capital);
  if (!next) return before;
  if (/(^|[.!?।؟]\s*|\n)$/.test(before)) next = next.replace(/^\p{Ll}/u, capital);
  const glue = !before || /\s$/.test(before) || /^[\s.,!?।،؟]/.test(next) ? '' : ' ';
  return before + glue + next;
}
