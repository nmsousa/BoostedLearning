/**
 * Progressive hints for Write mode.
 *
 * Pure, framework-independent. Builds the ordered hint stages for an answer.
 * The final stage is always the complete answer. Stages that would look the
 * same as the previous one are dropped.
 *
 * - Single word: masked letter prefixes (first letter, ~1/3, ~2/3, full).
 * - Sentence: word count, first word, first letter of each word,
 *   the first half of the words, full answer.
 *
 * Punctuation and word separators stay visible; only letters and digits are masked.
 */

export type WriteHintStage =
  | { kind: 'wordCount'; count: number }
  | { kind: 'mask'; mask: string };

const LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;

/** Split an answer into whitespace-separated words, each as code points. */
function tokenize(answer: string): string[][] {
  return answer
    .normalize('NFC')
    .split(/\s+/u)
    .filter((token) => token.length > 0)
    .map((token) => Array.from(token));
}

/**
 * Render a masked string. `reveal(wordIndex, charIndex)` decides which
 * letters are shown. Non-letters are always shown. Words are separated by a
 * double space so word boundaries stay visible.
 */
function renderMask(words: string[][], reveal: (wi: number, ci: number) => boolean): string {
  return words
    .map((chars, wi) =>
      chars
        .map((ch, ci) => (reveal(wi, ci) || !LETTER_OR_DIGIT.test(ch) ? ch : '_'))
        .join(''),
    )
    .join('  ');
}

/** Drop any mask that was already shown by an earlier stage. */
function dropRepeatedMasks(stages: WriteHintStage[]): WriteHintStage[] {
  const result: WriteHintStage[] = [];
  for (const stage of stages) {
    const repeated = result.some(
      (earlier) => earlier.kind === 'mask' && stage.kind === 'mask' && earlier.mask === stage.mask,
    );
    if (!repeated) result.push(stage);
  }
  return result;
}

function singleWordStages(chars: string[]): WriteHintStage[] {
  const letterPositions: number[] = [];
  chars.forEach((ch, index) => {
    if (LETTER_OR_DIGIT.test(ch)) letterPositions.push(index);
  });
  const total = letterPositions.length;
  if (total === 0) return [];

  // Number of letters revealed at each stage: first letter, ~1/3, ~2/3, all but the last letter, then all.
 const revealCounts = [1, Math.ceil(total / 3), Math.ceil((2 * total) / 3), Math.max(1, total - 1), total];
  const uniqueCounts = [...new Set(revealCounts)];

  return dropRepeatedMasks(
    uniqueCounts.map((count) => {
      const shown = new Set(letterPositions.slice(0, count));
      return { kind: 'mask', mask: renderMask([chars], (_wi, ci) => shown.has(ci)) } as WriteHintStage;
    }),
  );
}

function sentenceStages(words: string[][]): WriteHintStage[] {
  const halfWordCount = Math.ceil(words.length / 2);
  const firstLetterIndex = (chars: string[]) => chars.findIndex((ch) => LETTER_OR_DIGIT.test(ch));

  const masks = [
    // First word fully shown.
    renderMask(words, (wi) => wi === 0),
    // First letter of every word.
    renderMask(words, (wi, ci) => ci === firstLetterIndex(words[wi])),
    // First half of the words.
    renderMask(words, (wi) => wi < halfWordCount),
    // Everything except the last letter of the last word.
    renderMask(words, (wi, ci) => wi < words.length - 1 || ci < words[words.length - 1].length - 1),
    // Full answer.
    renderMask(words, () => true),
  ];

  const stages = masks.map((mask) => ({ kind: 'mask', mask }) as WriteHintStage);
  return [{ kind: 'wordCount', count: words.length }, ...dropRepeatedMasks(stages)];
}

/**
 * Ordered hint stages for an answer. Empty when the answer has no words.
 */
export function buildWriteHintStages(answer: string): WriteHintStage[] {
  const words = tokenize(answer);
  if (words.length === 0) return [];
  if (words.length === 1) return singleWordStages(words[0]);
  return sentenceStages(words);
}
