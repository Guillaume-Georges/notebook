import { integer, pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';
import { primaryId, timestamps } from './columns';
import { adminRoleEnum, guardianRelationEnum, localeEnum } from './enums';
import { classes } from './org';

/** Household grouping — used by the console "Familles" view and CSV import.
 *  NOT the access boundary: parent→child visibility is via `guardianships`. */
export const families = pgTable('families', {
  id: primaryId(),
  name: text('name').notNull(), // e.g. 'Famille Sisombat'
  ...timestamps(),
});

export const parents = pgTable('parents', {
  id: primaryId(),
  familyId: uuid('family_id').references(() => families.id), // grouping only (nullable)
  fullName: text('full_name').notNull(),
  email: text('email').notNull().unique(),
  phone: text('phone'),
  preferredLocale: localeEnum('preferred_locale').notNull().default('fr'),
  consentAcceptedAt: timestamp('consent_accepted_at', { withTimezone: true }),
  consentVersion: text('consent_version'), // which transparency text they agreed to
  ...timestamps(),
});

export const children = pgTable('children', {
  id: primaryId(),
  familyId: uuid('family_id').references(() => families.id), // grouping only (nullable)
  classId: uuid('class_id').references(() => classes.id),
  firstName: text('first_name').notNull(),
  lastName: text('last_name').notNull(),
  birthYear: integer('birth_year'),
  ...timestamps(),
});

/** Authoritative parent↔child link: a parent sees exactly the children they guard,
 *  independent of household grouping (handles separated parents / guardians). */
export const guardianships = pgTable(
  'guardianships',
  {
    id: primaryId(),
    parentId: uuid('parent_id')
      .notNull()
      .references(() => parents.id, { onDelete: 'cascade' }),
    childId: uuid('child_id')
      .notNull()
      .references(() => children.id, { onDelete: 'cascade' }),
    relation: guardianRelationEnum('relation').notNull().default('parent'),
    ...timestamps(),
  },
  (t) => [unique().on(t.parentId, t.childId)],
);

/** APE Bureau members who run the console. */
export const admins = pgTable('admins', {
  id: primaryId(),
  fullName: text('full_name').notNull(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: adminRoleEnum('role').notNull().default('member'),
  ...timestamps(),
});
