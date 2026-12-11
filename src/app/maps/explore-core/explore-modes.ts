/**
 * Lesson modes — the activities a level contains: a Learn step, then 8 games
 * (quiz, match, match-audio, quiz-audio, write, builder, blanks, mix).
 * A level is complete when Learn is done and the 6 REQUIRED games are passed, in any
 * order. The audio games are optional (see ExploreModeDef.optional); see tierProgress below.
 *
 * Flashcards (flip) is not one of them: it's offered as OPTIONAL review (see
 * FLASHCARDS_REVIEW_MODE) and never gates level completion.
 *
 * Each mode owns its progress namespace (`explore-<mode>`) under the lesson
 * deck, so an activity's result is tracked independently of the others and of
 * Journey+/++.
 *
 * Exercise URLs are built from the mode id by `lesson-route.ts`.
 *
 * @module app/maps/explore-core
 */
import type { PracticeMode } from '../../services/vocabulary.service';

export interface ExploreModeDef {
  /** Stable id / order key. */
  id: 'learn' | 'flip' | 'quiz' | 'write' | 'match' | 'match-audio' | 'quiz-audio' | 'builder' | 'sentence-builder' | 'blanks' | 'mix';
  /** Progress namespace (independent per mode). */
  mode: PracticeMode;
  /** Ionicon name for the mode node. */
  icon: string;
  /** i18n key for the mode label (reuses the shared journey.node.* keys). */
  labelKey: string;
  /** The home page's i18n key for this mode ('home.mode.quiz'); its '.desc' sibling
   *  is the one-line description. The level page shows the same name + description
   *  as the home card, so a mode reads the same everywhere. */
  homeKey: string;
  /** Home-card accent for the icon colour ('' = the default text colour). */
  accent: '' | 'write' | 'match' | 'match-audio' | 'quiz' | 'quiz-audio' | 'builder' | 'blanks';
  /** Optional games are extra practice: passing them never gates level completion
   *  (audio games need sound, and newer modes must not block existing progress). */
  optional?: true;
}

/** The modes of a level, in display order (Learn first, then the games). */
export const EXPLORE_MODES: readonly ExploreModeDef[] = [
  { id: 'learn',   mode: 'explore-learn',             icon: 'school-outline',      labelKey: 'journey.node.learn', homeKey: 'home.mode.learn', accent: '' },
  { id: 'quiz',    mode: 'explore-quiz',               icon: 'help',                labelKey: 'journey.node.quiz', homeKey: 'home.mode.quiz', accent: 'quiz' },
  { id: 'match',   mode: 'explore-match',             icon: 'git-compare-outline', labelKey: 'journey.node.match', homeKey: 'home.mode.match', accent: 'match' },
  { id: 'match-audio', mode: 'explore-match-audio',    icon: 'volume-high-outline', labelKey: 'journey.node.matchAudio', homeKey: 'home.mode.matchAudio', accent: 'match-audio', optional: true },
  // Quiz audio: hear the word, pick the word you heard (see quiz.page.ts audioMode).
  { id: 'quiz-audio', mode: 'explore-quiz-audio', icon: 'volume-high-outline', labelKey: 'journey.node.quizAudio', homeKey: 'home.mode.quizAudio', accent: 'quiz-audio', optional: true },
  { id: 'write',   mode: 'explore-write',      icon: 'create-outline',      labelKey: 'journey.node.write', homeKey: 'home.mode.write', accent: 'write' },
  { id: 'builder', mode: 'explore-builder', icon: 'construct-outline', labelKey: 'home.mode.audioBuilder', homeKey: 'home.mode.audioBuilder', accent: 'builder' },
  // Builder: build the sentence from blocks, then rebuild its translation in the other
  // language. Optional, so it never gates level completion for existing progress.
  { id: 'sentence-builder', mode: 'explore-sentence-builder', icon: 'construct-outline', labelKey: 'home.mode.builder', homeKey: 'home.mode.builder', accent: 'builder', optional: true },
  // Blanks: pick the missing word in a sentence (authored sentences in Explore+).
  { id: 'blanks',  mode: 'explore-blanks',           icon: 'reorder-four-outline', labelKey: 'home.mode.blanks', homeKey: 'home.mode.blanks', accent: 'blanks' },
  // Mix is the LAST node: a mixed session of the level's activities. It counts
  // toward tier completion like the others and is double-tap-completable (admin).
  { id: 'mix',     mode: 'explore-mix',                 icon: 'shuffle-outline',     labelKey: 'home.mode.mix', homeKey: 'home.mode.mix', accent: '' },
];

/**
 * Games grouped by the skill they train, in the order the level page shows
 * them. This is also the order "next activity" follows, so the game you are
 * sent to is always the next card on screen (Quiz → Match → Match audio →
 * Write → …), never a card from a later group.
 */
export const GAME_GROUPS: readonly { key: string; labelKey: string; ids: readonly string[] }[] = [
  { key: 'recall', labelKey: 'tier.group.recall', ids: ['quiz', 'match'] },
  { key: 'listening', labelKey: 'tier.group.listening', ids: ['match-audio', 'quiz-audio'] },
  { key: 'production', labelKey: 'tier.group.production', ids: ['write', 'builder', 'sentence-builder', 'blanks'] },
  { key: 'mix', labelKey: 'tier.group.mix', ids: ['mix'] },
];

/** Every game id in display order (Learn is handled separately). */
export const GAME_ORDER: readonly string[] = GAME_GROUPS.flatMap(g => g.ids);

// ── Completion rule ───────────────────────────────────────────────────────────
// A level is complete when its Learn step is done AND every REQUIRED game is passed
// — in ANY order. Optional games (audio games) and flashcards never gate completion.
// One shared rule so the Explore list, the lesson page and the grammar index never disagree.

/** Games that gate level completion: every game that is not optional. */
export const REQUIRED_GAMES = EXPLORE_MODES.filter(m => isGameMode(m) && !m.optional).length;

/** Learn is the teaching intro; every other mode is a "game". */
export function isGameMode(m: { id: string }): boolean { return m.id !== 'learn'; }

/** Number of game modes available per level, required and optional (8 today). */
export const GAME_COUNT = EXPLORE_MODES.filter(isGameMode).length;

/** Rough time a mode takes, for the "~4 min left" estimates on the level page. */
export const MODE_MINUTES: Record<ExploreModeDef['id'], number> = {
  learn: 3, flip: 2, quiz: 2, write: 3, match: 2, 'match-audio': 3, 'quiz-audio': 2,
  builder: 3, 'sentence-builder': 3, blanks: 3, mix: 4,
};

/** Estimated minutes for a mode id (unknown ids fall back to 3). */
export function modeMinutes(id: string): number {
  return MODE_MINUTES[id as ExploreModeDef['id']] ?? 3;
}

export type ModeState = 'done' | 'active' | 'locked';

/** A level's progress under the completion rule. */
export interface TierProgress {
  learnDone: boolean;
  /** Games passed so far (can exceed REQUIRED_GAMES: extras are optional). */
  gamesDone: number;
  gamesRequired: number;
  gamesTotal: number;
  /** Learn done AND gamesDone >= gamesRequired. */
  complete: boolean;
  /** 0–100: Learn + the required games, capped (extra games don't add). */
  percent: number;
}

/** Compute a level's progress; `passed(m)` says whether a mode is passed. */
export function tierProgress(passed: (m: ExploreModeDef) => boolean): TierProgress {
  const learnDone = EXPLORE_MODES.some(m => !isGameMode(m) && passed(m));
  const gamesDone = EXPLORE_MODES.filter(m => isGameMode(m) && !m.optional && passed(m)).length;
  const steps = 1 + REQUIRED_GAMES;
  const doneSteps = (learnDone ? 1 : 0) + Math.min(gamesDone, REQUIRED_GAMES);
  return {
    learnDone, gamesDone, gamesRequired: REQUIRED_GAMES, gamesTotal: GAME_COUNT,
    complete: learnDone && gamesDone >= REQUIRED_GAMES,
    percent: Math.round((doneSteps / steps) * 100),
  };
}

/**
 * Per-mode state, aligned with EXPLORE_MODES order: a passed mode is 'done'; Learn
 * is always playable; the games open once Learn is done (then ALL are open, in
 * any order). An unauthored tier locks everything.
 */
export function modeStates(passed: (m: ExploreModeDef) => boolean, authored = true): ModeState[] {
  const learnDone = EXPLORE_MODES.some(m => !isGameMode(m) && passed(m));
  return EXPLORE_MODES.map(m => {
    if (!authored) return 'locked';
    if (passed(m)) return 'done';
    return isGameMode(m) && !learnDone ? 'locked' : 'active';
  });
}

/**
 * Flashcards (flip) — OPTIONAL review, NOT part of the required sequence and
 * never counted toward level completion. Surfaced as a separate "Review"
 * action (e.g. on the Explore+ detail page).
 */
export const FLASHCARDS_REVIEW_MODE: ExploreModeDef = {
  id: 'flip', mode: 'explore-flip', icon: 'albums-outline', labelKey: 'journey.node.flip',
  homeKey: 'home.mode.flashcards', accent: '',
};

/** Minimum score for a mode to count as passed (= 1 star). */
const EXPLORE_PASS_SCORE = 50;   // = 1 star (shared/star-rules.ts)

/**
 * Whether a mode is PASSED, from its saved progress. It is the BEST result that
 * counts (1+ stars earned in any play), not the running average of every play:
 * `bestScore` is an average over all rounds, so earlier weak plays could keep a
 * later 2-star result from ever counting as completed. `bestStars` keeps the
 * best round, so once you've earned a star the mode stays done.
 */
export function isModePassed(p: { bestStars?: number; bestScore?: number } | undefined | null): boolean {
  return (p?.bestStars ?? 0) >= 1 || (p?.bestScore ?? 0) >= EXPLORE_PASS_SCORE;
}
