import { describe, expect, it } from 'vitest';
import { END_MARKS, endMarkOf, joinSentence, stripEndMark, takeEndMark } from './sentence-marks';

describe('takeEndMark', () => {
  it('splits the closing mark off the last word', () => {
    const tokens = ['Salut,', 'ça', 'va ?'];
    expect(takeEndMark(tokens)).toBe('?');
    expect(tokens).toEqual(['Salut,', 'ça', 'va']);
  });

  it('returns "" when the sentence does not end in a mark', () => {
    const tokens = ['Bonne nuit', '!'];
    expect(takeEndMark(tokens)).toBe('!');
    expect(tokens).toEqual(['Bonne nuit']);
    const plain = ['Il', 'y', 'a', 'une', 'table'];
    expect(takeEndMark(plain)).toBe('');
    expect(plain).toEqual(['Il', 'y', 'a', 'une', 'table']);
  });

  it('drops a token that is only the mark (never duplicates it)', () => {
    const tokens = ['Comment', 'ça', 'va', '?'];
    expect(takeEndMark(tokens)).toBe('?');
    expect(tokens).toEqual(['Comment', 'ça', 'va']);
  });

  it('takes the longest mark first', () => {
    const tokens = ['Vraiment ?!'];
    expect(END_MARKS[0]).toBe('?!');
    expect(takeEndMark(tokens)).toBe('?!');
    expect(tokens).toEqual(['Vraiment']);
  });

  it('handles a single-word sentence that is only the mark', () => {
    const tokens = ['?'];
    expect(takeEndMark(tokens)).toBe('?');
    expect(tokens).toEqual([]);
  });
});

describe('endMarkOf', () => {
  it('finds the mark wherever it rides', () => {
    expect(endMarkOf(['Salut,', 'ça', 'va ?'])).toBe('?');
    expect(endMarkOf(['Salut', 'ça', 'va'])).toBe('');
  });

  it('finds a mark on the FIRST token, which is where a question\'s key can sit', () => {
    // "Salut, ça va ?" tokenises with the mark on "va", the third token; a
    // sentence whose key opens it keeps the mark on that key only if the key is
    // also the last word. Scanning every token covers both.
    expect(endMarkOf(['Vraiment ?', 'd\'accord'])).toBe('?');
  });

  it('does not mistake an inner mark for the closing one', () => {
    expect(endMarkOf(['Où', 'va-t-il', '?'])).toBe('?');
    expect(endMarkOf(['Comment', 'ça', 'va'])).toBe('');
  });
});

describe('stripEndMark', () => {
  it('drops the mark and trailing punctuation', () => {
    expect(stripEndMark('va ?')).toBe('va');
    expect(stripEndMark('Bonne nuit!')).toBe('Bonne nuit');
    expect(stripEndMark('Salut,')).toBe('Salut');
    expect(stripEndMark('table.')).toBe('table');
  });
});

describe('joinSentence', () => {
  it('reattaches the mark without a space, so it reads like the authored sentence', () => {
    expect(joinSentence(['Salut,', 'ça', 'va'], '?')).toBe('Salut, ça va?');
    expect(joinSentence(['Salut,', 'ça', 'va'], '')).toBe('Salut, ça va');
  });

  it('never leaves a double space or a trailing space', () => {
    expect(joinSentence(['Une', 'table '], '!')).toBe('Une table!');
    expect(joinSentence([], '?')).toBe('?');
  });
});