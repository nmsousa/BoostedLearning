/**
 * Tier Detail Page — the ONE level page shared by Explore and Explore+.
 *
 * Tapping a lesson card opens this page for that lesson's level: its words
 * (hidden behind a toggle), the Learn step, and the 8 games. A level is
 * complete when Learn is done and the 6 required games are passed (in any
 * order); the 2 audio games are optional. A pinned Continue plays
 * the next activity; an optional Flashcards review sits underneath.
 *
 * It runs its own TreeEngine over the shared `tree-v2-<lang>` deck, so progress
 * never drifts from the lists. Exercises launched from here return to THIS page
 * (see journeyBackUrl's 'tier-detail'), and once a finished level comes back it
 * returns to the list so the next thing to do is highlighted there.
 *
 * @module app/maps/tier-detail
 */

import {
  Component, OnInit, OnDestroy, Injector, inject, ChangeDetectorRef, ChangeDetectionStrategy,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { NavController } from '@ionic/angular';
import { ModalController } from '@ionic/angular/lazy';
import { FlashcardService } from '../../services/flashcard.service';
import { SettingsService } from '../../services/settings.service';
import { I18nAngularService } from '../../services/i18n.service';
import { BackInterceptorService } from '../../services/back-interceptor.service';
import {
  JOURNEY_EXPLORE_PLUS_FROM, JOURNEY_TIER_DETAIL_FROM, tierOriginUrl,
} from '../journey/journey-back';
import {
  TreeEngine, type LevelEngine, type TreeNode, type TreeTier, type TreeModeView,
} from '../tree/tree-engine';
import { GAME_GROUPS, GAME_ORDER, modeMinutes } from '../tree/tree-modes';
import { LessonEngine } from '../explore-plus/lesson-engine';
import { lookupLessonWord } from '../explore-plus/lessons/lessons';
import { grammarForLesson } from '../explore-plus/lessons/grammar';
import { LessonSheetComponent, type SheetWord } from './lesson-sheet.component';
import { registerOf, withoutRegister } from '../../shared/register';
import { stripGlossNotes } from '../../shared/gloss-text';
import { genderFromNote, genderOf } from '../../shared/articles';

@Component({
  selector: 'app-tier-detail',
  templateUrl: './tier-detail.page.html',
  styleUrls: ['./tier-detail.page.scss'],
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TierDetailPage implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private navCtrl = inject(NavController);
  private flashcards = inject(FlashcardService);
  private settings = inject(SettingsService);
  private i18n = inject(I18nAngularService);
  private cdr = inject(ChangeDetectorRef);
  private backInterceptor = inject(BackInterceptorService);
  private injector = inject(Injector);

  /** Which node ('core' or a theme id) and tier this page shows. */
  nodeId = '';
  tier = 1;
  /** The list page we came from ('explore-plus'). */
  origin: string = JOURNEY_EXPLORE_PLUS_FROM;

  /** Explore lessons (the shared engine still supports the legacy origin). */
  private engine: LevelEngine = this.createEngine(
    this.route.snapshot.queryParamMap.get('origin') ?? JOURNEY_EXPLORE_PLUS_FROM,
  );

  private createEngine(origin: string): LevelEngine {
    const deps = {
      flashcards: this.flashcards,
      settings: this.settings,
      nav: this.navCtrl,
      t: (k: string, p?: Record<string, string | number>) => this.i18n.t(k, p),
      from: JOURNEY_TIER_DETAIL_FROM,
      // Launched exercises return to this exact level page.
      extraQuery: () => ({ tierNode: this.nodeId, tierTier: this.tier, tierOrigin: this.origin }),
    };
    return origin === JOURNEY_EXPLORE_PLUS_FROM ? new LessonEngine(deps) : new TreeEngine(deps);
  }

  /** True on an Explore+ lesson. */
  get isLesson(): boolean { return this.engine instanceof LessonEngine; }
  /** Hero subtitle: "A1 · Lesson 3" for lessons, "Level 3" for Explore. */
  get heroSub(): string {
    return this.isLesson ? (this.tierDef?.label ?? '') : this.i18n.t('tree.levelShort', { n: this.tier });
  }

  isLoading = true;
  node: TreeNode | null = null;
  tierDef: TreeTier | null = null;
  /** Tiers of this node that are open to play (for the level switcher). */
  tierChoices: number[] = [];
  /** Header button: open the word list (a sheet, not inline clutter). */
  async openWords(): Promise<void> {
    await this.presentSheet({
      kind: 'words',
      title: this.t('tier.wordsTitle'),
      words: this.sheetWords(),
    });
  }

  /** The lesson's grammar rule, in full, in a sheet (never truncated inline). */
  async openGrammar(): Promise<void> {
    await this.presentSheet({
      kind: 'grammar',
      title: this.t('tier.grammarTitle'),
      grammar: this.tierDef?.grammar ?? '',
      grammarExplanation: this.tierDef?.grammarExplanation ?? '',
      grammarExamples: this.tierDef?.grammarExamples ?? [],
      grammarPointId: this.isLesson ? (grammarForLesson(this.nodeId)[0]?.id ?? '') : '',
    });
  }

  /** The words with their badges (gender + register) and note, for the word sheet. */
  private sheetWords(): SheetWord[] {
    return (this.tierDef?.words ?? []).map(w => {
      const meta = this.flashcards.isLessonDeckId(this.engine.deckId) ? lookupLessonWord(w.fr) : undefined;
      const rawEn = meta?.en ?? w.en;
      const explicit = meta?.gender ?? null;
      return {
        fr: w.fr,
        en: stripGlossNotes(withoutRegister(rawEn)),
        note: meta?.note ?? '',
        gender: explicit === 'feminine' ? 'f' : explicit === 'masculine' ? 'm' : (genderOf(w.fr, rawEn) ?? genderFromNote(rawEn)),
        register: registerOf(rawEn),
      };
    });
  }

  private async presentSheet(props: Record<string, unknown>): Promise<void> {
    // Resolved lazily: injecting ModalController as a field throws NG0201 here.
    const modalCtrl = this.injector.get(ModalController);
    const modal = await modalCtrl.create({
      component: LessonSheetComponent,
      componentProps: props,
      cssClass: 'lesson-sheet-modal',
      breakpoints: [0, 1],
      initialBreakpoint: 1,
    });
    await modal.present();
  }

  /** True once we've launched an exercise from here, so on coming back we know
   *  to bounce a now-finished level back to the list. */
  private launched = false;
  /** Whether the level was already finished when the exercise was launched. A
   *  finished level is replayed without bouncing back (one back press = one step). */
  private completeAtLaunch = false;

  private readonly onHardwareBack: () => boolean = () => { this.back(); return true; };

  get adminMode(): boolean { return this.engine.adminMode; }
  get originUrl(): string { return tierOriginUrl(this.origin); }

  t(key: string, params?: Record<string, string | number>): string { return this.i18n.t(key, params); }

  // ── Derived view state ────────────────────────────────────────────────────
  get progress() { return this.tierDef?.progress ?? null; }
  /** Learn + enough games passed: the level is complete. */
  get complete(): boolean { return !!this.tierDef?.progress.complete; }
  get learnMode(): TreeModeView | null { return this.tierDef?.modes.find(m => m.id === 'learn') ?? null; }
  get gameModes(): TreeModeView[] { return (this.tierDef?.modes ?? []).filter(m => m.id !== 'learn'); }
  /** The games grouped by the skill they train, in display order. */
  get gameGroups(): { key: string; labelKey: string; modes: TreeModeView[] }[] {
    const games = this.gameModes;
    return GAME_GROUPS
      .map(g => ({ key: g.key, labelKey: g.labelKey, modes: games.filter(m => g.ids.includes(m.id)) }))
      .filter(g => g.modes.length > 0);
  }
  /** Button label for the pinned action: name the activity it will open. */
  get ctaLabel(): string {
    const m = this.nextMode;
    if (!m) return this.t('tier.ctaReview');
    return m.id === 'learn' ? this.t('tier.ctaStartLesson') : this.t('tier.ctaContinue', { game: this.t(m.homeKey) });
  }
  /** Required games passed (capped), for the progress line. */
  get requiredDone(): number {
    const p = this.tierDef?.progress;
    return p ? Math.min(p.gamesDone, p.gamesRequired) : 0;
  }
  /** Time still needed for everything not passed yet (Learn included). */
  get remainingMinutes(): number {
    return (this.tierDef?.modes ?? []).filter(m => m.state !== 'done')
      .reduce((sum, m) => sum + modeMinutes(m.id), 0);
  }
  modeMinutes(m: TreeModeView): number { return modeMinutes(m.id); }
  groupMinutes(g: { modes: TreeModeView[] }): number {
    return g.modes.reduce((sum, m) => sum + modeMinutes(m.id), 0);
  }
  /** Explicit text state, so the colour/outline is never the only signal. */
  stateLabel(m: TreeModeView): string {
    if (m.state === 'done') return this.t('tier.state.done');
    if (m.state === 'locked') return this.t('tier.state.locked');
    return this.isNext(m) ? this.t('tier.state.recommended') : this.t('tier.state.available');
  }
  /** Spaced review: the previous authored level of this node, when there is one. */
  get earlierTier(): number | null {
    return this.tier > 1 && this.tierChoices.includes(this.tier - 1) ? this.tier - 1 : null;
  }
  /** What Continue plays: the first playable, not-passed activity, walking the
   *  page top to bottom (Learn, then every game group in order). None once the
   *  level is complete. */
  get nextMode(): TreeModeView | null {
    if (this.complete) return null;
    const modes = this.tierDef?.modes ?? [];
    const learn = modes.find(m => m.id === 'learn' && m.state === 'active');
    if (learn) return learn;
    return [...GAME_ORDER]
      .map(id => modes.find(m => m.id === id && m.state === 'active'))
      .find((m): m is TreeModeView => !!m) ?? null;
  }
  isNext(m: TreeModeView): boolean { return this.nextMode?.id === m.id; }
  /** After completing, the games not yet played are just extra practice. */
  isOptional(m: TreeModeView): boolean { return this.complete && m.state !== 'done'; }
  /** The games stay locked until Learn is done. */
  get gamesLocked(): boolean { return !!this.progress && !this.progress.learnDone; }

  // ── Lifecycle ───────────────────────────────────────────────────────────────
  async ngOnInit(): Promise<void> {
    const p = this.route.snapshot.paramMap;
    this.nodeId = p.get('nodeId') ?? 'core';
    // parseInt (not Number) so a mangled value like '1?origin=explore-plus' still reads as 1.
    this.tier = Math.max(1, parseInt(p.get('tier') ?? '1', 10) || 1);
    this.origin = this.route.snapshot.queryParamMap.get('origin') ?? JOURNEY_EXPLORE_PLUS_FROM;
    this.engine = this.createEngine(this.origin);
    await this.flashcards.initialize();
    await this.load();
  }

  ngOnDestroy(): void { this.backInterceptor.clear(this.onHardwareBack); }

  async ionViewWillEnter(): Promise<void> {
    this.backInterceptor.register(this.onHardwareBack);
    if (!this.engine.deckId) return;
    await this.load();
    // Coming back from an exercise: if that finished the level, go back to the
    // list so the next thing to do is highlighted there.
    if (this.launched && this.complete && !this.completeAtLaunch) {
      this.launched = false;
      setTimeout(() => this.back(), 500);
    }
  }

  ionViewWillLeave(): void { this.backInterceptor.clear(this.onHardwareBack); }

  private async load(): Promise<void> {
    await this.engine.load();
    const node = this.engine.nodeById(this.nodeId);
    if (!node) { this.back(); return; }
    this.node = node;

    this.tierChoices = [];
    for (let t = 1; t <= node.availTier; t++) {
      if (this.engine.tierAuthored(node.id, t)) this.tierChoices.push(t);
    }
    // Land on a tier that's actually open.
    if (!this.tierChoices.includes(this.tier)) this.tier = this.tierChoices[this.tierChoices.length - 1] ?? 1;

    this.tierDef = this.engine.tiersFor(node, this.tier).find(d => d.tier === this.tier) ?? null;
    if (!this.tierDef) { this.back(); return; }

    this.isLoading = false;
    this.cdr.detectChanges();
  }

  // ── Actions ────────────────────────────────────────────────────────────────
  back(): void { this.navCtrl.navigateBack(this.originUrl); }

  /** Switch to another open level of this node (e.g. replay an earlier one). */
  selectTier(t: number): void {
    if (t === this.tier || !this.node) return;
    this.tier = t;
    this.tierDef = this.engine.tiersFor(this.node, t).find(d => d.tier === t) ?? this.tierDef;
    this.cdr.detectChanges();
  }

  continueNext(): void {
    const m = this.nextMode;
    if (m) this.launch(m);
  }

  /** Optional Flashcards review for this level (never gates completion). */
  review(): void {
    // Reviewing never finishes the level, so don't bounce back to the list.
    this.launched = false;
    this.engine.launchReview(this.nodeId, this.tier);
  }

  /** Whether this level offers the optional '+' practice row. */
  get hasPlus(): boolean { return !!this.engine.launchPlus; }

  /** Optional '+' practice for this level (never gates completion). */
  plus(style: 'plus' | 'write' | 'typed'): void {
    this.launched = false;
    this.engine.launchPlus?.(this.nodeId, this.tier, style);
  }

  /** Spaced review of the previous level's words (never gates completion). */
  reviewEarlier(): void {
    if (this.earlierTier == null) return;
    this.launched = false;
    this.engine.launchReview(this.nodeId, this.earlierTier);
  }

  onModeTap(m: TreeModeView): void {
    if (m.state === 'locked') return;
    if (this.adminMode) {
      this.handleAdminDoubleTap(
        `mode:${this.nodeId}:${this.tier}:${m.id}`,
        () => this.launch(m),
        () => void this.adminCompleteMode(m),
      );
      return;
    }
    this.launch(m);
  }

  private launch(m: TreeModeView): void {
    this.launched = true;
    this.completeAtLaunch = this.complete;
    this.engine.launchMode(this.nodeId, this.tier, m.modeIndex);
  }

  // ── Admin double-tap (complete a mode instantly) ────────────────────────────
  private static readonly DOUBLE_TAP_MS = 320;
  private tapTimer: ReturnType<typeof setTimeout> | null = null;
  private pendingTapKey: string | null = null;

  private handleAdminDoubleTap(key: string, single: () => void, double: () => void): void {
    if (this.tapTimer && this.pendingTapKey === key) {
      clearTimeout(this.tapTimer); this.tapTimer = null; this.pendingTapKey = null;
      double();
      return;
    }
    if (this.tapTimer) clearTimeout(this.tapTimer);
    this.pendingTapKey = key;
    this.tapTimer = setTimeout(() => {
      this.tapTimer = null; this.pendingTapKey = null; single();
    }, TierDetailPage.DOUBLE_TAP_MS);
  }

  private async adminCompleteMode(m: TreeModeView): Promise<void> {
    await this.engine.adminCompleteMode(this.nodeId, this.tier, m.modeIndex);
    await this.load();
  }

  trackMode(_i: number, m: { id: string }): string { return m.id; }
  trackGroup(_i: number, g: { key: string }): string { return g.key; }
  /** Games-progress bar fill, 0–100 (capped at the required count). */
  get gamesPct(): number {
    const p = this.tierDef?.progress;
    if (!p || !p.gamesRequired) return 0;
    return Math.min(100, (100 * p.gamesDone) / p.gamesRequired);
  }
  trackTier(_i: number, t: number): number { return t; }
}
