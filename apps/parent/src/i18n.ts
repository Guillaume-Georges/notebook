import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

// i18n is wired from Phase 0 (cross-cutting "i18n-ready"). Onboarding copy is
// currently inline French; the locale switcher already sets the parent's
// preferredLocale (content language). Full trilingual UI catalogs — incl. Lao
// script — are populated in Phase 7; keeping the provider mounted means moving
// strings to t() later needs no plumbing.
void i18n.use(initReactI18next).init({
  lng: 'fr',
  fallbackLng: 'fr',
  interpolation: { escapeValue: false },
  resources: { lo: { translation: {} }, fr: { translation: {} }, en: { translation: {} } },
});

export default i18n;
