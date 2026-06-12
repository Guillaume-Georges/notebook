/** Supported content & UI locales. Lao first per the school context. */
export const LOCALES = ['lo', 'fr', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

/** Default locale for unauthenticated surfaces / fallback. */
export const DEFAULT_LOCALE: Locale = 'fr';

export const APP_NAME = 'Liaison';
