import { integer, pgTable, timestamp, unique, uuid } from 'drizzle-orm/pg-core';
import { primaryId, timestamps } from './columns';
import { parents } from './people';
import { posts } from './posts';

/** Append-only raw view sessions (retention-bounded). Each row = one viewing
 *  session with a dwell time; aggregated into post_read_state. */
export const postViews = pgTable('post_views', {
  id: primaryId(),
  postId: uuid('post_id')
    .notNull()
    .references(() => posts.id, { onDelete: 'cascade' }),
  parentId: uuid('parent_id')
    .notNull()
    .references(() => parents.id, { onDelete: 'cascade' }),
  dwellMs: integer('dwell_ms').notNull().default(0),
  occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull().defaultNow(),
  ...timestamps(),
});

/** Materialized per-(post, parent) state the console queries. Keeps "delivered"
 *  and "read" as distinct signals — read_at is set when cumulative dwell ≥ 30s. */
export const postReadState = pgTable(
  'post_read_state',
  {
    id: primaryId(),
    postId: uuid('post_id')
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    parentId: uuid('parent_id')
      .notNull()
      .references(() => parents.id, { onDelete: 'cascade' }),
    deliveredAt: timestamp('delivered_at', { withTimezone: true }),
    firstSeenAt: timestamp('first_seen_at', { withTimezone: true }),
    readAt: timestamp('read_at', { withTimezone: true }),
    totalDwellMs: integer('total_dwell_ms').notNull().default(0),
    ...timestamps(),
  },
  (t) => [unique().on(t.postId, t.parentId)],
);
