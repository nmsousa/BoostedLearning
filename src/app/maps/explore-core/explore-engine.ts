/**
 * Shared Explore view contracts.
 *
 * The lesson page and the lesson engine speak the same small vocabulary:
 * a node (one lesson / core / theme), its level and the activities inside it.
 * Keeping this framework-free makes the engine unit-testable.
 *
 * @module app/maps/explore-core
 */
import type { NavController } from '@ionic/angular';
import type { SettingsService } from '../../services/settings.service';
import type { VocabularyService } from '../../services/vocabulary.service';
import type { CoreWord } from './explore-curriculum';
import type { ExploreModeDef, TierProgress } from './explore-modes';

export type ExploreNodeState = 'done' | 'active' | 'locked';

/** A Core, theme or lesson node's progression view model (layout-free). */
export interface ExploreNode {
  /** 'core', a theme id or a lesson id. */
  id: string;
  index: number;
  title: string;
  emoji: string;
  hue: number;
  state: ExploreNodeState;
  /** Highest fully-completed tier (0 = none). */
  doneLevel: number;
  /** Highest tier currently open to play (0 = locked). */
  availTier: number;
  /** Number of authored tiers this node has. */
  maxTier: number;
}

/** One tier of a node: its words + completion, for review/replay lists. */
export interface ExploreTier {
  tier: number;
  /** Deck level number. */
  level: number;
  /** "Core 3" / "Level 3" label (localized by the caller's translate fn). */
  label: string;
  /** Explore lessons: what the learner can do after it, and its grammar idea. */
  goal?: string;
  grammar?: string;
  /** Explore lessons: the long-form rule, shown in the grammar sheet. */
  grammarExplanation?: string;
  /** Explore lessons: example sentences for that rule. */
  grammarExamples?: string[];
  words: CoreWord[];
  done: boolean;
  /** Learn + required-games progress (percent, counts, complete). */
  progress: TierProgress;
  /** The activities of this tier (Learn, then the games), with their state. */
  modes: ExploreModeView[];
}

/** One activity (mode) within a tier. */
export interface ExploreModeView {
  modeIndex: number;
  id: string;
  mode: string;
  icon: string;
  labelKey: string;
  /** Home-page name key (+ '.desc' for the description) and icon accent. */
  homeKey: string;
  accent: ExploreModeDef['accent'];
  state: ExploreNodeState;
}

/** Minimal translate signature the engine needs for titles/labels. */
export type TranslateFn = (key: string, params?: Record<string, string | number>) => string;

/** What the shared lesson page needs from an engine. */
export interface LevelEngine {
  readonly deckId: string;
  readonly adminMode: boolean;
  load(): Promise<void>;
  /** The node a level page shows (a lesson id), or null. */
  nodeById(id: string): ExploreNode | null;
  tierAuthored(nodeId: string, tier: number): boolean;
  tiersFor(node: ExploreNode, maxTier: number): ExploreTier[];
  launchMode(nodeId: string, tier: number, modeIndex: number): void;
  launchReview(nodeId: string, tier: number): void;
  /** Optional '+' practice (never gates completion). Engines that offer it implement it. */
  launchPlus?(nodeId: string, tier: number, style: 'plus' | 'write' | 'typed'): void;
  adminCompleteMode(nodeId: string, tier: number, modeIndex: number): Promise<void>;
}

export interface ExploreEngineDeps {
  vocabulary: VocabularyService;
  settings: SettingsService;
  nav: NavController;
  t: TranslateFn;
}
