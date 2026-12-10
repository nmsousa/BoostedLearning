/**
 * Learn Page — the lesson, read like a grammar book.
 *
 * A lesson that authors `teaching` opens with its Table of contents, then one
 * page per rule (body, examples, a table, a warning), one page per quick check
 * answered right under the rule, then the word list and "À retenir". A lesson
 * without `teaching` keeps the single word-list page it has always had, so the
 * page works for every Tree level.
 *
 * Words are shown EXACTLY as authored ("le thé"), matching the bundled audio
 * clip and every other mode (Flashcards/Write): audio must always match the
 * displayed text, so no article stripping here.
 *
 * Launched as a Journey node: /practice/learn/:id?level=N&mode=journey-learn&from=…
 *
 * @module app/exercises/learn
 */

import {
  Component, OnInit, OnDestroy, inject, ChangeDetectorRef, ChangeDetectionStrategy,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NavController, ViewWillEnter, ViewWillLeave } from '@ionic/angular';
import { AppDialogService } from '../../services/app-dialog.service';
import { VocabularyService, VocabularyCard, VocabularyDeck } from '../../services/vocabulary.service';
import { I18nAngularService } from '../../services/i18n.service';
import { ArcadeService, parseArcadeVariant } from '../../services/arcade.service';
import { SettingsService } from '../../services/settings.service';
import { AddWordService } from '../../services/add-word.service';
import { AudioService } from '../../services/audio.service';
import { ExerciseSessionBase } from '../exercise-session.base';
import { journeyBackUrl } from '../../maps/journey/journey-back';
import { lookupCoreWord } from '../../maps/tree/tree-curriculum';
import { lookupLessonWord, lessonAtLevel } from '../../maps/explore-plus/lessons/lessons';
import type { Lesson, TeachingCheck } from '../../maps/explore-plus/lessons/lesson-types';
import {
  checkOptions, isCheckCorrect, tableView, teachingPages,
  type TeachingPage, type TeachingTableView,
} from '../../maps/explore-plus/lessons/lesson-teaching';
import { registerOf } from '../../shared/register';
import { stripGlossNotes } from '../../shared/gloss-text';
import { optionLabel } from '../../shared/option-case';

interface LearnCard {
  /** The word exactly as authored ("le thé") — matches the audio clip. */
  fr: string;
  en: string;
  /** Noun gender (shown as a badge). */
  gender?: 'm' | 'f';
  /** Formal / informal register (shown as a badge, never in the gloss). */
  register?: 'formal' | 'informal';
  audioUrl: string | null;
  /** Grammar/usage note (Core words). */
  note?: string;
  /** Representative emoji (early theme words). */
  icon?: string;
}

/** A quick check with its options already capitalised for display. */
interface LearnCheck {
  readonly prompt: string;
  readonly en?: string;
  readonly answer: string;
  readonly options: string[];
  readonly why?: string;
}

@Component({
  selector: 'app-learn',
  templateUrl: './learn.page.html',
  styleUrls: ['./learn.page.scss'],
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LearnPage extends ExerciseSessionBase implements OnInit, OnDestroy, ViewWillEnter, ViewWillLeave {
  private route = inject(ActivatedRoute);
  readonly arcade = inject(ArcadeService);
  private router = inject(Router);
  private navCtrl = inject(NavController);
  private vocabulary = inject(VocabularyService);
  private i18n = inject(I18nAngularService);
  private settings = inject(SettingsService);
  private addWordService = inject(AddWordService);
  private audio = inject(AudioService);
  private toast = inject(AppDialogService);
  private cdr = inject(ChangeDetectorRef);

  /** True when there is deck progress worth confirming before leaving. */
  protected get hasProgress(): boolean {
    return this.phase === 'learning' && this.index > 0;
  }

  deck: VocabularyDeck | null = null;
  private levelNumber = 0;
  private backUrl = '/practice';
  /** True when opened as a Tree/Journey node (has ?from=…): completing then
   *  marks the journey-learn node passed. When opened standalone from the home
   *  Learn mode list, it's pure practice and records no node progress. */
  private isJourneyNode = false;

  isLoading = true;
  /** 'learning' = reading the lesson; 'done' = recap/summary screen. */
  phase: 'learning' | 'done' = 'learning';
  cards: LearnCard[] = [];
  index = 0;
  levelTitle = '';

  /** The authored lesson behind this level, when it is an Explore+ lesson. */
  lesson: Lesson | null = null;

  pages: TeachingPage[] = [{ kind: 'words' }];
  /** Checks in order, with the option list the sheet shows. */
  checks: LearnCheck[] = [];
  /** The chosen option per check index, and whether it was right. */
  answers: (string | null)[] = [];
  results: (boolean | null)[] = [];
  /** Which checks have already been counted for the in-lesson score. */
  private counted = new Set<number>();

  /** True during the brief page-change animation; gates Continue so a fast
   *  double-tap can't skip a page (and drives the slide/fade transition). */
  transitioning = false;
  /** Minimum gap between advances (ms) — matches the CSS transition. */
  private static readonly TRANSITION_MS = 160;

  /** The live "is a clip playing" signal, read in the template so the play
   *  button's waveform pulses while sound is playing. */
  readonly playing = this.audio.playing;
  /** Audio state for the icon: whether audio is sounding, and a counter that bumps
   *  on EVERY play so the icon replays its sound-wave animation (page-entry
   *  auto-plays and every repeat tap alike). */
  readonly playKind = this.audio.playKind;
  readonly playSeq = this.audio.playSeq;

  t(key: string, params?: Record<string, string | number>): string { return this.i18n.t(key, params); }
  /** How many times this view has been entered. A cold load (F5 on an exercise URL)
   *  bails out to the level page and leaves this instance cached underneath it,
   *  still on its loading spinner. Ionic REUSES that instance on the next visit
   *  without re-running ngOnInit, so it would sit on the spinner forever. */
  private enterCount = 0;

  ionViewWillEnter(): void {
    this.enterSession();
    // Re-entered while still loading = a stale instance left by an earlier bail-out:
    // run the setup again for the NEW route.
    if (++this.enterCount > 1 && this.isLoading) void this.ngOnInit();
  }
  ionViewWillLeave(): void { this.exitSession(); }
  ngOnDestroy(): void { this.exitSession(); }

  async ngOnInit(): Promise<void> {
    this.arcade.begin(parseArcadeVariant(this.route.snapshot.queryParamMap.get('variant')));
    await this.vocabulary.initialize();
    const deckId = this.route.snapshot.paramMap.get('id');
    this.levelNumber = Number(this.route.snapshot.queryParamMap.get('level') ?? 0);
    this.isJourneyNode = !!this.route.snapshot.queryParamMap.get('from');
    this.backUrl = journeyBackUrl(this.route.snapshot.queryParamMap);

    if (!deckId) { this.leaving = true; this.router.navigateByUrl(this.backUrl); return; }
    this.deck = this.vocabulary.getDeck(deckId);
    if (!this.deck) { this.leaving = true; this.router.navigateByUrl(this.backUrl); return; }

    const levelCards: VocabularyCard[] = this.levelNumber > 0
      ? this.vocabulary.getLevelCards(deckId, this.levelNumber)
      : [];
    this.levelTitle = levelCards[0]?.skill ?? '';
    this.lesson = this.vocabulary.isLessonDeckId(deckId) && this.levelNumber > 0
      ? lessonAtLevel(this.levelNumber) ?? null
      : null;
    this.pages = this.lesson ? teachingPages(this.lesson) : [{ kind: 'words' }];
    this.checks = this.pages
      .filter((page): page is TeachingPage & { kind: 'check'; check: TeachingCheck } => page.kind === 'check')
      .map(page => this.toCheck(page.check));
    this.answers = this.checks.map(() => null);
    this.results = this.checks.map(() => null);
    this.cards = levelCards
      .filter(c => c.text && c.text !== '—')
      .map(c => {
        const meta = this.vocabulary.isLessonDeckId(deckId)
          ? lookupLessonWord(c.text, c.translations[0])
          : lookupCoreWord(c.text);
        return {
          // Show the FULL authored form ("le thé") — it matches both the audio
          // clip and the other modes (Flashcards/Write). Consistency of text
          // and audio is required.
          fr: c.text,
          en: stripGlossNotes(this.vocabulary.bestTranslation(c)),
          gender: c.gender,
          register: c.register ?? registerOf(meta?.en ?? '') ?? undefined,
          audioUrl: c.audioUrl ?? null,
          note: meta?.note,
          icon: meta?.icon,
        };
      });

    if (this.cards.length === 0 && this.pages.every(p => p.kind === 'words')) {
      // Nothing to teach (e.g. a placeholder level) — pass through immediately.
      await this.complete();
      return;
    }
    this.isLoading = false;
    this.cdr.detectChanges();
    // Auto-play the FIRST word's audio (normal speed) when the lesson opens on words.
    if (this.page.kind === 'words') setTimeout(() => this.playWord(true), 180);
  }

  private toCheck(check: TeachingCheck): LearnCheck {
    return {
      prompt: check.prompt,
      en: check.en,
      answer: check.answer,
      options: checkOptions(check),
      why: check.why,
    };
  }

  // ── Pages ───────────────────────────────────────────────────────────────────

  get page(): TeachingPage { return this.pages[this.index] ?? { kind: 'words' }; }
  get kind(): TeachingPage['kind'] { return this.page.kind; }
  /** Where this page stands among the pages of the same kind ("Règle 2 sur 3"). */
  get kindIndex(): number { return this.pages.slice(0, this.index).filter(p => p.kind === this.kind).length + 1; }
  get kindCount(): number { return this.pages.filter(p => p.kind === this.kind).length; }
  /** The rule a page belongs to (null on the contents, words and remember pages). */
  get section(): Extract<TeachingPage, { section: unknown }>['section'] | null {
    const page = this.page;
    return page.kind === 'lesson' || page.kind === 'check' ? page.section : null;
  }
  get checkIndex(): number {
    return this.pages.slice(0, this.index).filter(p => p.kind === 'check').length;
  }
  get check(): LearnCheck | null { return this.checks[this.checkIndex] ?? null; }
  get checkResult(): boolean | null { return this.results[this.checkIndex] ?? null; }
  get checkAnswer(): string | null { return this.answers[this.checkIndex] ?? null; }

  tableOf(section: Extract<TeachingPage, { section: unknown }>['section']): TeachingTableView | null {
    return section.table ? tableView(section.table) : null;
  }

  /** The table of contents: one row per rule, with its quick-check count. */
  get contents(): { title: string; label: string; checks: number; index: number }[] {
    return this.pages
      .map((page, index) => ({ page, index }))
      .filter((entry) => entry.page.kind === 'lesson')
      .map(({ page, index }) => {
        const section = (page as Extract<TeachingPage, { kind: 'lesson' }>).section;
        return { title: section.title, label: section.label, checks: section.checks?.length ?? 0, index };
      });
  }

  /** Page index of the word list (the Table of contents links to it). */
  get wordsPage(): number {
    const index = this.pages.findIndex(p => p.kind === 'words');
    return index < 0 ? this.pages.length - 1 : index;
  }

  /** Jump to a rule from the Table of contents. */
  openSection(target: number): void {
    if (this.transitioning || target < 0 || target >= this.pages.length) return;
    if (target === this.index) return;
    this.animateTo(target);
  }

  get progress(): number { return this.pages.length ? (this.index / this.pages.length) * 100 : 0; }
  get isLast(): boolean { return this.index >= this.pages.length - 1; }
  get atStart(): boolean { return this.index === 0; }

  /** True when at least one card in the set has an emoji — drives whether the
   *  recap reserves a fixed emoji column (aligned) or omits it (left-aligned). */
  get anyIcon(): boolean { return this.cards.some(c => !!c.icon); }

  /** Score of the quick checks answered so far. */
  get correctCount(): number { return this.results.filter(r => r === true).length; }
  get answeredCount(): number { return this.results.filter(r => r !== null).length; }

  // ── Checks ─────────────────────────────────────────────────────────────────

  /** Choose an option. The answer locks: a check is corrected once, like in a book. */
  answer(option: string, position: number): void {
    const check = this.check;
    if (!check || this.results[this.checkIndex] !== null) return;
    const chosen = check.options[position] ?? option;
    const right = isCheckCorrect(check, chosen);
    this.answers[this.checkIndex] = chosen;
    this.results[this.checkIndex] = right;
    if (right && !this.counted.has(this.checkIndex)) {
      this.counted.add(this.checkIndex);
      this.arcade.correct(40);
    } else if (!right && !this.counted.has(this.checkIndex)) {
      this.counted.add(this.checkIndex);
    }
    this.cdr.detectChanges();
  }

  /** 'is-correct' / 'is-wrong' / '' for an option button. */
  optionState(position: number): 'is-correct' | 'is-wrong' | 'is-muted' | '' {
    const check = this.check;
    const chosen = this.checkAnswer;
    const result = this.checkResult;
    if (!check || result === null || chosen === null) return '';
    const option = check.options[position] ?? '';
    const isRight = isCheckCorrect(check, option);
    if (isRight) return 'is-correct';
    return option === chosen ? 'is-wrong' : 'is-muted';
  }

  /** The sentence with the chosen answer filled in (the check's feedback line). */
  get filledSentence(): string {
    const check = this.check;
    if (!check || this.checkAnswer === null) return '';
    return check.prompt.replace('___', this.checkAnswer);
  }

  // ── Audio ──────────────────────────────────────────────────────────────────

  /** Play the current word. The audio service picks the speed: the first 3
   *  hearings of a word are normal, the 4th is slower. `auto` = page arrival. */
  async playWord(auto = false): Promise<void> {
    // The play button always speaks the lesson's first word (page entry).
    const c = this.cards[0] ?? null;
    if (!c) return;
    const res = await this.audio.playWord(c.fr, c.audioUrl, this.settings.learningLanguage());
    // When there's no recording AND no device voice, tell the user why (so a
    // silent tap isn't mistaken for a bug).
    if (!res.ok && res.reason) {
      const t = await this.toast.toast({ message: res.reason, duration: 2500, position: 'bottom' });
      await t.present();
    }
  }


  /** Say a word of the word list (each row has its own button). */
  async playCard(card: LearnCard): Promise<void> {
    const res = await this.audio.playWord(card.fr, card.audioUrl, this.settings.learningLanguage());
    if (!res.ok && res.reason) {
      const t = await this.toast.toast({ message: res.reason, duration: 2500, position: 'bottom' });
      await t.present();
    }
  }

  // ── Navigation ────────────────────────────────────────────────────────────

  prev(): void {
    if (this.transitioning || this.index === 0) return;
    this.animateTo(this.index - 1);
  }

  async next(): Promise<void> {
    if (this.transitioning) return;           // debounce: ignore a quick 2nd tap
    if (this.isLast) { this.phase = 'done'; this.cdr.detectChanges(); return; }
    this.animateTo(this.index + 1);
  }

  /** Change the visible page with a short transition, blocking further taps
   *  until it finishes (so a double-tap can't skip a page). A page that opens
   *  on the word list also speaks its first word. */
  private animateTo(newIndex: number, play = false): void {
    this.transitioning = true;
    this.cdr.detectChanges();
    setTimeout(() => {
      this.index = newIndex;
      this.transitioning = false;
      this.cdr.detectChanges();
      if (play || this.page.kind === 'words') this.playWord(true);   // auto-play: normal speed
    }, LearnPage.TRANSITION_MS);
  }

  // ── Session ──────────────────────────────────────────────────────────────

  get adminMode(): boolean { return this.settings.adminMode(); }

  /** ADMIN: pick a star count, record it for the Learn node, then leave. */
  adminComplete(): void {
    void this.addWordService.promptAdminComplete(stars => { void this.adminFinish(stars); });
  }

  private async adminFinish(stars: 0 | 1 | 2 | 3): Promise<void> {
    if (this.isJourneyNode && this.deck && this.levelNumber > 0) {
      await this.vocabulary.adminForceComplete(this.deck.id, 'journey-learn', this.levelNumber, stars);
    }
    this.leave();
  }

  /** Finish from the recap screen: mark the node passed and return to the map. */
  async finish(): Promise<void> { await this.complete(); }

  /** Mark the Learn node passed (no score) and return. Only records node
   *  progress when launched as a Tree/Journey node; standalone Learn (home
   *  mode list) is pure practice and leaves progress untouched. */
  private async complete(): Promise<void> {
    if (this.isJourneyNode && this.deck && this.levelNumber > 0) {
      try { await this.vocabulary.saveRoundProgress(this.deck.id, 'journey-learn', this.levelNumber, 100); }
      catch { /* best-effort */ }
    }
    this.leave();
  }

  protected leave(): void {
    this.leaving = true;
    this.navCtrl.navigateBack(this.backUrl);
  }

  /** Header X: confirm if the user already advanced through the deck. */
  close(): void { this.confirmExit(); }
}