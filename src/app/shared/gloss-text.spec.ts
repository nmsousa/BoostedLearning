import { describe, expect, it } from 'vitest';
import { stripGlossNotes, uniqueByShownGloss } from './gloss-text';

describe('stripGlossNotes', () => {
  it('removes annotation-only parentheticals', () => {
    expect(stripGlossNotes('your name is (polite)')).toBe('your name is');
    expect(stripGlossNotes('you are (informal)')).toBe('you are');
    expect(stripGlossNotes('friends (plural)')).toBe('friends');
    expect(stripGlossNotes('tall / big (masculine)')).toBe('tall / big');
    expect(stripGlossNotes('the (m. plural)')).toBe('the');
    expect(stripGlossNotes('your (formal / plural)')).toBe('your');
  });

  it('keeps ordinary parentheticals that are not grammar notes', () => {
    expect(stripGlossNotes('this / that (before a vowel)')).toBe('this / that (before a vowel)');
    expect(stripGlossNotes('to wait (mass)')).toBe('to wait (mass)');
    expect(stripGlossNotes('ask (for a person)')).toBe('ask (for a person)');
  });
});

describe('uniqueByShownGloss', () => {
  it('keeps one item per visible label, dropping a note-only twin', () => {
    const words = ['which (masculine singular)', 'which (feminine singular)', 'to which', 'which (m.)'];
    expect(uniqueByShownGloss(words, w => w)).toEqual([
      'which (masculine singular)', 'to which',
    ]);
  });

  it('drops an empty label instead of showing a blank option', () => {
    expect(uniqueByShownGloss(['', '(masculine)', 'gloss'], w => w)).toEqual(['gloss']);
  });
});
