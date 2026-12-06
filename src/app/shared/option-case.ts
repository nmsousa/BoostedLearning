/**
 * Case rules for multiple-choice answer options.
 *
 * An option is shown in the word's own form, so proper nouns and words that are
 * always capitalised ("Paris", "Marie") keep their capital. The only capital an
 * option ever gains is the one the sentence slot requires: when the blank opens
 * the sentence, EVERY option gets it. Sharing that capital is what stops the
 * sentence-initial answer ("Une femme parle ici.") from being the only
 * capitalised option and giving itself away.
 */

/** The capital a word needs when it opens the sentence it fills. */
export function sentenceInitial(word: string): string {
  if (!word) return word;
  return word.charAt(0).toLocaleUpperCase() + word.slice(1);
}

/**
 * How an option is shown: the word as authored (proper nouns keep their
 * capital), or with the sentence's opening capital when it fills the first
 * slot. That capital is applied to every option, never to the answer alone.
 */
export function optionLabel(word: string, opensSentence = false): string {
  return opensSentence ? sentenceInitial(word) : word;
}
