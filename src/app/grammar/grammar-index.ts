/**
 * Grammar hub data: every authored Explore lesson rule, grouped by CEFR band, in
 * curriculum order. Pure data shaping (no Angular) so it can be tested.
 *
 * @module app/grammar
 */
import { BANDS } from '../maps/explore-plus/lessons/lesson-types';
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
  /** The CEFR level, used as the section id ("A1"). */
  id: string;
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

/**
 * Where the grammar hub's back button falls back to when there is no page
 * left in the Ionic stack.
 *
 * `/grammar` is a root route, so a hub opened from a lesson can end up as the
 * only view (deep link, restored session, a stack reset) and the back button
 * would otherwise fall back to Home. Callers pass their own URL in `?from=`;
 * only in-app absolute paths are accepted, so a crafted link can never
 * redirect the button to another host or scheme.
 */
export function grammarBackHref(from: string | null | undefined): string {
  if (!from || !from.startsWith('/') || from.startsWith('//')) return '/home';
  return from;
}

/**
 * Group the grammar points by CEFR level, levels and points in curriculum
 * order. Lesson numbers run continuously across a level's band, so A1 reads
 * Lesson 1–40 rather than restarting at Lesson 1.
 */
export function buildGrammarSections(): GrammarSection[] {
  const lessonsById = new Map(LESSONS.map(l => [l.id, l]));
  const cefrLevels = [...new Set(BANDS.map(b => b.cefr))];
  return cefrLevels.map(cefr => {
    const bands = BANDS.filter(b => b.cefr === cefr);
    const firstSlot = BANDS.findIndex(b => b.cefr === cefr) * BAND_SLOTS;
    const points: GrammarCard[] = GRAMMAR_POINTS
      .filter(p => bands.some(b => b.id === p.band))
      .map(p => {
        const lesson = lessonsById.get(p.lessonId);
        const level = levelOfLesson(p.lessonId);
        const numberInLevel = level > 0 ? level - firstSlot : 0;
        const card: GrammarCard = {
          id: p.id,
          title: p.title,
          explanation: p.explanation,
          examples: p.examples,
          lessonLabel: numberInLevel > 0
            ? `${cefr} · Lesson ${numberInLevel} — ${lesson?.title ?? ''}`.trim()
            : cefr,
          haystack: [p.title, p.explanation, ...p.examples].join(' ').toLowerCase(),
        };
        return card;
      });
    return {
      id: cefr,
      cefr,
      nameKey: bands[0].nameKey,
      hue: bands[0].hue,
      points,
    };
  }).filter(s => s.points.length > 0);
}
