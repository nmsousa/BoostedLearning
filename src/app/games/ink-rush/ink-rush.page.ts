/**
 * Ink Rush — the Playroom's Write game.
 *
 * A giant piece of ruled paper, a live ink tank and a rubber stamp replace the
 * worksheet layout. Type the target-language word, press Enter, and stamp the
 * page. Scored under the existing 'write' progress namespace so levels, stars
 * and unlock rules stay in sync with classic Write.
 */
import {
  ChangeDetectorRef, Component, ElementRef, OnDestroy, OnInit, ViewChild, inject,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NavController } from '@ionic/angular';
import { VocabularyCard, VocabularyDeck, VocabularyService } from '../../services/vocabulary.service';
import { I18nAngularService } from '../../services/i18n.service';
import { FeedbackSoundService } from '../../services/feedback-sound.service';
import { ExerciseSessionBase } from '../../exercises/exercise-session.base';
import { gradeAnswer } from '../../../core/answer-validator/typo-grader';
import { buildWriteHintStages } from '../../../core/write-hints';
import { accuracyPercent, parseLevelParam } from '../game-utils';

type Phase = 'loading' | 'play' | 'correct' | 'near' | 'wrong' | 'round' | 'done';

@Component({
  selector: 'app-ink-rush',
  templateUrl: './ink-rush.page.html',
  styleUrls: ['./ink-rush.page.scss'],
  standalone: false,
})
export class InkRushPage extends ExerciseSessionBase implements OnInit, OnDestroy {
  @ViewChild('answerInput') private answerInput?: ElementRef<HTMLInputElement>;

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly navCtrl = inject(NavController);
  private readonly vocabulary = inject(VocabularyService);
  private readonly i18n = inject(I18nAngularService);
  private readonly feedbackSound = inject(FeedbackSoundService);
  private readonly cdr = inject(ChangeDetectorRef);

  deck: VocabularyDeck | null = null;
  levelNumber = 0;
  round = 1;
  totalRounds = 5;
  roundsCompleted = 0;
  phase: Phase = 'loading';

  cards: VocabularyCard[] = [];
  index = 0;
  answer = '';
  prompt = '';
  languageName = '';
  validAnswers: string[] = [];
  feedbackAnswer = '';
  feedbackNote = '';
  attempted = false;

  correctCount = 0;
  mistakes = 0;
  combo = 0;
  bestCombo = 0;
  earnedStars = 0;
  isNewBest = false;

  hintStep = 0;
  usedHint = false;

  quick = false;
  private busy = false;
  private advanceTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly missedThisLevel = new Set<string>();
  private readonly backUrl = '/practice?mode=write&game=ink-rush';

  async ngOnInit(): Promise<void> {
    await this.setup();
  }

  ionViewWillEnter(): void {
    this.enterSession();
  }

  ionViewWillLeave(): void {
    this.exitSession();
  }

  ngOnDestroy(): void {
    if (this.advanceTimer) clearTimeout(this.advanceTimer);
    this.exitSession();
  }

  protected get hasProgress(): boolean {
    return (this.phase === 'play' || this.phase === 'correct' || this.phase === 'near' || this.phase === 'wrong')
      && (this.index > 0 || this.answer.trim().length > 0 || this.attempted);
  }

  protected leave(): void {
    this.leaving = true;
    void this.navCtrl.navigateBack(this.backUrl);
  }

  close(): void {
    this.confirmExit();
  }

  private async setup(): Promise<void> {
    await this.vocabulary.initialize();
    const deckId = this.route.snapshot.paramMap.get('id');
    this.levelNumber = parseLevelParam(this.route.snapshot.queryParamMap.get('level'));
    this.quick = this.levelNumber <= 0;
    this.totalRounds = this.quick ? 1 : 5;

    if (!deckId) { this.goBack(); return; }
    this.deck = this.vocabulary.getDeck(deckId) ?? null;
    if (!this.deck) { this.goBack(); return; }
    this.languageName = this.languageLabel(this.deck.languageCode);

    if (!this.quick && !await this.vocabulary.isLevelUnlocked(deckId, 'write', this.levelNumber)) {
      this.goBack();
      return;
    }

    if (this.levelNumber < 0) {
      this.cards = this.vocabulary.getTestLevelCards(deckId);
      this.totalRounds = 1;
      this.round = 1;
    } else if (this.quick) {
      this.cards = this.vocabulary.playableCards(this.vocabulary.getStudyCards(deckId, 20));
      this.round = 1;
    } else {
      this.roundsCompleted = await this.vocabulary.getRoundsCompleted(deckId, 'write', this.levelNumber);
      this.round = Math.min(this.totalRounds, this.roundsCompleted + 1);
      this.cards = this.vocabulary.playableCards(
        this.vocabulary.getRoundCards(deckId, this.levelNumber, this.round, [...this.missedThisLevel]),
      );
    }

    this.cards = this.cards.filter(card => this.promptFor(card).length > 0);
    if (this.cards.length === 0) {
      this.phase = 'done';
      this.cdr.detectChanges();
      return;
    }

    this.beginRound();
  }

  private beginRound(): void {
    this.index = 0;
    this.correctCount = 0;
    this.mistakes = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.earnedStars = 0;
    this.isNewBest = false;
    this.phase = 'play';
    this.loadCard();
  }

  private loadCard(): void {
    const card = this.cards[this.index];
    if (!card) { void this.completeRound(); return; }
    this.answer = '';
    this.prompt = this.promptFor(card);
    this.validAnswers = card.acceptedForms?.length ? [...card.acceptedForms] : [card.text];
    this.feedbackAnswer = this.validAnswers[0] ?? card.text;
    this.feedbackNote = '';
    this.attempted = false;
    this.hintStep = 0;
    this.usedHint = false;
    this.phase = 'play';
    this.cdr.detectChanges();
    this.focusInput();
  }

  private promptFor(card: VocabularyCard): string {
    return this.vocabulary.bestTranslation(card).trim();
  }

  private focusInput(): void {
    setTimeout(() => {
      const el = this.answerInput?.nativeElement;
      el?.focus();
      el?.select();
    }, 80);
  }

  onInput(event: Event): void {
    this.answer = (event.target as HTMLInputElement).value;
  }

  get hintText(): string {
    if (!this.validAnswers.length) return '';
    const basis = (this.validAnswers[0] ?? '').replace(/[.?!…]+$/u, '').trimEnd();
    const stage = buildWriteHintStages(basis)[this.hintStep - 1];
    if (!stage) return '';
    return stage.kind === 'wordCount'
      ? this.t('mode.hintWordCount', { count: stage.count })
      : stage.mask;
  }

  get hintsExhausted(): boolean {
    const basis = (this.validAnswers[0] ?? '').replace(/[.?!…]+$/u, '').trimEnd();
    return this.hintStep >= buildWriteHintStages(basis).length;
  }

  showHint(): void {
    if (this.phase !== 'play' || this.busy || this.hintsExhausted) return;
    const basis = (this.validAnswers[0] ?? '').replace(/[.?!…]+$/u, '').trimEnd();
    const stages = buildWriteHintStages(basis);
    this.hintStep = Math.min(this.hintStep + 1, stages.length);
    this.usedHint = true;
    this.focusInput();
  }

  async submit(): Promise<void> {
    if (this.phase !== 'play' || this.busy) return;
    const typed = this.answer.trim();
    if (!typed) return;
    this.busy = true;
    this.attempted = true;
    const card = this.cards[this.index];
    const result = gradeAnswer(typed, this.validAnswers, {
      apostrophesOptional: this.deck?.languageCode === 'fr',
    });

    if (result.grade === 'wrong') {
      this.mistakes++;
      this.combo = 0;
      this.missedThisLevel.add(card.id);
      this.feedbackAnswer = this.validAnswers[0] ?? card.text;
      this.feedbackNote = this.noteFor(result.matched ?? '');
      this.phase = 'wrong';
      this.feedbackSound.playWrong();
      void this.vocabulary.recordAttempt(this.deck!.id, card.id, false);
    } else {
      const perfect = result.grade === 'exact' && !this.usedHint;
      this.feedbackAnswer = result.matched || this.validAnswers[0] || card.text;
      this.feedbackNote = this.noteFor(this.feedbackAnswer);
      if (perfect) {
        this.correctCount++;
        this.combo++;
        this.bestCombo = Math.max(this.bestCombo, this.combo);
        this.phase = 'correct';
        this.feedbackSound.playCorrect();
        void this.vocabulary.recordAttempt(this.deck!.id, card.id, true);
      } else {
        this.combo = 0;
        this.missedThisLevel.add(card.id);
        this.phase = 'near';
        this.feedbackSound.playCorrect();
        void this.vocabulary.recordAttempt(this.deck!.id, card.id, false);
      }
    }

    this.busy = false;
    this.cdr.detectChanges();
    if (this.phase === 'correct') {
      this.advanceTimer = setTimeout(() => this.advance(), 950);
    }
  }

  private noteFor(answer: string): string {
    const card = this.cards[this.index];
    if (!card?.acceptedNotes) return '';
    const key = Object.keys(card.acceptedNotes).find(k => k.toLowerCase() === answer.toLowerCase());
    return key ? card.acceptedNotes[key] : '';
  }

  advance(): void {
    if (this.advanceTimer) { clearTimeout(this.advanceTimer); this.advanceTimer = null; }
    if (this.phase !== 'correct' && this.phase !== 'near' && this.phase !== 'wrong') return;
    this.index++;
    if (this.index >= this.cards.length) { void this.completeRound(); return; }
    this.loadCard();
  }

  private async completeRound(): Promise<void> {
    if (this.advanceTimer) { clearTimeout(this.advanceTimer); this.advanceTimer = null; }
    const score = accuracyPercent(this.correctCount, this.cards.length);
    this.phase = 'done';

    if (!this.quick && this.deck && this.levelNumber > 0) {
      const result = await this.vocabulary.saveRoundProgress(
        this.deck.id, 'write', this.levelNumber, score, undefined, this.bestCombo,
      );
      this.roundsCompleted = result.roundsCompleted;
      this.earnedStars = result.stars;
      this.isNewBest = result.levelComplete;
      if (score >= 50 && !result.levelComplete && this.round < this.totalRounds) {
        this.phase = 'round';
      }
    } else {
      this.earnedStars = this.vocabulary.calculateStars(score);
    }
    this.cdr.detectChanges();
  }

  nextRound(): void {
    if (!this.deck) return;
    this.round = Math.min(this.totalRounds, this.roundsCompleted + 1);
    this.cards = this.vocabulary.playableCards(
      this.vocabulary.getRoundCards(this.deck.id, this.levelNumber, this.round, [...this.missedThisLevel]),
    ).filter(card => this.promptFor(card).length > 0);
    if (this.cards.length === 0) { this.phase = 'done'; return; }
    this.beginRound();
  }

  retryRound(): void {
    if (!this.deck) return;
    this.cards = this.vocabulary.playableCards(
      this.vocabulary.getRoundCards(this.deck.id, this.levelNumber, this.round, [...this.missedThisLevel]),
    ).filter(card => this.promptFor(card).length > 0);
    if (this.cards.length === 0) { this.phase = 'done'; return; }
    this.beginRound();
  }

  playAgain(): void {
    if (!this.deck) return;
    this.beginRound();
  }

  finish(): void {
    this.leaving = true;
    void this.navCtrl.navigateBack(this.backUrl);
  }

  private goBack(): void {
    this.leaving = true;
    void this.router.navigateByUrl('/practice');
  }

  private languageLabel(code: string): string {
    const key = `langName.${code}`;
    const label = this.t(key);
    return label === key ? code.toUpperCase() : label;
  }

  get currentScore(): number {
    return accuracyPercent(this.correctCount, this.cards.length || 1);
  }

  get roundProgress(): number {
    return this.cards.length ? Math.round((this.index / this.cards.length) * 100) : 0;
  }

  get cardNumber(): string {
    return `${Math.min(this.index + 1, this.cards.length)} / ${this.cards.length}`;
  }

  get isLastCard(): boolean {
    return this.index >= this.cards.length - 1;
  }

  get stars(): number[] {
    return [1, 2, 3];
  }

  t(key: string, params?: Record<string, string | number>): string {
    return this.i18n.t(key, params);
  }
}
