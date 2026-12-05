/**
 * Word bank for Audio Builder.
 *
 * The learner sees the exact sentence tokens plus a few plausible distractor
 * words, all shuffled. Kept pure so the (important) "every token is present"
 * rule can be tested without Angular.
 *
 * @module core/phrase-builder
 */

/** Fisher-Yates shuffle. The random source is injectable for deterministic tests. */
export function shuffleWords<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Build the shuffled bank: every target token (including duplicates like the
 * two "une" in "une table et une chaise") plus up to four unique distractors.
 */
export function buildAudioBank(
  tokens: readonly string[],
  pool: readonly string[],
  random: () => number = Math.random,
): string[] {
  const inPhrase = new Set(tokens.map(t => t.toLowerCase()));
  const seen = new Set(inPhrase);
  const extras: string[] = [];
  for (const word of shuffleWords(pool, random)) {
    const key = word.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    extras.push(word);
  }
  const wanted = Math.max(2, Math.min(4, Math.ceil(tokens.length / 2)));
  return shuffleWords([...tokens, ...extras.slice(0, wanted)], random);
}
