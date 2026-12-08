/**
 * Constellation — the Playroom's Match game.
 *
 * A midnight star chart: target words and their English meanings float on two
 * staggered columns. Join the twin stars and an ink line is drawn between them.
 * Boards hold five pairs; the whole session is scored once under the existing
 * 'match' namespace, exactly like classic Match.
 */
import {
  ChangeDetectorRef, Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild, inject,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NavController } from '@ionic/angular';
import { VocabularyCard, VocabularyDeck, VocabularyService } from '../../services/vocabulary.service';
import { I18nAngularService } from '../../services/i18n.service';
import { FeedbackSoundService } from '../../services/feedback-sound.service';
import { ExerciseSessionBase } from '../../exercises/exercise-session.base';
import { stripGlossNotes, uniqueByShownGloss } from '../../shared/gloss-text';
import { fmtTime, matchScorePercent } from '../../shared/star-rules';
import { chunk, parseLevelParam, shuffle } from '../game-utils';

type Phase = 'loading' | 'play' | 'cleared' | 'done';

interface StarNode {
  pairId: string;
  label: string;
  matched: boolean;
  wrong: boolean;
}

interface ChartLine {
  key: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

@Component({
  selector: 'app-constellation',
  templateUrl: './constellation.page.html',
  styleUrls: ['./constellation.page.scss'],
  standalone: false,
})
export class ConstellationPage extends ExerciseSessionBase implements OnInit, OnDestroy {
  @ViewChild('board') private boardRef?: ElementRef<HTMLElement>;

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly navCtrl = inject(NavController);
  private readonly vocabulary = inject(VocabularyService);
  private readonly i18n = inject(I18nAngularService);
  private readonly feedbackSound = inject(FeedbackSoundService);
  private readonly cdr = inject(ChangeDetectorRef);

  deck: VocabularyDeck | null = null;
  levelNumber = 0;
  quick = false;
  phase: Phase = 'loading';

  boards: VocabularyCard[][] = [];
  boardIndex = 0;
  leftNodes: StarNode[] = [];
  rightNodes: StarNode[] = [];
  lines: ChartLine[] = [];
  selectedLeft: number | null = null;
  selectedRight: number | null = null;
  locked = false;
  boardCleared = false;

  totalPairs = 0;
  matchedPairs = 0;
  mistakes = 0;
  combo = 0;
  bestCombo = 0;
  elapsedSeconds = 0;
  scorePercent = 0;
  earnedStars = 0;
  isNewBest = false;
  bestTimeSeconds: number | null = null;

  private sessionCards: VocabularyCard[] = [];
  private timer: ReturnType<typeof setInterval> | null = null;
  private actionTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly backUrl = '/practice?mode=match&game=constellation';

  async ngOnInit(): Promise<void> {
    await this.setup();
  }

  ionViewWillEnter(): void { this.enterSession(); }
  ionViewWillLeave(): void { this.exitSession(); }

  ngOnDestroy(): void {
    this.stopTimer();
    this.clearActionTimer();
    this.exitSession();
  }

  protected get hasProgress(): boolean {
    return (this.phase === 'play' || this.phase === 'cleared') && (this.matchedPairs > 0 || this.mistakes > 0);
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

    if (!deckId) { this.goBack(); return; }
    this.deck = this.vocabulary.getDeck(deckId) ?? null;
    if (!this.deck) { this.goBack(); return; }

    let cards: VocabularyCard[];
    if (this.levelNumber < 0) {
      cards = this.vocabulary.getTestLevelCards(deckId);
    } else if (this.quick) {
      cards = this.vocabulary.getStudyCards(deckId, 20);
    } else {
      if (!await this.vocabulary.isLevelUnlocked(deckId, 'match', this.levelNumber)) {
        this.goBack();
        return;
      }
      cards = this.vocabulary.getMatchSessionCards(deckId, this.levelNumber);
    }

    cards = this.vocabulary.playableCards(cards);
    cards = uniqueByShownGloss(cards, c => this.vocabulary.bestTranslation(c));
    cards = cards.filter(c => c.text.trim().length > 0 && stripGlossNotes(this.vocabulary.bestTranslation(c)).length > 0);
    this.sessionCards = shuffle(cards);
    this.totalPairs = this.sessionCards.length;

    if (!this.totalPairs) { this.phase = 'done'; this.cdr.detectChanges(); return; }
    this.beginSession();
  }

  private beginSession(): void {
    this.boards = chunk(this.sessionCards, 5);
    this.boardIndex = 0;
    this.matchedPairs = 0;
    this.mistakes = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.elapsedSeconds = 0;
    this.scorePercent = 0;
    this.earnedStars = 0;
    this.isNewBest = false;
    this.bestTimeSeconds = null;
    this.startTimer();
    this.buildBoard();
  }

  private buildBoard(): void {
    this.clearActionTimer();
    this.boardCleared = false;
    this.locked = false;
    this.selectedLeft = null;
    this.selectedRight = null;
    this.lines = [];
    const cards = this.boards[this.boardIndex] ?? [];
    this.leftNodes = shuffle(cards).map(card => ({
      pairId: card.id,
      label: card.text.trim(),
      matched: false,
      wrong: false,
    }));
    this.rightNodes = shuffle(cards).map(card => ({
      pairId: card.id,
      label: stripGlossNotes(this.vocabulary.bestTranslation(card)),
      matched: false,
      wrong: false,
    }));
    this.phase = 'play';
    this.cdr.detectChanges();
    this.refreshLines();
  }

  choose(side: 'left' | 'right', index: number): void {
    if (this.locked || this.phase !== 'play') return;
    const node = side === 'left' ? this.leftNodes[index] : this.rightNodes[index];
    if (!node || node.matched) return;

    if (side === 'left') {
      if (this.selectedLeft === index) { this.selectedLeft = null; return; }
      this.selectedLeft = index;
    } else {
      if (this.selectedRight === index) { this.selectedRight = null; return; }
      this.selectedRight = index;
    }
    this.cdr.detectChanges();
    if (this.selectedLeft === null || this.selectedRight === null) return;

    const left = this.leftNodes[this.selectedLeft];
    const right = this.rightNodes[this.selectedRight];
    if (left.pairId === right.pairId) {
      left.matched = true;
      right.matched = true;
      this.selectedLeft = null;
      this.selectedRight = null;
      this.matchedPairs++;
      this.combo++;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      this.feedbackSound.playCorrect();
      this.cdr.detectChanges();
      this.refreshLines();
      if (this.currentBoardMatched === this.currentBoard.length) this.clearBoard();
    } else {
      this.locked = true;
      left.wrong = true;
      right.wrong = true;
      this.mistakes++;
      this.combo = 0;
      this.feedbackSound.playWrong();
      this.cdr.detectChanges();
      this.actionTimer = setTimeout(() => {
        left.wrong = false;
        right.wrong = false;
        this.selectedLeft = null;
        this.selectedRight = null;
        this.locked = false;
        this.cdr.detectChanges();
      }, 650);
    }
  }

  private clearBoard(): void {
    this.locked = true;
    this.boardCleared = true;
    this.phase = 'cleared';
    this.cdr.detectChanges();
    this.actionTimer = setTimeout(() => {
      if (this.boardIndex >= this.boards.length - 1) {
        void this.completeSession();
        return;
      }
      this.boardIndex++;
      this.buildBoard();
    }, 1150);
  }

  private async completeSession(): Promise<void> {
    this.stopTimer();
    this.phase = 'done';
    this.scorePercent = matchScorePercent({
      pairs: this.totalPairs,
      mistakes: this.mistakes,
      seconds: this.elapsedSeconds,
      timed: true,
    });

    if (this.levelNumber > 0 && this.deck) {
      const result = await this.vocabulary.saveRoundProgress(
        this.deck.id, 'match', this.levelNumber, this.scorePercent, this.elapsedSeconds, this.bestCombo,
      );
      this.earnedStars = result.stars;
      this.isNewBest = result.levelComplete;
      this.bestTimeSeconds = result.bestTimeSeconds ?? this.elapsedSeconds;
    } else {
      this.earnedStars = this.vocabulary.calculateStars(this.scorePercent);
      this.bestTimeSeconds = this.elapsedSeconds;
    }
    this.cdr.detectChanges();
  }

  playAgain(): void {
    if (!this.sessionCards.length) return;
    this.sessionCards = shuffle(this.sessionCards);
    this.beginSession();
  }

  retrySession(): void { this.playAgain(); }

  finish(): void {
    this.leaving = true;
    void this.navCtrl.navigateBack(this.backUrl);
  }

  private goBack(): void {
    this.leaving = true;
    void this.router.navigateByUrl('/practice');
  }

  private startTimer(): void {
    this.stopTimer();
    const started = Date.now();
    this.timer = setInterval(() => {
      this.elapsedSeconds = Math.floor((Date.now() - started) / 1000);
    }, 1000);
  }

  private stopTimer(): void {
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
  }

  private clearActionTimer(): void {
    if (this.actionTimer) { clearTimeout(this.actionTimer); this.actionTimer = null; }
  }

  private refreshLines(): void {
    // Wait for Angular to put the matched classes in the DOM before measuring.
    requestAnimationFrame(() => {
      const board = this.boardRef?.nativeElement;
      if (!board) { this.lines = []; return; }
      const rect = board.getBoundingClientRect();
      const next: ChartLine[] = [];
      for (const left of this.leftNodes) {
        if (!left.matched) continue;
        const leftEl = board.querySelector<HTMLElement>(`.star-node[data-side="left"][data-pair="${CSS.escape(left.pairId)}"]`);
        const rightEl = board.querySelector<HTMLElement>(`.star-node[data-side="right"][data-pair="${CSS.escape(left.pairId)}"]`);
        if (!leftEl || !rightEl) continue;
        const lr = leftEl.getBoundingClientRect();
        const rr = rightEl.getBoundingClientRect();
        next.push({
          key: left.pairId,
          x1: lr.left + lr.width / 2 - rect.left,
          y1: lr.top + lr.height / 2 - rect.top,
          x2: rr.left + rr.width / 2 - rect.left,
          y2: rr.top + rr.height / 2 - rect.top,
        });
      }
      this.lines = next;
      this.cdr.detectChanges();
    });
  }

  @HostListener('window:resize')
  onResize(): void {
    if (this.lines.length) this.refreshLines();
  }

  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey || this.phase !== 'play') return;
    const letter = event.key.toLowerCase();
    if (/^[a-e]$/.test(letter)) {
      const index = letter.charCodeAt(0) - 97;
      if (this.leftNodes[index]) { event.preventDefault(); this.choose('left', index); }
    } else if (/^[1-5]$/.test(event.key)) {
      const index = Number(event.key) - 1;
      if (this.rightNodes[index]) { event.preventDefault(); this.choose('right', index); }
    }
  }

  get currentBoard(): VocabularyCard[] { return this.boards[this.boardIndex] ?? []; }

  get currentBoardMatched(): number {
    return this.leftNodes.filter(n => n.matched).length;
  }

  get boardNumber(): string {
    return `${this.boardIndex + 1} / ${this.boards.length}`;
  }

  get overallProgress(): number {
    return this.totalPairs ? Math.round((this.matchedPairs / this.totalPairs) * 100) : 0;
  }

  get elapsedFormatted(): string { return fmtTime(this.elapsedSeconds); }

  get bestTimeFormatted(): string {
    return this.bestTimeSeconds === null ? '' : fmtTime(this.bestTimeSeconds);
  }

  get stars(): number[] { return [1, 2, 3]; }

  get boardPips(): number[] { return this.boards.map((_, i) => i); }

  trackLine(_index: number, line: ChartLine): string { return line.key; }

  isSelected(side: 'left' | 'right', index: number): boolean {
    return side === 'left' ? this.selectedLeft === index : this.selectedRight === index;
  }

  t(key: string, params?: Record<string, string | number>): string {
    return this.i18n.t(key, params);
  }
}
