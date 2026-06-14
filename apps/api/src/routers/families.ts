import { z } from 'zod';
import { schema } from '@liaison/db';
import { adminProcedure, router } from '../trpc';
import { allocateInviteCode } from './invitations';

const REQUIRED_COLUMNS = [
  'family_name',
  'parent_full_name',
  'parent_email',
  'child_first_name',
  'child_last_name',
  'class_label',
] as const;

interface CsvRow {
  family_name: string;
  parent_full_name: string;
  parent_email: string;
  child_first_name: string;
  child_last_name: string;
  class_label: string;
}

/** Minimal CSV parse: header-mapped columns, comma-separated, no quoted-comma
 *  support (a deliberate v1 limitation — roster exports here are simple). Throws
 *  on a missing required column so the admin gets a clear error, not silent drops. */
function parseRosterCsv(csv: string): CsvRow[] {
  const lines = csv
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length < 2) return [];

  const header = lines[0]!.split(',').map((h) => h.trim().toLowerCase());
  for (const col of REQUIRED_COLUMNS) {
    if (!header.includes(col)) {
      throw new Error(`Colonne manquante dans le CSV : ${col}`);
    }
  }
  const idx = Object.fromEntries(REQUIRED_COLUMNS.map((c) => [c, header.indexOf(c)])) as Record<
    (typeof REQUIRED_COLUMNS)[number],
    number
  >;

  return lines.slice(1).map((line) => {
    const cells = line.split(',').map((c) => c.trim());
    return {
      family_name: cells[idx.family_name] ?? '',
      parent_full_name: cells[idx.parent_full_name] ?? '',
      parent_email: cells[idx.parent_email] ?? '',
      child_first_name: cells[idx.child_first_name] ?? '',
      child_last_name: cells[idx.child_last_name] ?? '',
      class_label: cells[idx.class_label] ?? '',
    };
  });
}

export const familiesRouter = router({
  /** Families for the invite picker: name, child count, current invite status. */
  listForInvite: adminProcedure.query(async ({ ctx }) => {
    const [families, children, invitations] = await Promise.all([
      ctx.db
        .select({ id: schema.families.id, name: schema.families.name })
        .from(schema.families),
      ctx.db.select({ familyId: schema.children.familyId }).from(schema.children),
      ctx.db
        .select({ familyId: schema.invitations.familyId, status: schema.invitations.status })
        .from(schema.invitations),
    ]);

    const childCount = new Map<string, number>();
    for (const c of children) {
      if (c.familyId) childCount.set(c.familyId, (childCount.get(c.familyId) ?? 0) + 1);
    }
    const inviteStatus = new Map<string, string>();
    for (const i of invitations) inviteStatus.set(i.familyId, i.status);

    return families
      .map((f) => ({
        id: f.id,
        name: f.name,
        childCount: childCount.get(f.id) ?? 0,
        inviteStatus: inviteStatus.get(f.id) ?? null,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }),

  /** Import a roster CSV: create families + children + one invitation each.
   *  Children are matched to a class by exact label; unmatched → null class +
   *  a warning. All-or-nothing (one transaction). */
  importCsv: adminProcedure
    .input(z.object({ csv: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      const rows = parseRosterCsv(input.csv);
      if (rows.length === 0) return { families: [], childrenCreated: 0, warnings: ['CSV vide'] };

      const classes = await ctx.db
        .select({ id: schema.classes.id, label: schema.classes.label })
        .from(schema.classes);
      const classByLabel = new Map(classes.map((c) => [c.label.toLowerCase(), c.id]));

      // Group rows by family (keyed by family name).
      const groups = new Map<string, CsvRow[]>();
      for (const r of rows) {
        const key = r.family_name;
        (groups.get(key) ?? groups.set(key, []).get(key)!).push(r);
      }

      const warnings: string[] = [];
      const created: { family: string; code: string; email: string; children: number }[] = [];
      let childrenCreated = 0;

      await ctx.db.transaction(async (tx) => {
        for (const [familyName, familyRows] of groups) {
          const first = familyRows[0]!;
          const [family] = await tx
            .insert(schema.families)
            .values({ name: familyName })
            .returning({ id: schema.families.id });

          for (const r of familyRows) {
            const classId = classByLabel.get(r.class_label.toLowerCase()) ?? null;
            if (r.class_label && !classId) {
              warnings.push(`Classe introuvable « ${r.class_label} » pour ${r.child_first_name}`);
            }
            await tx.insert(schema.children).values({
              familyId: family!.id,
              classId,
              firstName: r.child_first_name,
              lastName: r.child_last_name,
            });
            childrenCreated++;
          }

          const code = await allocateInviteCode(tx);
          await tx.insert(schema.invitations).values({
            familyId: family!.id,
            parentFullName: first.parent_full_name,
            email: first.parent_email || null,
            code,
            status: 'pending',
            sentAt: new Date(),
          });
          created.push({
            family: familyName,
            code,
            email: first.parent_email,
            children: familyRows.length,
          });
        }
      });

      return { families: created, childrenCreated, warnings };
    }),
});
