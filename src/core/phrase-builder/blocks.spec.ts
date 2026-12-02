import { describe, it, expect } from 'vitest';
import { blockWord, blockTokens, stripNotes } from './blocks';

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
  it('never leaves a broken note like "(tu" in the bank', () => {
    expect(blockTokens('Do you speak Spanish? (tu)'.split(/\s+/))).toEqual(['Do', 'you', 'speak', 'Spanish']);
    expect(blockTokens(['you', '(tu', 'speak'])).toEqual(['you', 'speak']);
  });

  it('drops notes that belong to a word', () => {
    expect(blockTokens(['your', '(formal)', 'word)', 'house'])).toEqual(['your', 'house']);
  });
});

describe('stripNotes', () => {
  it('removes parenthetical annotations and tidies spaces', () => {
    expect(stripNotes('Do you speak Spanish? (tu)')).toBe('Do you speak Spanish?');
    expect(stripNotes('you (plural / formal)')).toBe('you');
    expect(stripNotes('(tu)')).toBe('');
  });
});
