import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { and, eq, gt, isNull, or, schema, type Db, type DbOrTx } from '@liaison/db';
import { CONSENT_VERSION, DEFAULT_LOCALE, LOCALES, OTP_LENGTH } from '@liaison/shared';
import { signOnboardingTicket, signParentJwt, verifyOnboardingTicket } from '../auth/jwt';
import { generateOtp, sha256 } from '../auth/tokens';
import { verifyAndConsumeCode } from '../auth/verification';
import { getMailer } from '../mailer';
import { publicProcedure, router } from '../trpc';

const OTP_TTL_MS = 1000 * 60 * 10; // 10 minutes

/** Load a redeemable invitation by code, or throw a 404. */
async function loadOpenInvitation(db: Db, code: string) {
  const [inv] = await db
    .select()
    .from(schema.invitations)
    .where(
      and(
        eq(schema.invitations.code, code.trim().toUpperCase()),
        eq(schema.invitations.status, 'pending'),
        or(isNull(schema.invitations.expiresAt), gt(schema.invitations.expiresAt, new Date())),
      ),
    )
    .limit(1);
  if (!inv) {
    throw new TRPCError({ code: 'NOT_FOUND', message: "Code d'invitation invalide ou expiré" });
  }
  return inv;
}

/** The family + pre-attached children shown on the welcome and confirm screens. */
async function familyPreview(db: DbOrTx, inv: typeof schema.invitations.$inferSelect) {
  const [family] = await db
    .select({ name: schema.families.name })
    .from(schema.families)
    .where(eq(schema.families.id, inv.familyId))
    .limit(1);
  const children = await db
    .select({
      firstName: schema.children.firstName,
      lastName: schema.children.lastName,
      classLabel: schema.classes.label,
    })
    .from(schema.children)
    .leftJoin(schema.classes, eq(schema.children.classId, schema.classes.id))
    .where(eq(schema.children.familyId, inv.familyId));
  return { familyName: family?.name ?? '', parentFullName: inv.parentFullName, children };
}

/** Reject a typed email that contradicts the one the APE put on the invitation.
 *  Deliberate policy: an invitation with no email on file is an OPEN invite —
 *  any typed email is accepted (the APE didn't pin one). When the APE did pin an
 *  email, the parent must use it. */
function emailMatchesInvitation(inv: typeof schema.invitations.$inferSelect, email: string): boolean {
  return !inv.email || inv.email.toLowerCase() === email;
}

export const onboardingRouter = router({
  /** Validate an invitation code and preview the pre-attached family. */
  checkCode: publicProcedure
    .input(z.object({ code: z.string().min(1) }))
    .query(async ({ ctx, input }) => {
      const inv = await loadOpenInvitation(ctx.db, input.code);
      return familyPreview(ctx.db, inv);
    }),

  /** Email the parent a one-time code.
   *  NOTE — design divergence: the mockup (homescreen_sign_up_page_confirm.png)
   *  shows a phone OTP (+856); v1 is email-only per architecture §2, so this is
   *  an EMAIL OTP. The mockup PNG will be updated to match. */
  requestOtp: publicProcedure
    .input(z.object({ code: z.string().min(1), email: z.string().email() }))
    .mutation(async ({ ctx, input }) => {
      const inv = await loadOpenInvitation(ctx.db, input.code);
      const email = input.email.toLowerCase();
      if (!emailMatchesInvitation(inv, email)) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: "Cet email ne correspond pas à l'invitation",
        });
      }
      const otp = generateOtp();
      await ctx.db.insert(schema.verificationCodes).values({
        purpose: 'parent_otp',
        email,
        codeHash: sha256(otp),
        expiresAt: new Date(Date.now() + OTP_TTL_MS),
      });
      await getMailer().sendOtp(email, otp);
      return { sent: true as const };
    }),

  /** Verify the code; returns a short-lived ticket + the confirm-screen preview. */
  verifyOtp: publicProcedure
    .input(
      z.object({
        code: z.string().min(1),
        email: z.string().email(),
        otp: z.string().length(OTP_LENGTH),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const inv = await loadOpenInvitation(ctx.db, input.code);
      const email = input.email.toLowerCase();
      const ok = await verifyAndConsumeCode(ctx.db, 'parent_otp', email, input.otp);
      if (!ok) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Code incorrect ou expiré' });
      }
      const preview = await familyPreview(ctx.db, inv);
      return { ticket: signOnboardingTicket(inv.id, email), ...preview };
    }),

  /** Record consent and create the account; returns a parent JWT. */
  complete: publicProcedure
    .input(z.object({ ticket: z.string().min(1), locale: z.enum(LOCALES).optional() }))
    .mutation(async ({ ctx, input }) => {
      const claims = verifyOnboardingTicket(input.ticket);
      if (!claims) {
        throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Session expirée, recommencez' });
      }

      return ctx.db.transaction(async (tx) => {
        const [inv] = await tx
          .select()
          .from(schema.invitations)
          .where(
            and(eq(schema.invitations.id, claims.invitationId), eq(schema.invitations.status, 'pending')),
          )
          .limit(1);
        if (!inv) {
          throw new TRPCError({ code: 'CONFLICT', message: 'Invitation déjà utilisée' });
        }

        const existing = await tx
          .select({ id: schema.parents.id })
          .from(schema.parents)
          .where(eq(schema.parents.email, claims.email))
          .limit(1);
        if (existing.length > 0) {
          throw new TRPCError({ code: 'CONFLICT', message: 'Un compte existe déjà pour cet email' });
        }

        const [parent] = await tx
          .insert(schema.parents)
          .values({
            familyId: inv.familyId,
            fullName: inv.parentFullName, // NOT NULL on invitations — set by the APE
            email: claims.email,
            phone: inv.phone,
            preferredLocale: input.locale ?? DEFAULT_LOCALE,
            consentAcceptedAt: new Date(),
            consentVersion: CONSENT_VERSION,
          })
          .returning();

        // Pre-attached children → guardianships for this parent.
        const kids = await tx
          .select({ id: schema.children.id })
          .from(schema.children)
          .where(eq(schema.children.familyId, inv.familyId));
        if (kids.length > 0) {
          await tx
            .insert(schema.guardianships)
            .values(kids.map((k) => ({ parentId: parent!.id, childId: k.id })));
        }

        await tx
          .update(schema.invitations)
          .set({ status: 'accepted', acceptedByParentId: parent!.id, acceptedAt: new Date() })
          .where(eq(schema.invitations.id, inv.id));

        return {
          token: signParentJwt(parent!.id),
          parent: { id: parent!.id, fullName: parent!.fullName, email: parent!.email },
        };
      });
    }),
});
