import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { RouterModule } from '@angular/router';

import { FeedbackSoundService } from '../../services/feedback-sound.service';
import { AddWordService } from '../../services/add-word.service';
import { BlanksPageModule } from './blanks.module';
import { BlanksPage } from './blanks.page';
import { LESSONS, toPhrase } from '../../maps/explore-plus/lessons/lessons';

type Opt = { label: string; correct: boolean; chosen: boolean; revealed: boolean };
type Q = {
  before?: string; after?: string; full?: string; answer?: string;
  accepted?: string[]; options: Opt[]; correct?: boolean;
};

describe('BlanksPage', () => {
  let component: BlanksPage;
  let fixture: ComponentFixture<BlanksPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BlanksPageModule, RouterModule.forRoot([])]
    }).compileComponents();

    fixture = TestBed.createComponent(BlanksPage);
    component = fixture.componentInstance;

    // Feedback sounds need a media element; jsdom has none that can play.
    const sounds = TestBed.inject(FeedbackSoundService);
    vi.spyOn(sounds, 'playCorrect').mockImplementation(() => {});
    vi.spyOn(sounds, 'playWrong').mockImplementation(() => {});
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('draws one progress slice per exercise of the session', () => {
    const page = component as unknown as { questions: unknown[] };
    page.questions = Array.from({ length: 8 }, () => ({}));
    expect(component.slices.length).toBe(8);
    page.questions = Array.from({ length: 3 }, () => ({}));
    expect(component.slices.length).toBe(3);
  });

  it('fills the progress bar only as exercises are CHECKED, so the last answer completes it', () => {
    // The bar must not pre-fill: arriving at an exercise fills nothing (else the
    // last one would never light up). Only answering it adds a filled slice.
    const page = component as unknown as { questions: unknown[]; currentIndex: number; answered: boolean };
    page.questions = Array.from({ length: 3 }, () => ({}));

    page.currentIndex = 0;
    page.answered = false; // first question, nothing checked yet
    expect(component.filledSlices).toBe(0);

    page.answered = true; // answered the first exercise: one slice lights up
    expect(component.filledSlices).toBe(1);

    page.currentIndex = 1;
    page.answered = false; // moved on: the bar keeps what was earned
    expect(component.filledSlices).toBe(1);

    page.answered = true;
    expect(component.filledSlices).toBe(2);

    page.currentIndex = 2;
    page.answered = false; // the LAST question: still one slice short
    expect(component.filledSlices).toBe(2);

    page.answered = true; // answering it fills the bar completely
    expect(component.filledSlices).toBe(component.slices.length);
  });

  it('draws the progress bar in the header and the instruction under it, with no 3-dots menu', () => {
    // The bar moved out of the body: one bar, inside the header, above the
    // content, and the "Choose the missing word" pill sits in the play body.
    const page = component as unknown as {
      questions: Q[]; currentIndex: number; isLoading: boolean; phase: string; style: string;
      cdr: { detectChanges(): void };
    };
    const options: Opt[] = [
      { label: 'un', correct: true, chosen: false, revealed: false },
      { label: 'une', correct: false, chosen: false, revealed: false },
    ];
    page.questions = [{ before: 'Je lis', after: 'livre', full: 'Je lis un livre', options }];
    page.currentIndex = 0;
    page.isLoading = false;
    page.phase = 'play';
    page.style = 'classic';
    page.cdr.detectChanges();

    const host: HTMLElement = fixture.nativeElement;
    const bars = Array.from(host.querySelectorAll('app-game-progress'));
    expect(bars.length).toBe(1);
    expect(bars[0].closest('ion-header')).not.toBeNull();
    expect(bars[0].querySelector('[role="progressbar"]')).not.toBeNull();
    // The instruction left the header too, and is no longer a header title.
    const ask = host.querySelector('.bp-ask');
    // The test harness has no translation catalog loaded: the key comes back
    // verbatim, which is all this test needs to locate the label.
    expect(ask?.textContent?.trim()).toBe('mode.chooseMissingWord');
    expect(ask?.closest('ion-header')).toBeNull();
    // The 3-dots menu is gone from the toolbar.
    const endButtons = Array.from(host.querySelectorAll('ion-toolbar ion-buttons[slot="end"] ion-button'));
    const labels = endButtons.map(b => b.getAttribute('aria-label') ?? '');
    expect(labels).not.toContain('practice.menu');
  });

  it('colours every filled slice by its result: green when right, red when wrong', () => {
    // No gradient any more: a slice fills only when its exercise is CHECKED, and
    // then it takes the answer's colour.
    const page = component as unknown as { questions: Q[]; currentIndex: number; answered: boolean; resultDismissed: boolean };
    page.questions = [{ correct: true, options: [] }, { correct: false, options: [] }, { options: [] }];
    page.currentIndex = 0;
    page.resultDismissed = false;

    page.answered = false; // arriving at the first exercise: the bar is empty
    expect(component.sliceRight(0)).toBe(false);
    expect(component.sliceWrong(0)).toBe(false);

    page.answered = true; // checked it: the first slice turns green
    expect(component.sliceRight(0)).toBe(true);
    expect(component.sliceWrong(0)).toBe(false);

    page.currentIndex = 1;
    page.answered = true; // a wrong answer paints its slice red
    expect(component.sliceWrong(1)).toBe(true);
    expect(component.sliceRight(1)).toBe(false);

    page.currentIndex = 2;
    page.answered = false; // the live exercise has no slice yet
    expect(component.sliceRight(2)).toBe(false);
    expect(component.sliceWrong(2)).toBe(false);
  });

  it('drops the answered exercise\'s colours the moment its result is dismissed', () => {
    // Regression: pressing Ok/Next cleared the answer but not the result state,
    // so for the first frame of the new question the bar still showed the red
    // slice of the one just answered.
    const page = component as unknown as { questions: Q[]; currentIndex: number; answered: boolean; resultDismissed: boolean };
    page.questions = [{ correct: false, options: [] }, { options: [] }];
    page.currentIndex = 0;
    page.resultDismissed = false;

    page.answered = true; // checked the first exercise: its slice is red
    expect(component.filledSlices).toBe(1);
    expect(component.sliceWrong(0)).toBe(true);

    page.resultDismissed = true; // pressed Ok: nothing of the last one stays on screen
    expect(component.filledSlices).toBe(0);
    expect(component.sliceWrong(0)).toBe(false);
    expect(component.sliceRight(0)).toBe(false);

    page.currentIndex = 1; // the new question
    page.answered = false;
    page.resultDismissed = false;
    expect(component.filledSlices).toBe(1);
  });

  it('records each exercise\'s result for the progress bar', () => {
    const page = component as unknown as { questions: Q[]; currentIndex: number };
    const opt = (label: string, correct: boolean): Opt => ({ label, correct, chosen: false, revealed: false });
    page.questions = [
      { before: 'Une femme regarde', after: 'homme', full: 'Une femme regarde un homme', answer: 'un', accepted: ['un'], options: [opt('une', false), opt('un', true)] },
      { before: 'Il y a', after: 'table.', full: 'Il y a une table.', answer: 'une', accepted: ['une'], options: [opt('un', false), opt('une', true)] },
    ];
    page.currentIndex = 0;

    component.pickClassic(page.questions[0].options[0] as never); // wrong pick
    component.check();
    expect(page.questions[0].correct).toBe(false);
    expect(component.sliceWrong(0)).toBe(true);

    component.sheetAction(); // next exercise
    component.pickClassic(page.questions[1].options[1] as never); // right pick
    component.check();
    expect(page.questions[1].correct).toBe(true);
    expect(component.sliceRight(1)).toBe(true);
  });

  it('keeps the picked option\'s radio filled after Check', () => {
    // Regression: the picked radio emptied itself on Check ([class.opt-selected]
    // required !answered), so the chosen option looked deselected.
    const page = component as unknown as {
      questions: Q[]; currentIndex: number; isLoading: boolean; phase: string;
    };
    const options: Opt[] = [
      { label: 'la', correct: false, chosen: false, revealed: false },
      { label: 'une', correct: false, chosen: false, revealed: false },
      { label: 'des', correct: false, chosen: false, revealed: false },
      { label: 'un', correct: true, chosen: false, revealed: false },
    ];
    page.questions = [{ before: 'Une femme regarde', after: 'homme', full: 'Une femme regarde un homme', options }];
    page.currentIndex = 0;
    page.isLoading = false;
    page.phase = 'play';
    fixture.detectChanges();

    const buttons: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('.xp-opt'));
    expect(buttons.length).toBe(4);
    buttons[1].click(); // pick the wrong "une"
    fixture.detectChanges();
    expect(buttons[1].classList.contains('opt-picked')).toBe(true);

    component.check();
    fixture.detectChanges();
    expect(buttons[1].classList.contains('opt-picked')).toBe(true);
    expect(buttons[1].classList.contains('opt-wrong')).toBe(true);
    // The picked option is never dimmed: the learner must still read their pick.
    expect(buttons[1].classList.contains('opt-dim')).toBe(false);
  });

  it('shows the full sentence with the key word in the result sheet', () => {
    const page = component as unknown as { questions: Q[]; currentIndex: number };
    const options: Opt[] = [
      { label: 'une', correct: false, chosen: false, revealed: false },
      { label: 'un', correct: true, chosen: false, revealed: false },
    ];
    page.questions = [{ before: 'Une femme regarde', after: 'homme', full: 'Une femme regarde un homme', options }];
    page.currentIndex = 0;

    component.pickClassic(options[0] as never);
    component.check();
    expect(component.sheetAnswer).toBe('un');
    expect(component.sheetSentence).toBe('Une femme regarde un homme');
  });

  it('keeps the sentence\'s question mark, so "Salut, ça va ?" cannot be answered with Oui', () => {
    // Regression: the closing "?" lived on the sentence's last word, so the
    // prompt read "Salut, ça va" — a statement, which made "Oui" (offered as a
    // distractor) look like an acceptable answer, while the checked sentence
    // still said "Salut, ça va ?".
    const sentence = LESSONS.flatMap(l => l.sentences).find(s => s.fr === 'Salut, ça va ?');
    expect(sentence).toBeTruthy();

    // The authored sentence's tokens keep its closing "?" on the last word —
    // which is NOT the blank here ("Salut" opens the sentence).
    const phrase = toPhrase(sentence!);
    expect(phrase.tokens[phrase.tokens.length - 1]).toContain('?');
    expect(phrase.blankIndex).toBe(0);

    const build = (component as unknown as {
      toQuestion(p: unknown, tokens: unknown[]): {
        before: string; after: string; endMark: string; full: string; tokens: string[];
      } | null;
    }).toQuestion.bind(component);
    const q = build(phrase, []);
    expect(q).toBeTruthy();
    expect(q!.endMark).toBe('?');
    expect(q!.before).toBe('');
    expect(q!.after).toBe('ça va');
    expect(q!.tokens.some(t => t.endsWith('?'))).toBe(false);
    expect(q!.tokens.length).toBe(3);
    // The checked sentence keeps ONE question mark, never "va ??".
    expect((q!.full.match(/\?/g) ?? []).length).toBe(1);
  });

  it('keeps the closing mark of a sentence whose blank is its last word', () => {
    const build = (component as unknown as {
      toQuestion(p: unknown, tokens: unknown[]): { before: string; after: string; endMark: string; full: string } | null;
    }).toQuestion.bind(component);
    const q = build({
      tokens: ['Bonne nuit', '!'], blankIndex: 0, target: 'Bonne nuit !',
      en: 'Good night!', distractors: ['jour', 'soir', 'matin'],
    }, []);
    expect(q).toBeTruthy();
    expect(q!.endMark).toBe('!');
    // The blank opens the sentence: the mark must never land inside the slot.
    expect(q!.before).toBe('');
    expect(q!.after).toBe('');
    expect(q!.full).toBe('Bonne nuit!');
  });
  it('reports the exercise from the answer sheet with its word and answer', () => {
    const page = component as unknown as { questions: Q[]; currentIndex: number };
    const options: Opt[] = [
      { label: 'une', correct: false, chosen: false, revealed: false },
      { label: 'un', correct: true, chosen: false, revealed: false },
    ];
    page.questions = [{ before: 'Une femme regarde', after: 'homme', full: 'Une femme regarde un homme', answer: 'un', accepted: ['un'], options }];
    page.currentIndex = 0;
    const addWord = TestBed.inject(AddWordService);
    const report = vi.spyOn(addWord, 'reportProblem').mockResolvedValue(undefined);

    component.pickClassic(options[0] as never);
    component.check();
    component.reportExercise();

    expect(report).toHaveBeenCalledTimes(1);
    const opts = report.mock.calls[0][0] as { currentWord?: string; correctAnswer?: string; reportContext?: string };
    expect(opts.currentWord).toBe('un');
    expect(opts.correctAnswer).toBe('un');
    expect(opts.reportContext).toBe('exercise');
  });

  it('reveals the picked option only on Check, and fills the slot with it', () => {
    // Classic Blanks: tapping picks (radio stays selected), Check reveals. The
    // sentence must not show the answer before the learner commits.
    const page = component as unknown as {
      questions: unknown[]; currentIndex: number; chosenLabel: string; chosenCorrect: boolean; answered: boolean;
    };
    const options: Opt[] = [
      { label: 'un', correct: false, chosen: false, revealed: false },
      { label: 'le', correct: true, chosen: false, revealed: false },
    ];
    page.questions = [{ before: 'Je mange', after: 'pain.', options }];
    page.currentIndex = 0;

    component.pickClassic(options[1] as never);
    expect(component.answered).toBe(false);
    expect(options[1].chosen).toBe(true);
    expect(options[0].chosen).toBe(false);
    expect(component.chosenLabel).toBe('le');
    expect(options.some(o => o.revealed)).toBe(false);

    // The footer Check reveals it (like the Builder), and the picked radio stays.
    expect(component.canCheck).toBe(true);
    component.check();
    expect(component.answered).toBe(true);
    expect(options.every(o => o.revealed)).toBe(true);
    expect(options[1].chosen).toBe(true);
    expect(component.chosenCorrect).toBe(true);
    expect(component.sheetResult).toBe('correct');
  });

  it('drops the green/red result the moment the sheet is dismissed, before moving on', () => {
    // Regression: the coloured slot/dashes used to survive one change-detection
    // pass after tapping Next/Ok (the sheet emits before advance() moves the
    // card), so the next exercise flashed the previous result.
    const page = component as unknown as {
      questions: unknown[]; currentIndex: number; answered: boolean; resultDismissed: boolean;
    };
    const options: Opt[] = [
      { label: 'un', correct: false, chosen: false, revealed: false },
      { label: 'le', correct: true, chosen: false, revealed: false },
    ];
    page.questions = [{ before: 'Je mange', after: 'pain.', options }, { before: 'Il y a', after: 'table.', options: [] }];
    page.currentIndex = 0;

    component.pickClassic(options[0] as never); // wrong pick
    component.check();
    expect(component.sheetResult).toBe('wrong');
    expect(component.chosenCorrect).toBe(false);

    component.sheetAction();
    // The result state is already cleared, so nothing coloured can render.
    expect(component.answered).toBe(false);
    expect(component.resultDismissed).toBe(true);
    expect(component.chosenLabel).toBe('');
    expect(component.chosenCorrect).toBe(false);
    expect(options.some(o => o.revealed || o.chosen)).toBe(false);
    expect(component.sheetResult).toBeNull();
    // ...and the next exercise is live again.
    expect(component.current).toBe(page.questions[1]);
  });

  it('lets the learner change the pick until Check, then shows the wrong result', () => {
    const page = component as unknown as { questions: unknown[]; currentIndex: number };
    const options: Opt[] = [
      { label: 'la', correct: false, chosen: false, revealed: false },
      { label: 'le', correct: true, chosen: false, revealed: false },
    ];
    page.questions = [{ before: 'Je mange', after: 'pain.', options }];
    page.currentIndex = 0;

    component.pickClassic(options[0] as never);
    expect(options[0].chosen).toBe(true);
    // Re-pick before Check: only one option stays picked.
    component.pickClassic(options[1] as never);
    expect(options[0].chosen).toBe(false);
    expect(options[1].chosen).toBe(true);

    component.pickClassic(options[0] as never);
    component.check();
    expect(component.chosenCorrect).toBe(false);
    expect(component.sheetResult).toBe('wrong');
    expect(component.sheetAnswer).toBe('le');
  });

  it('waits for a pick or a typed word before the Check goes live', () => {
    const page = component as unknown as { questions: unknown[]; currentIndex: number; style: string };
    const options: Opt[] = [
      { label: 'un', correct: true, chosen: false, revealed: false },
    ];
    page.questions = [{ before: '', after: 'garçon.', options, answer: 'un', accepted: ['un'] }];
    page.currentIndex = 0;

    page.style = 'classic';
    expect(component.canCheck).toBe(false);

    page.style = 'write';
    expect(component.canCheck).toBe(false);
    component.typedValue = 'un';
    expect(component.canCheck).toBe(true);

    // Typed answers accept any spelling in the key.
    component.typedValue = '  Un ';
    component.check();
    expect(component.answered).toBe(true);
    expect(component.chosenCorrect).toBe(true);
    expect(component.canCheck).toBe(false);
  });

  it('keeps the Blanks+ pick in the sentence and reveals it on Check', () => {
    const page = component as unknown as {
      questions: unknown[]; currentIndex: number; answered: boolean;
    };
    const options: Opt[] = [
      { label: 'une', correct: false, chosen: false, revealed: false },
      { label: 'un', correct: true, chosen: false, revealed: false },
    ];
    page.questions = [{ before: "C'est", after: 'garçon.', options }];
    page.currentIndex = 0;

    component.pickPlus(options[1] as never);
    expect(component.selected?.label).toBe('un');
    expect(component.answered).toBe(false);
    expect(options.some(o => o.revealed)).toBe(false);

    component.check();
    expect(component.answered).toBe(true);
    expect(component.chosenCorrect).toBe(true);
    expect(options.every(o => o.revealed)).toBe(true);
    expect(options[1].chosen).toBe(true);
  });
});