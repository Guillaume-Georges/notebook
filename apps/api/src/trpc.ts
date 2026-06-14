import { initTRPC, TRPCError } from '@trpc/server';
import type { Context } from './context';

const t = initTRPC.context<Context>().create();

export const router = t.router;
export const publicProcedure = t.procedure;

/** Requires a valid admin session. Narrows `ctx.admin` to non-null. */
export const adminProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.admin) {
    throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Admin authentication required' });
  }
  return next({ ctx: { admin: ctx.admin } });
});

/** Requires a valid parent JWT. Narrows `ctx.parent` to non-null. */
export const parentProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.parent) {
    throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Parent authentication required' });
  }
  return next({ ctx: { parent: ctx.parent } });
});
