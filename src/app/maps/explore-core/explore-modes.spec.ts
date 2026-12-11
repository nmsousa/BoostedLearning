import { describe, it, expect } from 'vitest';
import type { ParamMap } from '@angular/router';
import {
  EXPLORE_MODES, FLASHCARDS_REVIEW_MODE, REQUIRED_GAMES, GAME_COUNT, GAME_GROUPS, GAME_ORDER, isGameMode,
  tierProgress, modeStates, isModePassed, modeMinutes, type ExploreModeDef,
} from './explore-modes';
import { LESSON_URL_MODES, lessonExerciseUrl, lessonLevelUrl, lessonUrlMode } from '../explore-plus/lesson-route';
import { journeyBackUrl, exploreOriginUrl } from '../journey/journey-back';
import { topicLevelsUpTo, themeLevelOf } from './explore-curriculum';

/** Stand-in for Angular's convertToParamMap (that module needs JIT in this runner). */
const paramMap = (params: Record<string, string>): ParamMap => ({
  keys: Object.keys(params),
  has: (k: string) => k in params,
  get: (k: string) => params[k] ?? null,
  getAll: (k: string) => (k in params ? [params[k]] : []),
});

/** A `passed` predicate from a list of mode ids. */
const passing = (ids: string[]) => (m: ExploreModeDef) => ids.includes(m.id);
const GAMES = EXPLORE_MODES.filter(isGameMode).map(m => m.id);

const REQUIRED = EXPLORE_MODES.filter(m => isGameMode(m) && !m.optional).map(m => m.id);

describe('level completion rule (Learn + the 6 required games)', () => {
  it('has Learn plus 9 games; the 3 optional games (2 audio + Sentence Builder) do not gate, the other 6 are required', () => {
    expect(REQUIRED_GAMES).toBe(6);
    expect(REQUIRED).toEqual(['quiz', 'match', 'write', 'builder', 'blanks', 'mix']);
    expect(GAME_COUNT).toBe(9);
    expect(GAMES).toContain('blanks');
    expect(GAMES).not.toContain('builder-plus');
    expect(EXPLORE_MODES.filter(m => !isGameMode(m)).map(m => m.id)).toEqual(['learn']);
  });

  it('is incomplete with nothing passed', () => {
    const p = tierProgress(passing([]));
    expect(p.complete).toBe(false);
    expect(p.percent).toBe(0);
  });

  it('is incomplete with Learn + only 5 required games', () => {
    const p = tierProgress(passing(['learn', ...REQUIRED.slice(0, 5)]));
    expect(p.complete).toBe(false);
    expect(p.gamesDone).toBe(5);
    expect(p.percent).toBe(86);   // 6 of 7 steps
  });

  it('is complete with Learn + the 6 required games, in any order', () => {
    // Deliberately reversed, to show the order doesn't matter.
    const p = tierProgress(passing(['learn', ...[...REQUIRED].reverse()]));
    expect(p.complete).toBe(true);
    expect(p.percent).toBe(100);
  });

  it('optional audio games never gate completion, and do not count as required', () => {
    const p = tierProgress(passing(['learn', 'match-audio', 'quiz-audio', ...REQUIRED.slice(0, 5)]));
    expect(p.complete).toBe(false);
    expect(p.gamesDone).toBe(5);
  });

  it('needs Learn: all games alone do not complete a level', () => {
    const p = tierProgress(passing(GAMES));
    expect(p.complete).toBe(false);
    expect(p.learnDone).toBe(false);
  });

  it('never pushes past 100%', () => {
    const p = tierProgress(passing(['learn', ...GAMES]));
    expect(p.gamesDone).toBe(6);
    expect(p.complete).toBe(true);
    expect(p.percent).toBe(100);
  });
});

describe('game groups drive the "next activity" order', () => {
  it('lists every game exactly once, in the order the level page shows them', () => {
    const onPage = (id: string) => (GAMES as string[]).includes(id);
    const grouped: string[] = GAME_GROUPS.flatMap(g => g.ids).filter(onPage);
    expect(grouped).toEqual((GAME_ORDER as string[]).filter(onPage));
    expect([...grouped].sort()).toEqual([...(GAMES as string[])].sort());
    expect(new Set(grouped).size).toBe(grouped.length);
    expect(grouped).toHaveLength(GAME_COUNT);
  });

  it('uses the requested lesson order: Learn, Quiz, Match, Match Audio, Write, Builder, Sentence Builder, Blanks, Mix', () => {
    expect(EXPLORE_MODES.map(m => m.id)).toEqual([
      'learn', 'quiz', 'match', 'match-audio', 'quiz-audio', 'write', 'builder', 'sentence-builder', 'blanks', 'mix',
    ]);
    expect(GAME_ORDER.indexOf('quiz')).toBeLessThan(GAME_ORDER.indexOf('match'));
    expect(GAME_ORDER.indexOf('match')).toBeLessThan(GAME_ORDER.indexOf('match-audio'));
    expect(GAME_ORDER.indexOf('match-audio')).toBeLessThan(GAME_ORDER.indexOf('write'));
  });
});

describe('mode states', () => {
  const idx = (id: string) => EXPLORE_MODES.findIndex(m => m.id === id);

  it('before Learn: Learn is playable, the games are locked', () => {
    const s = modeStates(passing([]));
    expect(s[idx('learn')]).toBe('active');
    for (const g of GAMES) expect(s[idx(g)]).toBe('locked');
  });

  it('after Learn: every game is open at once (any order), passed ones are done', () => {
    const s = modeStates(passing(['learn', 'write']));
    expect(s[idx('learn')]).toBe('done');
    expect(s[idx('write')]).toBe('done');
    for (const g of GAMES.filter(g => g !== 'write')) expect(s[idx(g)]).toBe('active');
  });

  it('an unauthored tier locks everything', () => {
    expect(modeStates(passing(['learn']), false).every(x => x === 'locked')).toBe(true);
  });
});

describe('map return route', () => {
  it('an exercise started from the Explore list returns to the list', () => {
    expect(journeyBackUrl(paramMap({ from: 'explore' }))).toBe('/practice/explore');
    expect(exploreOriginUrl()).toBe('/practice/explore');
  });

  it('an unknown `from` goes to the practice home', () => {
    expect(journeyBackUrl(paramMap({ from: 'tier-detail' }))).toBe('/practice');
  });
});

describe('lesson URLs', () => {
  it('builds the level and exercise URLs from the lesson id', () => {
    expect(lessonLevelUrl('a1-01')).toBe('/practice/fr/lessons/a1-01');
    expect(lessonExerciseUrl('a1-01', 'quiz')).toBe('/practice/fr/lessons/a1-01/quiz');
  });

  it('maps every activity to its progress mode', () => {
    expect(LESSON_URL_MODES.quiz).toBe('explore-quiz');
    expect(LESSON_URL_MODES['sentence-builder']).toBe('explore-sentence-builder');
  });

  it('every authored Explore mode has a URL segment and none mentions Journey', () => {
    for (const m of [...EXPLORE_MODES, FLASHCARDS_REVIEW_MODE]) {
      expect(lessonUrlMode(m.mode), m.mode).not.toBeNull();
      expect(m.mode.startsWith('explore-'), m.mode).toBe(true);
    }
  });
});

describe('topicLevelsUpTo (same-topic wrong answers)', () => {
  it('Core level N → Core levels 1..N', () => {
    expect(topicLevelsUpTo(1)).toEqual([1]);
    expect(topicLevelsUpTo(3)).toEqual([1, 2, 3]);
  });

  it('a theme level → that theme\'s own earlier levels only (never Core or other themes)', () => {
    // Theme #0 tier 2 and theme #1 tier 3.
    expect(topicLevelsUpTo(themeLevelOf(0, 2))).toEqual([themeLevelOf(0, 1), themeLevelOf(0, 2)]);
    expect(topicLevelsUpTo(themeLevelOf(1, 3))).toEqual([themeLevelOf(1, 1), themeLevelOf(1, 2), themeLevelOf(1, 3)]);
  });

  it('is empty for levels outside the Explore layout', () => {
    expect(topicLevelsUpTo(0)).toEqual([]);
    expect(topicLevelsUpTo(-4)).toEqual([]);
    expect(topicLevelsUpTo(99999)).toEqual([]);
  });
});

describe('isModePassed (an activity stays completed once you earn a star)', () => {
  it('counts the BEST result: a 2-star play passes even when the average of all plays is low', () => {
    // e.g. three weak 40% plays then a 2-star play: average 52%, best = 2 stars.
    expect(isModePassed({ bestStars: 2, bestScore: 52 })).toBe(true);
  });
  it('passes on a 1-star best', () => {
    expect(isModePassed({ bestStars: 1, bestScore: 30 })).toBe(true);
  });
  it('still accepts old records that only have a score', () => {
    expect(isModePassed({ bestScore: 50 })).toBe(true);
    expect(isModePassed({ bestScore: 49 })).toBe(false);
  });
  it('is not passed with no stars and a low score, or no record at all', () => {
    expect(isModePassed({ bestStars: 0, bestScore: 40 })).toBe(false);
    expect(isModePassed(undefined)).toBe(false);
  });
});

describe('modeMinutes (time estimates on the level page)', () => {
  it('gives every activity a positive, sane estimate', () => {
    for (const m of EXPLORE_MODES) {
      expect(modeMinutes(m.id), m.id).toBeGreaterThanOrEqual(1);
      expect(modeMinutes(m.id), m.id).toBeLessThanOrEqual(10);
    }
  });
  it('falls back for an unknown mode id instead of returning NaN', () => {
    expect(modeMinutes('nope')).toBe(3);
  });
});
