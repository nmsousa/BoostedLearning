/**
 * Grammar hub data: every authored Explore+ rule, grouped by CEFR band, in
 * curriculum order. Pure data shaping (no Angular) so it can be tested.
 *
 * @module app/grammar
 */
import { BANDS } from '../maps/explore-plus/lessons/lesson-types';
import type { LessonBand } from '../maps/explore-plus/lessons/lesson-types';
import { GRAMMAR_POINTS } from '../maps/explore-plus/lessons/grammar';
import { LESSONS, levelOfLesson } from '../maps/explore-plus/lessons/lessons';
import { BAND_SLOTS } from '../maps/explore-plus/lessons/lessons';

export interface GrammarCard {
  id: string;
  title: string;
  explanation: string;
  examples: string[];
  /** Where it is taught ("A1 · Lesson 3 — At the café"). */
  lessonLabel: string;
  /** Lowercased title + text + examples, for search. */
  haystack: string;
}

export interface GrammarSection {
  id: LessonBand;
  cefr: string;
  nameKey: string;
  hue: number;
  points: GrammarCard[];
}

/** The rules a beginner should meet first, offered as shortcuts at the top. */
export const START_HERE: readonly string[] = [
  'subject-pronouns-je-tu-vous',
  'greetings-and-register',
  'polite-requests-fixed-expressions',
  'noun-gender',
];

/**
 * Grammar ids of the most recently learned lessons, newest first. `completed`
 * holds the ids of passed lessons; only their points are considered, in
 * curriculum order, and the last `limit` are returned. Empty when none passed.
 */
export function recentGrammarIds(completed: ReadonlySet<string>, limit = 4): string[] {
  const order = new Map(LESSONS.map((l, i) => [l.id, i]));
  return GRAMMAR_POINTS
    .filter(p => completed.has(p.lessonId))
    .sort((a, b) => (order.get(a.lessonId) ?? 0) - (order.get(b.lessonId) ?? 0))
    .slice(-limit)
    .map(p => p.id)
    .reverse();
}

/** Group the grammar points by band, bands and points in curriculum order. */
export function buildGrammarSections(): GrammarSection[] {
  const lessonsById = new Map(LESSONS.map(l => [l.id, l]));
  return BANDS.map(band => {
    const points: GrammarCard[] = GRAMMAR_POINTS
      .filter(p => p.band === band.id)
      .map(p => {
        const lesson = lessonsById.get(p.lessonId);
        const level = levelOfLesson(p.lessonId);
        const numberInBand = level > 0 ? ((level - 1) % BAND_SLOTS) + 1 : 0;
        const card: GrammarCard = {
          id: p.id,
          title: p.title,
          explanation: p.explanation,
          examples: p.examples,
          lessonLabel: numberInBand > 0
            ? `${band.cefr} · Lesson ${numberInBand} — ${lesson?.title ?? ''}`.trim()
            : band.cefr,
          haystack: [p.title, p.explanation, ...p.examples].join(' ').toLowerCase(),
        };
        return card;
      });
    return {
      id: band.id,
      cefr: band.cefr,
      nameKey: band.nameKey,
      hue: band.hue,
      points,
    };
  }).filter(s => s.points.length > 0);
}
