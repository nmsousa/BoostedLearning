import { describe, it, expect } from 'vitest';
import { MixSessionService } from './mix-session.service';

/**
 * Regression tests for the Builder block bank: a word needed twice in the
 * phrase gets exactly two chips, never a third copy dressed up as a distractor,
 * and a sentence-initial capital never makes the same word look different.
 */
describe('MixSessionService builder bank', () => {
  const service = new MixSessionService();

  const build = (tokens: string[], distractors: string[]) =>
    (service as unknown as {
      builderItem(p: { tokens: string[]; en: string; target: string; distractors: string[] }): {
        tokens: string[]; bank: string[];
      } | null;
    }).builderItem({
      tokens,
      en: 'A coffee, a book.',
      target: 'Un café, un livre.',
      distractors,
    });

  it('normalises the sentence-initial capital in every block', () => {
    const item = build(['Un', 'café,', 'un', 'livre.'], ['table', 'fille']);
    expect(item?.tokens).toEqual(['un', 'café', 'un', 'livre']);
    expect(item?.bank).not.toContain('Un');
    expect(item?.bank).toContain('un');
  });

  it('never adds a duplicate distractor for a word already in the phrase', () => {
    const item = build(['A', 'coffee,', 'a', 'book.'], ['a', 'table', 'girl']);
    // The phrase needs two "a" chips; the distractor must not add a third.
    expect(item?.bank.filter(w => w.toLowerCase() === 'a')).toHaveLength(2);
    // And the other distractors stay unique.
    expect(item?.bank.filter(w => w.toLowerCase() === 'table')).toHaveLength(1);
  });

  it('never repeats a distractor twice, even with different casing', () => {
    const item = build(['Un', 'café,', 'un', 'livre.'], ['Table', 'table', 'TABLE']);
    expect(item?.bank.filter(w => w.toLowerCase() === 'table')).toHaveLength(1);
  });
});
