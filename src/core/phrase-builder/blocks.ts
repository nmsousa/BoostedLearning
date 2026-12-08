/**
 * Word-bank blocks for the Build / Build+ games (framework-independent).
 *
 * The sentence shown on top keeps its punctuation; the blocks below must not,
 * otherwise a trailing "." or "?" reveals which block ends the sentence.
 * Apostrophes are kept on purpose: French elisions such as "l'" are real tokens.
 *
 * Notes in brackets — "(tu)", "(formal)", "(m.)" — are annotations about a
 * word, never words themselves. A sentence such as "Do you speak Spanish?
 * (tu)" must never produce a "(tu" block: the note is stripped first, and any
 * token that still contains a bracket is dropped rather than shown.
 */
const TRAILING_PUNCTUATION = /[\s.,!?;:…"«»“”()\[\]]+$/;
/** Leading brackets/quotes left behind by a note: "(tu" → "tu". */
const LEADING_JUNK = /^[\s()[\]«»“”"]+/;
/** A parenthetical note: "(tu)", "(formal)", "(m./f.)". */
const NOTE = /\([^)]*\)/g;

/** Remove parenthetical notes from prose: "you (tu)" → "you". */
export function stripNotes(text: string): string {
  return (text ?? '').replace(NOTE, ' ').replace(/\s+/g, ' ').trim();
}

/** True when the word still carries bracket characters (never a block). */
function hasBrackets(word: string): boolean {
  return /[()\[\]]/.test(word);
}

/** Strip trailing punctuation, leading brackets and notes from one block. */
export function blockWord(word: string): string {
  return stripNotes(word ?? '')
    .replace(TRAILING_PUNCTUATION, '')
    .replace(LEADING_JUNK, '');
}

/**
 * The label a block shows. A block has no position, so a capital that only
 * exists because the word opened the sentence must not travel with it: "Un"
 * and "un" in "Un café, un livre" would otherwise look like two different
 * words. Proper nouns keep their capital because they are authored capitalised.
 */
export function blockLabel(word: string): string {
  return word ? word.charAt(0).toLocaleLowerCase() + word.slice(1) : word;
}

/** Blocks are the same word regardless of case: "Un" and "un" are one token. */
export function sameBlock(a: string, b: string): boolean {
  return a.toLocaleLowerCase() === b.toLocaleLowerCase();
}

/** Strip punctuation from every block, dropping empties and note fragments. */
export function blockTokens(words: readonly string[]): string[] {
  return words
    // A block that still carries a bracket was a note: never show it.
    .filter((w) => !hasBrackets(w ?? ''))
    .map(blockWord)
    .filter((w) => w.length > 0);
}
