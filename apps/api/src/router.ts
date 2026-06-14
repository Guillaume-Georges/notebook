import { sql } from '@liaison/db';
import { adminRouter } from './routers/admin';
import { familiesRouter } from './routers/families';
import { invitationsRouter } from './routers/invitations';
import { onboardingRouter } from './routers/onboarding';
import { parentRouter } from './routers/parent';
import { publicProcedure, router } from './trpc';

export const appRouter = router({
  admin: adminRouter,
  invitations: invitationsRouter,
  families: familiesRouter,
  onboarding: onboardingRouter,
  parent: parentRouter,

  health: router({
    /** Liveness — no DB. Proves client → tRPC → API wiring. */
    ping: publicProcedure.query(() => ({
      ok: true as const,
      service: 'liaison-api',
      time: new Date().toISOString(),
    })),

    /** Readiness — round-trips to Neon. Fails until DATABASE_URL is set. */
    db: publicProcedure.query(async ({ ctx }) => {
      const result = await ctx.db.execute(sql`select now() as now`);
      return { ok: true as const, dbTime: String(result.rows[0]?.now ?? '') };
    }),
  }),
});

export type AppRouter = typeof appRouter;
