/** Supported content & UI locales. Lao first per the school context. */
export const LOCALES = ['lo', 'fr', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

/** Default locale for unauthenticated surfaces / fallback. */
export const DEFAULT_LOCALE: Locale = 'fr';

export const APP_NAME = 'Liaison';

// --- Auth & onboarding ---

/** Cookie that carries the admin console session token. */
export const ADMIN_SESSION_COOKIE = 'liaison_admin_session';

/** Number of digits in the email OTP shown during parent onboarding. */
export const OTP_LENGTH = 6;

/** Version string of the consent/transparency text the parent accepts. Bump when
 *  the wording materially changes so we can tell who agreed to which version. */
export const CONSENT_VERSION = '2026-06-v1';
