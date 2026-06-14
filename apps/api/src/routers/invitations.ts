import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { desc, eq, schema, type DbOrTx } from '@liaison/db';
import { generateInviteCode } from '../auth/tokens';
import { adminProcedure, router } from '../trpc';

/** Allocate an invite code not already in use. The unique constraint on
 *  invitations.code is the backstop; this avoids the round-trip of a failed insert. */
export async function allocateInviteCode(db: DbOrTx): Promise<string> {
  for (let i = 0; i < 7; i++) {
    const code = generateInviteCode();
    const [hit] = await db
      .select({ id: schema.invitations.id })
      .from(schema.invitations)
      .where(eq(schema.invitations.code, code))
      .limit(1);
    if (!hit) return code;
  }
  throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: "Impossible d'allouer un code" });
}

export const invitationsRouter = router({
  /** Issue an invitation for an existing (pre-attached) family. */
  issue: adminProcedure
    .input(
      z.object({
        familyId: z.string().uuid(),
        parentFullName: z.string().min(1),
        email: z.string().email().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const [family] = await ctx.db
        .select({ id: schema.families.id })
        .from(schema.families)
        .where(eq(schema.families.id, input.familyId))
        .limit(1);
      if (!family) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Famille introuvable' });
      }
      const code = await allocateInviteCode(ctx.db);
      const [inv] = await ctx.db
        .insert(schema.invitations)
        .values({
          familyId: input.familyId,
          parentFullName: input.parentFullName,
          email: input.email,
          code,
          status: 'pending',
          sentAt: new Date(),
        })
        .returning({ id: schema.invitations.id, code: schema.invitations.code });
      return inv!;
    }),

  /** All invitations with their family, newest first. */
  list: adminProcedure.query(({ ctx }) =>
    ctx.db
      .select({
        id: schema.invitations.id,
        code: schema.invitations.code,
        parentFullName: schema.invitations.parentFullName,
        email: schema.invitations.email,
        status: schema.invitations.status,
        familyName: schema.families.name,
        createdAt: schema.invitations.createdAt,
      })
      .from(schema.invitations)
      .innerJoin(schema.families, eq(schema.invitations.familyId, schema.families.id))
      .orderBy(desc(schema.invitations.createdAt)),
  ),
});
