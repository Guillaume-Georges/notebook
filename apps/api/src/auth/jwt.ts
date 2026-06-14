import { createHmac, timingSafeEqual } from 'node:crypto';
import { getJwtSecret } from './secrets';

// Minimal HS256 JWT — zero-dependency, single fixed algorithm (no `alg`
// negotiation, so no alg-confusion class of bug). Parents are a mobile/web
// client that holds a bearer token; admins use server-side sessions instead.

const TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
const TICKET_TTL_SECONDS = 60 * 15; // 15 minutes

interface ParentClaims {
  sub: string; // parent id
  role: 'parent';
  iat: number;
  exp: number;
}

/** Short-lived proof that an email passed OTP for a given invitation. Carried
 *  from `verifyOtp` to `complete` so account creation is stateless and the email
 *  can't be tampered with between steps. */
interface OnboardingClaims {
  role: 'onboarding';
  invitationId: string;
  email: string;
  iat: number;
  exp: number;
}

const b64url = (input: string | Buffer): string => Buffer.from(input).toString('base64url');

function sign(payload: object): string {
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify(payload));
  const data = `${header}.${body}`;
  const sig = createHmac('sha256', getJwtSecret()).update(data).digest('base64url');
  return `${data}.${sig}`;
}

/** Verify signature + expiry; returns the decoded claims or null. */
function verify<T extends { exp: number }>(token: string): T | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, payload, sig] = parts;
  const expected = createHmac('sha256', getJwtSecret()).update(`${header}.${payload}`).digest();
  const got = Buffer.from(sig!, 'base64url');
  if (expected.length !== got.length || !timingSafeEqual(expected, got)) return null;
  try {
    const claims = JSON.parse(Buffer.from(payload!, 'base64url').toString('utf8')) as T;
    if (claims.exp < Math.floor(Date.now() / 1000)) return null;
    return claims;
  } catch {
    return null;
  }
}

export function signParentJwt(parentId: string): string {
  const now = Math.floor(Date.now() / 1000);
  return sign({ sub: parentId, role: 'parent', iat: now, exp: now + TTL_SECONDS });
}

/** Returns the parent id if the token is valid and unexpired, else null. */
export function verifyParentJwt(token: string): string | null {
  const claims = verify<ParentClaims>(token);
  if (!claims || claims.role !== 'parent') return null;
  return claims.sub;
}

export function signOnboardingTicket(invitationId: string, email: string): string {
  const now = Math.floor(Date.now() / 1000);
  return sign({ role: 'onboarding', invitationId, email, iat: now, exp: now + TICKET_TTL_SECONDS });
}

/** Returns the invitation id + verified email if the ticket is valid, else null. */
export function verifyOnboardingTicket(
  token: string,
): { invitationId: string; email: string } | null {
  const claims = verify<OnboardingClaims>(token);
  if (!claims || claims.role !== 'onboarding') return null;
  return { invitationId: claims.invitationId, email: claims.email };
}
