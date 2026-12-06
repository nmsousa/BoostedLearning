/**
 * i18n (Internationalization) Module
 * 
 * Provides localization for explanations and UI text.
 * Supports Portuguese (default), French, English and Spanish with a
 * Portuguese fallback. Catalogs are split per language and loaded on demand.
 * 
 * @module services/i18n
 */

export {
  createI18nService,
  getMessageCatalog,
  getAllKeys,
  loadCatalog,
  loadCatalogs,
  isCatalogLoaded,
  onCatalogLoaded,
  SUPPORTED_LANGUAGES,
  DEFAULT_EXPLANATION_LANGUAGE,
  type I18nService,
  type ExplanationLanguage,
  type MessageCatalog,
} from './i18n-service';
