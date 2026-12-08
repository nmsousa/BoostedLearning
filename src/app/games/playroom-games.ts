/**
 * The Playroom registry: the alternate solo games that live under
 * /practice/play/<game>/:id. Each game plays a familiar mode (Write, Quiz,
 * Match) — so it reads and writes the same progress namespace, levels, stars
 * and unlocks — while using a completely different board and interaction.
 */
import { PracticeMode } from '../services/vocabulary.service';

export type PlayroomGame = 'ink-rush' | 'four-corners' | 'constellation';

export const PLAYROOM_GAMES: readonly PlayroomGame[] = ['ink-rush', 'four-corners', 'constellation'];

/** Progress namespace each game is scored under. */
export const PLAYROOM_GAME_MODES: Record<PlayroomGame, PracticeMode> = {
  'ink-rush': 'write',
  'four-corners': 'quiz',
  constellation: 'match',
};

export const PLAYROOM_GAME_LABELS: Record<PlayroomGame, string> = {
  'ink-rush': 'Ink Rush',
  'four-corners': 'Four Corners',
  constellation: 'Constellation',
};

export const PLAYROOM_GAME_ICONS: Record<PlayroomGame, string> = {
  'ink-rush': 'brush-outline',
  'four-corners': 'grid-outline',
  constellation: 'sparkles-outline',
};

/** Parse a ?game= value, ignoring anything unknown. */
export function parsePlayroomGame(value: string | null | undefined): PlayroomGame | null {
  const raw = (value ?? '').trim().toLowerCase();
  return (PLAYROOM_GAMES as readonly string[]).includes(raw) ? (raw as PlayroomGame) : null;
}
