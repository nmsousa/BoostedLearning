/**
 * i18n (Internationalization) Service
 *
 * Provides localized strings for explanations and UI text.
 * Supports Portuguese (default), French, English and Spanish.
 * Missing keys fall back to Portuguese.
 *
 * The catalogs live in `./catalogs/<lang>.ts`, one module per language, and are
 * loaded on demand: only the language actually in use is downloaded, so the
 * translations no longer sit in the initial bundle.
 *
 * Requirements: 16.1, 16.2, 16.3
 * Design: Presentation & i18n
 *
 * @module services/i18n
 */

/**
 * Supported explanation languages
 */
export type ExplanationLanguage = 'pt' | 'fr' | 'en' | 'es';

/**
 * Every supported language, in display order.
 */
export const SUPPORTED_LANGUAGES: readonly ExplanationLanguage[] = ['pt', 'fr', 'en', 'es'];

/**
 * Default explanation language (Portuguese as per requirements)
 */
export const DEFAULT_EXPLANATION_LANGUAGE: ExplanationLanguage = 'pt';

/**
 * i18n message catalog type
 */
export interface MessageCatalog {
  [key: string]: string;
}

/**
 * i18n Service interface
 */
export interface I18nService {
  /**
   * Get the current explanation language
   */
  getLanguage(): ExplanationLanguage;
  
  /**
   * Set the explanation language (runtime switch)
   */
  setLanguage(lang: ExplanationLanguage): void;
  
  /**
   * Get a localized string by key.
   * Falls back to Portuguese if key is missing in current language.
   */
  t(key: string, params?: Record<string, string | number>): string;
  
  /**
   * Check if a key exists in the current language
   */
  hasKey(key: string): boolean;
  
  /**
   * Check if a key exists in a specific language
   */
  hasKeyIn(key: string, lang: ExplanationLanguage): boolean;
  
  /**
   * Get all available languages
   */
  getAvailableLanguages(): ExplanationLanguage[];
}

/**
 * Per-language catalog loaders. Each one is a dynamic import so the bundler
 * emits a separate chunk per language instead of inlining every translation.
 */
const CATALOG_LOADERS: Record<ExplanationLanguage, () => Promise<MessageCatalog>> = {
  pt: () => import('./catalogs/pt').then(m => m.PT_MESSAGES),
  fr: () => import('./catalogs/fr').then(m => m.FR_MESSAGES),
  en: () => import('./catalogs/en').then(m => m.EN_MESSAGES),
  es: () => import('./catalogs/es').then(m => m.ES_MESSAGES),
};

/** Catalogs already in memory, keyed by language. */
const catalogs = new Map<ExplanationLanguage, MessageCatalog>();

/** In-flight catalog loads, so concurrent callers share one download. */
const pendingLoads = new Map<ExplanationLanguage, Promise<void>>();

/** Listeners notified whenever a catalog finishes loading. */
const loadedListeners = new Set<(lang: ExplanationLanguage) => void>();

/**
 * Whether a language catalog is already in memory.
 */
export function isCatalogLoaded(lang: ExplanationLanguage): boolean {
  return catalogs.has(lang);
}

/**
 * Load and register a message catalog.
 *
 * Safe to call repeatedly: the first call downloads the language chunk, later
 * calls reuse the same promise. Rejects when the chunk cannot be fetched.
 */
export function loadCatalog(lang: ExplanationLanguage): Promise<void> {
  if (catalogs.has(lang)) return Promise.resolve();

  const pending = pendingLoads.get(lang);
  if (pending) return pending;

  const load = CATALOG_LOADERS[lang]()
    .then(catalog => {
      catalogs.set(lang, catalog);
      pendingLoads.delete(lang);
      for (const listener of loadedListeners) listener(lang);
    })
    .catch(error => {
      pendingLoads.delete(lang);
      throw error;
    });

  pendingLoads.set(lang, load);
  return load;
}

/**
 * Load several catalogs in parallel.
 */
export function loadCatalogs(langs: readonly ExplanationLanguage[]): Promise<void> {
  return Promise.all(langs.map(loadCatalog)).then(() => undefined);
}

/**
 * Subscribe to catalog loads. Returns an unsubscribe function.
 * Used by the Angular wrapper to re-render once a language is in memory.
 */
export function onCatalogLoaded(
  listener: (lang: ExplanationLanguage) => void
): () => void {
  loadedListeners.add(listener);
  return () => { loadedListeners.delete(listener); };
}

/**
 * Interpolate parameters into a message string.
 * Parameters are specified as {paramName} in the string.
 */
function interpolate(message: string, params?: Record<string, string | number>): string {
  if (!params) return message;
  
  return message.replace(/\{(\w+)\}/g, (match, key) => {
    const value = params[key];
    return value !== undefined ? String(value) : match;
  });
}

/**
 * Create an i18n service instance.
 * 
 * The returned service reads whatever catalogs are in memory, so callers
 * should `loadCatalog(lang)` first (the Angular layer does it at bootstrap).
 * 
 * @param initialLanguage - Initial language (defaults to Portuguese)
 * @returns I18nService implementation
 */
export function createI18nService(initialLanguage: ExplanationLanguage = DEFAULT_EXPLANATION_LANGUAGE): I18nService {
  let currentLanguage = initialLanguage;
  
  return {
    getLanguage(): ExplanationLanguage {
      return currentLanguage;
    },
    
    setLanguage(lang: ExplanationLanguage): void {
      if (lang in CATALOG_LOADERS) {
        currentLanguage = lang;
      }
    },
    
    t(key: string, params?: Record<string, string | number>): string {
      // Try current language first
      const currentCatalog = catalogs.get(currentLanguage);
      if (currentCatalog && key in currentCatalog) {
        return interpolate(currentCatalog[key], params);
      }
      
      // Fall back to Portuguese (R16.3). If that catalog is not in memory yet,
      // fetch it so the next render can use it.
      if (!catalogs.has('pt')) {
        void loadCatalog('pt').catch(() => undefined);
      }
      const fallbackCatalog = catalogs.get('pt');
      if (fallbackCatalog && key in fallbackCatalog) {
        return interpolate(fallbackCatalog[key], params);
      }
      
      // If not found even in Portuguese, return the key
      return key;
    },
    
    hasKey(key: string): boolean {
      const catalog = catalogs.get(currentLanguage);
      return !!catalog && key in catalog;
    },
    
    hasKeyIn(key: string, lang: ExplanationLanguage): boolean {
      const catalog = catalogs.get(lang);
      return !!catalog && key in catalog;
    },
    
    getAvailableLanguages(): ExplanationLanguage[] {
      return [...SUPPORTED_LANGUAGES];
    },
  };
}

/**
 * Get the message catalog for a specific language.
 * Returns an empty catalog when the language has not been loaded yet.
 * Useful for testing or direct access.
 */
export function getMessageCatalog(lang: ExplanationLanguage): MessageCatalog {
  return { ...(catalogs.get(lang) ?? {}) };
}

/**
 * Get all keys defined in the Portuguese catalog.
 * Useful for testing completeness of other catalogs.
 */
export function getAllKeys(): string[] {
  return Object.keys(catalogs.get('pt') ?? {});
}