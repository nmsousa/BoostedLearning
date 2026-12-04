import { describe, expect, it } from 'vitest';
import { stripGlossNotes } from './gloss-text';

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
