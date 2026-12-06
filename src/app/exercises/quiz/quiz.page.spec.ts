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
});
