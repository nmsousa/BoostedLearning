/**
 * Settings Angular Service
 * 
 * Manages user preferences for the app.
 * 
 * Requirements: 21.3, 21.4, 21.5, 21.6, 21.7, 21.10
 * 
 * @module app/services
 */

import { Injectable, signal, computed, effect } from '@angular/core';
import { ExplanationLanguage } from '../../services/i18n';

export type Theme = 'light' | 'dark' | 'system';
/** Named colour palettes (applied via data-theme on <html>). */
export type ColorTheme = 'default' | 'ocean' | 'slate' | 'forest' | 'light';
export type TextSize = 'small' | 'medium' | 'large';
export type AudioSpeed = 0.75 | 1.0; // Slow | Normal

/**
 * Typing direction for vocabulary practice:
 * - 'target-only': always type in the language being learned (default)
 * - 'mixed': mix of target-language and English prompts
 */
export type FlashcardDirection = 'target-only' | 'mixed';

/** App UI language (distinct from the language being learned). */
export type AppLanguage = 'en' | 'pt' | 'es' | 'fr';

export interface AppSettings {
  theme: Theme;
  colorTheme: ColorTheme;
  appLanguage: AppLanguage;
  textSize: TextSize;
  audioSpeed: AudioSpeed;
  reducedMotion: boolean;
  explanationLanguage: ExplanationLanguage;
  sessionLength: number; // minutes
  dailyGoal: number; // items
  notificationsEnabled: boolean;
  reducedDistraction: boolean; // hides non-essential gamification
  flashcardDirection: FlashcardDirection; // typing direction in flashcard study
  learningLanguage: string; // code of the language being learned, e.g. 'fr'
  adminMode: boolean; // dev/test tools (hidden in production builds)
  autoPlayAudio: boolean; // auto-play the word's audio on a correct answer (Write/Quiz)
  testerName: string; // optional name/nick attached to feedback reports
  autoReportErrors: boolean; // send uncaught app errors to the developer's GitHub (on by default)
}

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  colorTheme: 'ocean',
  appLanguage: 'en',
  textSize: 'medium',
  audioSpeed: 1.0,
  reducedMotion: false,
  explanationLanguage: 'en',
  sessionLength: 15,
  dailyGoal: 20,
  notificationsEnabled: false,
  reducedDistraction: false,
  flashcardDirection: 'target-only',
  learningLanguage: 'fr',
  // ON by default during the testing phase so the admin shortcuts are always
  // available on a fresh install without having to re-enable them. This is a
  // TEMPORARY testing convenience — see docs/TODO.md ("remove Admin mode"):
  // before a public release this must go back to false (or be removed).
  adminMode: true,
  autoPlayAudio: true,
  testerName: '',
  autoReportErrors: true,
};

const STORAGE_KEY = 'boosted-learning-settings';

@Injectable({
  providedIn: 'root',
})
export class SettingsService {
  // Use signals for reactive state
  private settingsSignal = signal<AppSettings>(this.loadSettings());

  // Computed values for individual settings
  readonly theme = computed(() => this.settingsSignal().theme);
  readonly colorTheme = computed(() => this.settingsSignal().colorTheme);
  readonly appLanguage = computed(() => this.settingsSignal().appLanguage);
  /**
   * The learner's BASE / origin language — the language they already know and
   * translate FROM. It doubles as the app UI language (the i18n service reads
   * `appLanguage`, which this is stored in). Chosen when adding a study
   * language; English for most users today, but pt/es/fr are also supported.
   */
  readonly baseLanguage = computed(() => this.settingsSignal().appLanguage);
  readonly textSize = computed(() => this.settingsSignal().textSize);
  readonly audioSpeed = computed(() => this.settingsSignal().audioSpeed);
  readonly reducedMotion = computed(() => this.settingsSignal().reducedMotion);
  readonly explanationLanguage = computed(() => this.settingsSignal().explanationLanguage);
  readonly sessionLength = computed(() => this.settingsSignal().sessionLength);
  readonly dailyGoal = computed(() => this.settingsSignal().dailyGoal);
  readonly notificationsEnabled = computed(() => this.settingsSignal().notificationsEnabled);
  readonly reducedDistraction = computed(() => this.settingsSignal().reducedDistraction);
  readonly flashcardDirection = computed(() => this.settingsSignal().flashcardDirection);
  readonly learningLanguage = computed(() => this.settingsSignal().learningLanguage);
  /** Dev/test tools enabled. The Settings toggle is hidden in production. */
  readonly adminMode = computed(() => this.settingsSignal().adminMode);
  /** Auto-play the word audio on a correct answer (Write/Quiz). */
  readonly autoPlayAudio = computed(() => this.settingsSignal().autoPlayAudio);
  /** Optional tester name/nick attached to feedback reports. */
  readonly testerName = computed(() => this.settingsSignal().testerName);

  // Computed effective theme (resolves 'system')
  readonly effectiveTheme = computed<'light' | 'dark'>(() => {
    // The Settings page only exposes the colour palette, so every named dark
    // palette must force dark mode (the OS setting must not turn it light).
    // Only the 'light' palette shows a light UI.
    if (this.settingsSignal().colorTheme !== 'light') return 'dark';
    return 'light';
  });

  constructor() {
    // Apply the dark/light palette to the DOM whenever the effective theme
    // changes (covers initial load, user changes, and system changes while
    // on 'system'). Keeps theming logic in one place.
    effect(() => {
      this.applyThemeToDom(this.effectiveTheme());
    });

    // Apply the named colour palette via a data-theme attribute on <html>.
    effect(() => {
      if (typeof document !== 'undefined') {
        document.documentElement.setAttribute('data-theme', this.settingsSignal().colorTheme);
      }
    });

    // Apply text size, reduced-motion, and reduced-distraction to the DOM root
    // so they take effect app-wide and persist across reloads.
    effect(() => {
      this.applyAccessibilityToDom(
        this.settingsSignal().textSize,
        this.settingsSignal().reducedMotion,
        this.settingsSignal().reducedDistraction
      );
    });

    // Listen for system theme changes
    if (typeof window !== 'undefined' && window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
        // Trigger recompute if using system theme
        if (this.settingsSignal().theme === 'system') {
          this.settingsSignal.update(s => ({ ...s }));
        }
      });

      // Listen for reduced motion preference
      window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => {
        if (e.matches && !this.settingsSignal().reducedMotion) {
          this.updateSetting('reducedMotion', true);
        }
      });
    }
  }

  /**
   * Toggle the Ionic dark palette class on the document root.
   * `dark.class.css` activates dark mode when `.ion-palette-dark` is present.
   */
  private applyThemeToDom(effectiveTheme: 'light' | 'dark'): void {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('ion-palette-dark', effectiveTheme === 'dark');
  }

  /**
   * Apply accessibility/comfort settings to the document root:
   * - `--text-scale` CSS variable scales the app's base font size.
   * - `.reduced-motion` gates animations/transitions (see global.scss).
   * - `.reduced-distraction` hides non-essential gamification (see global.scss
   *   and per-component checks).
   */
  private applyAccessibilityToDom(
    textSize: TextSize,
    reducedMotion: boolean,
    reducedDistraction: boolean
  ): void {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;

    const scales: Record<TextSize, number> = { small: 0.9, medium: 1, large: 1.15 };
    root.style.setProperty('--text-scale', scales[textSize].toString());

    root.classList.toggle('reduced-motion', reducedMotion);
    root.classList.toggle('reduced-distraction', reducedDistraction);
  }

  /**
   * Get all current settings
   */
  getSettings(): AppSettings {
    return this.settingsSignal();
  }

  /**
   * Update a single setting
   */
  updateSetting<K extends keyof AppSettings>(key: K, value: AppSettings[K]): void {
    this.settingsSignal.update(current => {
      const updated = { ...current, [key]: value };
      this.saveSettings(updated);
      return updated;
    });
  }

  /**
   * Set the learner's base/origin language.
   *
   * NOTE: for now the app UI language (`appLanguage`) is PINNED to English, so
   * this intentionally does NOT change it — it only records the base language
   * used for course imports. Once a real base-language picker exists, restore
   * updating `appLanguage`/`explanationLanguage` here so the UI follows it.
   */
  setBaseLanguage(_code: AppLanguage): void {
    this.updateSettings({ appLanguage: 'en', explanationLanguage: 'en' });
  }

  /**
   * Update multiple settings at once
   */
  updateSettings(partial: Partial<AppSettings>): void {
    this.settingsSignal.update(current => {
      const updated = { ...current, ...partial };
      this.saveSettings(updated);
      return updated;
    });
  }

  /**
   * Reset all settings to defaults
   */
  resetSettings(): void {
    this.settingsSignal.set({ ...DEFAULT_SETTINGS });
    this.saveSettings(DEFAULT_SETTINGS);
  }

  /**
   * Get CSS class for current text size
   */
  getTextSizeClass(): string {
    const size = this.settingsSignal().textSize;
    return `text-size-${size}`;
  }

  /**
   * Get CSS custom properties for text size
   */
  getTextSizeStyles(): { [key: string]: string } {
    const size = this.settingsSignal().textSize;
    const scales: Record<TextSize, number> = {
      small: 0.875,
      medium: 1,
      large: 1.25,
    };
    return {
      '--text-scale': scales[size].toString(),
    };
  }

  private loadSettings(): AppSettings {
    if (typeof localStorage === 'undefined') {
      return { ...DEFAULT_SETTINGS };
    }
    
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        // Base/UI language is pinned to English for now. Coerce any previously
        // persisted non-English value (e.g. an old system-detected 'pt') so the
        // UI is consistently English until the user can choose a base language.
        return {
          ...DEFAULT_SETTINGS,
          ...parsed,
          appLanguage: 'en' as AppLanguage,
          explanationLanguage: 'en' as ExplanationLanguage,
          // Only Slow (0.75) and Normal (1.0) exist now; map older saved values.
          audioSpeed: (parsed.audioSpeed === 0.5 || parsed.audioSpeed === 0.75 ? 0.75 : 1.0) as AudioSpeed,
        };
      }
    } catch {
      // Ignore parse errors
    }

    // No saved settings yet: the base/UI language is pinned to English for now
    // (the user will later pick it alongside the language they want to learn).
    // We intentionally do NOT auto-detect the device language — that made the
    // UI show e.g. Portuguese on a PT device instead of the intended English.
    return { ...DEFAULT_SETTINGS };
  }

  private saveSettings(settings: AppSettings): void {
    if (typeof localStorage === 'undefined') return;
    
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage errors
    }
  }

  private getSystemTheme(): 'light' | 'dark' {
    if (typeof window === 'undefined' || !window.matchMedia) {
      return 'light';
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
}
