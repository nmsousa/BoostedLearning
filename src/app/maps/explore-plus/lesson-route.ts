/**
 * Explore lesson URLs.
 *
 * A lesson activity lives at `/practice/<lang>/lessons/<lessonId>/<mode>`
 * (e.g. `/practice/fr/lessons/a1-01/quiz`). The lesson id and language are the
 * only identifiers: the deck level is derived from the lesson id, and the level
 * page is `/practice/<lang>/lessons/<lessonId>`. Nothing here depends on deck
 * internals, so a URL can be validated (see exploreLessonGuard) before an
 * exercise opens.
 *
 * @module app/maps/explore-plus
 */
import type { ActivatedRoute } from '@angular/router';
import type { PracticeMode } from '../../services/vocabulary.service';
import { levelOfLesson } from './lessons/lessons';

/** Languages that have authored Explore lessons. */
export const LESSON_LANGS: readonly string[] = ['fr'];
/** Synthetic deck id prefix: `lesson-<lang>`. */
export const LESSON_DECK_PREFIX = 'lesson';

/** The URL segment of each Explore activity. */
export type LessonUrlMode =
  | 'learn' | 'flip' | 'quiz' | 'quiz-audio' | 'match' | 'match-audio'
  | 'write' | 'builder' | 'sentence-builder' | 'blanks' | 'mix';

/** URL segment → progress mode. */
export const LESSON_URL_MODES: Record<LessonUrlMode, PracticeMode> = {
  learn: 'explore-learn',
  flip: 'explore-flip',
  quiz: 'explore-quiz',
  'quiz-audio': 'explore-quiz-audio',
  match: 'explore-match',
  'match-audio': 'explore-match-audio',
  write: 'explore-write',
  builder: 'explore-builder',
  'sentence-builder': 'explore-sentence-builder',
  blanks: 'explore-blanks',
  mix: 'explore-mix',
};

/** Progress mode → URL segment (null for modes with no lesson route). */
export function lessonUrlMode(mode: string): LessonUrlMode | null {
  const hit = (Object.entries(LESSON_URL_MODES) as [LessonUrlMode, PracticeMode][])
    .find(([, m]) => m === mode);
  return hit?.[0] ?? null;
}

/** The lesson's level page. */
export function lessonLevelUrl(lessonId: string, lang = 'fr'): string {
  return `/practice/${lang}/lessons/${lessonId}`;
}

/** One activity of a lesson. */
export function lessonExerciseUrl(lessonId: string, mode: LessonUrlMode, lang = 'fr'): string {
  return `${lessonLevelUrl(lessonId, lang)}/${mode}`;
}

/** The synthetic deck that holds a language's lesson words. */
export function lessonDeckId(lang: string): string {
  return `${LESSON_DECK_PREFIX}-${lang}`;
}

/** What an exercise page needs to run a lesson activity. */
export interface LessonRouteContext {
  lang: string;
  lessonId: string;
  deckId: string;
  /** Deck level derived from the lesson id (never taken from the URL). */
  level: number;
  mode: PracticeMode;
  backUrl: string;
}

/**
 * Read a lesson exercise route, or null when the page was opened outside the
 * `/practice/<lang>/lessons/...` shape (Practice, Journey+, ...).
 */
export function readLessonRoute(route: ActivatedRoute): LessonRouteContext | null {
  const lessonId = route.snapshot.paramMap.get('lessonId');
  if (!lessonId) return null;
  const lang = route.snapshot.paramMap.get('lang') ?? '';
  if (!LESSON_LANGS.includes(lang)) return null;
  const level = levelOfLesson(lessonId);
  const mode = route.snapshot.data['lessonMode'] as PracticeMode | undefined;
  if (!level || !mode) return null;
  return {
    lang,
    lessonId,
    deckId: lessonDeckId(lang),
    level,
    mode,
    backUrl: lessonLevelUrl(lessonId, lang),
  };
}
