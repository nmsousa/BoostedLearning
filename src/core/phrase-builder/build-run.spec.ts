import { describe, it, expect } from 'vitest';
import { planBuildItems, BuildRun, type BuildItem } from './build-run';

const never = () => 0.99; // advanced: always the mixed plan
const always = () => 0.0; // advanced: always the hard-first plan

describe('planBuildItems', () => {
  it('easy: every sentence in the easier direction', () => {
    expect(planBuildItems(3, 'easy')).toEqual([
      { index: 0, reverse: true }, { index: 1, reverse: true }, { index: 2, reverse: true },
    ]);
  });

  it('hard: every sentence in the harder direction', () => {
    expect(planBuildItems(2, 'hard')).toEqual([
      { index: 0, reverse: false }, { index: 1, reverse: false },
    ]);
  });

  it('mixed: easier first, then the harder version of the same sentences', () => {
    expect(planBuildItems(5, 'mixed')).toEqual([
      { index: 0, reverse: true }, { index: 1, reverse: true }, { index: 2, reverse: true },
      { index: 0, reverse: false }, { index: 1, reverse: false },
    ]);
  });

  it('mixed: 1–2 items sit between a sentence\'s easy and hard versions', () => {
    const items = planBuildItems(5, 'mixed');
    const easy0 = items.findIndex(i => i.index === 0 && i.reverse);
    const hard0 = items.findIndex(i => i.index === 0 && !i.reverse);
    expect(hard0 - easy0 - 1).toBeGreaterThanOrEqual(1);
    expect(hard0 - easy0 - 1).toBeLessThanOrEqual(2);
  });

  it('advanced: usually mixed, sometimes the harder direction first', () => {
    expect(planBuildItems(5, 'advanced', never)).toEqual(planBuildItems(5, 'mixed'));
    const first: BuildItem = planBuildItems(5, 'advanced', always)[0];
    expect(first).toEqual({ index: 0, reverse: false });
  });

  it('caps sentence indices at the available sentences', () => {
    expect(planBuildItems(1, 'mixed').every(i => i.index === 0)).toBe(true);
    expect(planBuildItems(0, 'mixed')).toEqual([]);
  });
});

describe('BuildRun', () => {
  it('gives full credit for first-try successes', () => {
    const run = new BuildRun(['a', 'b']);
    expect(run.current).toBe('a');
    expect(run.complete()).toBe('b');
    expect(run.progress).toBeCloseTo(0.5);
    expect(run.complete()).toBeNull();
    expect(run.finished).toBe(true);
    expect(run.progress).toBe(1);
  });

  it('a wrong first attempt gives half credit until review', () => {
    const run = new BuildRun(['a', 'b']);
    run.markWrong();
    run.complete();
    expect(run.progress).toBeCloseTo(0.25);
    expect(run.current).toBe('b');
  });

  it('re-asks failed exercises once at the end and grants the rest', () => {
    const run = new BuildRun(['a', 'b']);
    run.markWrong();
    run.complete(); // a missed → queued for review (0.5 of 2)
    expect(run.progress).toBeCloseTo(0.25);
    expect(run.complete()).toBe('a'); // b right (+1) → review of a
    expect(run.isReview).toBe(true);
    expect(run.progress).toBeCloseTo(0.75);
    run.markWrong(); // wrong again in review: no further penalty, no re-ask
    expect(run.complete()).toBeNull();
    expect(run.finished).toBe(true);
    expect(run.progress).toBe(1);
  });

  it('does not re-ask an exercise that was right first time', () => {
    const run = new BuildRun(['a']);
    expect(run.complete()).toBeNull();
    expect(run.isReview).toBe(false);
    expect(run.progress).toBe(1);
  });

  it('adds a slice for a re-asked exercise so the bar is never full early', () => {
    const run = new BuildRun(['a', 'b']);
    expect(run.totalItems).toBe(2);
    expect(run.filled).toBe(0);

    run.markWrong();
    run.recordResult('wrong');
    // The review slice is reserved as soon as the wrong result is recorded, so
    // the bar already knows about the extra question.
    expect(run.totalItems).toBe(3);
    expect(run.filled).toBe(1);
    expect(run.resultList).toEqual(['wrong', null, null]);
    run.complete();

    run.recordResult('correct');
    run.complete(); // b right → a is queued for review
    expect(run.totalItems).toBe(3);
    expect(run.filled).toBe(2);
    expect(run.resultList).toEqual(['wrong', 'correct', null]);
    expect(run.current).toBe('a');
    expect(run.isReview).toBe(true);

    // The first pass filled every original slice, but the review still has an
    // empty slice of its own, so the bar is not full while more work remains.
    expect(run.filled).toBeLessThan(run.totalItems);

    run.recordResult('correct');
    run.complete();
    expect(run.resultList).toEqual(['wrong', 'correct', 'correct']);
    expect(run.filled).toBe(run.totalItems);
    expect(run.finished).toBe(true);
  });
});
