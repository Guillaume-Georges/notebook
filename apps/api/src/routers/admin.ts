import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { eq, schema } from '@liaison/db';
import { ADMIN_SESSION_COOKIE } from '@liaison/shared';
import { serializeSessionCookie } from '../auth/cookie';
import { hashPassword, verifyPassword } from '../auth/password';
import { generateOtp, generateToken, sha256 } from '../auth/tokens';
import { verifyAndConsumeCode } from '../auth/verification';
import { getMailer } from '../mailer';
import { adminProcedure, publicProcedure, router } from '../trpc';

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
const RESET_TTL_MS = 1000 * 60 * 30; // 30 minutes

export const adminRouter = router({
  /** Email + password → sets an HttpOnly session cookie. */
  login: publicProcedure
    .input(z.object({ email: z.string().email(), password: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      const email = input.email.toLowerCase();
      const [admin] = await ctx.db
        .select()
        .from(schema.admins)
        .where(eq(schema.admins.email, email))
        .limit(1);
      // Verify even when the admin is missing would skip hashing; we accept the
      // tiny timing signal here (small fixed admin set) for simpler code.
      if (!admin || !verifyPassword(input.password, admin.passwordHash)) {
        throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Identifiants invalides' });
      }
      const token = generateToken();
      await ctx.db.insert(schema.adminSessions).values({
        adminId: admin.id,
        tokenHash: sha256(token),
        expiresAt: new Date(Date.now() + SESSION_TTL_SECONDS * 1000),
      });
      ctx.res.header(
        'set-cookie',
        serializeSessionCookie(ADMIN_SESSION_COOKIE, token, SESSION_TTL_SECONDS),
      );
      return { id: admin.id, fullName: admin.fullName, email: admin.email, role: admin.role };
    }),

  /** The signed-in admin, or 401. */
  me: adminProcedure.query(({ ctx }) => ctx.admin),

  logout: adminProcedure.mutation(async ({ ctx }) => {
    if (ctx.adminSessionId) {
      await ctx.db
        .delete(schema.adminSessions)
        .where(eq(schema.adminSessions.id, ctx.adminSessionId));
    }
    ctx.res.header('set-cookie', serializeSessionCookie(ADMIN_SESSION_COOKIE, '', 0));
    return { ok: true as const };
  }),

  /** Always returns ok (no account enumeration); emails a code if the admin exists. */
  requestPasswordReset: publicProcedure
    .input(z.object({ email: z.string().email() }))
    .mutation(async ({ ctx, input }) => {
      const email = input.email.toLowerCase();
      const [admin] = await ctx.db
        .select({ id: schema.admins.id })
        .from(schema.admins)
        .where(eq(schema.admins.email, email))
        .limit(1);
      if (admin) {
        const code = generateOtp();
        await ctx.db.insert(schema.verificationCodes).values({
          purpose: 'admin_password_reset',
          email,
          codeHash: sha256(code),
          expiresAt: new Date(Date.now() + RESET_TTL_MS),
        });
        await getMailer().sendPasswordReset(email, code);
      }
      return { ok: true as const };
    }),

  resetPassword: publicProcedure
    .input(
      z.object({
        email: z.string().email(),
        code: z.string().min(1),
        newPassword: z.string().min(8),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const email = input.email.toLowerCase();
      const ok = await verifyAndConsumeCode(ctx.db, 'admin_password_reset', email, input.code);
      if (!ok) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Code invalide ou expiré' });
      }
      const [admin] = await ctx.db
        .update(schema.admins)
        .set({ passwordHash: hashPassword(input.newPassword), updatedAt: new Date() })
        .where(eq(schema.admins.email, email))
        .returning({ id: schema.admins.id });
      // Invalidate all existing sessions for safety.
      if (admin) {
        await ctx.db
          .delete(schema.adminSessions)
          .where(eq(schema.adminSessions.adminId, admin.id));
      }
      return { ok: true as const };
    }),
});
