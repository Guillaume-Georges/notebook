import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { OTP_LENGTH } from '@liaison/shared';

/** A URL-safe random secret (session tokens, etc.). 32 bytes ≈ 256 bits. */
export const generateToken = (): string => randomBytes(32).toString('base64url');

/** sha256 hex — used to store session tokens and OTP codes as digests, never raw. */
export const sha256 = (input: string): string =>
  createHash('sha256').update(input).digest('hex');

/** Constant-time compare of two hex digests of equal length. */
export function hashesEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a, 'hex');
  const bb = Buffer.from(b, 'hex');
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

/** A zero-padded numeric OTP, e.g. '048192'. Uses a CSPRNG. */
export function generateOtp(): string {
  const max = 10 ** OTP_LENGTH;
  return String(randomInt(0, max)).padStart(OTP_LENGTH, '0');
}

// Invitation code alphabet — no ambiguous glyphs (I/O/0/1), so codes read over
// the phone or off paper without confusion. Format: XXX-YYYY (e.g. LAO-7K2P).
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateInviteCode(): string {
  const pick = (n: number): string =>
    Array.from({ length: n }, () => CODE_ALPHABET[randomInt(0, CODE_ALPHABET.length)]).join('');
  return `${pick(3)}-${pick(4)}`;
}
