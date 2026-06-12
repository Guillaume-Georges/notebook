import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

// Phase 0 scaffold — real translation catalogs land in Phase 7.
void i18n.use(initReactI18next).init({
  lng: 'fr',
  fallbackLng: 'fr',
  interpolation: { escapeValue: false },
  resources: {
    fr: { translation: { surface: 'Console', skeleton: 'Squelette — client → tRPC → API → Neon.' } },
    en: { translation: { surface: 'Console', skeleton: 'Skeleton — client → tRPC → API → Neon.' } },
    lo: { translation: { surface: 'ຄອນໂຊນ', skeleton: 'client → tRPC → API → Neon.' } },
  },
});

export default i18n;
