import { describe, it, expect } from 'vitest';
import { buildWriteHintStages } from './write-hints';

const masks = (answer: string) =>
  buildWriteHintStages(answer).map((stage) => (stage.kind === 'mask' ? stage.mask : `#${stage.count}`));

describe('buildWriteHintStages', () => {
  it('returns no stages for an empty answer', () => {
    expect(buildWriteHintStages('')).toEqual([]);
    expect(buildWriteHintStages('   ')).toEqual([]);
  });

  it('reveals a single word in growing prefixes ending with the full word', () => {
    // 5 letters: 1, ceil(5/3)=2, ceil(10/3)=4, 5
    expect(masks('nodig')).toEqual(['n____', 'no___', 'nodi_', 'nodig']);
  });

  it('drops stages that repeat an earlier mask', () => {
    expect(masks('of')).toEqual(['o_', 'of']);
    expect(masks('a')).toEqual(['a']);
  });

  it('keeps punctuation and hyphens visible in single words', () => {
    // 8 letters: 1, ceil(8/3)=3, ceil(16/3)=6, 8
    expect(masks('peut-être')).toEqual(['p___-____', 'peu_-____', 'peut-êt__', 'peut-êtr_', 'peut-être']);
  });

  it('starts a sentence with its word count, then reveals the first word', () => {
    const stages = buildWriteHintStages('Je joue le football');
    expect(stages[0]).toEqual({ kind: 'wordCount', count: 4 });
    expect(stages[1]).toEqual({ kind: 'mask', mask: 'Je  ____  __  ________' });
  });

  it('keeps the first word visible once revealed', () => {
    const shown = masks('Je joue le football');
    expect(shown[1]).toBe('Je  ____  __  ________');
    for (const mask of shown.slice(2)) {
      expect(mask.startsWith('Je  ')).toBe(true);
    }
  });

  it('adds the first letter of every word, keeping the earlier reveal', () => {
    expect(masks('Je joue le football')).toContain('Je  j___  l_  f_______');
  });

  it('reveals the first half of the words in full, then all but the last letter', () => {
    const shown = masks('Je joue le football');
    expect(shown).toContain('Je  joue  l_  f_______');
    expect(shown).toContain('Je  joue  le  footbal_');
  });

  it('ends every sentence with the full answer', () => {
    expect(masks('Je joue le football').at(-1)).toBe('Je  joue  le  football');
    expect(masks('ne pas').at(-1)).toBe('ne  pas');
  });

  it('does not repeat a sentence mask already shown for a two-word answer', () => {
    const shown = masks('ne pas');
    expect(new Set(shown).size).toBe(shown.length);
    expect(shown).toEqual(['#2', 'ne  ___', 'ne  p__', 'ne  pa_', 'ne  pas']);
  });

  it('keeps a word-stage answer with no letters empty', () => {
    expect(buildWriteHintStages('?!')).toEqual([]);
  });
});
