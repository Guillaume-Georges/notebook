import { pgEnum } from 'drizzle-orm/pg-core';

export const localeEnum = pgEnum('locale', ['lo', 'fr', 'en']);
export const stageEnum = pgEnum('stage', ['maternelle', 'primaire', 'college', 'lycee']);
export const adminRoleEnum = pgEnum('admin_role', ['admin', 'member']);
export const guardianRelationEnum = pgEnum('guardian_relation', ['parent', 'guardian', 'other']);
export const invitationStatusEnum = pgEnum('invitation_status', ['pending', 'accepted', 'expired']);
export const verificationPurposeEnum = pgEnum('verification_purpose', [
  'parent_otp',
  'admin_password_reset',
]);

export const postTypeEnum = pgEnum('post_type', ['annonce', 'evenement', 'sondage', 'alerte']);
export const postStatusEnum = pgEnum('post_status', [
  'draft',
  'scheduled',
  'published',
  'archived',
]);
export const audienceScopeEnum = pgEnum('audience_scope', ['school', 'stage', 'grade', 'class']);
export const attachmentKindEnum = pgEnum('attachment_kind', ['image', 'pdf', 'link']);
export const rsvpStatusEnum = pgEnum('rsvp_status', ['yes', 'maybe', 'no']);

export const notificationTypeEnum = pgEnum('notification_type', [
  'alert',
  'new_post',
  'reminder',
  'question_reply',
  'admin_followup',
]);
export const platformEnum = pgEnum('platform', ['android', 'web', 'ios']);
