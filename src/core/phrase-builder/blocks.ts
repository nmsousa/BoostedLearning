/**
 * Word-bank blocks for the Build / Build+ games (framework-independent).
 *
 * The sentence shown on top keeps its punctuation; the blocks below must not,
 * otherwise a trailing "." or "?" reveals which block ends the sentence.
 * Apostrophes are kept on purpose: French elisions such as "l'" are real tokens.
 */
const TRAILING_PUNCTUATION = /[\s.,!?;:…"«»“”()[\]]+$/;

/** Strip trailing punctuation from one block. */
export function blockWord(word: string): string {
  return word.replace(TRAILING_PUNCTUATION, '');
}

/** Strip trailing punctuation from every block, dropping blocks that become empty. */
export function blockTokens(words: string[]): string[] {
  return words.map(blockWord).filter(w => w.length > 0);
}
