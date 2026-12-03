// Madd (lengthening) highlights derived only from the marks already printed in the mushaf text.
// In the Madinah mushaf the madd sign (U+0653, "~") marks every vowel read longer than 2 counts.
// What follows the sign decides how long:
//   letter with shaddah/sukun (or a silent letter)  -> madd lazim, 6 counts
//   a hamzah in the same word                       -> madd muttasil, 4–5 counts
//   a hamzah starting the next word                 -> madd munfasil, 4–5 counts
//   the opening letters of a surah (الٓمٓ, يسٓ …)     -> madd lazim harfi, 6 counts
// A sign sitting on a hamzah carrying alif (ءَا → أٓ, e.g. ٱلۡأٓخِرَةِ) is madd badal: only 2 counts, not highlighted.

// Stopping at the end of an ayah adds lengths the printed signs do not show:
//   madd letter before the last letter (ٱلرَّحِيمِ، نَسۡتَعِينُ)   -> madd 'arid lis-sukun, 2, 4 or 6 counts
//   waw/ya with sukun after fathah before it (قُرَيۡشٍ)         -> madd lin, 2, 4 or 6 counts
//   madd sign before a final hamzah (ٱلسَّمَآءِ)                 -> muttasil, 4, 5 or 6 counts

export type MaddKind = 'lazim' | 'muttasil' | 'munfasil' | 'harfi' | 'muttasil-stop' | 'arid' | 'lin';

const MADDAH = '\u0653';
const HAMZA_LETTERS = new Set(['ء', 'أ', 'إ', 'ؤ', 'ئ']);
const HAMZA_MARKS = new Set(['\u0654', '\u0655']);
// Includes the staggered tanween of this mushaf: U+0656 kasratan, U+0657 fathatan, U+065E dammatan.
const VOWELS = /[\u064B-\u0650\u0656\u0657\u065E]/;
const FATHATAN = new Set(['\u064B', '\u0657']);
const DAGGER_ALIF = '\u0670';
const SUKUN = '\u06E1';
/** Shaddah or sukun on the next letter: madd lazim. */
const SILENCERS = new Set(['\u0651', '\u06E1']); // shaddah, sukun (this text writes sukun as U+06E1)
// Diacritics and Quranic marks. The tatweel (ـ) is not one: it carries its own marks (e.g. a small hamzah).
const isMark = (c: string) => /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08F0-\u08F3]/.test(c);
const TATWEEL = '\u0640';
/** Marks of a letter that is written but not pronounced; the madd looks past it. */
const SILENT_MARKS = new Set(['\u0652', '\u06DF', '\u06E0']); // U+0652 marks a silent alif/waw/ya here

/** Surahs that open with separate letters (الٓمٓ …); 42 has a second group in ayah 2. */
const OPENING_LETTER_SURAHS = new Set([2, 3, 7, 10, 11, 12, 13, 14, 15, 19, 20, 26, 27, 28, 29, 30, 31, 32, 36, 38, 40, 41, 42, 43, 44, 45, 46, 50, 68]);

export const splitWords = (text: string) => text.split(/[  ]+/);

function firstBase(word: string): string | undefined {
  return [...word].find((c) => !isMark(c) && c.trim() !== '');
}

/**
 * Classify every madd sign in an ayah.
 * Returns, per word index, the madd kinds it contains (empty when none).
 * `nextAyahText` lets a madd at the end of an ayah count as munfasil when read straight on.
 */
export function maddInAyah(surah: number, ayah: number, text: string, nextAyahText?: string): MaddKind[][] {
  const words = splitWords(text);
  return words.map((word, wi) => {
    const chars = [...word];
    const opening =
      OPENING_LETTER_SURAHS.has(surah) && (ayah === 1 || (surah === 42 && ayah === 2)) && !VOWELS.test(word);
    const kinds: MaddKind[] = [];
    chars.forEach((c, ci) => {
      if (c !== MADDAH) return;
      if (opening) {
        kinds.push('harfi');
        return;
      }
      // what comes next inside the word
      let j = ci + 1;
      let hamzaMarkBetween = false;
      while (j < chars.length && (isMark(chars[j]) || chars[j] === TATWEEL)) {
        if (HAMZA_MARKS.has(chars[j])) hamzaMarkBetween = true;
        j++;
      }
      // A silent letter (the alif after waw al-jama'ah in قَالُوٓاْ …) is skipped: the madd then
      // depends on what follows it, usually the next word.
      while (j < chars.length) {
        let k = j + 1;
        const after: string[] = [];
        while (k < chars.length && isMark(chars[k])) after.push(chars[k++]);
        if (!after.some((m) => SILENT_MARKS.has(m))) break;
        j = k;
        while (j < chars.length && (isMark(chars[j]) || chars[j] === TATWEEL)) {
          if (HAMZA_MARKS.has(chars[j])) hamzaMarkBetween = true;
          j++;
        }
      }
      if (j < chars.length) {
        const next = chars[j];
        const marks: string[] = [];
        for (let k = j + 1; k < chars.length && isMark(chars[k]); k++) marks.push(chars[k]);
        if (hamzaMarkBetween || HAMZA_LETTERS.has(next) || marks.some((m) => HAMZA_MARKS.has(m))) kinds.push('muttasil');
        else if (marks.some((m) => SILENCERS.has(m)) || !marks.some((m) => VOWELS.test(m)))
          kinds.push('lazim');
        // otherwise: madd badal on أٓ (2 counts) – nothing to highlight
        return;
      }
      if (hamzaMarkBetween) {
        kinds.push('muttasil');
        return;
      }
      // next real word (skipping marks such as ۞ that stand alone), possibly in the next ayah
      const rest = [...words.slice(wi + 1), ...(nextAyahText ? splitWords(nextAyahText) : [])];
      const f = rest.map(firstBase).find(Boolean);
      if (f && HAMZA_LETTERS.has(f)) kinds.push('munfasil');
    });
    // The last word ends in a hamzah that is stopped on: the muttasil may go up to 6 counts.
    if (wi === lastWordIndex(words) && kinds.includes('muttasil')) {
      const last = letters(word).at(-1);
      if (last && endsInHamzah(last) && !last.marks.some((m) => FATHATAN.has(m))) {
        kinds[kinds.lastIndexOf('muttasil')] = 'muttasil-stop';
      }
    }
    return kinds;
  });
}

interface Letter {
  base: string;
  marks: string[];
}

/** Letters of a word with their marks; a tatweel carrying a hamzah counts as that hamzah. */
function letters(word: string): Letter[] {
  const out: Letter[] = [];
  for (const c of word) {
    if (isMark(c) && out.length) out[out.length - 1].marks.push(c);
    else if (!isMark(c)) out.push({ base: c, marks: [] });
  }
  return out;
}

const endsInHamzah = (l: Letter) => HAMZA_LETTERS.has(l.base) || (l.base === TATWEEL && l.marks.some((m) => HAMZA_MARKS.has(m)));

function lastWordIndex(words: string[]): number {
  for (let i = words.length - 1; i >= 0; i--) if (firstBase(words[i])) return i;
  return -1;
}

/**
 * Madd that appears only when stopping at the end of the ayah (the last letter becomes sakin).
 * Returns the word index and kind, or null. The printed madd signs are handled by maddInAyah.
 */
export function maddAtStop(text: string): { word: number; kind: 'arid' | 'lin' } | null {
  const words = splitWords(text);
  const wi = lastWordIndex(words);
  if (wi < 0) return null;
  const ls = letters(words[wi]).filter((l) => l.base !== TATWEEL || l.marks.length);
  const last = ls.length - 1;
  const L = ls[last];
  // The final letter must carry a vowel that becomes sukun: not a madd letter itself, not shaddah
  // (that is madd lazim), and not fathatan, which is read as a 2-count alif on stopping (except on ة).
  if (!L || !L.marks.some((m) => VOWELS.test(m)) || L.marks.includes('\u0651')) return null;
  if (L.marks.some((m) => FATHATAN.has(m)) && L.base !== 'ة') return null;
  const P = ls[last - 1];
  const before = ls[last - 2];
  if (!P) return null;
  if (P.marks.includes(MADDAH)) return null; // already a printed madd
  const has = (l: Letter | undefined, m: string) => !!l && l.marks.includes(m);
  const bare = (l: Letter) => !l.marks.some((m) => VOWELS.test(m) || m === SUKUN || m === '\u0651');
  if (P.marks.includes(DAGGER_ALIF)) return { word: wi, kind: 'arid' };
  if (P.base === 'ا' && bare(P) && has(before, '\u064E')) return { word: wi, kind: 'arid' };
  if (P.base === 'و' && bare(P) && has(before, '\u064F')) return { word: wi, kind: 'arid' };
  if (P.base === 'ي' && bare(P) && has(before, '\u0650')) return { word: wi, kind: 'arid' };
  if ((P.base === 'و' || P.base === 'ي') && P.marks.includes(SUKUN) && has(before, '\u064E')) return { word: wi, kind: 'lin' };
  return null;
}

export type MaddTone = 'six' | 'four' | 'stop';

export const MADD_INFO: Record<MaddKind, { counts: string; name: string; tone: MaddTone }> = {
  lazim: { counts: '6', name: 'มัดลาซิม', tone: 'six' },
  harfi: { counts: '6', name: 'มัดลาซิม (อักษรเปิดซูเราะฮ์)', tone: 'six' },
  muttasil: { counts: '4–5', name: 'มัดวาญิบมุตตะศิล', tone: 'four' },
  munfasil: { counts: '4–5', name: 'มัดญาอิซมุนฟะศิล', tone: 'four' },
  'muttasil-stop': { counts: '4, 5 หรือ 6', name: 'มัดวาญิบมุตตะศิล หยุดที่ฮัมซะฮ์ท้ายอายะฮ์', tone: 'stop' },
  arid: { counts: '2, 4 หรือ 6', name: 'มัดอาริฎลิสสุกูน (เมื่อหยุดท้ายอายะฮ์)', tone: 'stop' },
  lin: { counts: '2, 4 หรือ 6', name: 'มัดลีน (เมื่อหยุดท้ายอายะฮ์)', tone: 'stop' },
};

/** Letters only (no vowels, Quranic marks or tatweel), for matching a word regardless of mark order. */
export function skeleton(word: string): string {
  // NFD splits precomposed letters (آ, أ …) so typed and printed forms compare equal.
  return [...word.normalize('NFD')].filter((c) => !isMark(c) && c !== TATWEEL).join('');
}

/** Whether a token of the ayah is the listed word (or contains it, for partial entries). */
export function matchesWord(token: string, word: string, partial = false): boolean {
  const t = skeleton(token);
  const w = skeleton(word);
  return partial ? t.includes(w) : t === w;
}
