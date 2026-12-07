import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { vi } from 'vitest';

import { FeedbackSoundService } from '../../services/feedback-sound.service';
import { QuizPageModule } from './quiz.module';
import { QuizPage } from './quiz.page';

describe('QuizPage', () => {
  let component: QuizPage;
  let fixture: ComponentFixture<QuizPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [QuizPageModule, RouterModule.forRoot([])]
    }).compileComponents();

    fixture = TestBed.createComponent(QuizPage);
    component = fixture.componentInstance;

    // Feedback sounds need a media element that jsdom cannot play.
    const sounds = TestBed.inject(FeedbackSoundService);
    vi.spyOn(sounds, 'playCorrect').mockImplementation(() => {});
    vi.spyOn(sounds, 'playWrong').mockImplementation(() => {});

    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('offers the tap-to-translate hint on every question, in every band', () => {
    // The prompt is a study aid: tappable (and underlined) as soon as the
    // question carries a meaning — no CEFR band gate.
    const page = component as unknown as { audioMode: boolean; translation: string };
    expect(component.allowPromptPeek).toBe(false);
    page.translation = 'on the other hand';
    expect(component.allowPromptPeek).toBe(true);
    page.translation = '—';
    expect(component.allowPromptPeek).toBe(false);
    page.translation = 'on the other hand';
    page.audioMode = true;
    expect(component.allowPromptPeek).toBe(false);
  });

  it('marks the option the learner picked, so the pick stays readable after Check', () => {
    // The shared theme (.picked) and the option styling key off this class.
    type Opt = { label: string; correct: boolean; chosen: boolean; revealed: boolean };
    const page = component as unknown as {
      options: Opt[]; cards: { id: string }[]; currentIndex: number;
      isLoading: boolean; phase: string; audioMode: boolean; cdr: { detectChanges(): void };
    };
    page.cards = [{ id: 'card-1' }, { id: 'card-2' }];
    page.currentIndex = 0;
    page.isLoading = false;
    page.phase = 'play';
    page.audioMode = false;

    page.options = [
      { label: 'a bag', correct: true, chosen: false, revealed: false },
      { label: 'a book', correct: false, chosen: false, revealed: false }
    ];
    // The page is OnPush: state set from the outside needs this change-detection
    // pass before the DOM re-renders.
    page.cdr.detectChanges();
    const buttons: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('.quiz-option'));
    expect(buttons.length).toBe(2);
    expect(buttons.some(b => b.classList.contains('picked'))).toBe(false);

    buttons[1].click(); // pick the wrong "a book"
    page.cdr.detectChanges();
    expect(buttons[1].classList.contains('picked')).toBe(true);
    expect(buttons[0].classList.contains('picked')).toBe(false);
    // And it is still marked once the answer is revealed.
    expect(buttons[1].classList.contains('wrong')).toBe(true);
    expect(buttons[1].classList.contains('picked')).toBe(true);
  });

  it('exposes the answer result for the text status (not colour alone)', () => {
    type Opt = { label: string; correct: boolean; chosen: boolean; revealed: boolean };
    const page = component as unknown as { options: Opt[]; answered: boolean };

    page.options = [
      { label: 'a bag', correct: true, chosen: false, revealed: false },
      { label: 'a book', correct: false, chosen: false, revealed: false }
    ];
    page.answered = false;
    expect(component.isAnswered).toBe(false);
    expect(component.lastAnswerCorrect).toBe(false);

    page.options = [
      { label: 'a bag', correct: true, chosen: true, revealed: true },
      { label: 'a book', correct: false, chosen: false, revealed: false }
    ];
    page.answered = true;
    expect(component.isAnswered).toBe(true);
    expect(component.lastAnswerCorrect).toBe(true);

    page.options = [
      { label: 'a bag', correct: true, chosen: false, revealed: true },
      { label: 'a book', correct: false, chosen: true, revealed: true }
    ];
    expect(component.lastAnswerCorrect).toBe(false);
  });
});
