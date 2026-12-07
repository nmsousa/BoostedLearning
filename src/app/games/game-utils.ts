/**
 * Shared helpers for the Playroom games (Ink Rush, Four Corners,
 * Constellation). Pure functions live here so the option/score rules can be
 * tested without mounting an Ionic page.
 */

export type Rng = () => number;

/** Fisher-Yates shuffle over a copy. */
export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function norm(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

function wordCount(value: string): number {
  return value.trim().split(/\s+/).filter(Boolean).length;
}

/**
 * Build the shuffled labels for a multiple-choice question.
 *
 * Distractors are de-duplicated case-insensitively and can never be one of
 * `forbidden` (every accepted meaning, the prompt itself, etc.). Options with
 * the same number of words as the answer are preferred, because a one-word
 * gloss next to a three-word gloss gives the answer away.
 */
export function buildChoiceLabels(
  correct: string,
  pool: readonly string[],
  count: number,
  options: { forbidden?: readonly string[]; rng?: Rng } = {},
): string[] {
  const wanted = Math.max(1, count);
  const banned = new Set<string>([correct, ...(options.forbidden ?? [])].map(norm));
  const seen = new Set<string>([norm(correct)]);
  const candidates: string[] = [];
  for (const raw of pool) {
    const label = raw.trim();
    if (!label || label === '—') continue;
    const key = norm(label);
    if (banned.has(key) || seen.has(key)) continue;
    seen.add(key);
    candidates.push(label);
  }

  const targetWords = wordCount(correct);
  const byDistance = new Map<number, string[]>();
  for (const label of candidates) {
    const distance = Math.abs(wordCount(label) - targetWords);
    const band = byDistance.get(distance) ?? [];
    band.push(label);
    byDistance.set(distance, band);
  }

  const picked: string[] = [];
  const rng = options.rng ?? Math.random;
  for (const distance of [...byDistance.keys()].sort((a, b) => a - b)) {
    picked.push(...shuffle(byDistance.get(distance)!, rng));
    if (picked.length >= wanted - 1) break;
  }

  return shuffle([correct, ...picked.slice(0, wanted - 1)], rng);
}

/** First-try accuracy, rounded. */
export function accuracyPercent(correct: number, total: number): number {
  return total > 0 ? Math.round((Math.max(0, correct) / total) * 100) : 0;
}

/**
 * Read the ?level= URL parameter. 0 (or a missing/invalid value) means quick
 * study, a positive number is a level and -1 is the admin test level.
 */
export function parseLevelParam(raw: string | null | undefined): number {
  const value = Number(raw ?? 0);
  return Number.isFinite(value) ? Math.trunc(value) : 0;
}

/** Split a list into boards of at most `size` items. */
export function chunk<T>(items: readonly T[], size: number): T[][] {
  if (size <= 0) return [];
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
