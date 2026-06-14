import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { primaryId, timestamps } from './columns';
import { invitationStatusEnum } from './enums';
import { families, parents } from './people';

/** APE-issued invitation: a family (with children pre-attached) + a unique code.
 *  The parent redeems it with email OTP. */
export const invitations = pgTable('invitations', {
  id: primaryId(),
  familyId: uuid('family_id')
    .notNull()
    .references(() => families.id, { onDelete: 'cascade' }),
  code: text('code').notNull().unique(), // e.g. 'LAO-7K2P'
  /** Parent name as the APE recorded it — shown on the confirm screen
   *  ("Votre famille, selon l'APE") and becomes the parent's full name on
   *  accept. Required: the APE pre-attaches the parent identity, so there's
   *  always a name to confirm (no UI step collects it). */
  parentFullName: text('parent_full_name').notNull(),
  email: text('email'),
  phone: text('phone'),
  status: invitationStatusEnum('status').notNull().default('pending'),
  acceptedByParentId: uuid('accepted_by_parent_id').references(() => parents.id),
  sentAt: timestamp('sent_at', { withTimezone: true }),
  acceptedAt: timestamp('accepted_at', { withTimezone: true }),
  expiresAt: timestamp('expires_at', { withTimezone: true }),
  ...timestamps(),
});
