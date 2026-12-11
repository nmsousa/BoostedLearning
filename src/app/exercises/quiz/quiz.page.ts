/**
 * Quiz Page - multiple-choice practice.
 *
 * Shows a Dutch word and three (all of A1) or four English options; the user
 * taps the correct translation. The word itself can be tapped to reveal its
 * meaning: a study aid, underlined so the affordance is visible.
 * Correct answers advance; wrong answers reveal the right one.
 * Level-based like the other modes, scored by first-try accuracy into stars
 * stored under the 'quiz' mode.
 *
 * @module app/exercises/quiz
 */

import { englishAlternatives } from '../../shared/articles';
import { sameMeaning } from '../../shared/synonyms';
import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { VocabularyService, VocabularyCard, VocabularyDeck, PracticeMode } from '../../services/vocabulary.service';
import { NavController, ViewWillEnter, ViewWillLeave } from '@ionic/angular';
import { AppDialogService } from '../../services/app-dialog.service';
import { TapPopupService } from '../../shared/tap-popup.service';
import { AudioService } from '../../services/audio.service';
import { FeedbackSoundService } from '../../services/feedback-sound.service';
import { SettingsService } from '../../services/settings.service';
import { I18nAngularService } from '../../services/i18n.service';
import { ArcadeService, parseArcadeVariant } from '../../services/arcade.service';
import { AddWordService } from '../../services/add-word.service';
import { ExerciseSessionBase } from '../exercise-session.base';
import { VolumeWarningService } from '../../services/volume-warning.service';
import { journeyBackUrl } from '../../maps/journey/journey-back';
import { readLessonRoute } from '../../maps/explore-plus/lesson-route';
import { GameRulesService } from '../../services/game-rules.service';
import { accuracyRulesText, tooManyMistakes } from '../../shared/star-rules';
import { stripGlossNotes } from '../../shared/gloss-text';
import { topicLevelsUpTo } from '../../maps/explore-core/explore-curriculum';
import { lessonQuizOptions } from '../../maps/explore-plus/lessons/lessons';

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
export class QuizPage extends ExerciseSessionBase implements OnInit, OnDestroy, ViewWillEnter, ViewWillLeave {
  private route = inject(ActivatedRoute);
  readonly arcade = inject(ArcadeService);
  private router = inject(Router);
  private navCtrl = inject(NavController);
  private vocabularyService = inject(VocabularyService);
  private audio = inject(AudioService);
  private feedbackSound = inject(FeedbackSoundService);
  private settings = inject(SettingsService);
  private rules = inject(GameRulesService);
  private volumeWarning = inject(VolumeWarningService);
  /** Admin mode: shows the star-rules button. */
  get adminMode(): boolean { return this.settings.adminMode(); }
  /** ADMIN: how stars are earned in this round. */
  showRules(): void { void this.rules.showRules(accuracyRulesText('Quiz', this.cards.length)); }
  private toast = inject(AppDialogService);
  private cdr = inject(ChangeDetectorRef);
  private i18n = inject(I18nAngularService);
  private addWordService = inject(AddWordService);
  protected readonly tapPopup = inject(TapPopupService);

  /** Live "is a clip playing" signal + the real slow rate, for the audio icons. */
  readonly playing = this.audio.playing;
  /** Audio state for the icon: whether audio is sounding, and a counter that bumps
   *  on EVERY play so the icon replays its sound-wave animation (page-entry
   *  auto-plays and every repeat tap alike). */
  readonly playKind = this.audio.playKind;
  readonly playSeq = this.audio.playSeq;


  ngOnDestroy(): void { this.tapPopup.closeIf(this); this.exitSession(); }
  async ionViewWillEnter(): Promise<void> {
    this.enterSession();
    // Ionic caches + REUSES page instances in the nav stack, so ngOnInit runs
    // only once. Re-run setup on every entry for a reused instance (e.g. the
    // Quiz was opened once via a direct F5 — before its Explore deck existed — and
    // is now re-entered from Explore). Without this the spinner stays stuck on
    // the earlier aborted load.
    if (this.didSetup) await this.setup();
  }
  ionViewWillLeave(): void { this.tapPopup.closeIf(this); this.exitSession(); }

  /** True when there is quiz progress worth confirming before leaving. */
  protected get hasProgress(): boolean {
    return this.phase !== 'complete'
      && (this.currentIndex > 0 || this.correctCount > 0 || this.mistakes > 0);
  }

  /** Navigate away (shared by the X button, the confirm's End, and the admin
   *  paths). Marks the page as committed to leaving so the guard lets the
   *  navigation through. */
  protected leave(): void { this.leaving = true; this.navCtrl.navigateBack(this.backUrl); }

  t(key: string, params?: Record<string, string | number>): string {
    return this.i18n.t(key, params);
  }

  /** Report the word just answered (the answer sheet is the only entry). */
  reportExercise(): void {
    void this.addWordService.reportProblem({
      languageCode: this.deck?.languageCode,
      modeName: this.t('mode.titleQuiz'),
      currentWord: this.currentCard?.text ?? null,
      correctAnswer: this.correctLabel,
      reportContext: 'exercise',
    });
  }

  /** After hiding the current word, move to the next question. */
  deck: VocabularyDeck | null = null;
  levelNumber = 0;
  /** Progress namespace: 'quiz' normally, 'explore-quiz' as a Journey node. */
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

  /**
   * Answer options: all of A1 keeps three (a beginner shouldn't sift through
   * four), A2 and above use four. Only Explore+ lesson decks carry a band.
   */
  private get optionCount(): number {
    return this.isLessonLevel ? lessonQuizOptions(this.levelNumber) : 4;
  }

  /** True when this session is an Explore+ lesson (deck + authored level). */
  private get isLessonLevel(): boolean {
    return this.levelNumber > 0 && !!this.deck && this.vocabularyService.isLessonDeckId(this.deck.id);
  }

  /** Quiz Audio (Journey node): the word is only heard; options are words. */
  audioMode = false;

  /** Tapping the prompt reveals its translation (a study aid). */
  get allowPromptPeek(): boolean {
    // "—" is the Explore deck's placeholder for a meaning that is not authored yet.
    const meaning = this.translation.trim();
    return !this.audioMode && !!meaning && meaning !== '—';
  }

  // Cards for the session and progress through them.
  private cards: VocabularyCard[] = [];
  /** Skill/title of the current level (for the header), if any. */
  get levelTitle(): string { return this.cards[0]?.skill ?? ''; }
  currentIndex = 0;
  /** Per-question result for the shared header bar (green/red). */
  progressResults: ('correct' | 'wrong' | null)[] = [];

  prompt = '';
  /** Translation shown by the A1 hint (the current card's best meaning). */
  translation = '';
  options: QuizOption[] = [];

  phase: QuizPhase = 'play';
  /** True while the session is being prepared (DB load). Prevents showing an
   *  empty play screen before the first question is ready. */
  isLoading = true;
  mistakes = 0;
  correctCount = 0;
  earnedStars = 0;
  isNewBest = false;

  private answered = false;

  /** Exposed to the template: the result line must be readable text, not colour only. */
  get isAnswered(): boolean {
    return this.answered;
  }

  /** Whether the option chosen for the current question was the correct one. */
  get lastAnswerCorrect(): boolean {
    return this.options.some(o => o.chosen && o.correct);
  }

  /** True while the stop-early message is coming: no Next/Ok sheet then. */
  private stopping = false;

  /** Result sheet state: Correct (green Next) / Incorrect (red Ok), once answered. */
  get sheetResult(): 'correct' | 'wrong' | null {
    if (!this.answered || this.stopping) return null;
    return this.lastAnswerCorrect ? 'correct' : 'wrong';
  }

  /** The correct option's text, shown in the sheet after a wrong answer. */
  get correctLabel(): string | null {
    return this.options.find(o => o.correct)?.label ?? null;
  }

  private didSetup = false;

  async ngOnInit() { await this.setup(); }

  /** (Re)initialise the quiz session. Safe to call on every view-enter so a
   *  REUSED (cached) page instance re-reads the route + deck instead of being
   *  stuck on a previous, possibly aborted, load. */
  private async setup() {
    this.didSetup = true;
    this.stopping = false;
    this.arcade.begin(parseArcadeVariant(this.route.snapshot.queryParamMap.get('variant')));
    // Reset per-session state so a reused instance starts clean.
    this.isLoading = true;
    this.phase = 'play';
    this.mode = 'quiz';
    this.singlePass = false;
    this.audioMode = false;
    this.currentIndex = 0;
    this.correctCount = 0;
    this.mistakes = 0;
    this.progressResults = [];
    this.roundInterstitial = false;
    this.cards = [];
    this.cdr.detectChanges();

    await this.vocabularyService.initialize();

    // Explore lesson route: the lesson id carries the deck + level.
    const lesson = readLessonRoute(this.route);
    const deckId = lesson?.deckId ?? this.route.snapshot.paramMap.get('id');
    const levelParam = this.route.snapshot.queryParamMap.get('level');
    this.levelNumber = lesson?.level ?? (levelParam ? parseInt(levelParam, 10) : 0);
    const modeParam = lesson?.mode ?? this.route.snapshot.queryParamMap.get('mode');
    if (lesson) this.backUrl = lesson.backUrl;
    // Explore Quiz node: score under 'explore-quiz', single pass, back to the level.
    if (modeParam === 'explore-quiz' || modeParam === 'explore-quiz-audio') {
      this.mode = modeParam;
      this.audioMode = modeParam === 'explore-quiz-audio';
      if (!lesson) this.backUrl = journeyBackUrl(this.route.snapshot.queryParamMap);
      this.singlePass = true;
    } else if (modeParam === 'quiz-audio') {
      // Standalone Quiz Audio from the practice list: 5 scored rounds, like
      // the normal Quiz, but every question is heard instead of shown.
      this.mode = 'quiz-audio';
      this.audioMode = true;
    }

    if (!deckId) {
      this.router.navigateByUrl(this.backUrl);
      return;
    }

    this.deck = this.vocabularyService.getDeck(deckId);
    if (!this.deck) {
      this.router.navigateByUrl(this.backUrl);
      return;
    }

    let cards: VocabularyCard[];
    // TEMPORARY: admin test level — 2 fixed words, one pass, no persistence.
    // Skip playableCards (it strips identical-in-both-languages words, which
    // these test words are) so the 2 cards actually reach the board.
    if (this.vocabularyService.isTestLevel(this.levelNumber)) {
      this.singlePass = true;
      this.totalRounds = 1;
      this.round = 1;
      this.roundsCompleted = 0;
      this.cards = this.vocabularyService.getTestLevelCards(deckId);
      if (this.cards.length === 0) { this.phase = 'complete'; }
      else { this.loadQuestion(); }
      this.isLoading = false;
      this.cdr.detectChanges();
      return;
    }
    if (this.levelNumber > 0) {
      const isUnlocked = await this.vocabularyService.isLevelUnlocked(deckId, this.mode, this.levelNumber);
      if (!isUnlocked) {
        this.router.navigateByUrl(this.backUrl);
        return;
      }
      if (this.singlePass) {
        this.totalRounds = 1;
        this.round = 1;
        this.roundsCompleted = 0;
        cards = this.vocabularyService.getRoundCards(deckId, this.levelNumber, 1);
      } else {
        this.roundsCompleted = await this.vocabularyService.getRoundsCompleted(deckId, this.mode, this.levelNumber);
        this.round = Math.min(this.totalRounds, this.roundsCompleted + 1);
        cards = this.vocabularyService.getRoundCards(deckId, this.levelNumber, this.round);
      }
    } else {
      cards = this.vocabularyService.getPracticeQueue(deckId, 20);
    }

    // Exclude cards identical in both languages (the prompt word would also be
    // one of the options, making the question trivial).
    cards = this.vocabularyService.playableCards(cards);

    this.cards = this.shuffle(cards);

    if (this.cards.length === 0) {
      this.phase = 'complete';
    } else {
      this.loadQuestion();
    }

    this.isLoading = false;
    this.cdr.detectChanges();
  }

  /** Rounded bar fill. Counts the question on screen so it is never empty. */
  get progress(): number {
    if (this.cards.length === 0) return 0;
    return ((this.currentIndex + 1) / this.cards.length) * 100;
  }

  get total(): number {
    return this.cards.length;
  }

  /** Checked questions so far, including the one whose result is on screen. */
  get progressFilled(): number {
    return this.currentIndex + (this.answered ? 1 : 0);
  }

  private get currentCard(): VocabularyCard | null {
    return this.cards[this.currentIndex] ?? null;
  }


  /** Play the prompt word: recorded clip if available, else device TTS. */
  async playWord() {
    if (!this.currentCard) return;
    if (this.audioMode) void this.volumeWarning.checkForAudio();
    const res = await this.audio.playWord(
      this.currentCard.text,
      this.currentCard.audioUrl,
      this.settings.learningLanguage()
    );
    if (!res.ok && res.reason) {
      const t = await this.toast.toast({ message: res.reason, duration: 2500, position: 'bottom' });
      await t.present();
    }
  }

  /** Build the prompt + options for the current card. */
  private loadQuestion() {
    this.answered = false;
    const card = this.cards[this.currentIndex];
    this.prompt = card.text;
    this.tapPopup.closeIf(this);

    if (this.audioMode) { this.loadAudioQuestion(card.text.trim()); return; }

    const correctLabel = this.vocabularyService.bestTranslation(card);
    this.translation = stripGlossNotes(correctLabel);
    const promptLower = card.text.trim().toLowerCase();
    // Every valid meaning of this word (incl. synonyms like hello / hi / good morning):
    // none of them may show up as a WRONG option next to the right one.
    const validMeanings = [correctLabel, ...card.translations.flatMap(x => englishAlternatives(x))];

    // Gather distractors from other cards in the deck (clean translations),
    // excluding any that equal the correct answer or the prompt word itself.
    // "—" is the Explore deck's placeholder for not-yet-authored levels; it is
    // never a meaningful option.
    // Options show the gloss WITHOUT its authoring note, so two cards whose
    // notes differ ("which (m. sg.)" / "which (f. sg.)") would become the same
    // visible label. Never offer such a card as a distractor.
    const shownCorrect = stripGlossNotes(correctLabel).toLowerCase();
    const usable = (cards: VocabularyCard[]): string[] => cards
      .filter(c => c.id !== card.id)
      .map(c => this.vocabularyService.bestTranslation(c))
      .filter(t => {
        const tl = t.trim().toLowerCase();
        return tl && tl !== '—' && tl !== correctLabel.toLowerCase() && tl !== promptLower
          && stripGlossNotes(t).toLowerCase() !== shownCorrect
          && !validMeanings.some(m => sameMeaning(m, t));
      });
    const pool = usable(this.deck?.cards ?? []);

    // Explore lessons: take the wrong answers from the SAME TOPIC first
    // (this level + the topic's earlier levels), so an answer can't be ruled out
    // just because it's about something else (a travel word offered "head").
    // Only if the topic can't supply enough do we top up from the rest of the deck.
    const need = this.optionCount - 1;
    let distractors: string[];
    // Explore+ lessons: the lesson itself is the topic (its own words).
    const topicLevels = !this.deck ? []
      : this.vocabularyService.isLessonDeckId(this.deck.id) ? [this.levelNumber]
      : this.vocabularyService.isCurriculumDeckId(this.deck.id) ? topicLevelsUpTo(this.levelNumber) : [];
    if (this.deck && topicLevels.length > 0) {
      const deckId = this.deck.id;
      const topicPool = usable(topicLevels.flatMap(n => this.vocabularyService.getLevelCards(deckId, n)));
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
      label: stripGlossNotes(label),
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

  /** Quiz Audio: the word is heard only; pick it from words of the same length. */
  private loadAudioQuestion(word: string) {
    const pool = (this.deck?.cards ?? [])
      .map(c => c.text.trim())
      .filter(t => t && t.toLowerCase() !== word.toLowerCase());
    const distractors = this.pickDistractors(pool, word, this.optionCount - 1);
    this.options = this.shuffle([word, ...distractors]).map(label => ({
      label,
      correct: label === word,
      revealed: false,
      chosen: false,
    }));
    setTimeout(() => void this.playWord(), 200);
  }

  /** Quiz Audio: "Can't listen right now". Ends the session; unanswered words are not scored. */
  get canSkipAudio(): boolean {
    return this.audioMode && !this.options.some(o => o.revealed);
  }

  skipAudioQuestion(): void {
    if (!this.canSkipAudio || this.cards.length === 0) return;
    this.tapPopup.closeIf(this);
    if (this.currentIndex === 0) { this.finish(); return; }
    this.cards.splice(this.currentIndex);
    void this.completeSession();
    this.cdr.detectChanges();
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
    // De-duplicate by the label the learner actually sees, ignoring case: the
    // same word must never be offered twice ("Un" and "un" are one option).
    const seen = new Set<string>();
    const unique = pool.filter(s => {
      const key = stripGlossNotes(s).trim().toLocaleLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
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

  /** Tapping the word shows its translation in the tap popup and hears the word. */
  showTranslation(anchor: HTMLElement): void {
    if (!this.allowPromptPeek) return;
    if (this.tapPopup.isOpenFor(this)) { this.tapPopup.close(); return; }
    const r = anchor.getBoundingClientRect();
    this.tapPopup.show(this, { left: r.left, right: r.right, top: r.top, bottom: r.bottom }, [this.translation]);
    void this.playWord();
  }

  choose(option: QuizOption) {
    if (this.answered) return;
    this.answered = true;
    option.chosen = true;
    this.progressResults[this.currentIndex] = option.correct ? 'correct' : 'wrong';

    // Reveal correctness on all options.
    for (const o of this.options) o.revealed = true;

    if (option.correct) {
      this.feedbackSound.playCorrect();
      this.correctCount++;
      this.arcade.correct();
      // No replay on a correct answer: the word already played when the
      // question loaded, so hearing it again right before the next word is noise.
      if (this.deck) {
        this.vocabularyService.rateFlashcard(this.deck.id, this.cards[this.currentIndex].id, 'easy');
      }
    } else {
      this.feedbackSound.playWrong();
      this.mistakes++;
      this.arcade.wrong();
      this.missedThisLevel.add(this.cards[this.currentIndex].id);
      if (this.deck) {
        this.vocabularyService.rateFlashcard(this.deck.id, this.cards[this.currentIndex].id, 'hard');
      }
    }

    this.cdr.detectChanges();

    // More than half wrong: stop with an encouraging message (nothing saved).
    if (!option.correct && tooManyMistakes(this.mistakes, this.cards.length)) {
      this.stopping = true;
      this.cdr.detectChanges();
      setTimeout(() => void this.rules.stopEarly({ onLeave: () => this.leave() }), 1700);
      return;
    }
    // The result sheet waits for Next (right) / Ok (wrong): see nextQuestion().
  }

  /** Move on after the result sheet's Next / Ok. */
  nextQuestion(): void {
    if (!this.answered || this.stopping) return;
    this.currentIndex++;
    if (this.currentIndex >= this.cards.length) {
      void this.completeSession();
    } else {
      this.loadQuestion();
    }
    this.cdr.detectChanges();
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
      this.earnedStars = this.vocabularyService.calculateStars(scorePercent);
      this.cdr.detectChanges();
      return;
    }

    const result = await this.vocabularyService.saveRoundProgress(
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
    let cards = this.vocabularyService.getRoundCards(
      this.deck.id, this.levelNumber, this.round, [...this.missedThisLevel]
    );
    cards = this.vocabularyService.playableCards(cards);
    this.cards = this.shuffle(cards);
    this.currentIndex = 0;
    this.correctCount = 0;
    this.mistakes = 0;
    this.progressResults = [];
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
  close() { this.confirmExit(); }
}
