import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';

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
