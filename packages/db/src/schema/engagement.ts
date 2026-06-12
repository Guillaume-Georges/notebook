import { pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';
import { primaryId, timestamps } from './columns';
import { rsvpStatusEnum } from './enums';
import { admins, parents } from './people';
import { pollOptions, polls, posts } from './posts';

/** One emoji reaction per parent per post (changeable). */
export const reactions = pgTable(
  'reactions',
  {
    id: primaryId(),
    postId: uuid('post_id')
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    parentId: uuid('parent_id')
      .notNull()
      .references(() => parents.id, { onDelete: 'cascade' }),
    emoji: text('emoji').notNull(),
    ...timestamps(),
  },
  (t) => [unique().on(t.postId, t.parentId)],
);

/** Parent question on a post. `hiddenAt` supports moderation. */
export const questions = pgTable('questions', {
  id: primaryId(),
  postId: uuid('post_id')
    .notNull()
    .references(() => posts.id, { onDelete: 'cascade' }),
  parentId: uuid('parent_id')
    .notNull()
    .references(() => parents.id, { onDelete: 'cascade' }),
  body: text('body').notNull(),
  hiddenAt: timestamp('hidden_at', { withTimezone: true }),
  hiddenByAdminId: uuid('hidden_by_admin_id').references(() => admins.id),
  ...timestamps(),
});

/** APE answer(s) to a question — the single official voice. */
export const answers = pgTable('answers', {
  id: primaryId(),
  questionId: uuid('question_id')
    .notNull()
    .references(() => questions.id, { onDelete: 'cascade' }),
  adminId: uuid('admin_id')
    .notNull()
    .references(() => admins.id),
  body: text('body').notNull(),
  ...timestamps(),
});

/** Event attendance — one response per parent per event. */
export const rsvps = pgTable(
  'rsvps',
  {
    id: primaryId(),
    postId: uuid('post_id')
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    parentId: uuid('parent_id')
      .notNull()
      .references(() => parents.id, { onDelete: 'cascade' }),
    status: rsvpStatusEnum('status').notNull(),
    ...timestamps(),
  },
  (t) => [unique().on(t.postId, t.parentId)],
);

/** Poll votes. parentId is stored for dedup but never exposed when the poll
 *  is anonymous (privacy is a display concern, see polls.isAnonymous).
 *  Unique on (poll, parent, option) supports both single- and multi-choice. */
export const votes = pgTable(
  'votes',
  {
    id: primaryId(),
    pollId: uuid('poll_id')
      .notNull()
      .references(() => polls.id, { onDelete: 'cascade' }),
    optionId: uuid('option_id')
      .notNull()
      .references(() => pollOptions.id, { onDelete: 'cascade' }),
    parentId: uuid('parent_id')
      .notNull()
      .references(() => parents.id, { onDelete: 'cascade' }),
    ...timestamps(),
  },
  (t) => [unique().on(t.pollId, t.parentId, t.optionId)],
);
