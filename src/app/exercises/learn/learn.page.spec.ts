import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';

import { LearnPage } from './learn.page';
import { LearnPageModule } from './learn.module';

describe('LearnPage', () => {
  let component: LearnPage;
  let fixture: ComponentFixture<LearnPage>;

  /** The page's own state, as the exit guard reads it. */
  type State = {
    phase: 'learning' | 'done';
    answers: (number | null)[];
    results: (boolean | null)[];
    hasProgress: boolean;
    leave: () => void;
  };
  const state = () => component as unknown as State;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LearnPageModule, RouterModule.forRoot([])],
    }).compileComponents();

    fixture = TestBed.createComponent(LearnPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('does not ask "are you sure?" when the reader only turned pages', () => {
    // Reading is not progress: the rules and the checks you have not answered
    // yet all leave the session worth nothing to confirm.
    state().phase = 'learning';
    state().answers = [];
    expect(state().hasProgress).toBe(false);

    state().answers = [null, null, null];
    expect(state().hasProgress).toBe(false);
  });

  it('asks before leaving once a check has been answered', () => {
    state().phase = 'learning';
    state().answers = [null, 1];
    expect(state().hasProgress).toBe(true);
  });

  it('animates only the row whose audio button was tapped', async () => {
    // Regression: every row shared the global play state, so one tap made all
    // speakers animate at once.
    type Card = Parameters<LearnPage['playCard']>[0];
    const first = { fr: 'bonjour', en: 'hello', audioUrl: null } as Card;
    const second = { fr: 'salut', en: 'hi', audioUrl: null } as Card;
    const audio = (component as unknown as {
      audio: { playWord: (...args: unknown[]) => Promise<{ ok: boolean }> };
    }).audio;
    vi.spyOn(audio, 'playWord').mockResolvedValue({ ok: true });

    await component.playCard(first);
    // A real play publishes the speed before it starts; the mock does not.
    component.playKind.set('normal');

    expect(component.isPlaying(first)).toBe(true);
    expect(component.isPlaying(second)).toBe(false);
  });

  it('animates only the example whose audio button was tapped', async () => {
    component.pages = [{
      kind: 'lesson',
      section: {
        label: 'Règle 1',
        title: 'Bonjour, or salut?',
        body: 'Two greetings.',
        examples: [
          { fr: 'Bonjour, madame.', en: 'Good morning, madam.' },
          { fr: 'Salut, ça va?', en: 'Hi, how are you?' },
        ],
      },
    }];
    component.index = 0;
    const audio = (component as unknown as {
      audio: { playWord: (...args: unknown[]) => Promise<{ ok: boolean }> };
    }).audio;
    vi.spyOn(audio, 'playWord').mockResolvedValue({ ok: true });

    await component.playExample(0);
    component.playKind.set('normal');

    expect(component.isExamplePlaying(0)).toBe(true);
    expect(component.isExamplePlaying(1)).toBe(false);

    await component.playExample(1);
    expect(component.isExamplePlaying(0)).toBe(false);
    expect(component.isExamplePlaying(1)).toBe(true);
  });

  it('asks before leaving on the finished screen, even with no answers', () => {
    // The recap is the lesson's completion screen: leaving it unfinished is
    // still leaving work behind.
    state().phase = 'done';
    state().answers = [];
    expect(state().hasProgress).toBe(true);
  });

  it('starts the top progress bar on page one and moves it back with the reader', () => {
    // Regression: the old bar was hidden, then a "furthest page reached" bar
    // lied when the reader went back.
    component.pages = [{ kind: 'words' }, { kind: 'remember' }];
    component.index = 1;
    expect(component.progressFilled).toBe(2);
    component.index = 0;
    expect(component.progressFilled).toBe(1);
  });

  it('keeps the top progress bar in one theme colour, with no red or green slices', () => {
    // Learn is mostly reading: result colours on every page made it look like
    // each page was an exercise.
    component.pages = [
      { kind: 'words' },
      { kind: 'check', check: { prompt: '___', answer: 'a', options: ['a'] }, section: { label: 'Règle 1', title: 't', body: 'b' } },
      { kind: 'remember' },
    ];
    component.results = [true];
    expect(component.progressResults).toEqual([null, null, null]);
  });

  it('splits a rule body into one line per idea', () => {
    expect(component.bodyLines('Merci thanks someone. De rien answers it.'))
      .toEqual(['Merci thanks someone.', 'De rien answers it.']);
  });

  describe('reading shortcuts', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      component.isLoading = false;
      component.phase = 'learning';
      component.pages = [{ kind: 'words' }, { kind: 'remember' }];
      component.index = 0;
    });
    afterEach(() => vi.useRealTimers());

    const key = (k: string) => window.dispatchEvent(new KeyboardEvent('keydown', { key: k }));

    it('turns the page with the right arrow, back with the left arrow', () => {
      key('ArrowRight');
      vi.advanceTimersByTime(200);
      expect(component.index).toBe(1);

      key('ArrowLeft');
      vi.advanceTimersByTime(200);
      expect(component.index).toBe(0);
    });

    it('presses Enter like the Next button', () => {
      key('Enter');
      vi.advanceTimersByTime(200);
      expect(component.index).toBe(1);
    });

    it('does nothing with the left arrow on the first page', () => {
      key('ArrowLeft');
      vi.advanceTimersByTime(200);
      expect(component.index).toBe(0);
    });

    it('opens and closes the lesson outline from the header', () => {
      expect(component.outlineOpen).toBe(false);
      component.toggleOutline();
      expect(component.outlineOpen).toBe(true);
      component.closeOutline();
      expect(component.outlineOpen).toBe(false);
    });

    it('jumps to an outline chapter and closes the outline', () => {
      component.outlineOpen = true;
      component.openSection(1);
      expect(component.outlineOpen).toBe(false);
      vi.advanceTimersByTime(200);
      expect(component.index).toBe(1);
    });

    it('closes the outline with Escape instead of turning the page', () => {
      component.outlineOpen = true;
      key('Escape');
      expect(component.outlineOpen).toBe(false);
      expect(component.index).toBe(0);
    });
  });
});
