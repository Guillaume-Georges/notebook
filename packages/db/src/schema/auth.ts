import { integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { primaryId, timestamps } from './columns';
import { verificationPurposeEnum } from './enums';
import { admins } from './people';

/** Short-lived verification codes, hashed. Two purposes:
 *  - `parent_otp` — email OTP during parent onboarding (keyed by email).
 *  - `admin_password_reset` — reset code emailed to an admin.
 *  The raw code is never stored; only `codeHash` (sha256). Single-use via
 *  `consumedAt`; brute-force-bounded via `attempts`. */
export const verificationCodes = pgTable('verification_codes', {
  id: primaryId(),
  purpose: verificationPurposeEnum('purpose').notNull(),
  email: text('email').notNull(),
  codeHash: text('code_hash').notNull(),
  attempts: integer('attempts').notNull().default(0),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  consumedAt: timestamp('consumed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

/** Admin console sessions (cookie-based). The cookie carries a random token;
 *  only its sha256 hash is stored, so a DB leak can't mint sessions. Parents
 *  use stateless JWTs instead (mobile app, bearer token) — see auth/jwt. */
export const adminSessions = pgTable('admin_sessions', {
  id: primaryId(),
  adminId: uuid('admin_id')
    .notNull()
    .references(() => admins.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull().unique(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull().defaultNow(),
  ...timestamps(),
});
