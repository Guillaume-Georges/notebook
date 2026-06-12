import { boolean, integer, pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';
import { primaryId, timestamps } from './columns';
import {
  attachmentKindEnum,
  audienceScopeEnum,
  localeEnum,
  postStatusEnum,
  postTypeEnum,
  stageEnum,
} from './enums';
import { classes, gradeLevels } from './org';
import { admins } from './people';

export const posts = pgTable('posts', {
  id: primaryId(),
  authorAdminId: uuid('author_admin_id')
    .notNull()
    .references(() => admins.id),
  type: postTypeEnum('type').notNull(),
  status: postStatusEnum('status').notNull().default('draft'),
  isUrgent: boolean('is_urgent').notNull().default(false),
  scheduledFor: timestamp('scheduled_for', { withTimezone: true }),
  publishedAt: timestamp('published_at', { withTimezone: true }),
  ...timestamps(),
});

/** Per-locale content. Up to one row per (post, locale); a missing row = that
 *  language version still to be written ("⚠ English à compléter"). */
export const postTranslations = pgTable(
  'post_translations',
  {
    id: primaryId(),
    postId: uuid('post_id')
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    locale: localeEnum('locale').notNull(),
    title: text('title').notNull(),
    subtitle: text('subtitle'), // "infos pratiques" card subtitle
    body: text('body').notNull(),
    ...timestamps(),
  },
  (t) => [unique().on(t.postId, t.locale)],
);

/** Targeting rows resolve to the recipient set. One post may have several. */
export const postAudiences = pgTable('post_audiences', {
  id: primaryId(),
  postId: uuid('post_id')
    .notNull()
    .references(() => posts.id, { onDelete: 'cascade' }),
  scope: audienceScopeEnum('scope').notNull(),
  stage: stageEnum('stage'), // when scope = 'stage'
  gradeLevelId: uuid('grade_level_id').references(() => gradeLevels.id), // when scope = 'grade'
  classId: uuid('class_id').references(() => classes.id), // when scope = 'class'
  ...timestamps(),
});

export const postAttachments = pgTable('post_attachments', {
  id: primaryId(),
  postId: uuid('post_id')
    .notNull()
    .references(() => posts.id, { onDelete: 'cascade' }),
  kind: attachmentKindEnum('kind').notNull(),
  url: text('url').notNull(), // R2 object URL or external link
  label: text('label'),
  position: integer('position').notNull().default(0),
  ...timestamps(),
});

/** Event extension (type = 'evenement'). 1:1 with its post. */
export const postEvents = pgTable('post_events', {
  id: primaryId(),
  postId: uuid('post_id')
    .notNull()
    .unique()
    .references(() => posts.id, { onDelete: 'cascade' }),
  startsAt: timestamp('starts_at', { withTimezone: true }),
  location: text('location'),
  allowRsvp: boolean('allow_rsvp').notNull().default(true),
  ...timestamps(),
});

/** Poll extension (type = 'sondage'). 1:1 with its post. */
export const polls = pgTable('polls', {
  id: primaryId(),
  postId: uuid('post_id')
    .notNull()
    .unique()
    .references(() => posts.id, { onDelete: 'cascade' }),
  closesAt: timestamp('closes_at', { withTimezone: true }),
  allowMultiple: boolean('allow_multiple').notNull().default(false),
  isAnonymous: boolean('is_anonymous').notNull().default(true),
  ...timestamps(),
});

export const pollOptions = pgTable('poll_options', {
  id: primaryId(),
  pollId: uuid('poll_id')
    .notNull()
    .references(() => polls.id, { onDelete: 'cascade' }),
  position: integer('position').notNull().default(0),
  ...timestamps(),
});

export const pollOptionTranslations = pgTable(
  'poll_option_translations',
  {
    id: primaryId(),
    optionId: uuid('option_id')
      .notNull()
      .references(() => pollOptions.id, { onDelete: 'cascade' }),
    locale: localeEnum('locale').notNull(),
    label: text('label').notNull(),
    ...timestamps(),
  },
  (t) => [unique().on(t.optionId, t.locale)],
);
