/**
 * Learn Page — the lesson, read like a grammar book.
 *
 * A lesson that authors `teaching` reads as one continuous flow: one page per
 * rule (body, speech-bubble examples, a table, a warning), then that rule's
 * quick checks answered in place, then the next rule, the word list and "À
 * retenir". The reader starts on rule 1; the lesson outline is a small button
 * in the header, not a page in the flow. A lesson without `teaching` keeps the
 * single word-list page it has always had, so the page works for every level.
 *
 * Words are shown EXACTLY as authored ("le thé"), matching the bundled audio
 * clip and every other mode (Flashcards/Write): audio must always match the
 * displayed text, so no article stripping here.
 *
 * Explore lessons open it at /practice/<lang>/lessons/<lessonId>/learn; the
 * legacy map nodes still pass ?level=N&mode=explore-learn&from=…
 *
 * @module app/exercises/learn
 */

import {
  Component, OnInit, OnDestroy, inject, ChangeDetectorRef, ChangeDetectionStrategy,
  ElementRef, HostListener,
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
import { readLessonRoute } from '../../maps/explore-plus/lesson-route';
import { lookupCoreWord } from '../../maps/explore-core/explore-curriculum';
import { lookupLessonWord, lessonAtLevel } from '../../maps/explore-plus/lessons/lessons';
import type { Lesson, TeachingCheck } from '../../maps/explore-plus/lessons/lesson-types';
import {
  checkOptions, isCheckCorrect, ruleLines, tableView, teachingChapters, teachingPages,
  type TeachingChapter, type TeachingPage, type TeachingTableView,
} from '../../maps/explore-plus/lessons/lesson-teaching';
import type { ProgressResult } from '../../shared/game-progress.component';
import { hasOpenOverlay, hasShortcutModifier, isEnabledControl, isPageVisible, isTypingTarget } from '../../shared/keyboard';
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
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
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

  /**
   * True when leaving would actually lose something: an answer the reader has
   * given, or the lesson finished but not yet completed. Merely turning pages
   * is reading, not work — asking "are you sure?" there was noise.
   */
  protected get hasProgress(): boolean {
    if (this.phase === 'done') return true;
    return this.phase === 'learning' && this.answers.some(a => a !== null);
  }

  deck: VocabularyDeck | null = null;
  private levelNumber = 0;
  private backUrl = '/practice';
  /** True when opened as an Explore node (lesson route or ?from=…): completing
   *  then marks the explore-learn node passed. When opened standalone from the
   *  home Learn mode list, it's pure practice and records no node progress. */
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
  /** The lesson outline (a sheet over the reader), closed by default. */
  outlineOpen = false;
  /** Legend letters for the quick-check options. */
  readonly letters = ['A', 'B', 'C', 'D'];
  /** The example sentence whose audio was last started, so only its bubble
   *  (and its own speaker) animates. */
  private playingExample = '';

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
  /** The word whose audio was last started, so only ITS row animates. */
  private playingText = '';
  /** True while this row's word is the one that was last played. */
  isPlaying(card: LearnCard): boolean {
    return this.playingText === card.fr && !!this.playKind();
  }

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
    const lessonRoute = readLessonRoute(this.route);
    const deckId = lessonRoute?.deckId ?? this.route.snapshot.paramMap.get('id');
    this.levelNumber = lessonRoute?.level ?? Number(this.route.snapshot.queryParamMap.get('level') ?? 0);
    this.isJourneyNode = !!lessonRoute || !!this.route.snapshot.queryParamMap.get('from');
    this.backUrl = lessonRoute?.backUrl ?? journeyBackUrl(this.route.snapshot.queryParamMap);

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
    this.outlineOpen = false;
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

  /** The lesson read as chapters (a rule, the word list, the recap). */
  get chapters(): TeachingChapter[] { return teachingChapters(this.pages); }

  /** The chapters, for the reader's outline. No page counts: a chapter's
   *  length depends on its checks and a number there only invited counting. */
  get contents(): { label: string; title: string; index: number; kind: TeachingChapter['kind']; active: boolean }[] {
    return this.chapters.map(chapter => ({
      label: this.chapterLabel(chapter),
      title: chapter.kind === 'words'
        ? this.t('learn.wordsTitle', { n: this.cards.length })
        : chapter.kind === 'remember'
          ? this.t('learn.recapChapterTitle')
          : chapter.title,
      index: chapter.pages[0],
      kind: chapter.kind,
      active: chapter.pages.includes(this.index),
    }));
  }

  /**
   * The heading of a rule in the reader's own language. The authored label
   * ("Règle 1", "À toi") is kept in the lesson data as a stable identifier —
   * the studio and the audit compare it — and translated here, because a
   * beginner reading their first A1 lesson should not have to work out what
   * "Règle" means before they can follow the lesson.
   */
  label(value: string): string {
    const rule = /^R[èe]gle\s*(\d+)$/i.exec(value.trim());
    if (rule) return this.t('learn.ruleLabel', { n: Number(rule[1]) });
    if (value.trim() === 'À toi') return this.t('learn.practiceLabel');
    return value;
  }

  /** A chapter's heading: authored for rules, translated for the closing pages. */
  private chapterLabel(chapter: TeachingChapter): string {
    if (chapter.kind === 'words') return this.t('learn.wordsLabel');
    if (chapter.kind === 'remember') return this.t('learn.recapLabel');
    return this.label(chapter.label);
  }

  /** Open or close the lesson outline (the small button in the header). */
  toggleOutline(): void { this.outlineOpen = !this.outlineOpen; }
  closeOutline(): void { this.outlineOpen = false; }

  /** Jump to a rule from the outline. The outline closes first, so the reader
   *  arrives straight on the page instead of on top of the sheet. */
  openSection(target: number): void {
    this.closeOutline();
    if (this.transitioning || target < 0 || target >= this.pages.length) return;
    if (target === this.index) return;
    this.animateTo(target);
  }

  /** The top bar shows where the reader is NOW, so it moves back with them
   *  (unlike a "furthest page reached" bar). It uses the theme colour only:
   *  Learn is mostly reading, so a red/green result per page confused the
   *  reader into thinking every page was an exercise. */
  get progressFilled(): number {
    if (this.phase === 'done') return this.pages.length;
    return Math.min(this.index + 1, this.pages.length);
  }

  /** The bar has no per-page result colours: Learn is mostly reading, and a
   *  red/green slice on every page made it look like an exercise. */
  get progressResults(): ProgressResult[] {
    return this.pages.map(() => null);
  }

  /** A rule body split into one line per idea (see ruleLines). */
  readonly bodyLines = ruleLines;

  get isLast(): boolean { return this.index >= this.pages.length - 1; }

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
    this.playingText = c.fr;
    await this.report(await this.audio.playWord(c.fr, c.audioUrl, this.settings.learningLanguage()));
  }


  /** Say a word of the word list (each row has its own button). */
  async playCard(card: LearnCard): Promise<void> {
    this.playingText = card.fr;
    await this.report(await this.audio.playWord(card.fr, card.audioUrl, this.settings.learningLanguage()));
  }

  /** Say one worked example. Examples have no own recording: the bundled clip or
   *  the device voice reads the sentence, like a teacher reading the example. */
  async playExample(index: number): Promise<void> {
    const example = this.section?.examples?.[index];
    if (!example) return;
    this.playingExample = example.fr;
    await this.report(await this.audio.playWord(example.fr, null, this.settings.learningLanguage()));
  }

  /** True only for the example whose speaker was tapped, so one clip animates
   *  one bubble (the word list had the same bug for all rows). */
  isExamplePlaying(index: number): boolean {
    const example = this.section?.examples?.[index];
    return !!example && example.fr === this.playingExample && !!this.playKind();
  }

  /** Tell the reader why a tap made no sound (no recording AND no device voice)
   *  so a silent tap is never mistaken for a bug. */
  private async report(result: { ok: boolean; reason?: string }): Promise<void> {
    if (!result.ok && result.reason) {
      const t = await this.toast.toast({ message: result.reason, duration: 2500, position: 'bottom' });
      await t.present();
    }
  }

  // ── Navigation ────────────────────────────────────────────────────────────

  /** Previous page: the left footer button and the Left arrow. */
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

  /**
   * Desktop reading shortcuts: Enter turns the page (or presses Done), Left and
   * Right go back and forward. Keys typed into a field or pressed on a focused
   * control stay with that control, and an open dialog keeps Enter for itself.
   */
  @HostListener('window:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (this.isLoading || !isPageVisible(this.host.nativeElement)) return;
    // The outline owns the keyboard while it is open: Escape closes it.
    if (this.outlineOpen) {
      if (event.key === 'Escape') { event.preventDefault(); this.closeOutline(); }
      return;
    }
    if (event.defaultPrevented || event.isComposing || hasShortcutModifier(event) || hasOpenOverlay()) return;

    if (this.phase === 'done') {
      if (event.key !== 'Enter' || isTypingTarget(event.target) || isEnabledControl(event.target)) return;
      event.preventDefault();
      void this.finish();
      return;
    }

    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      if (isTypingTarget(event.target)) return;
      event.preventDefault();
      if (event.key === 'ArrowLeft') this.prev(); else void this.next();
      return;
    }

    if (event.key !== 'Enter') return;
    if (isTypingTarget(event.target) || isEnabledControl(event.target)) return;
    // A quick check is answered before the reader may move on.
    if (this.kind === 'check' && this.checkResult === null) return;
    event.preventDefault();
    void this.next();
  }

  // ── Session ──────────────────────────────────────────────────────────────

  get adminMode(): boolean { return this.settings.adminMode(); }

  /** ADMIN: pick a star count, record it for the Learn node, then leave. */
  adminComplete(): void {
    void this.addWordService.promptAdminComplete(stars => { void this.adminFinish(stars); });
  }

  private async adminFinish(stars: 0 | 1 | 2 | 3): Promise<void> {
    if (this.isJourneyNode && this.deck && this.levelNumber > 0) {
      await this.vocabulary.adminForceComplete(this.deck.id, 'explore-learn', this.levelNumber, stars);
    }
    this.leave();
  }

  /** Finish from the recap screen: mark the node passed and return to the map. */
  async finish(): Promise<void> { await this.complete(); }

  /** Mark the Learn node passed (no score) and return. Only records node
   *  progress when launched as an Explore node; standalone Learn (home
   *  mode list) is pure practice and leaves progress untouched. */
  private async complete(): Promise<void> {
    if (this.isJourneyNode && this.deck && this.levelNumber > 0) {
      try { await this.vocabulary.saveRoundProgress(this.deck.id, 'explore-learn', this.levelNumber, 100); }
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