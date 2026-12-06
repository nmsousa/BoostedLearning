import { ArcadeVariant } from '../services/arcade.service';

/** A practice mode that can be launched from the practice deck list. */
export type ArcadePracticeMode =
  | 'learn' | 'blanks' | 'quiz' | 'quiz-audio'
  | 'mix' | 'match' | 'match-audio' | 'flip';

export interface ArcadeMode {
  id: string;
  /** Existing Home translation key for the base mode name. */
  labelKey: string;
  /** Existing Home translation key for the base one-line description. */
  descKey: string;
  /** The practice route family this remix is built on. */
  practiceMode: ArcadePracticeMode;
  /** Blanks page presentation (When the base is Blanks/Write). */
  style?: 'plus' | 'typed';
  variant: ArcadeVariant;
  /** Which cabinet shelf the card lives on. */
  tier: 'neon' | 'aurora' | 'legend';
  /** "+", "++" or "+++" after the base name. */
  suffix: string;
  icon: string;
  /** Per-family ink, used for the card glyph only. */
  accent: string;
}

/**
 * The Arcade roster. Every entry is the SAME base exercise with a shared
 * score/streak layer on top — content, progression and spaced repetition are
 * untouched, so the modes stay comparable and existing progress keeps working.
 */
export const ARCADE_MODES: readonly ArcadeMode[] = [
  { id: 'write-plus-3', labelKey: 'home.mode.write', descKey: 'home.mode.write.desc', practiceMode: 'blanks', style: 'typed', variant: 'legend', tier: 'legend', suffix: '+++', icon: 'create-outline', accent: '#ffd166' },

  { id: 'learn-plus', labelKey: 'home.mode.learn', descKey: 'home.mode.learn.desc', practiceMode: 'learn', variant: 'neon', tier: 'neon', suffix: '+', icon: 'school-outline', accent: '#6ea8ff' },
  { id: 'blanks-plus-2', labelKey: 'home.mode.blanks', descKey: 'home.mode.blanks.desc', practiceMode: 'blanks', style: 'plus', variant: 'neon', tier: 'neon', suffix: '++', icon: 'reorder-four-outline', accent: '#ff7a7a' },
  { id: 'quiz-plus', labelKey: 'home.mode.quiz', descKey: 'home.mode.quiz.desc', practiceMode: 'quiz', variant: 'neon', tier: 'neon', suffix: '+', icon: 'help-circle-outline', accent: '#5eead4' },
  { id: 'quiz-audio-plus', labelKey: 'home.mode.quizAudio', descKey: 'home.mode.quizAudio.desc', practiceMode: 'quiz-audio', variant: 'neon', tier: 'neon', suffix: '+', icon: 'headset-outline', accent: '#fbbf24' },
  { id: 'mix-plus', labelKey: 'home.mode.mix', descKey: 'home.mode.mix.desc', practiceMode: 'mix', variant: 'neon', tier: 'neon', suffix: '+', icon: 'shuffle-outline', accent: '#fb7185' },
  { id: 'match-plus', labelKey: 'home.mode.match', descKey: 'home.mode.match.desc', practiceMode: 'match', variant: 'neon', tier: 'neon', suffix: '+', icon: 'git-compare-outline', accent: '#a78bfa' },
  { id: 'match-audio-plus', labelKey: 'home.mode.matchAudio', descKey: 'home.mode.matchAudio.desc', practiceMode: 'match-audio', variant: 'neon', tier: 'neon', suffix: '+', icon: 'volume-high-outline', accent: '#34d399' },
  { id: 'flip-plus', labelKey: 'home.mode.flashcards', descKey: 'home.mode.flashcards.desc', practiceMode: 'flip', variant: 'neon', tier: 'neon', suffix: '+', icon: 'albums-outline', accent: '#f0abfc' },

  { id: 'learn-plus-2', labelKey: 'home.mode.learn', descKey: 'home.mode.learn.desc', practiceMode: 'learn', variant: 'aurora', tier: 'aurora', suffix: '++', icon: 'school-outline', accent: '#6ea8ff' },
  { id: 'blanks-plus-3', labelKey: 'home.mode.blanks', descKey: 'home.mode.blanks.desc', practiceMode: 'blanks', style: 'plus', variant: 'aurora', tier: 'aurora', suffix: '+++', icon: 'reorder-four-outline', accent: '#ff7a7a' },
  { id: 'quiz-plus-2', labelKey: 'home.mode.quiz', descKey: 'home.mode.quiz.desc', practiceMode: 'quiz', variant: 'aurora', tier: 'aurora', suffix: '++', icon: 'help-circle-outline', accent: '#5eead4' },
  { id: 'quiz-audio-plus-2', labelKey: 'home.mode.quizAudio', descKey: 'home.mode.quizAudio.desc', practiceMode: 'quiz-audio', variant: 'aurora', tier: 'aurora', suffix: '++', icon: 'headset-outline', accent: '#fbbf24' },
  { id: 'mix-plus-2', labelKey: 'home.mode.mix', descKey: 'home.mode.mix.desc', practiceMode: 'mix', variant: 'aurora', tier: 'aurora', suffix: '++', icon: 'shuffle-outline', accent: '#fb7185' },
  { id: 'match-plus-2', labelKey: 'home.mode.match', descKey: 'home.mode.match.desc', practiceMode: 'match', variant: 'aurora', tier: 'aurora', suffix: '++', icon: 'git-compare-outline', accent: '#a78bfa' },
  { id: 'match-audio-plus-2', labelKey: 'home.mode.matchAudio', descKey: 'home.mode.matchAudio.desc', practiceMode: 'match-audio', variant: 'aurora', tier: 'aurora', suffix: '++', icon: 'volume-high-outline', accent: '#34d399' },
  { id: 'flip-plus-2', labelKey: 'home.mode.flashcards', descKey: 'home.mode.flashcards.desc', practiceMode: 'flip', variant: 'aurora', tier: 'aurora', suffix: '++', icon: 'albums-outline', accent: '#f0abfc' },
];

export const ARCADE_NEON = ARCADE_MODES.filter((m) => m.tier === 'neon');
export const ARCADE_AURORA = ARCADE_MODES.filter((m) => m.tier === 'aurora');
export const ARCADE_LEGEND = ARCADE_MODES.filter((m) => m.tier === 'legend');
