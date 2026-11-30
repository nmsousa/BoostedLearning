/**
 * Quiz Page - multiple-choice practice.
 *
 * Shows a Dutch word and four English options; the user taps the correct
 * translation. Correct answers advance; wrong answers reveal the right one.
 * Level-based like the other modes, scored by first-try accuracy into stars
 * stored under the 'quiz' mode.
 *
 * @module app/exercises/quiz
 */

import { englishAlternatives } from '../../shared/articles';
import { sameMeaning } from '../../shared/synonyms';
import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FlashcardService, Flashcard, FlashcardDeck, PracticeMode } from '../../services/flashcard.service';
import { ToastController, NavController, ViewWillEnter, ViewWillLeave } from '@ionic/angular';
import { AudioService } from '../../services/audio.service';
import { SettingsService } from '../../services/settings.service';
import { I18nAngularService } from '../../services/i18n.service';
import { AddWordService } from '../../services/add-word.service';
import { BackInterceptorService } from '../../services/back-interceptor.service';
import { ExitConfirmService } from '../../services/exit-confirm.service';
import { journeyBackUrl } from '../../maps/journey/journey-back';
import { GameRulesService } from '../../services/game-rules.service';
import { accuracyRulesText, tooManyMistakes } from '../../shared/star-rules';
import { topicLevelsUpTo } from '../../maps/tree/tree-curriculum';

type QuizPhase = 'play' | 'complete';

interface QuizOption {
  label: string;
  correct: boolean;
  /** Set once the user has answered, to drive option colours. */
  revealed: boolean;
  chosen: boolean;
}

@Component({
  selector: 'app-quiz',
  templateUrl: './quiz.page.html',
  styleUrls: ['./quiz.page.scss'],
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuizPage implements OnInit, OnDestroy, ViewWillEnter, ViewWillLeave {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private navCtrl = inject(NavController);
  private flashcardService = inject(FlashcardService);
  private audio = inject(AudioService);
  private settings = inject(SettingsService);
  private rules = inject(GameRulesService);
  /** Admin mode: shows the star-rules button. */
  get adminMode(): boolean { return this.settings.adminMode(); }
  /** ADMIN: how stars are earned in this round. */
  showRules(): void { void this.rules.showRules(accuracyRulesText('Quiz', this.cards.length)); }
  private toast = inject(ToastController);
  private cdr = inject(ChangeDetectorRef);
  private i18n = inject(I18nAngularService);
  private addWordService = inject(AddWordService);
  private backInterceptor = inject(BackInterceptorService);
  private exitConfirm = inject(ExitConfirmService);

  /** Live "is a clip playing" signal + the real slow rate, for the audio icons. */
  readonly playing = this.audio.playing;
  /** Audio state for the icon: whether audio is sounding, and a counter that bumps
   *  on EVERY play so the icon replays its sound-wave animation (page-entry
   *  auto-plays and every repeat tap alike). */
  readonly playKind = this.audio.playKind;
  readonly playSeq = this.audio.playSeq;


  /** Hardware/gesture back: if there's progress to lose, show the confirm (and
   *  claim the press so the page isn't popped behind it); otherwise leave. */
  private readonly onHardwareBack: () => Promise<boolean> =
    () => this.exitConfirm.request(this.hasProgress, () => this.leave());

  ngOnDestroy(): void { this.backInterceptor.clear(this.onHardwareBack); this.exitConfirm.reset(); }
  async ionViewWillEnter(): Promise<void> {
    this.leaving = false;
    this.backInterceptor.register(this.onHardwareBack);
    // Ionic caches + REUSES page instances in the nav stack, so ngOnInit runs
    // only once. Re-run setup on every entry for a reused instance (e.g. the
    // Quiz was opened once via a direct F5 — before its Tree deck existed — and
    // is now re-entered from Explore). Without this the spinner stays stuck on
    // the earlier aborted load.
    if (this.didSetup) await this.setup();
  }
  ionViewWillLeave(): void { this.backInterceptor.clear(this.onHardwareBack); this.exitConfirm.reset(); }

  /** True when there is quiz progress worth confirming before leaving. */
  private get hasProgress(): boolean {
    return this.phase !== 'complete'
      && (this.currentIndex > 0 || this.correctCount > 0 || this.mistakes > 0);
  }

  /** Navigate away (shared by the X button, the confirm's End, and the admin
   *  paths). Marks the page as committed to leaving so the guard lets the
   *  navigation through. */
  private leave(): void { this.leaving = true; this.navCtrl.navigateBack(this.backUrl); }

  /** Guard contract: mid-session progress → show the shared "lose progress?"
   *  confirm on the page (parity with Write). */
  confirmExit(): void { void this.exitConfirm.request(this.hasProgress, () => this.leave()); }

  t(key: string, params?: Record<string, string | number>): string {
    return this.i18n.t(key, params);
  }

  /** Open the header menu: add a word, or hide the current word. */
  async openMenu(): Promise<void> {
    await this.addWordService.openModeMenu({
      languageCode: this.deck?.languageCode,
      currentWord: this.currentCard?.text ?? null,
      correctAnswer: this.currentCard ? this.flashcardService.bestTranslation(this.currentCard) : null,
      modeName: this.t('mode.titleQuiz'),
      onHidden: () => this.skipHiddenCard(),
      showAutoPlayToggle: true,
      onAdminComplete: (stars) => this.adminCompleteLevel(stars, false),
      onAdminCompleteAll: this.singlePass ? undefined : (stars) => this.adminCompleteLevel(stars, true),
    });
  }

  /** DEV-only: finish the level with a chosen star count (one round, or all 5). */
  private async adminCompleteLevel(stars: 0 | 1 | 2 | 3, allRounds: boolean): Promise<void> {
    if (this.levelNumber > 0 && this.deck) {
      if (allRounds) {
        await this.flashcardService.adminForceCompleteAllRounds(this.deck.id, this.mode, this.levelNumber, stars);
      } else {
        await this.flashcardService.adminForceComplete(this.deck.id, this.mode, this.levelNumber, stars);
      }
    }
    this.leaving = true;
    this.navCtrl.navigateBack(this.backUrl);
  }

  /** After hiding the current word, move to the next question. */
  private skipHiddenCard(): void {
    this.currentIndex++;
    if (this.currentIndex >= this.cards.length) {
      this.completeSession();
    } else {
      this.loadQuestion();
    }
    this.cdr.detectChanges();
  }

  deck: FlashcardDeck | null = null;
  levelNumber = 0;
  /** Progress namespace: 'quiz' normally, 'journey-quiz' as a Journey node. */
  private mode: PracticeMode = 'quiz';
  private backUrl = '/practice';
  /** True for a Journey node: one pass, no round loop/interstitial. */
  singlePass = false;

  // ── 5-round model ──────────────────────────────────────────────────────────
  round = 0;
  totalRounds = 5;
  roundsCompleted = 0;
  roundInterstitial = false;
  private missedThisLevel = new Set<string>();

  private readonly OPTION_COUNT = 4;

  // Cards for the session and progress through them.
  private cards: Flashcard[] = [];
  /** Skill/title of the current level (for the header), if any. */
  get levelTitle(): string { return this.cards[0]?.skill ?? ''; }
  currentIndex = 0;

  prompt = '';
  options: QuizOption[] = [];

  phase: QuizPhase = 'play';
  /** True while the session is being prepared (DB load). Prevents showing an
   *  empty play screen before the first question is ready. */
  isLoading = true;
  /** Set once we've committed to leaving the page, so the guard lets the
   *  navigation through (the confirm's End, the admin complete path, finish). */
  leaving = false;
  mistakes = 0;
  correctCount = 0;
  earnedStars = 0;
  isNewBest = false;

  private answered = false;

  private didSetup = false;

  async ngOnInit() { await this.setup(); }

  /** (Re)initialise the quiz session. Safe to call on every view-enter so a
   *  REUSED (cached) page instance re-reads the route + deck instead of being
   *  stuck on a previous, possibly aborted, load. */
  private async setup() {
    this.didSetup = true;
    // Reset per-session state so a reused instance starts clean.
    this.isLoading = true;
    this.phase = 'play';
    this.mode = 'quiz';
    this.singlePass = false;
    this.currentIndex = 0;
    this.correctCount = 0;
    this.mistakes = 0;
    this.roundInterstitial = false;
    this.cards = [];
    this.cdr.detectChanges();

    await this.flashcardService.initialize();

    const deckId = this.route.snapshot.paramMap.get('id');
    const levelParam = this.route.snapshot.queryParamMap.get('level');
    this.levelNumber = levelParam ? parseInt(levelParam, 10) : 0;
    // Journey Quiz node: score under 'journey-quiz', single pass, back to map.
    if (this.route.snapshot.queryParamMap.get('mode') === 'journey-quiz') {
      this.mode = 'journey-quiz';
      this.backUrl = journeyBackUrl(this.route.snapshot.queryParamMap);
      this.singlePass = true;
    }

    if (!deckId) {
      this.router.navigateByUrl(this.backUrl);
      return;
    }

    this.deck = this.flashcardService.getDeck(deckId);
    if (!this.deck) {
      this.router.navigateByUrl(this.backUrl);
      return;
    }

    let cards: Flashcard[];
    // TEMPORARY: admin test level — 2 fixed words, one pass, no persistence.
    // Skip playableCards (it strips identical-in-both-languages words, which
    // these test words are) so the 2 cards actually reach the board.
    if (this.flashcardService.isTestLevel(this.levelNumber)) {
      this.singlePass = true;
      this.totalRounds = 1;
      this.round = 1;
      this.roundsCompleted = 0;
      this.cards = this.flashcardService.getTestLevelCards(deckId);
      if (this.cards.length === 0) { this.phase = 'complete'; }
      else { this.loadQuestion(); }
      this.isLoading = false;
      this.cdr.detectChanges();
      return;
    }
    if (this.levelNumber > 0) {
      const isUnlocked = await this.flashcardService.isLevelUnlocked(deckId, this.mode, this.levelNumber);
      if (!isUnlocked) {
        this.router.navigateByUrl(this.backUrl);
        return;
      }
      if (this.singlePass) {
        this.totalRounds = 1;
        this.round = 1;
        this.roundsCompleted = 0;
        cards = this.flashcardService.getRoundCards(deckId, this.levelNumber, 1);
      } else {
        this.roundsCompleted = await this.flashcardService.getRoundsCompleted(deckId, this.mode, this.levelNumber);
        this.round = Math.min(this.totalRounds, this.roundsCompleted + 1);
        cards = this.flashcardService.getRoundCards(deckId, this.levelNumber, this.round);
      }
    } else {
      cards = this.flashcardService.getFlashcardQueue(deckId, 20);
    }

    // Exclude cards identical in both languages (the prompt word would also be
    // one of the options, making the question trivial).
    cards = this.flashcardService.playableCards(cards);

    this.cards = this.shuffle(cards);

    if (this.cards.length === 0) {
      this.phase = 'complete';
    } else {
      this.loadQuestion();
    }

    this.isLoading = false;
    this.cdr.detectChanges();
  }

  get progress(): number {
    if (this.cards.length === 0) return 0;
    return (this.currentIndex / this.cards.length) * 100;
  }

  get total(): number {
    return this.cards.length;
  }

  private get currentCard(): Flashcard | null {
    return this.cards[this.currentIndex] ?? null;
  }


  /** Play the prompt word: recorded clip if available, else device TTS. */
  async playWord() {
    if (!this.currentCard) return;
    const res = await this.audio.playWord(
      this.currentCard.text,
      this.currentCard.audioUrl,
      this.settings.learningLanguage()
    );
    if (!res.ok && res.reason) {
      const t = await this.toast.create({ message: res.reason, duration: 2500, position: 'bottom' });
      await t.present();
    }
  }

  /** Build the prompt + options for the current card. */
  private loadQuestion() {
    this.answered = false;
    const card = this.cards[this.currentIndex];
    this.prompt = card.text;

    const correctLabel = this.flashcardService.bestTranslation(card);
    const promptLower = card.text.trim().toLowerCase();
    // Every valid meaning of this word (incl. synonyms like hello / hi / good morning):
    // none of them may show up as a WRONG option next to the right one.
    const validMeanings = [correctLabel, ...card.translations.flatMap(x => englishAlternatives(x))];

    // Gather distractors from other cards in the deck (clean translations),
    // excluding any that equal the correct answer or the prompt word itself.
    // "—" is the Tree deck's placeholder for not-yet-authored levels; it is
    // never a meaningful option.
    const usable = (cards: Flashcard[]): string[] => cards
      .filter(c => c.id !== card.id)
      .map(c => this.flashcardService.bestTranslation(c))
      .filter(t => {
        const tl = t.trim().toLowerCase();
        return tl && tl !== '—' && tl !== correctLabel.toLowerCase() && tl !== promptLower
          && !validMeanings.some(m => sameMeaning(m, t));
      });
    const pool = usable(this.deck?.cards ?? []);

    // Explore (Tree) lessons: take the wrong answers from the SAME TOPIC first
    // (this level + the topic's earlier levels), so an answer can't be ruled out
    // just because it's about something else (a travel word offered "head").
    // Only if the topic can't supply enough do we top up from the rest of the deck.
    const need = this.OPTION_COUNT - 1;
    let distractors: string[];
    // Explore+ lessons: the lesson itself is the topic (its own words).
    const topicLevels = !this.deck ? []
      : this.flashcardService.isLessonDeckId(this.deck.id) ? [this.levelNumber]
      : this.flashcardService.isTreeDeckId(this.deck.id) ? topicLevelsUpTo(this.levelNumber) : [];
    if (this.deck && topicLevels.length > 0) {
      const deckId = this.deck.id;
      const topicPool = usable(topicLevels.flatMap(n => this.flashcardService.getLevelCards(deckId, n)));
      distractors = this.pickDistractors(topicPool, correctLabel, need);
      if (distractors.length < need) {
        const rest = pool.filter(t => !distractors.includes(t));
        distractors = [...distractors, ...this.pickDistractors(rest, correctLabel, need - distractors.length)];
      }
    } else {
      distractors = this.pickDistractors(pool, correctLabel, need);
    }

    const labels = this.shuffle([correctLabel, ...distractors]);
    this.options = labels.map(label => ({
      label,
      correct: label === correctLabel,
      revealed: false,
      chosen: false,
    }));

    // Auto-play the prompt word when the question appears (normal speed), so
    // the learner hears it immediately — like Learn / Flashcards.
    if (this.settings.autoPlayAudio()) {
      setTimeout(() => void this.playWord(), 200);
    }
  }

  /** Number of words in a translation label. */
  private wordCount(s: string): number {
    return s.trim().split(/\s+/).filter(Boolean).length;
  }

  /**
   * Pick `n` distractors that, as much as possible, have the SAME word count as
   * the correct answer — so a 1-word answer isn't given away by a long
   * multi-word option. We prefer exact word-count matches, then fall back to
   * the nearest counts, so we always return `n` options even in small decks.
   */
  private pickDistractors(pool: string[], correctLabel: string, n: number): string[] {
    const unique = [...new Set(pool)];
    const target = this.wordCount(correctLabel);

    // Group by |wordCount - target| so exact matches come first (distance 0),
    // then 1-off, etc. Shuffle within each distance band for variety.
    const byDistance = new Map<number, string[]>();
    for (const s of unique) {
      const d = Math.abs(this.wordCount(s) - target);
      (byDistance.get(d) ?? byDistance.set(d, []).get(d)!).push(s);
    }

    const ordered: string[] = [];
    for (const d of [...byDistance.keys()].sort((a, b) => a - b)) {
      ordered.push(...this.shuffle(byDistance.get(d)!));
    }
    return ordered.slice(0, n);
  }

  choose(option: QuizOption) {
    if (this.answered) return;
    this.answered = true;
    option.chosen = true;

    // Reveal correctness on all options.
    for (const o of this.options) o.revealed = true;

    if (option.correct) {
      this.correctCount++;
      // No replay on a correct answer: the word already played when the
      // question loaded, so hearing it again right before the next word is noise.
      if (this.deck) {
        this.flashcardService.rateFlashcard(this.deck.id, this.cards[this.currentIndex].id, 'easy');
      }
    } else {
      this.mistakes++;
      this.missedThisLevel.add(this.cards[this.currentIndex].id);
      if (this.deck) {
        this.flashcardService.rateFlashcard(this.deck.id, this.cards[this.currentIndex].id, 'hard');
      }
    }

    this.cdr.detectChanges();

    // More than half wrong: stop with an encouraging message (nothing saved).
    if (!option.correct && tooManyMistakes(this.mistakes, this.cards.length)) {
      setTimeout(() => void this.rules.stopEarly(() => this.leave()), 1100);
      return;
    }

    // Pause to show the result, then advance.
    setTimeout(() => {
      this.currentIndex++;
      if (this.currentIndex >= this.cards.length) {
        this.completeSession();
      } else {
        this.loadQuestion();
      }
      this.cdr.detectChanges();
    }, option.correct ? 650 : 1100);
  }

  private shuffle<T>(arr: T[]): T[] {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  private async completeSession() {
    const total = this.cards.length;
    const scorePercent = total > 0 ? Math.round((this.correctCount / total) * 100) : 0;

    if (this.levelNumber <= 0 || !this.deck) {
      this.phase = 'complete';
      this.earnedStars = this.flashcardService.calculateStars(scorePercent);
      this.cdr.detectChanges();
      return;
    }

    const result = await this.flashcardService.saveRoundProgress(
      this.deck.id, this.mode, this.levelNumber, scorePercent
    );
    this.roundsCompleted = result.roundsCompleted;
    this.earnedStars = result.stars;
    // Journey node: one pass = done (no interstitial). Otherwise the 5-round rule.
    this.isNewBest = this.singlePass ? true : result.levelComplete;
    this.roundInterstitial = this.singlePass ? false : !result.levelComplete;
    this.phase = 'complete';
    this.cdr.detectChanges();
  }

  /**
   * True only when the NEXT round actually biases toward words missed in this
   * level (final round, with recorded misses). Rounds 2–4 mix new words with
   * earlier-level review, so they get a neutral message instead.
   */
  get nextRoundFocusesOnMissed(): boolean {
    const nextRound = this.roundsCompleted + 1;
    return nextRound >= this.totalRounds && this.missedThisLevel.size > 0;
  }

  /** Continue to the next round. */
  nextRound(): void {
    if (!this.deck) return;
    this.round = Math.min(this.totalRounds, this.roundsCompleted + 1);
    let cards = this.flashcardService.getRoundCards(
      this.deck.id, this.levelNumber, this.round, [...this.missedThisLevel]
    );
    cards = this.flashcardService.playableCards(cards);
    this.cards = this.shuffle(cards);
    this.currentIndex = 0;
    this.correctCount = 0;
    this.mistakes = 0;
    this.roundInterstitial = false;
    this.phase = 'play';
    if (this.cards.length === 0) { this.completeSession(); return; }
    this.loadQuestion();
    this.cdr.detectChanges();
  }

  finish() {
    this.leaving = true;
    this.navCtrl.navigateBack(this.backUrl);
  }

  /** Header X: same confirm-if-progress behaviour as hardware/gesture back. */
  close() {
    void this.exitConfirm.request(this.hasProgress, () => this.leave());
  }
}
