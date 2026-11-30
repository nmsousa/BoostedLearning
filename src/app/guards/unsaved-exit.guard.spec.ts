import { vi } from 'vitest';
import { UnsavedExitGuard } from './unsaved-exit.guard';

class MockStudyPage {
  hasNothingToLose = false;
  endStudyAlertOpen = false;
  endStudy = vi.fn();
}

describe('UnsavedExitGuard', () => {
  let guard: UnsavedExitGuard;
  let page: MockStudyPage;

  beforeEach(() => {
    guard = new UnsavedExitGuard();
    page = new MockStudyPage();
  });

  it('should allow navigation when there is nothing to lose', () => {
    page.hasNothingToLose = true;
    const result = guard.canDeactivate(page as any);
    expect(result).toBe(true);
    expect(page.endStudy).not.toHaveBeenCalled();
  });

  it('should allow navigation when endStudyAlertOpen is true', () => {
    page.endStudyAlertOpen = true;
    const result = guard.canDeactivate(page as any);
    expect(result).toBe(false);
    expect(page.endStudy).not.toHaveBeenCalled();
  });

  it('should call endStudy and block navigation when there is unsaved progress', () => {
    const result = guard.canDeactivate(page as any);
    expect(result).toBe(false);
    expect(page.endStudy).toHaveBeenCalled();
  });
});

describe('UnsavedExitGuard - non-Write modes', () => {
  it('allows navigation on pages without an endStudy method (Quiz, Match, Mix, Builder)', () => {
    class NoEndStudyPage { hasProgress = true; }
    const guard = new UnsavedExitGuard();
    const result = guard.canDeactivate(new NoEndStudyPage() as any);
    expect(result).toBe(true);
  });

  it('allows navigation when navigation is already in progress (leaving)', () => {
    class LeavingPage { hasNothingToLose = false; endStudyAlertOpen = false; leaving = true; endStudy = vi.fn(); }
    const guard = new UnsavedExitGuard();
    const page = new LeavingPage();
    const result = guard.canDeactivate(page as any);
    expect(result).toBe(true);
    expect(page.endStudy).not.toHaveBeenCalled();
  });
});

