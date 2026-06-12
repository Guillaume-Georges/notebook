import { timestamp, uuid } from 'drizzle-orm/pg-core';

/** UUID primary key, server-generated via gen_random_uuid(). */
export const primaryId = () => uuid('id').primaryKey().defaultRandom();

/** Standard created_at / updated_at pair. Spread into a table: `...timestamps()`. */
export function timestamps() {
  return {
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  };
}
