import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';

import { LearnPage } from './learn.page';
import { LearnPageModule } from './learn.module';
import { I18nAngularService } from '../../services/i18n.service';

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
    // The reader's own words: the strip labels and the rule headings come from
    // the catalogue, which the test bundle does not load.
    TestBed.inject(I18nAngularService).t = ((key: string, params?: Record<string, string | number>) => params
      ? key.replace('{n}', String(params['n'] ?? ''))
      : key) as I18nAngularService['t'];
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('lists every word the lesson teaches, even one the deck left out', () => {
    // Regression: the level deck keeps one card per English gloss, so "un" and
    // "une" collapsed and the word list showed 14 of lesson 1's 15 words.
    component.lesson = {
      words: [
        { fr: 'un', en: 'a / an (masculine)' },
        { fr: 'une', en: 'a / an (feminine)', icon: '🏠' },
      ],
    } as unknown as typeof component.lesson;
    type Build = (deckId: string, cards: unknown[]) => { fr: string; en: string; icon?: string }[];
    const build = (component as unknown as { buildCards: Build }).buildCards.bind(component);

    const cards = build('lesson-fr', []);
    expect(cards.map(c => c.fr)).toEqual(['un', 'une']);
    expect(cards.map(c => c.en)).toEqual(['a / an (masculine)', 'a / an (feminine)']);
    expect(cards[1].icon).toBe('🏠');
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

  it('never says the gender twice on a word row', () => {
    // "un livre — a book — Masculine noun." beside a "Masculine · un" badge
    // repeated the same fact; a note that adds information stays.
    type Card = Parameters<LearnPage['playCard']>[0];
    const noun = { fr: 'un livre', en: 'a book', gender: 'm', note: 'Masculine noun.', audioUrl: null } as Card;
    const adjective = { fr: 'prêt', en: 'ready', gender: 'm', note: 'Feminine: prête.', audioUrl: null } as Card;
    const bare = { fr: 'des', en: 'some', note: 'Plural, whatever the gender.', audioUrl: null } as Card;

    expect(component.noteOf(noun)).toBeNull();
    expect(component.noteOf(adjective)).toBe('Feminine: prête.');
    expect(component.noteOf(bare)).toBe('Plural, whatever the gender.');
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

  describe('chapter tabs', () => {
    /** A two-rule lesson: rule 1 with a check, rule 2, the word list, the recap. */
    const twoRules = () => {
      component.pages = [
        { kind: 'lesson', section: { label: 'Règle 1', title: 'One', body: 'b' } },
        { kind: 'check', check: { prompt: '___', answer: 'a', options: ['a', 'b'] }, section: { label: 'Règle 1', title: 'One', body: 'b' } },
        { kind: 'lesson', section: { label: 'Règle 2', title: 'Two', body: 'b' } },
        { kind: 'words' },
        { kind: 'remember' },
      ];
      component.index = 0;
    };

    it('gives Start, Exercises, Word list and To remember tabs — never numbered rules', () => {
      twoRules();
      // The numbered rule tabs meant nothing to the user: Start (first page),
      // Exercises (first check), then the two closing pages.
      expect(component.tabs.map(tab => tab.key)).toEqual(['start', 'exercises', 'words', 'remember']);
      expect(component.tabs.map(tab => tab.index)).toEqual([0, 1, 3, 4]);
    });

    /** Turn pages like the reader does; the transition itself is time-based. */
    const visit = (...targets: number[]) => {
      fixture.detectChanges();
      for (const target of targets) {
        component.openSection(target);
        vi.advanceTimersByTime(200);
      }
    };

    it('marks the tab holding the current page, checks included', () => {
      vi.useFakeTimers();
      twoRules();
      component.results = [true];   // the rule's check is answered, so tabs open
      expect(component.tabs.map(tab => tab.active)).toEqual([true, false, false, false]);
      visit(1);   // the first rule's quick check belongs to Exercises
      expect(component.tabs.map(tab => tab.active)).toEqual([false, true, false, false]);
      // Regression: rule 2 left every tab unselected. Reading the rules is
      // still the start, so Start holds until a check or a closing page.
      visit(2);
      expect(component.tabs.map(tab => tab.active)).toEqual([true, false, false, false]);
      visit(4);
      expect(component.tabs.map(tab => tab.active)).toEqual([false, false, false, true]);
      vi.useRealTimers();
    });

    it('marks a tab done only once all of its pages have been seen', () => {
      vi.useFakeTimers();
      twoRules();
      component.results = [true];
      visit(3);
      // The word list is read; Start is never "done", and the remember tab is not.
      expect(component.tabs.map(tab => tab.done)).toEqual([false, false, true, false]);
      visit(1, 2, 4);
      expect(component.tabs.map(tab => tab.done)).toEqual([false, true, true, true]);
      vi.useRealTimers();
    });

    it('locks a tab whose page sits behind an unanswered check', () => {
      // Regression: tapping Word list jumped to the first unanswered check, so
      // the button looked dead. The tab now shows as locked instead.
      twoRules();
      expect(component.tabs.map(tab => tab.locked)).toEqual([false, false, true, true]);
      component.results = [true];
      expect(component.tabs.map(tab => tab.locked)).toEqual([false, false, false, false]);
    });

    it('gives every tab its own icon', () => {
      expect(component.chapterIcon('start')).toBe('home-outline');
      expect(component.chapterIcon('exercises')).toBe('game-controller-outline');
      expect(component.chapterIcon('words')).toBe('book-outline');
      expect(component.chapterIcon('remember')).toBe('pin');
    });
  });

  it('plays the lesson clip for a tapped word that is one of this lesson\'s words', async () => {
    const audio = (component as unknown as {
      audio: { playWord: (...args: unknown[]) => Promise<{ ok: boolean }> };
    }).audio;
    const play = vi.spyOn(audio, 'playWord').mockResolvedValue({ ok: true });
    (component as unknown as { cards: unknown[] }).cards = [
      { fr: 'un livre', en: 'book', audioUrl: 'book.mp3' },
    ];
    // Seed the word index the way ngOnInit does.
    const page = component as unknown as {
      wordByFr: Map<string, unknown>; normFr: (s: string) => string;
    };
    page.wordByFr.set(page.normFr('un livre'), { fr: 'un livre', en: 'book', audioUrl: 'book.mp3' });

    await component.tapWord('un livre');
    expect(play).toHaveBeenCalledWith('un livre', 'book.mp3', expect.anything());
    play.mockClear();
    await component.tapWord('livre');
    expect(play).toHaveBeenCalledWith('un livre', 'book.mp3', expect.anything());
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

    const touch = (x: number, y: number) => ({
      touches: [{ clientX: x, clientY: y, identifier: 1 }],
      changedTouches: {
        length: 1,
        item: (i: number) => (i === 0 ? { clientX: x, clientY: y, identifier: 1 } : null),
      },
    }) as unknown as TouchEvent;

    it('turns pages with a swipe: left goes next, right goes back', () => {
      component.onTouchStart(touch(240, 200));
      component.onTouchEnd(touch(120, 210));
      vi.advanceTimersByTime(200);
      expect(component.index).toBe(1);

      component.onTouchStart(touch(120, 200));
      component.onTouchEnd(touch(240, 205));
      vi.advanceTimersByTime(200);
      expect(component.index).toBe(0);
    });

    it('ignores a mostly vertical drag, so scrolling never turns the page', () => {
      component.onTouchStart(touch(200, 320));
      component.onTouchEnd(touch(140, 100));
      vi.advanceTimersByTime(200);
      expect(component.index).toBe(0);
    });

    it('does not swipe past an unanswered quick check', () => {
      component.pages = [
        {
          kind: 'check',
          check: { prompt: '___', answer: 'a', options: ['a', 'b'] },
          section: { label: 'Règle 1', title: 't', body: 'b' },
        },
        { kind: 'words' },
      ];
      component.results = [null];
      component.answers = [null];

      component.onTouchStart(touch(240, 200));
      component.onTouchEnd(touch(100, 200));
      vi.advanceTimersByTime(200);
      expect(component.index).toBe(0);
    });

    it('jumps to a chapter from its tab', () => {
      component.openSection(1);
      vi.advanceTimersByTime(200);
      expect(component.index).toBe(1);
    });

    it('does not jump past an unanswered quick check from a tab', () => {
      // A tab is a jump, not a licence: jumping to the recap must not finish a
      // lesson whose quick checks are still blank, so the strip stops on the
      // first unanswered check instead.
      vi.useFakeTimers();
      component.pages = [
        { kind: 'lesson', section: { label: 'Règle 1', title: 'One', body: 'b' } },
        { kind: 'check', check: { prompt: '___', answer: 'a', options: ['a', 'b'] }, section: { label: 'Règle 1', title: 'One', body: 'b' } },
        { kind: 'words' },
        { kind: 'remember' },
      ];
      component.index = 0;
      component.results = [null];
      component.openSection(3);          // tap the recap tab
      vi.advanceTimersByTime(200);
      expect(component.index).toBe(1);   // lands on the check, not on the recap
      vi.useRealTimers();
    });

    it('opens any chapter once the quick checks are answered', () => {
      vi.useFakeTimers();
      component.pages = [
        { kind: 'lesson', section: { label: 'Règle 1', title: 'One', body: 'b' } },
        { kind: 'check', check: { prompt: '___', answer: 'a', options: ['a', 'b'] }, section: { label: 'Règle 1', title: 'One', body: 'b' } },
        { kind: 'words' },
        { kind: 'remember' },
      ];
      component.index = 0;
      component.results = [true];
      component.openSection(3);
      vi.advanceTimersByTime(200);
      expect(component.index).toBe(3);
      vi.useRealTimers();
    });
  });
});
