/**
 * Curriculum metadata and validation helpers.
 *
 * The current sequence is intentionally conservative: each lesson depends on
 * the previous lesson in its band. Future bands can define finer prerequisites.
 */
import { LESSONS } from './lessons';
import type { Lesson, LessonBand } from './lesson-types';

export interface CurriculumLesson {
  id: string;
  band: LessonBand;
  order: number;
  title: string;
  goal: string;
  prerequisites: string[];
  grammarPoints: string[];
  vocabulary: string[];
}

export const CURRICULUM: readonly CurriculumLesson[] = LESSONS.map((lesson, index) => ({
  id: lesson.id,
  band: lesson.band,
  order: index + 1,
  title: lesson.title,
  goal: lesson.goal,
  prerequisites: lesson.prerequisites ?? [],
  grammarPoints: lesson.grammarPoints ?? [],
  vocabulary: lesson.words.map(word => word.vocabularyId ?? word.fr),
}));

export interface CurriculumIssue {
  lessonId: string;
  message: string;
}

export function validateCurriculum(lessons: readonly Lesson[] = LESSONS): CurriculumIssue[] {
  const issues: CurriculumIssue[] = [];
  const byId = new Map(lessons.map(lesson => [lesson.id, lesson]));
  const positions = new Map(lessons.map((lesson, index) => [lesson.id, index]));

  for (const lesson of lessons) {
    for (const prerequisite of lesson.prerequisites ?? []) {
      if (!byId.has(prerequisite)) {
        issues.push({ lessonId: lesson.id, message: `Unknown prerequisite: ${prerequisite}` });
      } else if ((positions.get(prerequisite) ?? -1) >= (positions.get(lesson.id) ?? -1)) {
        issues.push({ lessonId: lesson.id, message: `Prerequisite must appear before lesson: ${prerequisite}` });
      }
    }
    for (const sentence of lesson.sentences) {
      // Two options are valid when the lesson teaches a closed set (un/une/des);
      // four remain the authored norm.
      const count = sentence.wrong.length;
      if (count < 2 || count > 3 || new Set(sentence.wrong).size !== count) {
        issues.push({ lessonId: lesson.id, message: `Sentence has invalid distractors: ${sentence.fr}` });
      }
    }
  }
  return issues;
}


/**
 * Deeper authoring checks for the content pipeline. Run this against the bands
 * being edited before publishing; it does not attempt to infer every grammar
 * or vocabulary item inside free-form example sentences.
 */
export function validateLessonContent(
  lessons: readonly Lesson[] = LESSONS,
  options: { minWords?: number; minSentences?: number } = {},
): CurriculumIssue[] {
  const minWords = options.minWords ?? 10;
  const minSentences = options.minSentences ?? 8;
  const issues: CurriculumIssue[] = [];
  const seenSentences = new Set<string>();

  for (const lesson of lessons) {
    if (lesson.words.length < minWords) {
      issues.push({ lessonId: lesson.id, message: `Expected at least ${minWords} words; found ${lesson.words.length}` });
    }
    if (lesson.sentences.length < minSentences) {
      issues.push({ lessonId: lesson.id, message: `Expected at least ${minSentences} sentences; found ${lesson.sentences.length}` });
    }

    const frenchWords = lesson.words.map(word => word.fr.trim().toLocaleLowerCase('fr'));
    if (new Set(frenchWords).size !== frenchWords.length) {
      issues.push({ lessonId: lesson.id, message: 'Duplicate French vocabulary entry' });
    }
    const englishWords = lesson.words.map(word => word.en.trim().toLocaleLowerCase('en'));
    if (new Set(englishWords).size !== englishWords.length) {
      issues.push({ lessonId: lesson.id, message: 'Duplicate English gloss; use a distinct gloss or merge the entry' });
    }

    for (const sentence of lesson.sentences) {
      const sentenceKey = sentence.fr.trim().toLocaleLowerCase('fr');
      if (seenSentences.has(sentenceKey)) {
        issues.push({ lessonId: lesson.id, message: `Duplicate sentence: ${sentence.fr}` });
      }
      seenSentences.add(sentenceKey);

      const tokens = sentence.fr.split(/\s+/).map(token =>
        token.toLocaleLowerCase('fr').replace(/^[.,!?;:()]+|[.,!?;:()]+$/g, ''),
      );
      const focus = sentence.key.toLocaleLowerCase('fr').replace(/^[.,!?;:()]+|[.,!?;:()]+$/g, '');
      if (!tokens.includes(focus)) {
        issues.push({ lessonId: lesson.id, message: `Focus key “${sentence.key}” is not a sentence token: ${sentence.fr}` });
      }
      const count = sentence.wrong.length;
      if (count < 2 || count > 3 || new Set(sentence.wrong).size !== count || sentence.wrong.some(value => /\s/.test(value.trim()))) {
        issues.push({ lessonId: lesson.id, message: `Distractors must be two or three distinct single tokens: ${sentence.fr}` });
      }
    }
  }
  return issues;
}
