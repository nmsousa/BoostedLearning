/**
 * Error Reporter Service
 *
 * Sends unexpected JavaScript errors (uncaught errors, unhandled promise
 * rejections and errors caught by Angular) to the feedback Worker, which opens
 * or updates a GitHub issue. This happens without any action from the learner.
 *
 * Noise control: one fingerprint is reported at most once per device per 24 h,
 * and at most MAX_PER_SESSION reports are sent per app session. The Worker also
 * de-duplicates across devices. Failures are dropped silently (no queue), so
 * error reporting can never break the app.
 *
 * @module app/services
 */

import { ErrorHandler, Injectable, inject } from '@angular/core';
import { FeedbackService, Diagnostics } from './feedback.service';
import { SettingsService } from './settings.service';
import { environment } from '../../environments/environment';

/** Where the per-device "already reported" fingerprints are remembered. */
const SEEN_KEY = 'boostionary.errorSeen';
const SEEN_WINDOW_MS = 24 * 60 * 60 * 1000;
const MAX_PER_SESSION = 20;
const MAX_SEEN_KEYS = 100;

/** Errors that are browser noise and not worth an issue. */
const IGNORED = [/ResizeObserver loop/i];

/** Where an error was caught. */
export type ErrorSource = 'window' | 'promise' | 'angular';

interface ErrorPayload {
  kind: 'error';
  error: {
    name: string;
    message: string;
    stack: string;
    source: ErrorSource;
    route: string;
    fingerprint: string;
  };
  testerName: string | null;
  diagnostics: Diagnostics;
}

/** FNV-1a 32-bit hash as base-36 text. Stable and small; not for security. */
function fingerprintOf(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}

@Injectable({ providedIn: 'root' })
export class ErrorReporterService {
  private feedback = inject(FeedbackService);
  private settings = inject(SettingsService);
  private sent = 0;
  private installed = false;

  /** Start listening for uncaught errors and unhandled rejections. Idempotent. */
  install(): void {
    if (this.installed || typeof window === 'undefined') return;
    this.installed = true;
    window.addEventListener('error', (e: ErrorEvent) => {
      this.report(e.error ?? e.message, 'window');
    });
    window.addEventListener('unhandledrejection', (e: PromiseRejectionEvent) => {
      this.report(e.reason, 'promise');
    });
  }

  /** Report an error. Best-effort: never throws, never awaits by callers. */
  report(err: unknown, source: ErrorSource): void {
    try {
      if (!this.settings.getSettings().autoReportErrors) return;
      const { name, message, stack } = this.describe(err);
      if (!message || IGNORED.some(re => re.test(message))) return;
      const fingerprint = fingerprintOf(`${name}|${message}|${stack.split('\n')[1] ?? ''}`);
      if (this.alreadySent(fingerprint) || this.sent >= MAX_PER_SESSION) return;
      this.sent++;
      this.markSent(fingerprint);
      void this.send({
        name,
        message: message.slice(0, 300),
        stack: stack.slice(0, 2000),
        source,
        route: (location.hash || location.pathname).slice(0, 120),
        fingerprint,
      });
    } catch {
      /* reporting must never raise */
    }
  }

  private describe(err: unknown): { name: string; message: string; stack: string } {
    if (err instanceof Error) {
      return { name: err.name || 'Error', message: err.message || String(err), stack: err.stack || '' };
    }
    if (typeof err === 'string') return { name: 'Error', message: err, stack: '' };
    let text = '';
    try { text = JSON.stringify(err) ?? String(err); } catch { text = String(err); }
    return { name: 'NonError', message: text, stack: '' };
  }

  private async send(error: ErrorPayload['error']): Promise<void> {
    const url = environment.feedbackEndpoint?.trim();
    if (!url) return;
    try {
      const payload: ErrorPayload = {
        kind: 'error',
        error,
        testerName: this.settings.testerName()?.trim() || null,
        diagnostics: await this.feedback.collectDiagnostics(),
      };
      await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch {
      /* offline or Worker unavailable: drop silently */
    }
  }

  private readSeen(): Record<string, number> {
    try {
      const parsed = JSON.parse(localStorage.getItem(SEEN_KEY) ?? '{}');
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  private alreadySent(fingerprint: string): boolean {
    const at = this.readSeen()[fingerprint];
    return typeof at === 'number' && Date.now() - at < SEEN_WINDOW_MS;
  }

  private markSent(fingerprint: string): void {
    try {
      const now = Date.now();
      const entries = Object.entries({ ...this.readSeen(), [fingerprint]: now })
        .filter(([, at]) => now - at < SEEN_WINDOW_MS)
        .sort((a, b) => b[1] - a[1])
        .slice(0, MAX_SEEN_KEYS);
      localStorage.setItem(SEEN_KEY, JSON.stringify(Object.fromEntries(entries)));
    } catch {
      /* storage unavailable: duplicates are still limited by the Worker */
    }
  }
}

/** Angular error handler: logs as before and reports the error. */
@Injectable()
export class ReportingErrorHandler implements ErrorHandler {
  private reporter = inject(ErrorReporterService);

  handleError(error: unknown): void {
    console.error(error);
    this.reporter.report(error, 'angular');
  }
}
