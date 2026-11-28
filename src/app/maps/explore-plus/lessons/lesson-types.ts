/**
 * Explore+ lesson curriculum — content contract.
 *
 * The game-facing fields remain backwards compatible. The optional curriculum
 * metadata below is additive: existing A2–B2 lessons continue to load unchanged.
 */

export type LessonBand = 'pre-a1' | 'a1' | 'a2' | 'b1' | 'b2';
export type GrammaticalGender = 'masculine' | 'feminine' | 'common' | 'unknown';
export type PartOfSpeech =
  | 'noun' | 'verb' | 'adjective' | 'adverb' | 'pronoun' | 'determiner'
  | 'preposition' | 'conjunction' | 'expression' | 'number' | 'unknown';

export interface LessonWord {
  /** French form as displayed to the learner; nouns include their article. */
  fr: string;
  /** Main English gloss. Keep it bare; the app adds English articles where appropriate. */
  en: string;
  note?: string;
  icon?: string;
  /** Optional explicit link to the central vocabulary registry. */
  vocabularyId?: string;
  /** Optional metadata overrides; otherwise vocabulary.ts infers conservative defaults. */
  gender?: GrammaticalGender;
  partOfSpeech?: PartOfSpeech;
  /** Other valid English answers, not merely explanatory synonyms. */
  acceptedTranslations?: string[];
  /** French spelling / inflection variants accepted by the learning engine. */
  variants?: string[];
}

export interface LessonSentence {
  fr: string;
  en: string;
  /** Exactly one token in `fr`; used as the focus word by Blanks. */
  key: string;
  /** Three distinct single-token distractors. */
  wrong: [string, string, string];
  /** Complete alternative French answers accepted by Write. */
  alt?: string[];
}

export interface Lesson {
  /** Permanent ID. Never reuse or change a published ID. */
  id: string;
  band: LessonBand;
  icon: string;
  title: string;
  goal: string;
  /** Short summary retained for existing lesson-card UI. */
  grammar: string;
  words: LessonWord[];
  sentences: LessonSentence[];

  /** Additive curriculum metadata. Existing lessons may omit these fields. */
  grammarExplanation?: string;
  grammarExamples?: string[];
  grammarPoints?: string[];
  prerequisites?: string[];
  learningObjectives?: string[];
}

export interface BandDef {
  id: LessonBand;
  cefr: string;
  nameKey: string;
  hue: number;
}

export const BANDS: readonly BandDef[] = [
  { id: 'pre-a1', cefr: 'Pre-A1', nameKey: 'xp.band.preA1', hue: 195 },
  { id: 'a1', cefr: 'A1', nameKey: 'xp.band.a1', hue: 262 },
  { id: 'a2', cefr: 'A2', nameKey: 'xp.band.a2', hue: 22 },
  { id: 'b1', cefr: 'B1', nameKey: 'xp.band.b1', hue: 150 },
  { id: 'b2', cefr: 'B2', nameKey: 'xp.band.b2', hue: 335 },
];

/** Compact sentence helper used by every band file. */
export function s(
  fr: string, en: string, key: string, wrong: [string, string, string], alt?: string[],
): LessonSentence {
  return alt ? { fr, en, key, wrong, alt } : { fr, en, key, wrong };
}
