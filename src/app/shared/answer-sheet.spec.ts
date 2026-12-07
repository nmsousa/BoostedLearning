import { describe, expect, it } from 'vitest';
import { splitAround } from './answer-sheet.component';

describe('splitAround', () => {
  it('splits the sentence around the answer word', () => {
    expect(splitAround('Une femme regarde un homme', 'un')).toEqual({
      before: 'Une femme regarde', after: 'homme',
    });
  });

  it('finds the word whatever its case (a slot capitalises the sentence-initial one)', () => {
    expect(splitAround('Une femme regarde un homme', 'Une')).toEqual({
      before: '', after: 'femme regarde un homme',
    });
  });

  it('returns null when the word is not in the sentence', () => {
    expect(splitAround('Une femme regarde un homme', 'le')).toBeNull();
  });

  it('returns null without a sentence or an answer', () => {
    expect(splitAround(null, 'un')).toBeNull();
    expect(splitAround('Une femme regarde un homme', null)).toBeNull();
    expect(splitAround('', '')).toBeNull();
  });
});
