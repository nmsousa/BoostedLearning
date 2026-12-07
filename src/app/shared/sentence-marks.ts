/**
 * Sentence punctuation helpers shared by the sentence-based exercises (Blanks,
 * Mix). The closing mark of a sentence ("?", "!", "…") belongs to the
 * SENTENCE, not to its last word: keeping it attached to a token made the
 * prompt show "Salut, ça va" — a statement, which invites answers like Oui /
 * Non — while the checked sentence still said "Salut, ça va ?". Splitting it
 * off lets the prompt and the answer show it.
 *
 * @module app/shared/sentence-marks
 */

/** Closing marks that end a sentence, longest first. */
export const END_MARKS = ['?!', '!?', '?', '!', '…', '...', '.'] as const;

/**
 * Split a sentence's closing mark off its tokens: mutates `tokens` so the last
 * one loses the mark, and returns the mark (or ''). A token that is ONLY the
 * mark is dropped, so listing "?" as its own word cannot duplicate it.
 */
export function takeEndMark(tokens: string[]): string {
  if (tokens.length === 0) return '';
  const last = tokens[tokens.length - 1];
  for (const mark of END_MARKS) {
    if (!last.endsWith(mark)) continue;
    const trimmed = last.slice(0, -mark.length).trimEnd();
    if (trimmed) { tokens[tokens.length - 1] = trimmed; return mark; }
    tokens.pop();
    return mark;
  }
  return '';
}

/** The closing mark anywhere in the sentence tokens ('' when it has none). The
 *  mark may ride on the blank's own word: "Salut, ça va ?" tokenises as
 *  ['Salut,', 'ça', 'va ?'], with the key as the first token. */
export function endMarkOf(tokens: string[]): string {
  for (const token of tokens) {
    for (const mark of END_MARKS) {
      if (token.trimEnd().endsWith(mark)) return mark;
    }
  }
  return '';
}

/** The token without its closing mark and trailing punctuation: "va ?" → "va",
 *  and a token that is ONLY the mark → "". */
export function stripEndMark(token: string): string {
  return token.trim().replace(/\s*[.,!?;:…]+$/, '').trim();
}

/** The tokens as plain words, without closing marks and without empty entries. */
export function wordsWithoutMark(tokens: string[]): string[] {
  return tokens.map(stripEndMark).filter(Boolean);
}

/**
 * Join sentence words the way they are displayed, with the closing mark
 * attached: `['Salut,', 'ça', 'va'] + '?'` → `"Salut, ça va?"`.
 */
export function joinSentence(tokens: string[], mark = ''): string {
  return tokens.map(t => t.trimEnd()).filter(Boolean).join(' ') + mark;
}