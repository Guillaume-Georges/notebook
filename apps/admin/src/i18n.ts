import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

// i18n is wired from Phase 0 (cross-cutting "i18n-ready"). Console copy is
// currently inline French — the APE Bureau's working language. The translation
// catalogs are populated in Phase 7 (full trilingual UI); keeping the provider
// mounted means switching strings to t() later needs no plumbing.
void i18n.use(initReactI18next).init({
  lng: 'fr',
  fallbackLng: 'fr',
  interpolation: { escapeValue: false },
  resources: { lo: { translation: {} }, fr: { translation: {} }, en: { translation: {} } },
});

export default i18n;
