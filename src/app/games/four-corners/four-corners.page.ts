/**
 * Four Corners — the Playroom's Quiz game.
 *
 * The question sits on a giant poster and the answers are four full-colour
 * room corners around it. Tap a corner (or press 1–4). The board floods with
 * the chosen colour before the next word arrives. Scored under the existing
 * 'quiz' namespace so stars and unlocks stay in sync with classic Quiz.
 */
import {
  ChangeDetectorRef, Component, HostListener, OnDestroy, OnInit, inject,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NavController } from '@ionic/angular';
import { VocabularyCard, VocabularyDeck, VocabularyService } from '../../services/vocabulary.service';
import { I18nAngularService } from '../../services/i18n.service';
import { FeedbackSoundService } from '../../services/feedback-sound.service';
import { ExerciseSessionBase } from '../../exercises/exercise-session.base';
import { englishAlternatives } from '../../shared/articles';
import { stripGlossNotes } from '../../shared/gloss-text';
import { sameMeaning } from '../../shared/synonyms';
import { accuracyPercent, buildChoiceLabels, parseLevelParam, shuffle } from '../game-utils';

type Phase = 'loading' | 'play' | 'answered' | 'round' | 'done';

interface CornerOption {
  label: string;
  correct: boolean;
}

@Component({
  selector: 'app-four-corners',
  templateUrl: './four-corners.page.html',
  styleUrls: ['./four-corners.page.scss'],
  standalone: false,
})
export class FourCornersPage extends ExerciseSessionBase implements OnInit, OnDestroy {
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
  quick = false;
  phase: Phase = 'loading';

  cards: VocabularyCard[] = [];
  index = 0;
  prompt = '';
  options: CornerOption[] = [];
  selected: number | null = null;
  lastCorrect = false;

  correctCount = 0;
  mistakes = 0;
  combo = 0;
  bestCombo = 0;
  earnedStars = 0;
  isNewBest = false;

  private timer: ReturnType<typeof setTimeout> | null = null;
  private readonly missedThisLevel = new Set<string>();
  private readonly backUrl = '/practice?mode=quiz&game=four-corners';

  async ngOnInit(): Promise<void> {
    await this.setup();
  }

  ionViewWillEnter(): void { this.enterSession(); }
  ionViewWillLeave(): void { this.exitSession(); }

  ngOnDestroy(): void {
    this.clearTimer();
    this.exitSession();
  }

  protected get hasProgress(): boolean {
    return (this.phase === 'play' || this.phase === 'answered') && this.index > 0;
  }

  protected leave(): void {
    this.leaving = true;
    void this.navCtrl.navigateBack(this.backUrl);
  }

  close(): void { this.confirmExit(); }

  private async setup(): Promise<void> {
    await this.vocabulary.initialize();
    const deckId = this.route.snapshot.paramMap.get('id');
    this.levelNumber = parseLevelParam(this.route.snapshot.queryParamMap.get('level'));
    this.quick = this.levelNumber <= 0;
    this.totalRounds = this.quick ? 1 : 5;

    if (!deckId) { this.goBack(); return; }
    this.deck = this.vocabulary.getDeck(deckId) ?? null;
    if (!this.deck) { this.goBack(); return; }

    if (!this.quick && !await this.vocabulary.isLevelUnlocked(deckId, 'quiz', this.levelNumber)) {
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
      this.roundsCompleted = await this.vocabulary.getRoundsCompleted(deckId, 'quiz', this.levelNumber);
      this.round = Math.min(this.totalRounds, this.roundsCompleted + 1);
      this.cards = this.vocabulary.playableCards(
        this.vocabulary.getRoundCards(deckId, this.levelNumber, this.round, [...this.missedThisLevel]),
      );
    }

    this.cards = shuffle(this.cards).filter(card => this.vocabulary.bestTranslation(card).trim().length > 0);
    if (this.cards.length === 0) { this.phase = 'done'; this.cdr.detectChanges(); return; }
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
    this.loadQuestion();
  }

  private loadQuestion(): void {
    this.clearTimer();
    const card = this.cards[this.index];
    if (!card) { void this.completeRound(); return; }
    this.prompt = card.text.trim();
    this.selected = null;
    this.lastCorrect = false;
    this.options = this.buildOptions(card);
    this.phase = 'play';
    this.cdr.detectChanges();
  }

  private buildOptions(card: VocabularyCard): CornerOption[] {
    const correctLabel = stripGlossNotes(this.vocabulary.bestTranslation(card));
    const validMeanings = [correctLabel, ...card.translations.flatMap(t => englishAlternatives(t))];
    const promptLower = card.text.trim().toLowerCase();
    const shownCorrect = correctLabel.toLowerCase();

    const usable = (cards: VocabularyCard[]): string[] => cards
      .filter(c => c.id !== card.id)
      .map(c => stripGlossNotes(this.vocabulary.bestTranslation(c)))
      .filter(t => {
        const lower = t.trim().toLowerCase();
        return lower.length > 0
          && lower !== '—'
          && lower !== shownCorrect
          && lower !== promptLower
          && !validMeanings.some(m => sameMeaning(m, t));
      });

    const deckPool = usable(this.deck?.cards ?? []);
    let topicPool: string[] = [];
    if (this.deck) {
      const levels = this.vocabulary.isLessonDeckId(this.deck.id)
        ? [this.levelNumber]
        : this.vocabulary.isCurriculumDeckId(this.deck.id)
          ? Array.from({ length: Math.max(1, this.levelNumber) }, (_, i) => i + 1)
          : [];
      if (levels.length) {
        topicPool = usable(levels.flatMap(n => this.vocabulary.getLevelCards(this.deck!.id, n)));
      }
    }

    // Topic words first so a travel question is not answered by a body part
    // just because it happened to have the same word count.
    const pool = [...new Set([...topicPool, ...deckPool])];
    const labels = buildChoiceLabels(correctLabel, pool, 4, {
      forbidden: [...validMeanings, card.text],
    });
    return labels.map(label => ({ label, correct: label === correctLabel }));
  }

  choose(index: number): void {
    if (this.phase !== 'play' || !this.options[index]) return;
    this.clearTimer();
    this.selected = index;
    this.lastCorrect = this.options[index].correct;
    this.phase = 'answered';
    const card = this.cards[this.index];

    if (this.lastCorrect) {
      this.correctCount++;
      this.combo++;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      this.feedbackSound.playCorrect();
      void this.vocabulary.recordAttempt(this.deck!.id, card.id, true);
    } else {
      this.mistakes++;
      this.combo = 0;
      this.missedThisLevel.add(card.id);
      this.feedbackSound.playWrong();
      void this.vocabulary.recordAttempt(this.deck!.id, card.id, false);
    }
    this.cdr.detectChanges();
    this.timer = setTimeout(() => this.advance(), this.lastCorrect ? 950 : 1600);
  }

  advance(): void {
    this.clearTimer();
    if (this.phase !== 'answered') return;
    this.index++;
    if (this.index >= this.cards.length) { void this.completeRound(); return; }
    this.loadQuestion();
  }

  private async completeRound(): Promise<void> {
    this.clearTimer();
    const score = accuracyPercent(this.correctCount, this.cards.length);
    this.phase = 'done';

    if (!this.quick && this.deck && this.levelNumber > 0) {
      const result = await this.vocabulary.saveRoundProgress(
        this.deck.id, 'quiz', this.levelNumber, score, undefined, this.bestCombo,
      );
      this.roundsCompleted = result.roundsCompleted;
      this.earnedStars = result.stars;
      this.isNewBest = result.levelComplete;
      if (score >= 50 && !result.levelComplete && this.round < this.totalRounds) this.phase = 'round';
    } else {
      this.earnedStars = this.vocabulary.calculateStars(score);
    }
    this.cdr.detectChanges();
  }

  nextRound(): void {
    if (!this.deck) return;
    this.round = Math.min(this.totalRounds, this.roundsCompleted + 1);
    this.cards = shuffle(this.vocabulary.playableCards(
      this.vocabulary.getRoundCards(this.deck.id, this.levelNumber, this.round, [...this.missedThisLevel]),
    )).filter(card => this.vocabulary.bestTranslation(card).trim().length > 0);
    if (this.cards.length === 0) { this.phase = 'done'; return; }
    this.beginRound();
  }

  retryRound(): void {
    if (!this.deck) return;
    this.cards = shuffle(this.vocabulary.playableCards(
      this.vocabulary.getRoundCards(this.deck.id, this.levelNumber, this.round, [...this.missedThisLevel]),
    )).filter(card => this.vocabulary.bestTranslation(card).trim().length > 0);
    if (this.cards.length === 0) { this.phase = 'done'; return; }
    this.beginRound();
  }

  playAgain(): void { this.beginRound(); }

  finish(): void {
    this.leaving = true;
    void this.navCtrl.navigateBack(this.backUrl);
  }

  private goBack(): void {
    this.leaving = true;
    void this.router.navigateByUrl('/practice');
  }

  private clearTimer(): void {
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
  }

  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (this.phase === 'play' && /^[1-4]$/.test(event.key)) {
      const index = Number(event.key) - 1;
      if (this.options[index]) { event.preventDefault(); this.choose(index); }
    } else if (this.phase === 'answered' && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      this.advance();
    }
  }

  get currentScore(): number {
    return accuracyPercent(this.correctCount, this.cards.length || 1);
  }

  get questionNumber(): string {
    return `${Math.min(this.index + 1, this.cards.length)} / ${this.cards.length}`;
  }

  get progress(): number {
    return this.cards.length ? Math.round(((this.index + (this.phase === 'answered' ? 1 : 0)) / this.cards.length) * 100) : 0;
  }

  get stars(): number[] { return [1, 2, 3]; }

  get correctLabel(): string {
    return this.options.find(o => o.correct)?.label ?? '';
  }

  isCorrectOption(i: number): boolean {
    return this.phase === 'answered' && this.options[i]?.correct === true;
  }

  isWrongSelection(i: number): boolean {
    return this.phase === 'answered' && this.selected === i && !this.options[i]?.correct;
  }

  t(key: string, params?: Record<string, string | number>): string {
    return this.i18n.t(key, params);
  }
}
