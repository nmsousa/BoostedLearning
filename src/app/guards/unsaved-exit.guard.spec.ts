import { UnsavedExitGuard } from './unsaved-exit.guard';

class MockStudyPage {
  hasNothingToLose = false;
  endStudyAlertOpen = false;
  endStudy = jasmine.createSpy('endStudy');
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
    expect(result).toBeTrue();
    expect(page.endStudy).not.toHaveBeenCalled();
  });

  it('should allow navigation when endStudyAlertOpen is true', () => {
    page.endStudyAlertOpen = true;
    const result = guard.canDeactivate(page as any);
    expect(result).toBeFalse();
    expect(page.endStudy).not.toHaveBeenCalled();
  });

  it('should call endStudy and block navigation when there is unsaved progress', () => {
    const result = guard.canDeactivate(page as any);
    expect(result).toBeFalse();
    expect(page.endStudy).toHaveBeenCalled();
  });
});