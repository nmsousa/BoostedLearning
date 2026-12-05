import { TestBed } from '@angular/core/testing';
import { ModalController } from '@ionic/angular/lazy';
import { ExitConfirmService } from './exit-confirm.service';
import { I18nAngularService } from './i18n.service';

type FakeModal = {
  present: () => Promise<void>;
  dismiss: (data?: unknown, role?: string) => Promise<boolean>;
  onDidDismiss: () => Promise<{ role?: string }>;
};

function makeFakeModal(): FakeModal {
  let resolveDidDismiss: (value: { role?: string }) => void = () => {};
  const didDismiss = new Promise<{ role?: string }>((resolve) => { resolveDidDismiss = resolve; });
  return {
    present: vi.fn(async () => {}),
    dismiss: vi.fn(async (_data?: unknown, role?: string) => { resolveDidDismiss({ role }); return true; }),
    onDidDismiss: vi.fn(() => didDismiss),
  };
}

describe('ExitConfirmService', () => {
  let service: ExitConfirmService;
  let modals: FakeModal[];
  let modalConfigs: any[];

  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

  beforeEach(() => {
    modals = [];
    modalConfigs = [];
    TestBed.configureTestingModule({
      providers: [
        {
          provide: ModalController,
          useValue: {
            create: vi.fn(async (config: any) => {
              modalConfigs.push(config);
              const modal = makeFakeModal();
              modals.push(modal);
              return modal;
            }),
          },
        },
        {
          provide: I18nAngularService,
          useValue: { t: (key: string) => key },
        },
      ],
    });
    service = TestBed.inject(ExitConfirmService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('presents a bottom-sheet confirm with the exit-confirm marker and claims the press when there is progress', async () => {
    const onLeave = vi.fn();
    const handled = await service.request(true, onLeave);

    expect(handled).toBe(true);
    expect(modals).toHaveLength(1);
    expect(modals[0].present).toHaveBeenCalledTimes(1);
    const config = modalConfigs[0];
    expect(config.cssClass).toContain(ExitConfirmService.MARKER_CLASS);
    // Content-sized: a short confirm opens below half the screen, never above it.
    expect(config.breakpoints[0]).toBe(0);
    expect(config.initialBreakpoint).toBeGreaterThanOrEqual(0.3);
    expect(config.initialBreakpoint).toBeLessThanOrEqual(0.5);
    expect(config.breakpoints).toContain(config.initialBreakpoint);
    expect(config.handle).toBe(true);
    expect(config.backdropDismiss).toBe(true);
    expect(onLeave).not.toHaveBeenCalled();
  });

  it('Stay (or drag/backdrop dismiss) keeps the page and runs onStay', async () => {
    const onLeave = vi.fn();
    const onStay = vi.fn();
    await service.request(true, onLeave, onStay);

    void modals[0].dismiss(null, 'stay');
    await flush();

    expect(onLeave).not.toHaveBeenCalled();
    expect(onStay).toHaveBeenCalledTimes(1);
    expect(service.isOpen).toBe(false);
  });

  it('Leave closes the confirm AND leaves', async () => {
    const onLeave = vi.fn();
    await service.request(true, onLeave);
    expect(service.isOpen).toBe(true);

    void modals[0].dismiss(null, 'leave');
    await flush();

    expect(onLeave).toHaveBeenCalledTimes(1);
    expect(service.isOpen).toBe(false);
  });

  it('leaves immediately without a sheet when there is no progress', async () => {
    const onLeave = vi.fn();
    const handled = await service.request(false, onLeave);

    expect(handled).toBe(true);
    expect(onLeave).toHaveBeenCalledTimes(1);
    expect(modals).toHaveLength(0);
  });

  it('a second press while the confirm is open closes it and keeps the session', async () => {
    vi.useFakeTimers({ now: 1_000_000 });
    const onLeave = vi.fn();
    const onStay = vi.fn();
    await service.request(true, onLeave, onStay);
    expect(service.isOpen).toBe(true);

    vi.setSystemTime(1_000_000 + 600);
    const handled = await service.request(true, onLeave, onStay);

    expect(handled).toBe(true);
    expect(modals[0].dismiss).toHaveBeenCalledWith();
    expect(onLeave).not.toHaveBeenCalled();
    expect(onStay).toHaveBeenCalledTimes(1);
    expect(service.isOpen).toBe(false);
  });

  it('swallows trailing ticks right after the confirm closes', async () => {
    const onLeave = vi.fn();
    await service.request(true, onLeave);
    expect(modals).toHaveLength(1);

    await modals[0].dismiss(null, 'stay');
    await flush();

    // A press right after the close must NOT re-present the sheet.
    const handled = await service.request(true, onLeave);
    expect(handled).toBe(true);
    expect(modals).toHaveLength(1);
    expect(onLeave).not.toHaveBeenCalled();
  });

  it('a swipe tick during the interactable window does not close the confirm', async () => {
    const onLeave = vi.fn();
    await service.request(true, onLeave);
    expect(service.isOpen).toBe(true);

    // Immediately (inside the 500ms window) a second back press.
    const handled = await service.request(true, onLeave);
    expect(handled).toBe(true);
    expect(service.isOpen).toBe(true);
    expect(onLeave).not.toHaveBeenCalled();
  });

  it('reset clears state so the next session can present again', async () => {
    const onLeave = vi.fn();
    await service.request(true, onLeave);
    expect(service.isOpen).toBe(true);

    service.reset();
    expect(service.isOpen).toBe(false);

    const handled = await service.request(true, onLeave);
    expect(handled).toBe(true);
    expect(modals).toHaveLength(2);
  });
});
