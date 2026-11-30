import { TestBed } from '@angular/core/testing';
import { AlertController } from '@ionic/angular';
import { ExitConfirmService } from './exit-confirm.service';
import { I18nAngularService } from './i18n.service';

type FakeAlert = {
  present: () => Promise<void>;
  dismiss: () => Promise<void>;
  onDidDismiss: () => Promise<void>;
  resolveDidDismiss: () => void;
};

function makeFakeAlert(): FakeAlert {
  let resolveDidDismiss: () => void = () => {};
  const alert = {
    present: vi.fn(async () => {}),
    dismiss: vi.fn(async () => { resolveDidDismiss(); }),
    onDidDismiss: vi.fn(() => new Promise<void>((resolve) => { resolveDidDismiss = resolve; })),
    resolveDidDismiss: () => resolveDidDismiss(),
  };
  return alert as FakeAlert;
}

describe('ExitConfirmService', () => {
  let service: ExitConfirmService;
  let alerts: FakeAlert[];
  let alertConfigs: any[];

  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

  beforeEach(() => {
    alerts = [];
    alertConfigs = [];
    TestBed.configureTestingModule({
      providers: [
        {
          provide: AlertController,
          useValue: {
            create: vi.fn(async (config: any) => {
              alertConfigs.push(config);
              const alert = makeFakeAlert();
              alerts.push(alert);
              return alert;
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

  it('presents an exit-confirm modal and claims the press when there is progress', async () => {
    const onLeave = vi.fn();
    const handled = await service.request(true, onLeave);

    expect(handled).toBe(true);
    expect(alerts).toHaveLength(1);
    const alert = alerts[0];
    expect(alert.present).toHaveBeenCalledTimes(1);
    expect(alertConfigs[0].cssClass).toBe(ExitConfirmService.MARKER_CLASS);
    expect(alertConfigs[0].backdropDismiss).toBe(false);
    expect(alertConfigs[0].buttons).toHaveLength(2);

    const [cancel, end] = alertConfigs[0].buttons;
    expect(cancel.role).toBe('cancel');
    expect(end.role).toBe('confirm');
    expect(end.handler).toBeDefined();
    expect(onLeave).not.toHaveBeenCalled();

    // Tapping Cancel: no navigation, confirm closes.
    void service.dismiss();
    await flush();
    expect(onLeave).not.toHaveBeenCalled();
  });

  it('End button closes the confirm AND leaves (the reported regression)', async () => {
    const onLeave = vi.fn();
    await service.request(true, onLeave);
    expect(service.isOpen).toBe(true);

    const endButton = alertConfigs[0].buttons.find((b: any) => b.role === 'confirm');
    // Ionic invokes this synchronously inside its buttonClick path.
    endButton.handler();
    await flush();

    expect(onLeave).toHaveBeenCalledTimes(1);
    expect(service.isOpen).toBe(false);
  });

  it('leaves immediately without a modal when there is no progress', async () => {
    const onLeave = vi.fn();
    const handled = await service.request(false, onLeave);

    expect(handled).toBe(true);
    expect(onLeave).toHaveBeenCalledTimes(1);
    expect(alerts).toHaveLength(0);
  });

  it('a second press while the confirm is open closes it and leaves', async () => {
    vi.useFakeTimers({ now: 1_000_000 });
    const onLeave = vi.fn();
    await service.request(true, onLeave);
    expect(service.isOpen).toBe(true);

    vi.setSystemTime(1_000_000 + 600);
    const handled = await service.request(true, onLeave);

    expect(handled).toBe(true);
    expect(onLeave).toHaveBeenCalledTimes(1);
    expect(service.isOpen).toBe(false);
  });

  it('swallows trailing ticks right after the confirm closes', async () => {
    const onLeave = vi.fn();
    await service.request(true, onLeave);
    expect(alerts).toHaveLength(1);

    // Auto-dismiss the way the alert closes in the app.
    await alerts[0].dismiss();
    await flush();

    // A press right after the close must NOT re-present the modal.
    const handled = await service.request(true, onLeave);
    expect(handled).toBe(true);
    expect(alerts).toHaveLength(1);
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
    expect(alerts).toHaveLength(2);
  });
});
