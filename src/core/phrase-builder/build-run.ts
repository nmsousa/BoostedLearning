/**
 * Build / Build+ session plan for Explore+ lessons (framework-independent).
 *
 * Two directions exist for the same sentence:
 *   - reverse ("easy"): the learning-language sentence is shown and the learner
 *     builds its English meaning;
 *   - forward ("hard"): the English is shown and the learner builds the
 *     learning-language sentence (the original Build game).
 *
 * `planBuildItems` orders the items of one game session; `BuildRun` tracks the
 * session progress, where a wrong answer earns only half credit for that
 * exercise and the other half is granted once the exercise is re-asked at the
 * end of the session (right or wrong). Each exercise is re-asked at most once.
 *
 * The progress bar has one slice per question actually shown, so a re-asked
 * exercise adds a slice instead of filling the bar before the session ends.
 */

/** Which mix of directions a lesson's session uses. */
export type BuildStage = 'easy' | 'mixed' | 'advanced' | 'hard';

/** One exercise of a session: a sentence index and its direction. */
export interface BuildItem {
  /** Index into the session's sentence list. */
  index: number;
  /** true = learning-language sentence shown, English built (the easier direction). */
  reverse: boolean;
}

/** Share of an exercise's credit granted on a wrong first attempt (the rest is granted on review). */
export const WRONG_FIRST_CREDIT = 0.5;

/** Display state of one planned exercise (independent of the half-credit score). */
export type BuildResult = 'correct' | 'wrong' | null;

interface BuildSlot<T> {
  item: T;
  /** Position in the original plan; reviews reuse it. */
  index: number;
  /** Position of this attempt's slice in `results` (reviews get a new one). */
  resultIndex: number;
  /** Slice reserved for the review of this exercise, if it will be re-asked. */
  reviewResultIndex?: number;
}

/**
 * Items for a session over `count` sentences.
 *  - easy:     every sentence, easier direction.
 *  - hard:     every sentence, harder direction.
 *  - mixed:    3 easier items, then the harder direction of the first 2 of the
 *              same sentences (1–2 items sit between a sentence's two versions).
 *  - advanced: like mixed, but sometimes (1 in 3) the harder direction comes first.
 *
 * `random` returns a value in [0, 1) and only matters for `advanced`.
 */
export function planBuildItems(
  count: number,
  stage: BuildStage,
  random: () => number = Math.random,
): BuildItem[] {
  const block = (n: number, reverse: boolean): BuildItem[] =>
    Array.from({ length: Math.max(0, Math.min(n, count)) }, (_v, index) => ({ index, reverse }));
  const mixed = (): BuildItem[] => [...block(3, true), ...block(2, false)];
  switch (stage) {
    case 'easy': return block(count, true);
    case 'hard': return block(count, false);
    case 'mixed': return mixed();
    case 'advanced': return random() < 1 / 3 ? [...block(3, false), ...block(2, true)] : mixed();
  }
}

/**
 * Walks through a session's items. Progress is 0–1: each first-try success
 * counts a full exercise; a wrong first attempt counts half and queues the
 * exercise for a single review at the end of the session, where the remaining
 * half is granted whatever the outcome.
 */
export class BuildRun<T> {
  private queue: BuildSlot<T>[];
  private pos = 0;
  private review: BuildSlot<T>[] = [];
  private reviewing = false;
  private credit = 0;
  private missed = false;
  private readonly total: number;
  private readonly results: BuildResult[];

  constructor(items: readonly T[]) {
    this.queue = items.map((item, index) => ({ item, index, resultIndex: index }));
    this.total = items.length || 1;
    this.results = items.map(() => null);
  }

  /** The exercise on screen, or null once the session is finished. */
  get current(): T | null { return this.queue[this.pos]?.item ?? null; }

  /** Number of questions shown in the session, including reviews. */
  get totalItems(): number { return this.results.length; }

  /** One display result per question, in the order the questions are played. */
  get resultList(): readonly BuildResult[] { return this.results; }

  /** How many questions have been checked (right or wrong). */
  get filled(): number { return this.results.filter(r => r !== null).length; }

  /**
   * Record how the current question looked when its result was shown. A review
   * writes to its own slice, so the bar never fills before the review is played.
   * This is display-only: scoring still uses the half-credit rules above.
   */
  recordResult(result: Exclude<BuildResult, null>): void {
    const slot = this.queue[this.pos];
    if (!slot) return;
    this.results[slot.resultIndex] = result;
    // A wrong first attempt will be re-asked, so reserve its slice now. Doing
    // it here (not only when the review starts) means the bar never fills on
    // the last answer while a review is still waiting.
    if (this.missed && !this.reviewing && slot.reviewResultIndex === undefined) {
      slot.reviewResultIndex = this.results.length;
      this.results.push(null);
    }
  }

  /** True while the failed exercises are being re-asked at the end. */
  get isReview(): boolean { return this.reviewing; }

  /** True once every exercise (and every review) has been completed. */
  get finished(): boolean { return this.current === null; }

  /** Session progress, 0–1. */
  get progress(): number { return Math.min(1, this.credit / this.total); }

  /** Record a wrong attempt on the current exercise (only the first one counts). */
  markWrong(): void { this.missed = true; }

  /**
   * Finish the current exercise and move on. Returns the next exercise, or null
   * when the session is over. Failed exercises are queued and re-asked once.
   */
  complete(): T | null {
    const slot = this.queue[this.pos];
    if (!slot) return null;
    if (this.reviewing) {
      this.credit += 1 - WRONG_FIRST_CREDIT;
    } else if (this.missed) {
      this.credit += WRONG_FIRST_CREDIT;
      this.review.push(slot);
    } else {
      this.credit += 1;
    }
    this.missed = false;
    this.pos++;
    if (this.pos >= this.queue.length && !this.reviewing && this.review.length) {
      // Every re-ask is another question in this session: give it a new slice
      // so the bar still has room when the first pass is over.
      const reviews = this.review;
      this.queue = reviews.map(slot => {
        let resultIndex = slot.reviewResultIndex;
        if (resultIndex === undefined) {
          resultIndex = this.results.length;
          this.results.push(null);
        }
        return { ...slot, resultIndex };
      });
      this.review = [];
      this.pos = 0;
      this.reviewing = true;
    }
    return this.current;
  }
}
