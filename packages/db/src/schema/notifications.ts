import { boolean, integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { primaryId, timestamps } from './columns';
import { notificationTypeEnum, platformEnum } from './enums';
import { questions } from './engagement';
import { parents } from './people';
import { posts } from './posts';

/** In-app notification center entry, per parent. Always written (even if push
 *  fails); push/email are additional channels handled by the dispatcher. */
export const notifications = pgTable('notifications', {
  id: primaryId(),
  parentId: uuid('parent_id')
    .notNull()
    .references(() => parents.id, { onDelete: 'cascade' }),
  type: notificationTypeEnum('type').notNull(),
  postId: uuid('post_id').references(() => posts.id, { onDelete: 'cascade' }),
  questionId: uuid('question_id').references(() => questions.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  body: text('body'),
  deepLink: text('deep_link'),
  readAt: timestamp('read_at', { withTimezone: true }),
  ...timestamps(),
});

export const devices = pgTable('devices', {
  id: primaryId(),
  parentId: uuid('parent_id')
    .notNull()
    .references(() => parents.id, { onDelete: 'cascade' }),
  fcmToken: text('fcm_token').notNull().unique(),
  platform: platformEnum('platform').notNull().default('android'),
  appVersion: text('app_version'),
  lastSeenAt: timestamp('last_seen_at', { withTimezone: true }),
  ...timestamps(),
});

/** One row per parent. Per-type toggles + quiet hours (local hour 0–23). */
export const notificationPreferences = pgTable('notification_preferences', {
  parentId: uuid('parent_id')
    .primaryKey()
    .references(() => parents.id, { onDelete: 'cascade' }),
  alerts: boolean('alerts').notNull().default(true),
  posts: boolean('posts').notNull().default(true),
  reminders: boolean('reminders').notNull().default(true),
  replies: boolean('replies').notNull().default(true),
  quietHoursStart: integer('quiet_hours_start'),
  quietHoursEnd: integer('quiet_hours_end'),
  ...timestamps(),
});
