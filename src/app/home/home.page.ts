/**
 * Home Page
 * 
 * Fast access to the next Session from the entry point (R21.1).
 * 
 * @module app/home
 */

import { Component, OnInit, inject, Injector, ChangeDetectorRef, ChangeDetectionStrategy, effect } from '@angular/core';
import { Router } from '@angular/router';
import { ModalController } from '@ionic/angular/lazy';
import { ContentService } from '../services/content.service';
import { SessionService } from '../services/session.service';
import { SettingsService } from '../services/settings.service';
import { I18nAngularService } from '../services/i18n.service';
import { VocabularyService } from '../services/vocabulary.service';
import { AddWordService } from '../services/add-word.service';
import { AppUpdateService } from '../services/app-update.service';
import { ChangelogModalComponent } from '../shared/changelog-modal.component';
import { LessonEngine } from '../maps/explore-plus/lesson-engine';
import { KnowledgeBreakdown } from '../../core/knowledge-level';
import { ARCADE_AURORA, ARCADE_LEGEND, ARCADE_NEON, ArcadeMode } from './arcade-modes';
import { PLAYROOM_GAME_MODES, PlayroomGame } from '../games/playroom-games';

interface QuickAction {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  count?: number;
}

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomePage implements OnInit {
  private content = inject(ContentService);
  private session = inject(SessionService);
  private settings = inject(SettingsService);
  private i18n = inject(I18nAngularService);
  private vocabulary = inject(VocabularyService);
  private addWordService = inject(AddWordService);
  private appUpdate = inject(AppUpdateService);
  // NOTE: We do NOT inject ModalController as a constructor field. Under this
  // app's lazy IonicModule setup, injecting an Ionic overlay controller into a
  // lazy-loaded PAGE throws NG0201 at bootstrap and blanks the whole app (the
  // same fragility noted in app.component.ts). We resolve it lazily at call
  // time from the Injector instead, which is safe.
  private injector = inject(Injector);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  quickActions: QuickAction[] = [];

  /** Arcade shelves (same base exercises, new game layer). */
  readonly arcadeNeon = ARCADE_NEON;
  readonly arcadeAurora = ARCADE_AURORA;
  readonly arcadeLegend = ARCADE_LEGEND;

  /** "Quiz +" style label built from the existing mode name and its tier. */
  arcadeName(mode: ArcadeMode): string { return `${this.t(mode.labelKey)}${mode.suffix}`; }

  /** Open the deck list with the Arcade skin attached to every launched level. */
  startArcade(mode: ArcadeMode): void {
    const queryParams: Record<string, string> = { mode: mode.practiceMode, variant: mode.variant };
    if (mode.style) queryParams['style'] = mode.style;
    void this.router.navigate(['/practice'], { queryParams });
  }
  courseLanguages: { code: string; name: string }[] = [];

  /** Three-bucket breakdown of how well the learner knows their words. */
  knowledge: KnowledgeBreakdown = {
    learning: 0,
    familiar: 0,
    known: 0,
    neverStudied: 0,
    total: 0,
  };

  /** True once the breakdown has been computed (data loaded). Until then the
   *  "Your words" card shows a skeleton instead of flashing the empty state. */
  wordsReady = false;

  isLoading = false; // Start as false since load is synchronous

  // Languages the user can learn, derived from available decks (bundled +
  // imported) so imported languages appear here too. Populated on load.
  availableLanguages: { code: string; name: string; flagUrl: string }[] = [];

  /** Flag image for a language code (maps language -> country where needed). */
  private flagUrl(code: string): string {
    // Map language/course codes to flag country codes where they differ
    // (incl. duome's non-standard codes like dn=Dutch, nb=Norwegian, zs=Chinese).
    const toCountry: Record<string, string> = {
      nl: 'nl', dn: 'nl', fr: 'fr', es: 'es', it: 'it', de: 'de', pt: 'pt',
      en: 'gb', da: 'dk', el: 'gr', ja: 'jp', ko: 'kr', zs: 'cn', uk: 'ua',
      nb: 'no', he: 'il', hi: 'in', vi: 'vn', cs: 'cz', sv: 'se', ga: 'ie',
      gd: 'gb', cy: 'gb', hw: 'us', ht: 'ht', zu: 'za', sw: 'ke',
    };
    return `https://flagcdn.com/${toCountry[code] ?? code}.svg`;
  }

  private refreshLanguages(): void {
    this.availableLanguages = this.vocabulary
      .getAvailableLanguages()
      .map(l => ({ ...l, flagUrl: this.flagUrl(l.code) }));
  }

  /** Currently selected learning language code (persisted in settings). */
  get learningLanguage(): string {
    return this.settings.learningLanguage();
  }

  /** Languages the Blanks sentence generator has vocabulary for. */
  private static readonly BLANKS_LANGS = new Set(['fr']);
  /** Languages that have authored Explore lessons. Only French today. */
  private static readonly EXPLORE_LANGS = new Set(['fr']);

  /** Whether the Blanks mode card should show for the current language. */
  get blanksAvailable(): boolean {
    return HomePage.BLANKS_LANGS.has(this.learningLanguage);
  }

  /** Whether the Explore lesson path has content for the current language. */
  get exploreAvailable(): boolean {
    return HomePage.EXPLORE_LANGS.has(this.learningLanguage);
  }

  /** Dev/admin tools on? Drives the "Not available" badge for unavailable modes
   *  (hidden entirely for non-admins). See docs/REVAMP-JOURNEY-INSTRUCTIONS.MD. */
  get isAdmin(): boolean {
    return this.settings.adminMode();
  }

  /**
   * Whether a mode card should be RENDERED at all. A mode that isn't available
   * for the current language is hidden for normal users, but kept visible for
   * admins (with a "Not available" badge) so they can still open/inspect it.
   */
  showModeCard(available: boolean): boolean {
    return available || this.isAdmin;
  }

  get currentLanguage(): { code: string; name: string; flagUrl: string } {
    return (
      this.availableLanguages.find(l => l.code === this.learningLanguage) ??
      this.availableLanguages[0] ?? {
        code: this.learningLanguage,
        name: this.learningLanguage.toUpperCase(),
        flagUrl: this.flagUrl(this.learningLanguage),
      }
    );
  }

  selectLanguage(code: string): void {
    this.settings.updateSetting('learningLanguage', code);
    // Refresh the breakdown so it reflects the newly-selected language.
    this.knowledge = this.vocabulary.getKnowledgeBreakdown(code, { explorePlusOnly: true });
    this.cdr.detectChanges();
  }

  constructor() {
    // Initialize content immediately in constructor (it is normally already
    // loaded by the bootstrap initializer; this is the retry path)
    void this.content.initialize().catch(() => undefined);

    // Keep the "Your words" breakdown reactive: recompute whenever the deck
    // data changes (e.g. after an exercise writes progress via
    // decksSignal.update) OR the learning language changes. This removes the
    // reliance on lifecycle-hook timing, which could leave the widget stale
    // until an app restart.
    effect(() => {
      // Depend on the decks signal + the learning-language signal.
      const decks = this.vocabulary.decks();
      const lang = this.settings.learningLanguage();
      this.knowledge = this.vocabulary.getKnowledgeBreakdown(lang, { explorePlusOnly: true });
      // Only mark ready once the decks are actually loaded. Flipping wordsReady
      // true on the constructor's first effect run (before initialize() loads
      // any deck) skipped the skeleton and showed an empty card that then
      // "popped in" its numbers. Keep the skeleton until there's real data.
      if (decks.length > 0) this.wordsReady = true;
      // markForCheck (not detectChanges) is safe to call at any point in the
      // lifecycle, including before the first render.
      this.cdr.markForCheck();
    });
  }

  async ngOnInit(): Promise<void> {
    // Vocabulary data drives the "Your words" breakdown. Guard the whole thing
    // so a slow/failed DB init on a fresh install can't leave the dashboard
    // half-rendered (the "Your words" card was sometimes blank on first open).
    try {
      await this.vocabulary.initialize();
    } catch (e) {
      console.error('[HomePage] flashcard init failed:', e);
    }
    LessonEngine.ensureDecks(this.vocabulary);
    await this.content.initialize().catch(() => undefined);
    this.refreshLanguages();
    this.loadDashboardData();
    this.wordsReady = true;
    this.cdr.detectChanges();

    // If we just reloaded into a freshly-applied OTA bundle, confirm it (the
    // "updating…" toast was wiped by the reload that lands here on Home).
    this.confirmJustUpdated();
  }

  /**
   * After an OTA update applied, confirm it once: show a "What's new in x.y.z"
   * dialog with this version's patch notes (or a simple toast if none are
   * recorded). Deferred a tick so it fires after the post-reload boot settles.
   */
  private confirmJustUpdated(): void {
    const v = this.appUpdate.consumeJustUpdatedVersion();
    if (!v) return;
    setTimeout(() => void this.showWhatsNew(v, true), 400);
  }

  /**
   * Open the "What's new" history modal (the full version history, newest
   * first, with this version highlighted). `afterUpdate` tweaks the header to
   * confirm the update just applied. Reused by Settings → What's new.
   */
  async showWhatsNew(version: string, afterUpdate = false): Promise<void> {
    // Resolve ModalController lazily (see the injector note above).
    const modalCtrl = this.injector.get(ModalController);
    const modal = await modalCtrl.create({
      component: ChangelogModalComponent,
      componentProps: { currentVersion: version, afterUpdate },
    });
    await modal.present();
  }

  /** Recompute when returning to the home tab (e.g. after play or an import). */
  async ionViewWillEnter(): Promise<void> {
    try {
      await this.vocabulary.initialize();
    } catch (e) {
      console.error('[HomePage] flashcard init failed:', e);
    }
    LessonEngine.ensureDecks(this.vocabulary);
    this.refreshLanguages();
    this.knowledge = this.vocabulary.getKnowledgeBreakdown(this.settings.learningLanguage(), { explorePlusOnly: true });
    this.wordsReady = true;
    this.cdr.detectChanges();
  }

  /**
   * Fires after the view has entered and the first render settled. Recompute
   * once more so the "Your words" card is populated on a cold first launch
   * even if the DB init resolved just after the initial change detection.
   */
  ionViewDidEnter(): void {
    this.knowledge = this.vocabulary.getKnowledgeBreakdown(this.settings.learningLanguage(), { explorePlusOnly: true });
    this.cdr.detectChanges();
  }

  private loadDashboardData(): void {
    // Get course languages
    this.courseLanguages = this.content.getCourseLanguages().map(lang => ({
      code: lang.code,
      name: lang.name,
    }));

    // Knowledge breakdown (Learning / Familiar / Known) for the selected language.
    this.knowledge = this.vocabulary.getKnowledgeBreakdown(this.settings.learningLanguage(), { explorePlusOnly: true });

    // Build quick actions
    this.quickActions = this.buildQuickActions();
  }

  private buildQuickActions(): QuickAction[] {
    const actions: QuickAction[] = [];

    // Learning new content
    for (const lang of this.courseLanguages) {
      actions.push({
        id: `learn-${lang.code}`,
        title: lang.name,
        subtitle: 'Continue learning',
        icon: 'book',
        color: 'secondary',
      });
    }

    // Progress dashboard
    actions.push({
      id: 'progress',
      title: this.i18n.t('progress.title'),
      subtitle: 'View your stats',
      icon: 'stats-chart',
      color: 'tertiary',
    });

    return actions;
  }

  onQuickAction(action: QuickAction): void {
    if (action.id === 'review') {
      this.startReviewSession();
    } else if (action.id === 'progress') {
      this.router.navigate(['/progress']);
    } else if (action.id.startsWith('learn-')) {
      const langCode = action.id.replace('learn-', '');
      this.navigateToLanguage(langCode);
    }
  }

  startReviewSession(): void {
    this.session.startReviewSession(this.settings.sessionLength());
    this.router.navigate(['/session']);
  }

  navigateToLanguage(langCode: string): void {
    this.router.navigate(['/course', langCode]);
  }

  navigateToSettings(): void {
    this.router.navigate(['/settings']);
  }

  /** Open the grammar hub: every Explore+ rule on one searchable page. */
  navigateToGrammar(): void {
    void this.router.navigate(['/grammar']);
  }

  navigateToAudioLab(): void {
    void this.router.navigate(['/audio-lab']);
  }

  /** Open the "report a problem" feedback form from the home page. */
  reportProblem(): void {
    void this.addWordService.reportProblem({
      languageCode: this.settings.learningLanguage(),
      modeName: 'Homepage',
      reportContext: 'generic',
    });
  }

  /** Open the detailed "Your words" list (only when there are words). */
  openWords(): void {
    if (this.knowledge.total === 0) return;
    this.router.navigate(['/words']);
  }

  navigateToFlashcards(): void {
    this.router.navigate(['/practice']);
  }

  /**
   * Open the deck/level list for a chosen practice mode. The flashcards page
   * reads the mode and launches each level directly in that mode.
   */
  startMode(mode: 'flip' | 'write' | 'match' | 'match-audio' | 'quiz' | 'quiz-audio' | 'blanks' | 'learn' | 'mix' | 'audio-builder' | 'builder'): void {
    this.router.navigate(['/practice'], { queryParams: { mode } });
  }

  /**
   * The Playroom — alternate games that reuse an existing mode's levels,
   * stars and unlocks. Opens the deck/level list filtered to that game.
   */
  startPlayroom(game: PlayroomGame): void {
    const queryParams: Record<string, string> = { mode: PLAYROOM_GAME_MODES[game], game };
    void this.router.navigate(['/practice'], { queryParams });
  }

  /** Blanks (fill-in-the-blank) — French only; opens its level list. */
  startBlanks(style?: 'plus' | 'write' | 'typed'): void {
    this.router.navigate(['/practice'], { queryParams: style ? { mode: 'blanks', style } : { mode: 'blanks' } });
  }

  /** EXPERIMENTAL modes have their own dedicated pages. */
  startJourneyPlus(): void {
    this.router.navigate(['/practice/journey-plus']);
  }

  startJourneyPlusPlus(): void {
    this.router.navigate(['/practice/journey-plus-plus']);
  }

  /** Explore — the CEFR lesson path formerly labelled Explore+. */
  startExplore(): void {
    this.router.navigate(['/practice/explore']);
  }

  /** Open the Audio Builder level list (hear a sentence, build it). */
  startAudioBuilder(): void {
    this.router.navigate(['/practice'], { queryParams: { mode: 'audio-builder' } });
  }

  /** Practice launcher — pick a word list / mistakes / all + a mode. */
  startPractice(): void {
    this.router.navigate(['/practice/custom']);
  }

  t(key: string, params?: Record<string, string | number>): string {
    return this.i18n.t(key, params);
  }
}
