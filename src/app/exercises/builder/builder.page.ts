/**
 * Builder Page (EXPERIMENTAL mode)
 *
 * Prototype of the "grammar groups -> phrases" idea. Loads a small hand-
 * categorised Dutch dataset (assets/decks/dutch-builder.json): words are
 * grouped by part of speech (articles, pronouns, nouns, verbs, adjectives).
 * The user learns groups; once the prerequisite groups are done, phrase nodes
 * unlock that combine already-learned words into short sentences.
 *
 * Self-contained prototype: progress is kept in localStorage (no DB changes),
 * and it uses the existing word-audio service for pronunciation. Nothing here
 * touches the four original modes or their data.
 *
 * @module app/exercises/builder
 */

import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef, ChangeDetectionStrategy, ViewChild, ElementRef } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { ActionSheetController, NavController, ViewWillEnter, ViewWillLeave } from '@ionic/angular';
import { firstValueFrom } from 'rxjs';
import { I18nAngularService } from '../../services/i18n.service';
import { AudioService } from '../../services/audio.service';
import { SettingsService } from '../../services/settings.service';
import { AddWordService } from '../../services/add-word.service';
import { FlashcardService, type PracticeMode } from '../../services/flashcard.service';
import { ExerciseSessionBase } from '../exercise-session.base';
import { journeyBackUrl } from '../../maps/journey/journey-back';
import { GameRulesService } from '../../services/game-rules.service';
import { builderRulesText } from '../../shared/star-rules';
import {
  buildTokens, buildTreeTokens, generatePhrases, type GeneratedPhrase,
} from '../../../core/phrase-builder/phrase-builder';
import { lessonPhrases, lessonBuildStage, lessonEnglishPool, englishTokens } from '../../maps/explore-plus/lessons/lessons';
import { BuildRun, planBuildItems, type BuildItem } from '../../../core/phrase-builder/build-run';
import { blockTokens } from '../../../core/phrase-builder/blocks';
import { stripGlossNotes } from '../../shared/gloss-text';

interface BuilderWord { text: string; translations: string[]; article?: string; lemma?: string; }
interface BuilderGroup { id: string; category: string; name: string; order: number; words: BuilderWord[]; }
/** `reverse`: the learning-language sentence is the prompt and the English is built. */
interface BuilderPhrase { id: string; unlockAfter: string[]; target: string; en: string; tokens: string[]; reverse?: boolean; }
interface BuilderData { id: string; name: string; languageCode: string; groups: BuilderGroup[]; phrases: BuilderPhrase[]; }

type Stage =
  | { kind: 'map' }
  | { kind: 'group'; group: BuilderGroup; index: number }
  | { kind: 'phrase'; phrase: BuilderPhrase; chosen: string[]; done: boolean; revealed?: boolean };

@Component({
  selector: 'app-builder',
  templateUrl: './builder.page.html',
  styleUrls: ['./builder.page.scss'],
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BuilderPage extends ExerciseSessionBase implements OnInit, OnDestroy, ViewWillEnter, ViewWillLeave {
  /** The chosen-chips row, used to hit-test the pointer against chips on drag. */
  @ViewChild('slotsRow') private slotsRow?: ElementRef<HTMLElement>;

  private http = inject(HttpClient);
  private router = inject(Router);
  private navCtrl = inject(NavController);
  private route = inject(ActivatedRoute);
  private i18n = inject(I18nAngularService);
  private audio = inject(AudioService);
  /** Audio state for the play icons: which kind is playing, and a counter that
   *  bumps on EVERY play so the icon replays its sound-wave animation. */
  readonly playKind = this.audio.playKind;
  readonly playSeq = this.audio.playSeq;
  private settings = inject(SettingsService);
  private rules = inject(GameRulesService);
  /** Admin mode: shows the star-rules button. */
  get adminMode(): boolean { return this.settings.adminMode(); }
  /** ADMIN: how this activity is completed. */
  showRules(): void { void this.rules.showRules(builderRulesText('Builder', this.journeyPhrases.length)); }
  private addWordService = inject(AddWordService);
  private flashcards = inject(FlashcardService);
  private actionSheet = inject(ActionSheetController);
  private cdr = inject(ChangeDetectorRef);

  ngOnDestroy(): void { this.exitSession(); }
  ionViewWillLeave(): void { this.exitSession(); }

  /**
   * True only once the user has actually DONE something — flipped to another
   * word, placed a word, or completed a group/phrase. Merely opening a group or
   * phrase is not progress, so Back leaves immediately while the progress bar
   * is still empty (same rule as Write).
   */
  protected get hasProgress(): boolean {
    if (this.progressMade) return true;
    if (this.stage.kind === 'group') return this.stage.index > 0;
    if (this.stage.kind === 'phrase') return this.stage.chosen.length > 0;
    return false;
  }

  /** Leave the Builder (shared by the X and the confirm's End). */
  protected leave(): void {
    this.leaving = true;
    if (this.journeyMode) { this.navCtrl.navigateBack(this.journeyBack); return; }
    this.router.navigate(['/home']);
  }

  // ── Journey Builder node: generated phrases from a skill's words ───────────
  /** True when opened as a Journey node (?mode=journey-builder&level=N). */
  journeyMode = false;
  /** Map to return to (classic Journey or Journey+, via ?from=). */
  private get journeyBack(): string { return this.practiceList ? '/practice' : journeyBackUrl(this.route.snapshot.queryParamMap); }
  /**
   * True when opened from the Home Builder card (?mode=builder&level=N): the same
   * generated phrases as the Journey node, but scored under the standalone
   * 'builder' mode and returning to the level list instead of a Journey map.
   */
  private practiceList = false;
  /** Progress namespace the finished session is saved under. */
  private get progressMode(): PracticeMode { return this.practiceList ? 'builder' : 'journey-sentence-builder'; }
  private journeyDeckId = '';
  private journeyLevel = 0;
  /** The generated phrases to play through, and our position in them. */
  private journeyPhrases: GeneratedPhrase[] = [];
  /** The session's exercises and progress (journey mode only). */
  private journeyRun: BuildRun<BuildItem> | null = null;
  /** All word surface-forms available this chapter — the pool for distractors. */
  private journeyWordPool: string[] = [];
  /** English words for the reverse (build-English) direction of a lesson. */
  private journeyEnglishPool: string[] = [];

  /**
   * Builder datasets per learning language. Each is a hand-categorised set in
   * assets/decks. Languages without an entry here simply show the
   * "unavailable" empty state (the mode is experimental / content-gated).
   */
  private static readonly DATASETS: Record<string, string> = {
    nl: 'assets/decks/dutch-builder.json',
    fr: 'assets/decks/french-builder.json',
  };

  /** Display names for the languages the Builder has a dataset for. */
  private static readonly LANG_NAMES: Record<string, string> = { nl: 'Dutch', fr: 'French' };

  /** The language this Builder session is running in (drives audio + storage). */
  private langCode = 'nl';

  // ── Header language flag (only languages with a Builder dataset) ───────────
  availableLanguages: { code: string; name: string; flagUrl: string }[] = Object.keys(BuilderPage.DATASETS)
    .map(code => ({ code, name: BuilderPage.LANG_NAMES[code] ?? code.toUpperCase(), flagUrl: this.flagUrl(code) }));

  private flagUrl(code: string): string {
    const toCountry: Record<string, string> = {
      nl: 'nl', dn: 'nl', fr: 'fr', es: 'es', it: 'it', de: 'de', pt: 'pt',
      en: 'gb', da: 'dk', el: 'gr', ja: 'jp', ko: 'kr', zs: 'cn', uk: 'ua',
      nb: 'no', he: 'il', hi: 'in', vi: 'vn', cs: 'cz', sv: 'se', ga: 'ie',
      gd: 'gb', cy: 'gb', hw: 'us', ht: 'ht', zu: 'za', sw: 'ke',
    };
    return `https://flagcdn.com/${toCountry[code] ?? code}.svg`;
  }
  get learningLanguage(): string { return this.langCode; }
  get currentLanguage(): { code: string; name: string; flagUrl: string } {
    return (
      this.availableLanguages.find(l => l.code === this.langCode) ??
      this.availableLanguages[0] ?? { code: this.langCode, name: this.langCode.toUpperCase(), flagUrl: this.flagUrl(this.langCode) }
    );
  }
  /** Switch the Builder's language, persist it, and reload its dataset. */
  async selectLanguage(code: string): Promise<void> {
    if (code === this.langCode) return;
    this.settings.updateSetting('learningLanguage', code);
    this.langCode = code;
    this.stage = { kind: 'map' };
    this.isLoading = true;
    this.cdr.detectChanges();
    await this.loadDataset();
    this.isLoading = false;
    this.cdr.detectChanges();
  }

  /**
   * Header "⋮" menu: a problem report (Report / Cancel), tagged with a FIXED
   * ENGLISH screen name so GitHub issues stay consistent across app languages.
   */
  async openMenu(): Promise<void> {
    const sheet = await this.actionSheet.create({
      cssClass: 'mode-menu-sheet',   // shared tightened icon↔label gap
      buttons: [
        {
          text: this.i18n.t('feedback.report'),
          icon: 'flag-outline',
          handler: () => {
            void this.addWordService.reportProblem({
              languageCode: this.langCode,
              modeName: 'Builder',
              reportContext: 'generic',
            });
          },
        },
        ...(this.settings.adminMode() ? [{
          text: this.journeyMode ? 'Admin: completar nível' : 'Admin: completar tudo',
          icon: 'construct-outline',
          handler: () => {
            if (this.journeyMode) {
              void this.addWordService.promptAdminComplete(stars => { void this.adminCompleteJourney(stars); });
            } else {
              this.adminCompleteAll();
            }
          },
        }] : []),
        { text: this.i18n.t('common.cancel'), icon: 'close-outline', role: 'cancel' },
      ],
    });
    await sheet.present();
  }

  /** DEV/admin: pass the Journey node with a star count, then return to the map. */
  private async adminCompleteJourney(stars: 0 | 1 | 2 | 3): Promise<void> {
    await this.flashcards.adminForceComplete(this.journeyDeckId, this.progressMode, this.journeyLevel, stars);
    this.leaving = true;
    this.navCtrl.navigateBack(this.journeyBack);
  }

  /** DEV/admin: mark every group and phrase of the standalone Builder done. */
  private adminCompleteAll(): void {
    for (const g of this.data?.groups ?? []) this.completed.add(g.id);
    for (const p of this.data?.phrases ?? []) this.completed.add(p.id);
    this.saveProgress();
    this.stage = { kind: 'map' };
    this.cdr.detectChanges();
  }

  data: BuilderData | null = null;
  isLoading = true;
  stage: Stage = { kind: 'map' };

  /** Completed group/phrase ids. */
  private completed = new Set<string>();
  /** True once this session has made real progress (advanced a group, placed
   *  a word, or completed a group/phrase). Keeps the exit confirm armed after
   *  the user returns to the map. Reset by setup(). */
  private progressMade = false;

  /** For a phrase stage: the shuffled word bank to pick from. */
  bank: string[] = [];

  /**
   * True briefly when the user fills every slot but the ORDER is wrong — drives
   * a red shake on the chosen slots, prompting them to remove a word (tap it)
   * or Reset and try again. Cleared on a timer / on any edit.
   */
  wrongOrder = false;
 /** The last Check found a different word (not just a different order). */
 wrongWord = false;
 /** Per-slot feedback: 'order' = orange (swap), 'word' = yellow (replace). */
 slotError: Array<'order' | 'word' | 'fail' | null> = [];
 /** Index of the slot where one word is missing (yellow "?" ghost), or null. */
 missingAt: number | null = null;
 /** First Check on a one-word error: shown as a warning; the next Check = Continue (wrong). */
 warning = false;
  /** Short-lived: drives the shake animation (re-armed on each wrong attempt)
   *  without clearing the persistent `wrongOrder` red state. */
  shaking = false;
  private wrongTimer: ReturnType<typeof setTimeout> | null = null;

  t(key: string, params?: Record<string, string | number>): string {
    return this.i18n.t(key, params);
  }

  // ── Result sheet (bottom): Correct → green Next, Incorrect → red Ok ─────────
  get sheetResult(): 'correct' | 'wrong' | null {
    return this.stage.kind === 'phrase' && this.stage.done ? (this.stage.revealed ? 'wrong' : 'correct') : null;
  }
  /** The answer shown when wrong: the phrase in the language being built. */
  get sheetAnswer(): string | null {
    const s = this.stage;
    if (s.kind !== 'phrase' || !s.revealed) return null;
    return s.phrase.reverse ? this.plainEn(s.phrase.en) : s.phrase.target;
  }
  /** Standalone Builder returns to its map when a phrase is done; a correct one says Done. */
  get sheetActionLabel(): string | null {
    return !this.journeyMode && this.sheetResult === 'correct' ? this.t('builder.done') : null;
  }
  sheetAction(): void {
    if (this.journeyMode) void this.journeyNext(); else this.backToMap();
  }

  async ngOnInit(): Promise<void> {
    await this.setup();
  }

  /**
   * Ionic keeps page instances cached in the router outlet and REUSES them on
   * re-entry, so `ngOnInit` runs only once per instance. Re-running setup on
   * every view-enter means a reused instance (e.g. a journey node re-opened
   * after failing to generate phrases) always re-initialises instead of being
   * stuck on whatever stale/blank state it was left in.
   */
  async ionViewWillEnter(): Promise<void> {
    // Claim hardware/gesture back while the Builder is on screen.
    this.enterSession();
    // ngOnInit already ran setup for a fresh instance; only re-run on reuse.
    if (this.didSetup) await this.setup();
  }

  private didSetup = false;

  private async setup(): Promise<void> {
    this.didSetup = true;
    this.isLoading = true;
    this.journeyMode = false;
    this.progressMade = false;
    this.stage = { kind: 'map' };
    this.cdr.detectChanges();

    // Journey Builder node: generate phrases from a skill's words (+ earlier)
    // and play straight through them — no dataset/map.
    const startMode = this.route.snapshot.queryParamMap.get('mode');
    this.practiceList = startMode === 'builder';
    if (startMode === 'journey-sentence-builder' || this.practiceList) {
      await this.startJourneyBuilder();
      return;
    }
    // Standalone Builder: use the selected language's dataset, else the first
    // language the Builder supports (so it's never just "unavailable").
    const appLang = this.settings.learningLanguage();
    this.langCode = BuilderPage.DATASETS[appLang] ? appLang : Object.keys(BuilderPage.DATASETS)[0];
    await this.loadDataset();
    this.isLoading = false;
    this.cdr.detectChanges();
  }

  /**
   * Set up the Journey Builder node: gather the chapter skill's cards (+ all
   * earlier skills for review), generate simple phrases via the phrase-builder,
   * and start the first one. If none can be generated (no nouns to anchor), the
   * node auto-passes so the chapter isn't blocked.
   */
  private async startJourneyBuilder(): Promise<void> {
    await this.flashcards.initialize();
    this.journeyMode = true;
    this.langCode = this.settings.learningLanguage();
    const deckId = this.route.snapshot.paramMap.get('id') ?? '';
    const level = Number(this.route.snapshot.queryParamMap.get('level') ?? 0);
    this.journeyDeckId = deckId;
    this.journeyLevel = level;

    const toSrc = (c: { text: string; translations: string[] }) => ({ text: c.text, translations: c.translations });
    const current = this.flashcards.getLevelCards(deckId, level).map(toSrc);
    // Earlier words to combine with: the explicit `pool` levels when the
    // caller provides them (the Tree's fixed-slot layout, where "earlier deck
    // levels" aren't earlier lessons), else every level before this one.
    const earlierLevels = this.poolLevels(level) ?? Array.from({ length: Math.max(0, level - 1) }, (_v, i) => i + 1);
    const earlier: { text: string; translations: string[] }[] = [];
    for (const n of earlierLevels) {
      for (const c of this.flashcards.getLevelCards(deckId, n)) earlier.push(toSrc(c));
    }

    if (this.flashcards.isLessonDeckId(deckId)) {
      // Explore+ lessons: the lesson's AUTHORED sentences (never generated).
      this.journeyPhrases = lessonPhrases(level, 5);
      this.journeyWordPool = [];
      this.journeyEnglishPool = lessonEnglishPool(level);
    } else if (this.flashcards.isTreeDeckId(deckId)) {
      // Tree: authored nouns with articles + Core chunks → the v2 generator
      // (real phrases like "un professeur et un élève"). A random seed varies
      // the phrases between sessions.
      const tokens = buildTreeTokens(current, earlier);
      this.journeyPhrases = generatePhrases(tokens, 5, 'fr', { engine: 'v2', seed: 1 + Math.floor(Math.random() * 1e6) });
      this.journeyWordPool = [];
    } else {
      const tokens = buildTokens(current, earlier);
      this.journeyPhrases = generatePhrases(tokens, 5);
      // Pool of every single-word token in the chapter, for bank distractors.
      this.journeyWordPool = tokens.map(t => t.text).filter(w => w && !/\s/.test(w));
    }

    if (this.journeyPhrases.length === 0) {
      // Nothing to build (no noun to anchor a phrase, or the level had no
      // usable cards) — auto-pass so the chapter is never blocked, and leave
      // loading on so the user sees the spinner (not a blank frame) during the
      // brief async gap before the navigation swaps the page out.
      this.isLoading = true;
      this.cdr.detectChanges();
      await this.flashcards.saveRoundProgress(deckId, this.progressMode, level, 100);
      this.leaving = true;
      this.navCtrl.navigateBack(this.journeyBack);
      return;
    }

    const stage = this.flashcards.isLessonDeckId(deckId) ? lessonBuildStage(level) : 'hard';
    this.journeyRun = new BuildRun(planBuildItems(this.journeyPhrases.length, stage));
    this.isLoading = false;
    this.openJourneyPhrase();
  }

  /**
   * Levels named by the `pool` query param ("1,2,21"), excluding this level;
   * null when absent/empty so the caller falls back to 1..level-1.
   */
  private poolLevels(level: number): number[] | null {
    const raw = this.route.snapshot.queryParamMap.get('pool');
    if (!raw) return null;
    const levels = [...new Set(raw.split(',').map(s => Number(s.trim())))]
      .filter(n => Number.isInteger(n) && n > 0 && n !== level);
    return levels.length ? levels : null;
  }

  /** Load the current generated phrase into the phrase stage. */
  private openJourneyPhrase(): void {
    const item = this.journeyRun?.current;
    if (!item) return;
    const p = this.journeyPhrases[item.index];
    const phrase: BuilderPhrase = item.reverse
      ? { id: `journey-${item.index}-en`, unlockAfter: [], target: p.target, en: p.en, tokens: blockTokens(englishTokens(p.en)), reverse: true }
      : { id: `journey-${item.index}`, unlockAfter: [], target: p.target, en: p.en, tokens: blockTokens(p.tokens) };
    this.clearWrong();
    // v2 phrases bring their own distractors (chosen so they never form a
    // second correct answer); legacy phrases draw from the chapter's words.
    // Reverse (English) answers draw from the lesson's English words.
    const pool = item.reverse ? this.journeyEnglishPool : (p.distractors ?? this.journeyWordPool);
    this.bank = this.buildBank(phrase.tokens, pool);
    this.stage = { kind: 'phrase', phrase, chosen: [], done: false };
    // A learning-language prompt is always read aloud when it appears.
    if (phrase.reverse) void this.audio.playWord(phrase.target, undefined, this.langCode);
    this.cdr.detectChanges();
  }

  /**
   * Build the word bank for a phrase: the exact tokens needed PLUS a few
   * distractor words drawn from `pool` (words not in the phrase), so the puzzle
   * isn't trivially "just use every chip". Shuffled. Adds up to a third extra
   * (min 2, max 4) when enough distractors exist.
   */
  private buildBank(tokens: string[], pool: string[]): string[] {
    const inPhrase = new Set(tokens.map(t => t.toLowerCase()));
    const seen = new Set(tokens.map(t => t.toLowerCase()));
    const candidates: string[] = [];
    for (const w of this.shuffle(blockTokens(pool))) {
      const key = w.toLowerCase();
      if (inPhrase.has(key) || seen.has(key)) continue;
      seen.add(key);
      candidates.push(w);
    }
    const extra = Math.max(2, Math.min(4, Math.ceil(tokens.length / 2)));
    return this.shuffle([...tokens, ...candidates.slice(0, extra)]);
  }

  /** Advance to the next generated phrase, or finish the node. */
  async journeyNext(): Promise<void> {
    if (this.journeyRun?.complete()) {
      this.openJourneyPhrase();
      return;
    }
    // All phrases done → pass the node and return to the map.
    // Journey node: one pass = done. Level list: scored by first-try accuracy.
    const percent = this.practiceList ? Math.round((this.journeyRun?.progress ?? 1) * 100) : 100;
    await this.flashcards.saveRoundProgress(this.journeyDeckId, this.progressMode, this.journeyLevel, percent);
    this.leaving = true;
    this.navCtrl.navigateBack(this.journeyBack);
  }

  /** (Re)load the Builder dataset + progress for the current `langCode`. */
  private async loadDataset(): Promise<void> {
    this.loadProgress();
    const url = BuilderPage.DATASETS[this.langCode];
    if (!url) { this.data = null; return; }
    try {
      this.data = await firstValueFrom(this.http.get<BuilderData>(url));
    } catch {
      this.data = null;
    }
  }

  // ── Progress ──────────────────────────────────────────────────────────────
  /** Progress is kept per language so French/Dutch don't clobber each other. */
  private get storeKey(): string { return `boosted-builder-progress-${this.langCode}`; }

  private loadProgress(): void {
    try {
      const raw = localStorage.getItem(this.storeKey);
      this.completed = raw ? new Set(JSON.parse(raw) as string[]) : new Set();
    } catch { this.completed = new Set(); }
  }
  private saveProgress(): void {
    try {
      localStorage.setItem(this.storeKey, JSON.stringify([...this.completed]));
    } catch { /* ignore */ }
  }

  isDone(id: string): boolean { return this.completed.has(id); }

  /** A phrase unlocks once all its prerequisite groups are done. */
  /** Learner-facing English: register/plural notes stripped; the answer key is unchanged. */
  plainEn = stripGlossNotes;

  isPhraseUnlocked(p: BuilderPhrase): boolean {
    return p.unlockAfter.every(g => this.completed.has(g));
  }

  get groups(): BuilderGroup[] {
    return [...(this.data?.groups ?? [])].sort((a, b) => a.order - b.order);
  }
  get phrases(): BuilderPhrase[] { return this.data?.phrases ?? []; }

  // ── Group learning (flip through the words) ─────────────────────────────────
  openGroup(group: BuilderGroup): void {
    this.stage = { kind: 'group', group, index: 0 };
    this.cdr.detectChanges();
  }

  get groupWord(): BuilderWord | null {
    return this.stage.kind === 'group' ? this.stage.group.words[this.stage.index] ?? null : null;
  }

  nextWord(): void {
    if (this.stage.kind !== 'group') return;
    this.progressMade = true;
    if (this.stage.index < this.stage.group.words.length - 1) {
      this.stage = { ...this.stage, index: this.stage.index + 1 };
    } else {
      // Group finished.
      this.completed.add(this.stage.group.id);
      this.saveProgress();
      this.stage = { kind: 'map' };
    }
    this.cdr.detectChanges();
  }

  playWord(text: string): void {
    void this.audio.playWord(text, undefined, this.langCode);
  }

  /** Replay the learning-language sentence of the current phrase. */
  playTarget(): void {
    if (this.stage.kind === 'phrase') this.playWord(this.stage.phrase.target);
  }

  // ── Phrase building (tap words in order) ────────────────────────────────────
  openPhrase(phrase: BuilderPhrase): void {
    if (!this.isPhraseUnlocked(phrase)) return;
    this.clearWrong();
    // Pool of every single-word surface form in the dataset, for bank distractors.
    const pool = (this.data?.groups ?? [])
      .flatMap(g => g.words.map(w => w.text))
      .filter(w => w && !/\s/.test(w));
    this.bank = this.buildBank(phrase.tokens, pool);
    this.stage = { kind: 'phrase', phrase, chosen: [], done: false };
    this.cdr.detectChanges();
  }

  pick(token: string): void {
   if (this.justDragged) { this.justDragged = false; return; }
    if (this.stage.kind !== 'phrase' || this.stage.done) return;
    this.progressMade = true;

    // Accept ANY word in ANY order — the user is allowed to make mistakes, then
    // fix them by tapping a chosen word to remove it (or Reset). Validation
    // happens only once the phrase is full (below). (The older version rejected
    // out-of-order taps, which made the remove/reset actions pointless and let
    // the user "spam" words until the right ones stuck — confusing feedback.)
    // Place the word only — NO validation here. The user arranges all the
    // words freely, then presses "Check" to see if it's right (see check()).
    // This avoids flashing red the instant the row fills.
    this.clearWrong();
    const chosen = [...this.stage.chosen, token];
    this.stage = { ...this.stage, chosen, done: false };
    this.cdr.detectChanges();
  }

  /** True when this bank tile is already placed (it stays, greyed out). A word
   *  that appears twice in the bank is used first-come, first-served. */
  isUsed(i: number): boolean {
    if (this.stage.kind !== 'phrase') return false;
    const w = this.bank[i];
    const placed = this.stage.chosen.filter(c => c === w).length;
    let rank = 0;
    for (let k = 0; k < i; k++) if (this.bank[k] === w) rank++;
    return rank < placed;
  }

  /** True when every slot is filled — enables the Check button. */
  get canCheck(): boolean {
    const stage = this.stage;
    // Enabled as soon as at least one block is placed (the user may check an
    // incomplete attempt — it just won't be correct until every slot is right).
    return stage.kind === 'phrase' && !stage.done && stage.chosen.length > 0;
  }

  /**
   * Validate the current arrangement (triggered by the Check button). Correct →
   * mark done, play the phrase. Wrong → red chips + shake + hint until the user
   * edits (which clears the red via clearWrong in pick/unpick/drag).
   */
  check(): void {
    const stage = this.stage;
    if (stage.kind !== 'phrase' || stage.done || stage.chosen.length === 0) return;
    const target = stage.phrase.tokens;
    const chosen = stage.chosen;
    const correct = chosen.length === target.length && target.every((t, i) => t === chosen[i]);
    if (correct) {
      this.clearWrong();
      this.stage = { ...stage, done: true };
      this.completed.add(stage.phrase.id);
      this.saveProgress();
      // Reverse phrases already played the learning-language target on appear;
      // replaying it on a correct answer is the duplicate we must avoid.
      if (!stage.phrase.reverse) void this.audio.playWord(stage.phrase.target, undefined, this.langCode);
      this.cdr.detectChanges();
      return;
    }

    // A miss keeps the user's own arrangement on screen (red) so they can compare
    // it with the correct phrase revealed below.
    const fail = (): void => {
      this.slotError = chosen.map(() => 'fail');
      this.missingAt = null;
      this.warning = false;
      this.wrongOrder = false;
      this.wrongWord = false;
      this.stage = { ...stage, done: true, revealed: true };
      this.cdr.detectChanges();
    };
    // Second press on a warned attempt ("Continue"): it is now a full miss.
    if (this.warning) {
      fail();
      return;
    }
    this.journeyRun?.markWrong();
    if (this.journeyRun?.isReview) {
      // Re-asked exercise: one attempt only, so reveal the answer and move on.
      fail();
      return;
    }

    // Only near misses get guidance (orange/yellow); anything else is a full miss:
    // - same words, exactly two swapped          -> orange pair (order problem)
    // - one word missing                         -> yellow ghost slot
    // - one extra word                           -> yellow block on the extra word
    const sameWords = this.sameMultiset(target, chosen);
    const marks: Array<'order' | 'word' | null> = chosen.map(() => null);
    let missing: number | null = null;
    let order = false;
    let extra = false;
    if (sameWords) {
      const wrong: number[] = [];
      for (let i = 0; i < chosen.length; i++) if (chosen[i] !== target[i]) wrong.push(i);
      if (wrong.length === 2) {
        wrong.forEach(i => (marks[i] = 'order'));
        order = true;
      }
    } else if (chosen.length === target.length - 1) {
      for (let k = 0; k < target.length; k++) {
        if (this.sameSequence(target.filter((_, j) => j !== k), chosen)) {
          // The ghost goes where the missing word belongs (after the chosen words before it).
          missing = k;
          break;
        }
      }
    } else if (chosen.length === target.length + 1) {
      for (let k = 0; k < chosen.length; k++) {
        if (this.sameSequence(chosen.filter((_, j) => j !== k), target)) {
          marks[k] = 'word';
          extra = true;
          break;
        }
      }
    }
    if (!order && missing === null && !extra) {
      fail();
      return;
    }
    this.warning = true;
    this.wrongOrder = order;
    this.wrongWord = !order && missing === null;
    this.missingAt = missing;
    this.slotError = marks;
    this.shaking = true;
    if (this.wrongTimer) clearTimeout(this.wrongTimer);
    this.wrongTimer = setTimeout(() => {
      this.shaking = false;
      this.wrongTimer = null;
      this.cdr.detectChanges();
    }, 450);
    this.cdr.detectChanges();
  }

  /** True when both lists hold exactly the same words in the same order. */
  private sameSequence(a: readonly string[], b: readonly string[]): boolean {
    return a.length === b.length && a.every((w, i) => w === b[i]);
  }

  /** Block text: every block starts lowercase so the first one doesn't stand out. */
  label(w: string): string {
    return w.charAt(0).toLocaleLowerCase() + w.slice(1);
  }

  /** True when both lists hold the same words (in any order). */
  private sameMultiset(a: readonly string[], b: readonly string[]): boolean {
    if (a.length !== b.length) return false;
    const counts = new Map<string, number>();
    for (const w of a) counts.set(w, (counts.get(w) ?? 0) + 1);
    for (const w of b) {
      const n = counts.get(w) ?? 0;
      if (!n) return false;
      counts.set(w, n - 1);
    }
    return true;
  }

  /** Remove a chosen word (tap-to-undo) and return it to the bank. */
  unpick(index: number): void {
    if (this.stage.kind !== 'phrase' || this.stage.done) return;
    // A drag that ends on the SAME chip fires a click too — ignore it so a
    // reorder gesture doesn't also remove the word.
    if (this.justDragged) { this.justDragged = false; return; }
    if (index < 0 || index >= this.stage.chosen.length) return;
    const chosen = [...this.stage.chosen];
    chosen.splice(index, 1);
    this.clearWrong();
    this.stage = { ...this.stage, chosen, done: false };
    this.cdr.detectChanges();
  }

  // ── Pointer-based drag (reorder chips AND drag words up from the bank) ─────
  // HTML5 drag events show no moving "ghost" on touch, so we track the pointer
  // ourselves: the dragged item follows the finger and the drop position is the
  // gap between blocks (not just "swap with the chip under the finger").
  /** Index of the chosen chip being dragged, or null. */
  dragIndex: number | null = null;
  /** Index in the bank of the word being dragged up into the phrase. */
  bankDragIndex: number | null = null;
  /** Where the drag started — a chosen chip or the word bank. */
  dragSource: 'slot' | 'bank' | null = null;
  /** Insertion index the drag would land in — drives the drop ghost. */
  dropIndex: number | null = null;
  /** Size of the dragged chip: the drop ghost and the floating preview use it
   *  so the row opens exactly the space the dropped chip will fill. */
  dragWidth = 0;
  dragHeight = 0;
  /** Label shown by the floating drag preview. */
  dragLabel = '';
  /** Top-left of the floating preview, in viewport coordinates. */
  dragPreviewX = 0;
  dragPreviewY = 0;
  /** Where the pointer grabbed the chip, so it doesn't jump when lifted. */
  private dragOffsetX = 0;
  private dragOffsetY = 0;

  /** The floating preview sits at (0, 0) fixed and is translated to the pointer. */
  get dragPreviewTransform(): string { return `translate(${this.dragPreviewX}px, ${this.dragPreviewY}px)`; }
  /** True briefly after a drag so the trailing click doesn't also unpick/pick. */
  private justDragged = false;

  /** Clears the post-drag click guard even when no click follows. */
  private justDraggedTimer: ReturnType<typeof setTimeout> | null = null;

  private dragStartX = 0;
  private dragStartY = 0;
  dragActive = false; // movement passed the start threshold (public: template)
  private readonly DRAG_THRESHOLD = 6; // px before a press becomes a drag
  private moveHandler?: (e: PointerEvent) => void;
  private upHandler?: (e: PointerEvent) => void;

  onPointerDown(index: number, ev: PointerEvent): void {
    this.beginDrag('slot', index, ev);
  }

  /** Pressing a bank word starts a drag too: pull it up into any gap. */
  onBankPointerDown(index: number, ev: PointerEvent): void {
    if (this.isUsed(index)) return;
    this.beginDrag('bank', index, ev);
  }

  private beginDrag(source: 'slot' | 'bank', index: number, ev: PointerEvent): void {
    if (this.stage.kind !== 'phrase' || this.stage.done) return;
    if (ev.button !== undefined && ev.button !== 0) return; // left/primary only
    // A new press must never inherit the stale post-drag click guard.
    this.justDragged = false;
    this.dragSource = source;
    this.dragIndex = source === 'slot' ? index : null;
    this.bankDragIndex = source === 'bank' ? index : null;
    this.dragActive = false;
    this.dropIndex = null;
    this.dragStartX = ev.clientX;
    this.dragStartY = ev.clientY;
    // Measure the grabbed chip once: the ghost (and the floating preview) keep
    // its exact footprint, so the row opens the right amount of space.
    const el = ev.currentTarget as HTMLElement | null;
    const rect = el?.getBoundingClientRect();
    this.dragWidth = Math.round(rect?.width ?? 0);
    this.dragHeight = Math.round(rect?.height ?? 0);
    this.dragOffsetX = rect ? ev.clientX - rect.left : 0;
    this.dragOffsetY = rect ? ev.clientY - rect.top : 0;
    this.dragLabel = source === 'bank' ? this.label(this.bank[index]) : this.label(this.stage.chosen[index]);

    this.moveHandler = (e: PointerEvent) => this.onPointerMove(e);
    this.upHandler = (e: PointerEvent) => this.onPointerUp(e);
    window.addEventListener('pointermove', this.moveHandler, { passive: false });
    window.addEventListener('pointerup', this.upHandler);
    window.addEventListener('pointercancel', this.upHandler);
  }

  private onPointerMove(ev: PointerEvent): void {
    if (!this.dragSource || this.stage.kind !== 'phrase') return;
    const dx = ev.clientX - this.dragStartX;
    const dy = ev.clientY - this.dragStartY;

    if (!this.dragActive) {
      if (Math.hypot(dx, dy) < this.DRAG_THRESHOLD) return; // still a tap
      this.dragActive = true;
    }
    ev.preventDefault();

    // The floating preview follows the pointer (translated in viewport space),
    // while the drop ghost holds the landing spot in the row. `dropIndex` is
    // always an index among the chips that are still there (the dragged chip is
    // hidden while dragging), so insertion is a plain splice at that index.
    this.dragPreviewX = ev.clientX - this.dragOffsetX;
    this.dragPreviewY = ev.clientY - this.dragOffsetY;
    this.dropIndex = this.insertionIndexAtPoint(
      ev.clientX, ev.clientY, this.dragSource === 'slot' ? this.dragIndex : null);
    this.cdr.detectChanges();
  }

  private onPointerUp(_ev: PointerEvent): void {
    window.removeEventListener('pointermove', this.moveHandler!);
    window.removeEventListener('pointerup', this.upHandler!);
    window.removeEventListener('pointercancel', this.upHandler!);
    this.moveHandler = undefined;
    this.upHandler = undefined;

    const wasDrag = this.dragActive;
    const source = this.dragSource;
    const bankIndex = this.bankDragIndex;
    const drop = this.dropIndex;
    const slotAt = this.dragIndex;
    this.dragIndex = null;
    this.bankDragIndex = null;
    this.dragSource = null;
    this.dropIndex = null;
    this.dragActive = false;
    this.dragLabel = '';

    if (!wasDrag || this.stage.kind !== 'phrase') { this.cdr.detectChanges(); return; }

    // A real drag happened: suppress the trailing click (pick/unpick).
    this.justDragged = true;
 if (this.justDraggedTimer) clearTimeout(this.justDraggedTimer);
 this.justDraggedTimer = setTimeout(() => {
  this.justDragged = false;
  this.justDraggedTimer = null;
 }, 350);
    this.clearWrong();

    if (source === 'bank' && bankIndex !== null && drop !== null) {
      const word = this.bank[bankIndex];
      if (word !== undefined) {
        this.progressMade = true;
        const chosen = [...this.stage.chosen];
        chosen.splice(Math.min(drop, chosen.length), 0, word);
        this.stage = { ...this.stage, chosen, done: false };
      }
    } else if (source === 'slot' && slotAt !== null) {
      const chosen = [...this.stage.chosen];
      const [moved] = chosen.splice(slotAt, 1);
      // Dropped off the word row (drop === null): the block is simply removed
      // and returns to the bank. Otherwise `drop` is a gap in the original row;
      // convert it to an index among the remaining chips.
      if (drop !== null) chosen.splice(drop, 0, moved);
      this.stage = { ...this.stage, chosen, done: false };
    }
    this.cdr.detectChanges();
  }

  /** True when a drop ghost should open before slot `i` (chip reorder or bank word). */
  gapBefore(i: number): boolean {
    if (!this.dragActive || this.dropIndex === null || !this.dragSource) return false;
    if (this.dragSource === 'bank') return this.dropIndex === i;
    const from = this.dragIndex;
    if (from === null || i === from) return false; // the dragged chip is out of the row
    return this.dropIndex === i - (i > from ? 1 : 0);
  }

  /** True when the drop ghost is at the end of the row (after the last chip). */
  gapAtEnd(): boolean {
    if (!this.dragActive || this.dropIndex === null || !this.dragSource || this.stage.kind !== 'phrase') return false;
    const end = this.dragSource === 'slot' ? this.stage.chosen.length - 1 : this.stage.chosen.length;
    return this.dropIndex === end;
  }

  /**
   * The gap the pointer is over in the slots row, ignoring the chip being
   * dragged. Returns 0..n (an index into the remaining chips), or null when
   * the pointer is outside the row. Using gaps (not chip centres) lets a word
   * be dropped BETWEEN any two blocks, including at the very start/end.
   */
  private insertionIndexAtPoint(x: number, y: number, ignore: number | null): number | null {
    const row = this.slotsRow?.nativeElement;
    if (!row) return null;
    const rowRect = row.getBoundingClientRect();
    if (x < rowRect.left - 8 || x > rowRect.right + 8) return null;
    if (y < rowRect.top - 28 || y > rowRect.bottom + 28) return null;

    const all = Array.from(row.querySelectorAll<HTMLElement>('.slot:not(.empty):not(.missing)'));
    const chips = all.filter((_, i) => i !== ignore);
    let target = chips.length;
    for (let i = 0; i < chips.length; i++) {
      const r = chips[i].getBoundingClientRect();
      // Above this chip's row, or on its row and left of its centre: insert before it.
      if (y < r.top || (y <= r.bottom && x < r.left + r.width / 2)) { target = i; break; }
    }
    return target;
  }

  private clearWrong(): void {
    if (this.wrongTimer) { clearTimeout(this.wrongTimer); this.wrongTimer = null; }
 this.wrongWord = false;
 this.slotError = [];
 this.missingAt = null;
    this.warning = false;
    this.wrongOrder = false;
    this.shaking = false;
  }

  backToMap(): void {
    this.stage = { kind: 'map' };
    this.cdr.detectChanges();
  }

  /** Header X: confirm if mid-activity, else leave. `leave()` handles the
   *  journey-vs-standalone destination. */
  close(): void { this.confirmExit(); }

  /** True while a failed exercise is re-asked at the end of the journey. */

  /** 0–1 progress bar for the Journey Builder node (the phrase being shown counts once built). */
  get journeyProgress(): number {
    return this.journeyRun?.progress ?? 0;
  }

  private shuffle<T>(a: T[]): T[] {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
}
