// Madd (lengthening) highlights derived only from the marks already printed in the mushaf text.
// In the Madinah mushaf the madd sign (U+0653, "~") marks every vowel read longer than 2 counts.
// What follows the sign decides how long:
//   letter with shaddah/sukun (or a silent letter)  -> madd lazim, 6 counts
//   a hamzah in the same word                       -> madd muttasil, 4–5 counts
//   a hamzah starting the next word                 -> madd munfasil, 4–5 counts
//   the opening letters of a surah (الٓمٓ, يسٓ …)     -> madd lazim harfi, 6 counts
// A sign sitting on a hamzah carrying alif (ءَا → أٓ, e.g. ٱلۡأٓخِرَةِ) is madd badal: only 2 counts, not highlighted.

export type MaddKind = 'lazim' | 'muttasil' | 'munfasil' | 'harfi';

const MADDAH = '\u0653';
const HAMZA_LETTERS = new Set(['ء', 'أ', 'إ', 'ؤ', 'ئ']);
const HAMZA_MARKS = new Set(['\u0654', '\u0655']);
const VOWELS = /[\u064B-\u0650\u0656\u065E]/; // includes the staggered tanween used in this mushaf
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
    return kinds;
  });
}

export const MADD_INFO: Record<MaddKind, { counts: string; name: string; tone: 'six' | 'four' }> = {
  lazim: { counts: '6', name: 'มัดลาซิม', tone: 'six' },
  harfi: { counts: '6', name: 'มัดลาซิม (อักษรเปิดซูเราะฮ์)', tone: 'six' },
  muttasil: { counts: '4–5', name: 'มัดวาญิบมุตตะศิล', tone: 'four' },
  munfasil: { counts: '4–5', name: 'มัดญาอิซมุนฟะศิล', tone: 'four' },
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
