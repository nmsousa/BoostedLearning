/**
 * Explore+ lesson curriculum — content contract.
 *
 * The game-facing fields remain backwards compatible. The optional curriculum
 * metadata below is additive: existing A2–B2 lessons continue to load unchanged.
 */

export type LessonBand = 'a1' | 'a2' | 'b1' | 'b2';
export type GrammaticalGender = 'masculine' | 'feminine' | 'common' | 'unknown';
export type PartOfSpeech =
  | 'noun' | 'verb' | 'adjective' | 'adverb' | 'pronoun' | 'determiner'
  | 'preposition' | 'conjunction' | 'expression' | 'number' | 'unknown';

/**
 * A valid French answer that is NOT the form taught as the main one.
 *
 * Register is metadata, not correctness: "salut" answers the English "hello"
 * just as well as "bonjour". The note is shown to the learner when they give
 * this form, so the app can say "correct, but informal" instead of marking a
 * legitimate translation wrong.
 */
export interface AcceptedFrench {
  /** French spelling accepted as an answer (same lemma, different form). */
  fr: string;
  /** One-line learner-facing explanation shown when this form is accepted. */
  note?: string;
  /** Why this form differs from the main one. */
  register?: 'formal' | 'neutral' | 'informal' | 'familiar';
}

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
  /**
   * Other valid French answers for this English prompt, with register notes
   * (e.g. bonjour → salut, coucou). All are accepted by Write/Quiz/etc.;
   * the main `fr` stays the displayed answer.
   */
  acceptedFr?: AcceptedFrench[];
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
  /**
   * Set to false when the sentence has no single determinate word for a
   * multiple-choice blank, because every word of its class fits (greetings,
   * days, clock times…). The sentence stays available to Write and to the
   * build/matching games, which do not offer options; Blanks and Mix skip it.
   */
  blank?: false;
  /** Source file, attached by `withSourceRefs` for the content studio only. */
  __file?: string;
  /** 1-based source line, attached by `withSourceRefs` for the content studio only. */
  __line?: number;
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
  /** "grammar" marks a lesson that introduces grammar before practice lessons use it. */
  kind?: "grammar";
  learningObjectives?: string[];
}

export interface BandDef {
  id: LessonBand;
  cefr: string;
  nameKey: string;
  hue: number;
}

export const BANDS: readonly BandDef[] = [
  // A1 includes the lessons that were authored as the Starter band (st-01…):
  // they were merged into one band, easiest lessons first.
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

/**
 * A model sentence: taught and translatable, but never a multiple-choice blank.
 * Use it when the blank could be filled by every word of the same class ("il est
 * ___ heures" with huit / neuf / dix), so a wrong option would also be right.
 */
export function model(
  fr: string, en: string, key: string, wrong: [string, string, string], alt?: string[],
): LessonSentence {
  return { ...s(fr, en, key, wrong, alt), blank: false };
}