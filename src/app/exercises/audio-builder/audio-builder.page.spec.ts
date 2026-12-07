import { TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';

import { AudioBuilderPageModule } from './audio-builder.module';
import { AudioBuilderPage } from './audio-builder.page';

type State = { chosen: number[]; result: unknown; phrases: unknown[]; currentIndex: number };

describe('AudioBuilderPage', () => {
  let component: AudioBuilderPage;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AudioBuilderPageModule, RouterModule.forRoot([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(AudioBuilderPage);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('enables Check as soon as ONE word is placed, not only when the count matches the answer', () => {
    // The built sentence may legitimately be shorter or longer than the target
    // (missing pronoun, dropped negation…), so the learner must be able to
    // submit the moment they have placed a word.
    const page = component as unknown as State;
    page.phrases = [{ tokens: ['a', 'b', 'c'], text: 'a b c' }];
    page.currentIndex = 0;
    page.result = null;

    page.chosen = [];
    expect(component.canCheck).toBe(false); // nothing placed yet

    page.chosen = [0]; // ONE word: already submittable
    expect(component.canCheck).toBe(true);

    page.chosen = [0, 1]; // still submittable while short of the answer
    expect(component.canCheck).toBe(true);

    page.result = { correct: false }; // a result is on screen: locked
    expect(component.canCheck).toBe(false);
  });
});
