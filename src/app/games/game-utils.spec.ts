import { describe, expect, it } from 'vitest';
import {
  accuracyPercent, buildChoiceLabels, chunk, parseLevelParam, shuffle,
} from './game-utils';
import { PLAYROOM_GAME_MODES, PLAYROOM_GAMES, parsePlayroomGame } from './playroom-games';

describe('shuffle', () => {
  it('keeps every item and never mutates the input', () => {
    const input = [1, 2, 3, 4, 5, 6];
    const out = shuffle(input);
    expect(input).toEqual([1, 2, 3, 4, 5, 6]);
    expect([...out].sort()).toEqual([...input].sort());
  });

  it('is deterministic for a fixed rng', () => {
    const rng = () => 0;
    expect(shuffle([1, 2, 3], rng)).toEqual(shuffle([1, 2, 3], rng));
  });
});

describe('buildChoiceLabels', () => {
  const pool = ['the house', 'a car', 'water', 'a big green tree', 'the barn', 'bread'];

  it('always contains the correct label exactly once', () => {
    const labels = buildChoiceLabels('the house', pool, 4);
    expect(labels.filter(l => l === 'the house')).toHaveLength(1);
    expect(labels).toHaveLength(4);
    expect(new Set(labels).size).toBe(4);
  });

  it('prefers same-word-count distractors', () => {
    // 'the house' is 2 words: only 'the barn' matches. 1-word and 4-word
    // labels are only used once the matching band is exhausted.
    const labels = buildChoiceLabels('the house', pool, 2, { rng: () => 0 });
    expect(labels).toContain('the barn');
    expect(labels).not.toContain('a big green tree');
    expect(labels).not.toContain('water');
  });

  it('never reuses a forbidden meaning, case-insensitively', () => {
    const labels = buildChoiceLabels('House', ['HOUSE', 'house', 'car'], 3, { forbidden: ['castle'] });
    expect(labels.filter(l => l.toLowerCase() === 'house')).toHaveLength(1);
    expect(labels).not.toContain('castle');
  });

  it('drops empty labels and em dashes', () => {
    const labels = buildChoiceLabels('chat', ['', '   ', '—', 'chien'], 2);
    expect(labels).toContain('chien');
    expect(labels).not.toContain('');
    expect(labels).not.toContain('—');
  });

  it('degrades to fewer options when the pool is exhausted', () => {
    const labels = buildChoiceLabels('chat', ['chien'], 4);
    expect(labels).toHaveLength(2);
  });
});

describe('accuracyPercent', () => {
  it('rounds and never goes negative', () => {
    expect(accuracyPercent(4, 7)).toBe(57);
    expect(accuracyPercent(0, 0)).toBe(0);
    expect(accuracyPercent(-2, 5)).toBe(0);
    expect(accuracyPercent(6, 6)).toBe(100);
  });
});

describe('chunk', () => {
  it('splits into boards, keeping the remainder last', () => {
    expect(chunk([1, 2, 3, 4, 5, 6, 7], 5)).toEqual([[1, 2, 3, 4, 5], [6, 7]]);
    expect(chunk([], 5)).toEqual([]);
    expect(chunk([1, 2], 0)).toEqual([]);
  });
});

describe('parseLevelParam', () => {
  it('defaults to quick study and keeps real level numbers', () => {
    expect(parseLevelParam(null)).toBe(0);
    expect(parseLevelParam('')).toBe(0);
    expect(parseLevelParam('abc')).toBe(0);
    expect(parseLevelParam('3')).toBe(3);
    expect(parseLevelParam('-1')).toBe(-1);
    expect(parseLevelParam('2.9')).toBe(2);
  });
});

describe('playroom registry', () => {
  it('parses known games and ignores everything else', () => {
    expect(parsePlayroomGame('ink-rush')).toBe('ink-rush');
    expect(parsePlayroomGame('  Constellation ')).toBe('constellation');
    expect(parsePlayroomGame('four-corners')).toBe('four-corners');
    expect(parsePlayroomGame('bogus')).toBeNull();
    expect(parsePlayroomGame(null)).toBeNull();
  });

  it('scores every game under an existing progress namespace', () => {
    for (const game of PLAYROOM_GAMES) {
      expect(['write', 'quiz', 'match']).toContain(PLAYROOM_GAME_MODES[game]);
    }
  });
});
