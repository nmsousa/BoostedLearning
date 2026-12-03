import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { UnsavedExitGuard } from './unsaved-exit.guard';
import { ExitConfirmService } from '../services/exit-confirm.service';

class MockStudyPage {
  hasNothingToLose = false;
  leaving = false;
  endStudy = vi.fn();
}

function setupGuard(isOpen = false): UnsavedExitGuard {
  TestBed.configureTestingModule({
    providers: [
      { provide: ExitConfirmService, useValue: { isOpen } },
    ],
  });
  return TestBed.inject(UnsavedExitGuard);
}

describe('UnsavedExitGuard', () => {
  let guard: UnsavedExitGuard;
  let page: MockStudyPage;

  beforeEach(() => {
    guard = setupGuard();
    page = new MockStudyPage();
  });

  it('should allow navigation when there is nothing to lose', () => {
    page.hasNothingToLose = true;
    const result = guard.canDeactivate(page as any);
    expect(result).toBe(true);
    expect(page.endStudy).not.toHaveBeenCalled();
  });

  it('should block navigation when the confirm is already open', () => {
    (guard as unknown as { exitConfirm: { isOpen: boolean } }).exitConfirm.isOpen = true;
    const result = guard.canDeactivate(page as any);
    expect(result).toBe(false);
    expect(page.endStudy).not.toHaveBeenCalled();
  });

  it('should call endStudy and block navigation when there is unsaved progress', () => {
    const result = guard.canDeactivate(page as any);
    expect(result).toBe(false);
    expect(page.endStudy).toHaveBeenCalled();
  });

  it('should allow navigation when leaving is already committed', () => {
    page.leaving = true;
    const result = guard.canDeactivate(page as any);
    expect(result).toBe(true);
    expect(page.endStudy).not.toHaveBeenCalled();
  });
});

describe('UnsavedExitGuard - non-Write modes', () => {
  it('allows navigation on pages without an endStudy method and without a confirm contract', () => {
    class NoEndStudyPage { hasProgress = true; }
    const guard = setupGuard();
    const result = guard.canDeactivate(new NoEndStudyPage() as any);
    expect(result).toBe(true);
  });

  it('blocks navigation and triggers confirmExit when there is unsaved progress', () => {
    const confirmExit = vi.fn();
    class NonWritePage {
      hasProgress = true;
      confirmExit = confirmExit;
    }
    const guard = setupGuard();
    const result = guard.canDeactivate(new NonWritePage() as any);
    expect(result).toBe(false);
    expect(confirmExit).toHaveBeenCalledTimes(1);
  });

  it('allows navigation when there is nothing to lose', () => {
    const confirmExit = vi.fn();
    class NoProgressPage {
      hasProgress = false;
      confirmExit = confirmExit;
    }
    const guard = setupGuard();
    const result = guard.canDeactivate(new NoProgressPage() as any);
    expect(result).toBe(true);
    expect(confirmExit).not.toHaveBeenCalled();
  });

  it('allows navigation when leaving is already committed', () => {
    const confirmExit = vi.fn();
    class LeavingPage {
      leaving = true;
      hasProgress = true;
      confirmExit = confirmExit;
    }
    const guard = setupGuard();
    const result = guard.canDeactivate(new LeavingPage() as any);
    expect(result).toBe(true);
    expect(confirmExit).not.toHaveBeenCalled();
  });

  it('blocks navigation and does NOT call confirmExit when the shared confirm is already open', () => {
    const confirmExit = vi.fn();
    class OpenConfirmPage {
      hasProgress = true;
      confirmExit = confirmExit;
    }
    const guard = setupGuard(true);
    const result = guard.canDeactivate(new OpenConfirmPage() as any);
    expect(result).toBe(false);
    expect(confirmExit).not.toHaveBeenCalled();
  });
});
