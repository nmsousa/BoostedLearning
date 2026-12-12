/**
 * Learn Page — the lesson, read like a grammar book.
 *
 * A lesson that authors `teaching` reads as one continuous flow: one page per
 * rule (body, speech-bubble examples, a table, a warning), then that rule's
 * quick checks answered in place, then the next rule, then a closing review
 * that mixes every rule, the word list and "À retenir". The reader starts on
 * rule 1; the header carries four tabs — Start, Exercises, Word list and
 * To remember — which show where the reader is and open those pages in one
 * tap. The numbered rule tabs were removed because they meant nothing to
 * the user; the rules are walked in order with Previous/Next and the
 * arrow keys. A lesson without `teaching` keeps the single
 * word-list page it has always had, so the page works for every level.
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
  ElementRef, HostListener, ViewChild,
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
import type { Lesson, LessonWord, TeachingCheck } from '../../maps/explore-plus/lessons/lesson-types';
import {
  checkOptions, isCheckCorrect, isPracticeSection, ruleLines, ruleSpans, tableView, teachingChapters as chapterList,
  teachingPages, teachingTabs,
  type TeachingChapter, type TeachingPage, type TeachingTab, type TeachingTabKey, type TeachingTableView,
} from '../../maps/explore-plus/lessons/lesson-teaching';
import { hasOpenOverlay, hasShortcutModifier, isEnabledControl, isPageVisible, isTypingTarget } from '../../shared/keyboard';
import { registerOf } from '../../shared/register';
import { stripGlossNotes } from '../../shared/gloss-text';
import { englishWithArticle } from '../../shared/articles';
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
  /** The chapter strip in the header, kept scrolled to the active tab. */
  @ViewChild('rail') private rail?: ElementRef<HTMLElement>;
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
  /** Legend letters for the quick-check options. */
  readonly letters = ['A', 'B', 'C', 'D'];
  /** The example sentence whose audio was last started, so only its bubble
   *  (and its own speaker) animates. */
  private playingExample = '';

  /** The lesson's word-list words: French, meaning and audio, so a tappable
   *  word inside a rule (an example, a table cell) can be heard and translated
   *  without leaving the page. Keyed by normalised French text. */
  private readonly wordByFr = new Map<string, LearnCard>();

  /** Whether a French word of the page is one of the lesson's words. */
  private normFr(value: string): string {
    return value.normalize('NFC').toLocaleLowerCase('fr').replace(/[’‘]/g, "'").trim();
  }

  /** The lesson word a tapped French word belongs to (exact, then a bare-noun
   *  or plural match), so "livres" hears and shows "des livres". */
  lessonWordOf(fr: string): LearnCard | undefined {
    const key = this.normFr(fr);
    if (!key) return undefined;
    const exact = this.wordByFr.get(key);
    if (exact) return exact;
    // Bare noun without its article ("café" → "un café"), then a final-s plural.
    const bare = key.replace(/^(le|la|les|un|une|des)\s+|^l'/i, '');
    for (const card of this.wordByFr.values()) {
      const bareCard = this.normFr(card.fr).replace(/^(le|la|les|un|une|des)\s+|^l'/i, '');
      if (bareCard === bare) return card;
      if (bare.endsWith('s') && bareCard === bare.slice(0, -1)) return card;
    }
    return undefined;
  }

  /** Hear a tapped word of this lesson, and open its meaning where one is
   *  known. The word list match is best (it is the word as taught); the
   *  app-wide glossary behind <app-tap-text> covers the rest. */
  async tapWord(fr: string): Promise<void> {
    const card = this.lessonWordOf(fr);
    if (card) {
      this.playingText = card.fr;
      await this.report(await this.audio.playWord(card.fr, card.audioUrl, this.settings.learningLanguage()));
    }
    // The tappable component below already opens the meaning popup on tap;
    // this handler only plays the sound, in the lesson's own recording where
    // the word is one of its words.
  }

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
    this.visited = new Set([this.index]);
    this.answers = this.checks.map(() => null);
    this.results = this.checks.map(() => null);
    this.cards = this.buildCards(deckId, levelCards);
    this.wordByFr.clear();
    for (const card of this.cards) this.wordByFr.set(this.normFr(card.fr), card);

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

  /**
   * The reader's word list. An authored lesson lists its OWN words, in the
   * order it teaches them, so every one of them shows: the level deck keeps one
   * card per English prompt, and two words that share a gloss ("un" / "une",
   * "ce qui" / "ce que") left one of them out of the deck entirely. A word with
   * no deck card still shows, and its speaker falls back to the device voice.
   */
  private buildCards(deckId: string, levelCards: VocabularyCard[]): LearnCard[] {
    const byText = new Map(levelCards.filter(c => !!c.text).map(c => [this.normFr(c.text), c]));
    const authored = this.lesson?.words ?? [];
    if (authored.length) {
      return authored.map(word => {
        const card = byText.get(this.normFr(word.fr));
        const meta = card ? lookupLessonWord(card.text, card.translations[0]) ?? word : word;
        return {
          fr: word.fr,
          en: this.glossFor(word, card),
          gender: card?.gender
            ?? (word.gender === 'masculine' ? 'm' : word.gender === 'feminine' ? 'f' : undefined),
          register: card?.register ?? registerOf(word.en) ?? undefined,
          audioUrl: card?.audioUrl ?? null,
          note: meta.note,
          icon: word.icon ?? meta.icon,
        };
      });
    }
    return levelCards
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
  }

  /** A word's English line: the deck's wording when there is a card, else the
   *  lesson's own gloss, with the article a noun takes in English. */
  private glossFor(word: LessonWord, card?: VocabularyCard): string {
    // A bare article is not a noun, and the bracket IS its meaning here: the
    // deck shortens "a / an (masculine)" and "a / an (feminine)" to "a", which
    // tells the two apart not at all.
    if (/^(?:un|une|des|du|de la|de l['’])$/i.test(word.fr.trim())) {
      return word.en.trim();
    }
    if (card) return stripGlossNotes(this.vocabulary.bestTranslation(card));
    return englishWithArticle(word.fr, stripGlossNotes(word.en));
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

  /** The lesson read as chapters (kept for the reader's outline helpers). */
  get chapters(): TeachingChapter[] { return chapterList(this.pages); }

  /** The pages seen so far in this session: a tab is done once all of its own
   *  pages have been seen (a rule counts its quick checks too). */
  private visited = new Set<number>([0]);

  /**
   * The chapter strip shown in the header: Start, Exercises, Word list and
   * To remember. Numbered rule tabs meant nothing to the user, so the strip
   * now has only the pages that need a shortcut of their own. The rules
   * themselves are walked with Previous/Next, one after the other.
   */
  get tabs(): (TeachingTab & { active: boolean; label: string; locked: boolean })[] {
    const blocked = this.firstUnansweredCheck;
    return teachingTabs(this.pages, this.visited).map(tab => ({
      ...tab,
      label: this.tabLabel(tab.kind),
      active: this.tabCovers(tab.kind, this.index),
      // A tab cannot open a page past the first unanswered check. Sending the
      // tap to that check instead looked like a dead button, so the tab is
      // shown as locked and openSection keeps the same guard.
      locked: blocked !== null && tab.index > blocked,
    }));
  }

  /** Whether `page` belongs to the job a tab does (mirrors tabPages). */
  private tabCovers(key: TeachingTabKey, page: number): boolean {
    const kind = this.pages[page]?.kind;
    if (!kind) return false;
    if (key === 'exercises') return kind === 'check';
    if (key === 'words') return kind === 'words';
    if (key === 'remember') return kind === 'remember';
    // Start holds every rule page: reading the rules IS the start of the
    // lesson, and highlighting only the first rule left the strip with no tab
    // at all on rule 2. A check, the word list or the recap takes over from it.
    return kind === 'lesson';
  }

  /** The icon of a tab: home for the beginning, a game pad for the exercises,
   *  a book for the word list and a pin for the take-aways. */
  chapterIcon(kind: TeachingTabKey): string {
    if (kind === 'words') return 'book-outline';
    if (kind === 'remember') return 'pin';   // 📌, the take-away marker of the recap page
    if (kind === 'exercises') return 'game-controller-outline';
    return 'home-outline';
  }

  /** A tab's heading in the reader's own language. */
  private tabLabel(key: TeachingTabKey): string {
    if (key === 'words') return this.t('learn.wordsLabel');
    if (key === 'remember') return this.t('learn.recapLabel');
    if (key === 'exercises') return this.t('learn.reviewLabel');
    return this.t('learn.startLabel');
  }

  /** The line shown on the first check of the closing review, so the reader
   *  knows these checks mix every rule instead of arriving from nowhere. */
  get reviewIntro(): string | null {
    const owner = this.section;
    if (!owner || !isPracticeSection(owner)) return null;
    const previous = this.pages[this.index - 1];
    if (previous?.kind === 'check' && previous.section === owner) return null;
    return owner.body;
  }

  /** The page of the first quick check still waiting for an answer, or null
   *  when every check is done. No tab may open a chapter past it. */
  private get firstUnansweredCheck(): number | null {
    let checkIndex = 0;
    for (let page = 0; page < this.pages.length; page++) {
      if (this.pages[page].kind !== 'check') continue;
      if ((this.results[checkIndex] ?? null) === null) return page;
      checkIndex++;
    }
    return null;
  }

  /** Jump to a chapter from its tab in the header. A tab opens a chapter, it
   *  does not skip the work: a quick check still waiting sends the reader to
   *  that check, so jumping to the recap cannot finish the lesson. */
  openSection(target: number): void {
    if (this.transitioning || target < 0 || target >= this.pages.length) return;
    const blocked = this.firstUnansweredCheck;
    if (blocked !== null && target > blocked) target = blocked;
    if (target === this.index) return;
    this.animateTo(target);
  }

  /** Keep the active tab visible in the strip without moving the page.
   *  Assigns scrollLeft (instant): smooth scrolling is ignored inside the
   *  toolbar's shadow tree in some engines. */
  private centerActiveTab(): void {
    const rail = this.rail?.nativeElement;
    const tab = rail?.querySelector<HTMLElement>('.learn-tab.is-active');
    if (!rail || !tab) return;
    const centered = tab.offsetLeft - (rail.clientWidth - tab.offsetWidth) / 2;
    rail.scrollLeft = Math.max(0, Math.min(centered, rail.scrollWidth - rail.clientWidth));
  }

  /** A rule body split into one line per idea (see ruleLines). */
  readonly bodyLines = ruleLines;

  /** One rule line split into plain and bold pieces (see ruleSpans). */
  readonly spans = ruleSpans;

  get isLast(): boolean { return this.index >= this.pages.length - 1; }

  /**
   * The card's note, unless a gender badge already says the same thing. A row
   * that reads "un livre — a book — Masculine noun." next to a "Masculine · un"
   * badge states the gender twice; the badge wins, and notes that carry extra
   * information ("Feminine form; the final e is not pronounced") stay.
   */
  noteOf(card: LearnCard): string | null {
    const note = card.note?.trim();
    if (!note) return null;
    if (card.gender && /^(?:masculine|feminine)\b[^:;]*\.?$/i.test(note)) return null;
    return note;
  }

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
    // A quick check is answered before the reader may move on, by button,
    // keyboard or swipe alike.
    if (this.kind === 'check' && this.checkResult === null) return;
    if (this.isLast) { this.phase = 'done'; this.cdr.detectChanges(); return; }
    this.animateTo(this.index + 1);
  }

  // ── Swipe ─────────────────────────────────────────────────────────────────

  /** Where the current drag started, so a mostly vertical drag (scrolling the
   *  page) never turns it. */
  private dragStart: { x: number; y: number; id: number } | null = null;
  /** Shortest horizontal drag that counts as a page swipe, in px. */
  private static readonly SWIPE_MIN_PX = 56;

  @HostListener('touchstart', ['$event'])
  onTouchStart(event: TouchEvent): void {
    const touch = event.touches[0];
    this.dragStart = event.touches.length === 1 && touch
      ? { x: touch.clientX, y: touch.clientY, id: touch.identifier }
      : null;
  }

  /** Swipe left = Next, swipe right = Previous — the same pages the footer
   *  buttons open, with the same guards. */
  @HostListener('touchend', ['$event'])
  onTouchEnd(event: TouchEvent): void {
    const start = this.dragStart;
    this.dragStart = null;
    const active = this.phase === 'learning' && !this.isLoading;
    if (!start || !active || hasOpenOverlay()) return;
    let touch: Touch | null = null;
    for (let i = 0; i < event.changedTouches.length; i++) {
      const candidate = event.changedTouches.item(i);
      if (candidate && candidate.identifier === start.id) { touch = candidate; break; }
    }
    if (!touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    // Ignore scrolling: the drag must be mostly horizontal and long enough.
    if (Math.abs(dx) < LearnPage.SWIPE_MIN_PX || Math.abs(dx) <= Math.abs(dy) * 1.5) return;
    if (dx < 0) void this.next(); else this.prev();
  }

  /** Change the visible page with a short transition, blocking further taps
   *  until it finishes (so a double-tap can't skip a page). A page that opens
   *  on the word list also speaks its first word. */
  private animateTo(newIndex: number, play = false): void {
    this.transitioning = true;
    this.cdr.detectChanges();
    setTimeout(() => {
      this.index = newIndex;
      this.visited.add(newIndex);
      this.transitioning = false;
      this.cdr.detectChanges();
      this.centerActiveTab();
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