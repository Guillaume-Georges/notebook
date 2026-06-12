/**
 * Drizzle schema — the source of truth for the data shape.
 *
 * Phase 1 fills this in: school / levels / classes, families / parents / children +
 * memberships, invitations, admins / roles; posts (type, targeting, per-locale content,
 * attachments, schedule, urgency); reactions, questions, rsvp, polls / votes;
 * notifications, devices, notification_preferences; read-telemetry events + aggregates.
 *
 * Intentionally empty for the Phase 0 walking skeleton — the health check uses a raw
 * `SELECT now()` and needs no tables yet.
 */

export {};
