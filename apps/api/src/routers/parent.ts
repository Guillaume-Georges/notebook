import { TRPCError } from '@trpc/server';
import { eq, schema } from '@liaison/db';
import { parentProcedure, router } from '../trpc';

export const parentRouter = router({
  /** The signed-in parent's profile + guarded children (Profil screen). */
  me: parentProcedure.query(async ({ ctx }) => {
    const [parent] = await ctx.db
      .select({
        id: schema.parents.id,
        fullName: schema.parents.fullName,
        email: schema.parents.email,
        phone: schema.parents.phone,
        preferredLocale: schema.parents.preferredLocale,
      })
      .from(schema.parents)
      .where(eq(schema.parents.id, ctx.parent.id))
      .limit(1);
    if (!parent) {
      // Token referenced a parent that no longer exists (e.g. account deleted).
      throw new TRPCError({ code: 'NOT_FOUND', message: 'Compte introuvable' });
    }

    const children = await ctx.db
      .select({
        id: schema.children.id,
        firstName: schema.children.firstName,
        lastName: schema.children.lastName,
        classLabel: schema.classes.label,
      })
      .from(schema.guardianships)
      .innerJoin(schema.children, eq(schema.guardianships.childId, schema.children.id))
      .leftJoin(schema.classes, eq(schema.children.classId, schema.classes.id))
      .where(eq(schema.guardianships.parentId, ctx.parent.id));

    return { ...parent, children };
  }),
});
