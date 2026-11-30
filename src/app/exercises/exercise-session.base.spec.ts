import { TestBed } from '@angular/core/testing';
import { BackInterceptorService, type BackHandler } from '../services/back-interceptor.service';
import { ExitConfirmService } from '../services/exit-confirm.service';
import { ExerciseSessionBase } from './exercise-session.base';

/** Concrete session used to exercise the shared base-class contract. */
class TestSession extends ExerciseSessionBase {
  progress = false;
  left = false;

  protected get hasProgress(): boolean { return this.progress; }
  protected leave(): void { this.left = true; }

  // Expose the protected lifecycle/back helpers to the test.
  enter(): void { this.enterSession(); }
  exit(): void { this.exitSession(); }
  back(): Promise<boolean> { return this.onHardwareBack(); }
}

describe('ExerciseSessionBase', () => {
  let exitConfirm: {
    request: ReturnType<typeof vi.fn>;
    reset: ReturnType<typeof vi.fn>;
    isOpen: boolean;
  };
  let backInterceptor: {
    register: ReturnType<typeof vi.fn>;
    clear: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    exitConfirm = {
      request: vi.fn(async () => true),
      reset: vi.fn(),
      isOpen: false,
    };
    backInterceptor = { register: vi.fn(), clear: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        { provide: ExitConfirmService, useValue: exitConfirm },
        { provide: BackInterceptorService, useValue: backInterceptor },
      ],
    });
  });

  function make(): TestSession {
    return TestBed.runInInjectionContext(() => new TestSession());
  }

  it('enterSession resets leaving and registers a stable back handler', () => {
    const session = make();
    session.leaving = true;

    session.enter();

    expect(session.leaving).toBe(false);
    expect(backInterceptor.register).toHaveBeenCalledTimes(1);
    expect(typeof backInterceptor.register.mock.calls[0][0]).toBe('function');
  });

  it('hardware back asks the shared confirm with the page progress', async () => {
    const session = make();
    session.progress = true;

    const handled = await session.back();

    expect(handled).toBe(true);
    expect(exitConfirm.request).toHaveBeenCalledWith(true, expect.any(Function));
  });

  it('confirmExit delegates to the shared confirm and can leave', async () => {
    const session = make();
    session.progress = true;
    exitConfirm.request.mockImplementation(async (_progress: boolean, onLeave: () => void) => {
      onLeave();
      return true;
    });

    session.confirmExit();
    await Promise.resolve();

    expect(exitConfirm.request).toHaveBeenCalledWith(true, expect.any(Function));
    expect(session.left).toBe(true);
  });

  it('exitSession clears the same handler it registered and resets the confirm', () => {
    const session = make();
    session.enter();
    const handler = backInterceptor.register.mock.calls[0][0] as BackHandler;

    session.exit();

    expect(backInterceptor.clear).toHaveBeenCalledWith(handler);
    expect(exitConfirm.reset).toHaveBeenCalledTimes(1);
  });
});
