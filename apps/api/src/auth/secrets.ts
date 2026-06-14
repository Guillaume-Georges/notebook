// Server secrets. In prod these come from Doppler; in dev we fall back to a
// fixed development value and warn loudly so it's never mistaken for secure.

function fromEnv(name: string, devFallback: string): string {
  const value = process.env[name];
  if (value && value.length > 0) return value;
  if (process.env.NODE_ENV === 'production') {
    throw new Error(`${name} must be set in production`);
  }
  console.warn(`[auth] ${name} not set — using insecure dev fallback`);
  return devFallback;
}

/** HMAC secret for parent JWTs. */
export const getJwtSecret = (): string => fromEnv('JWT_SECRET', 'dev-insecure-jwt-secret');

/** True when cookies should carry the Secure flag (HTTPS only). */
export const isProd = (): boolean => process.env.NODE_ENV === 'production';
