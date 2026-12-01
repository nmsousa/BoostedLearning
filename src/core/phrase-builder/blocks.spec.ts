import { describe, it, expect } from 'vitest';
import { blockWord, blockTokens } from './blocks';

describe('blockWord', () => {
  it('strips trailing sentence punctuation', () => {
    expect(blockWord('old.')).toBe('old');
    expect(blockWord('really?')).toBe('really');
    expect(blockWord('wait!...')).toBe('wait');
  });
  it('keeps elisions and inner punctuation', () => {
    expect(blockWord("l'")).toBe("l'");
    expect(blockWord("aujourd'hui")).toBe("aujourd'hui");
    expect(blockWord('Bonjour')).toBe('Bonjour');
  });
});

describe('blockTokens', () => {
  it('drops blocks that are only punctuation', () => {
    expect(blockTokens(['Elle', 'a', 'quinze', 'ans', '.'])).toEqual(['Elle', 'a', 'quinze', 'ans']);
  });
});
