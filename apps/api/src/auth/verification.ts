import { and, desc, eq, gt, isNull, schema, type Db } from '@liaison/db';
import { hashesEqual, sha256 } from './tokens';

const MAX_ATTEMPTS = 5;

type Purpose = (typeof schema.verificationPurposeEnum.enumValues)[number];

/** Check a submitted code against the latest live code for (purpose, email).
 *  Single-use (marks `consumedAt` on success) and brute-force-bounded
 *  (`MAX_ATTEMPTS` per code). Returns true only on an exact, timely match. */
export async function verifyAndConsumeCode(
  db: Db,
  purpose: Purpose,
  email: string,
  code: string,
): Promise<boolean> {
  const [row] = await db
    .select()
    .from(schema.verificationCodes)
    .where(
      and(
        eq(schema.verificationCodes.purpose, purpose),
        eq(schema.verificationCodes.email, email),
        isNull(schema.verificationCodes.consumedAt),
        gt(schema.verificationCodes.expiresAt, new Date()),
      ),
    )
    .orderBy(desc(schema.verificationCodes.createdAt))
    .limit(1);

  if (!row || row.attempts >= MAX_ATTEMPTS) return false;

  const match = hashesEqual(sha256(code), row.codeHash);
  await db
    .update(schema.verificationCodes)
    .set({ attempts: row.attempts + 1, consumedAt: match ? new Date() : null })
    .where(eq(schema.verificationCodes.id, row.id));
  return match;
}
