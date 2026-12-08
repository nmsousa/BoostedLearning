import { Component, inject, effect } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SettingsService } from './services/settings.service';
import { AppUpdateService } from './services/app-update.service';
import { FeedbackService } from './services/feedback.service';
import { ErrorReporterService } from './services/error-reporter.service';
import { VocabularyService } from './services/vocabulary.service';
import { BackInterceptorService } from './services/back-interceptor.service';
import { isHomeRoute, readRememberedRoute, rememberRoute, routeToRestoreOnLaunch } from './services/last-route';
import { wasActivityRecreated } from './services/session-state';
import { installTapRescue } from './services/tap-rescue';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: false,
})
export class AppComponent {
  // Inject the settings service so it is created at app startup and its
  // theme effect runs, applying the saved light/dark palette immediately.
  private settings = inject(SettingsService);
  private appUpdate = inject(AppUpdateService);
  private feedback = inject(FeedbackService);
  private vocabulary = inject(VocabularyService);
  private backInterceptor = inject(BackInterceptorService);
  private router = inject(Router);
  private errorReporter = inject(ErrorReporterService);
  constructor() {
    // Mark the current OTA bundle as healthy and enable live updates.
    void this.appUpdate.init();

    // Report uncaught JS errors to the developer (deduplicated, no user action).
    this.errorReporter.install();

    // Start loading decks NOW (app boot), so the heavy one-time DB/JSON work
    // overlaps the splash/startup instead of stalling the first mode the user
    // opens. initialize() is idempotent + shares one in-flight promise, so the
    // pages that also await it just join this same load.
    void this.vocabulary.initialize();

    // Ask the browser/WebView to keep this app's IndexedDB and localStorage
    // (learner progress and words) rather than evict them under storage
    // pressure. Best effort: a denied or unsupported request is harmless.
    void navigator.storage?.persist?.();

    // A tap that stops a momentum scroll must still press the button it hits
    // (Android consumes it as "stop scrolling" and sends no click). App-wide.
    installTapRescue(document);

    this.registerIcons();
    this.registerHardwareBackButton();
    this.syncStatusBarWithTheme();
    this.trackAndRestoreRoute();
  }

  /**
   * Android can throw the WebView away while the app is in the background
   * (screenshots, app switching, memory pressure) and recreates the activity
   * from its saved state; the app then boots at "/" and would show home.
   * Remember the current screen and return to it after that kind of launch.
   * A fresh launch — the learner closed the app — starts at home instead, so
   * the saved screen is dropped rather than reopened days later.
   * Only native is affected, so browser tabs keep their normal behaviour.
   */
  private trackAndRestoreRoute(): void {
    if (!Capacitor.isNativePlatform()) return;
    let firstNavigation = true;
    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe(e => {
        const url = e.urlAfterRedirects;
        if (firstNavigation) {
          firstNavigation = false;
          const saved = readRememberedRoute(localStorage);
          if (saved && isHomeRoute(url)) {
            void wasActivityRecreated().then(recreated => {
              const target = routeToRestoreOnLaunch(saved, recreated);
              if (!target) {
                // Fresh launch: forget the old screen and stay home.
                rememberRoute(localStorage, this.router.url);
                return;
              }
              // The learner may have picked something while we asked the
              // native side; never override that with an older screen.
              if (isHomeRoute(this.router.url)) void this.router.navigateByUrl(target);
            });
            return;
          }
        }
        rememberRoute(localStorage, url);
      });
  }

  /**
   * Register the app's Ionicons as inline DATA, AFTER Ionic has initialized
   * (this constructor runs post-APP_INITIALIZER). Importing `ionicons` at the
   * entry point (main.ts) instead pulled a second Stencil runtime under Vite
   * and broke @ionic/core's component mode resolution — so we do it here, and
   * lazily, to avoid touching the module graph before Ionic is set up.
   */
  private registerIcons(): void {
    void import('./icons').then(m => m.registerAppIcons());
  }

  /**
   * Keep the native status bar (and Android navigation bar) in step with the
   * current theme so it looks consistent across devices.
   *
   * Without this, some devices (e.g. Xiaomi/MIUI) leave the status bar
   * overlaying the web view with a device-specific inset, producing a tall
   * empty band above the header, and show a system-coloured gesture/nav bar
   * that doesn't match the app. We:
   *   - take the status bar OUT of overlay mode so it's a solid band, and
   *   - paint it (and the nav bar) with the app's current toolbar colour, with
   *     light/dark icons chosen from the effective theme.
   */
  private syncStatusBarWithTheme(): void {
    if (!Capacitor.isNativePlatform()) return;

    // React to theme/palette changes. The settings effects apply the DOM
    // classes first; we read the resulting computed colour here.
    effect(() => {
      const isDark = this.settings.effectiveTheme() === 'dark';
      // Touch colorTheme so this effect re-runs when the palette changes.
      this.settings.colorTheme();

      // Defer a tick so the CSS variables for the new theme are in place.
      setTimeout(() => {
        const styles = getComputedStyle(document.documentElement);
        // The status bar sits directly above the header, so it must use the
        // TOOLBAR colour (the page gradient starts there too); using the content
        // background left a visibly darker strip on Xiaomi/MIUI devices.
        const bar =
        styles.getPropertyValue('--ion-toolbar-background').trim() ||
        styles.getPropertyValue('--ion-background-color').trim() ||
        (isDark ? '#16191c' : '#ffffff');

        void (async () => {
        await StatusBar.setOverlaysWebView({ overlay: false });
 // The web view already starts below the status bar in non-overlay
 // mode, so keep the device-provided safe-area inset. Zeroing it
 // pushed the header under the status bar on some phones.
        await StatusBar.setBackgroundColor({ color: bar });
        // NOTE: the plugin's Style names are counter-intuitive:
        // Style.Dark = LIGHT text (for a dark background)
        // Style.Light = DARK text (for a light background)
        // So a dark theme needs Style.Dark to get readable light text.
        await StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light });
        })();
      });
    });
  }

  /** Re-entrancy guard for the async back handler: a second press while the
   *  first is still closing an overlay / popping the outlet must not queue a
   *  second navigation. */
  private backHandling = false;

  /**
   * Android hardware/gesture back: navigate back through the app instead of
   * immediately closing it. Only exit the app when we're already at the home
   * screen (and no in-app history to pop). This is the ONLY hardware-back
   * handler: app.module.ts sets Ionic's `hardwareBackButton: false`, so its
   * NavController no longer pops routes in parallel.
   */
  private registerHardwareBackButton(): void {
    if (!Capacitor.isNativePlatform()) return;

    // Use a raw @capacitor/app `backButton` listener — NOT Ionic's
    // `Platform.backButton`. Injecting `Platform` from @ionic/angular into this
    // ROOT component forced Ionic's Angular providers to initialize at root
    // construction, before the lazy APP_INITIALIZER ran setupConfig — so under
    // the Vite dev server the Ionic components upgraded with `mode=undefined`
    // and the header collapsed to a blank bar. Keeping back handling on the
    // Capacitor listener avoids pulling Platform into the root entirely.
    //
    // We own the whole decision here: close an overlay, let the active page
    // claim the press (its X behaviour), else pop the outlet ourselves, else
    // home/exit. We never defer to Ionic's own outlet handler, so there's no
    // double-pop.
    App.addListener('backButton', async () => {
      // Ignore presses that arrive while the previous one is still being
      // handled (e.g. the navigation animation is in flight).
      if (this.backHandling) return;
      this.backHandling = true;
      try {
        // 1) An open overlay (modal/popover/action-sheet/alert) closes first.
        //    The exercise exit-confirm overlays are deliberately skipped: back
        //    on them must flow to the active page, which closes the sheet and
        //    keeps the exercise open (only Leave navigates away).
        if (await this.dismissTopOverlay()) return;

        // 2) The active page intercepts back to do what its own X does (e.g. the
        //    Write exercise's "lose progress?" confirm). If it claimed the press,
        //    STOP — don't also navigate.
        if (await this.backInterceptor.runActive()) return;

        // 3) Nobody claimed it → pop the ion-router-outlet stack ourselves (DOM
        //    API; the outlet isn't reliably injectable here under lazy Ionic).
        if (await this.popRouterOutlet()) return;

        // 4) Nothing to pop. On home → exit; otherwise go home.
        const onHome = this.router.url === '/' || this.router.url.startsWith('/home');
        if (onHome) {
          void App.exitApp();
        } else {
          void this.router.navigate(['/home']);
        }
      } finally {
        this.backHandling = false;
      }
    });
  }

  /**
   * Pop the Ionic router-outlet stack if it has somewhere to go back to.
   * Queries the DOM for the <ion-router-outlet> element (its custom-element API
   * exposes canGoBack()/pop()) rather than injecting IonRouterOutlet, which
   * isn't reliably injectable into the root component under @ionic/angular/lazy
   * (same reason dismissTopOverlay queries the DOM). Returns true when it popped.
   */
  private async popRouterOutlet(): Promise<boolean> {
    const outlet = document.querySelector('ion-router-outlet') as
      (HTMLElement & { canGoBack?: () => Promise<boolean> | boolean; pop?: () => Promise<void> }) | null;
    if (!outlet || typeof outlet.canGoBack !== 'function' || typeof outlet.pop !== 'function') {
      return false;
    }
    try {
      if (await outlet.canGoBack()) {
        await outlet.pop();
        return true;
      }
    } catch { /* fall through to the home/exit fallback */ }
    return false;
  }

  /**
   * Dismiss the single top-most open Ionic overlay, if any. Returns true when
   * one was dismissed (so the caller stops and does NOT also navigate back).
   *
   * We query the DOM rather than inject the overlay controllers: this app boots
   * Ionic via `@ionic/angular/lazy`, where the controllers aren't reliably
   * injectable into the root AppComponent (it threw NG0201 at startup). Every
   * open Ionic overlay is a custom element (ion-modal / ion-popover /
   * ion-action-sheet / ion-alert / ion-select-popover …) with a `.dismiss()`
   * method; the visible one lacks the `.overlay-hidden` class. We dismiss the
   * one with the highest z-index (the most recently presented).
   */
  private async dismissTopOverlay(): Promise<boolean> {
    const selector =
      'ion-modal, ion-popover, ion-action-sheet, ion-alert, ion-select-popover, ion-picker, ion-toast';
    const open = Array.from(document.querySelectorAll<HTMLElement>(selector))
      .filter(el => !el.classList.contains('overlay-hidden'))
      // The "lose progress?" exit confirm is owned by the active page's back
      // handler: back on it closes the sheet and keeps the exercise open. Skip
      // it here so the press flows to backInterceptor.runActive() and can run
      // the page's onStay/focus handling.
      .filter(el => !el.classList.contains('exit-confirm') && !el.classList.contains('study-end-confirm'));
    if (open.length === 0) return false;

    let top = open[0];
    for (const el of open) {
      if ((Number(el.style.zIndex) || 0) >= (Number(top.style.zIndex) || 0)) top = el;
    }
    const dismiss = (top as unknown as { dismiss?: () => Promise<boolean> }).dismiss;
    if (typeof dismiss !== 'function') return false;
    await dismiss.call(top);
    return true;
  }
}
