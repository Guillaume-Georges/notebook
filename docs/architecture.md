# Architecture — Liaison

**Status:** foundation / v1 plan. No application code yet. This document is the
reference the build follows; when code and this doc disagree, fix one of them in the
same pass. Companion: [mockup-review.md](mockup-review.md) (risks driving these choices).

## 1. Guiding principles

1. **Small scale, real-time feel.** ~184 families / ~312 parents. Tiny data, but the
   product *feels* live (reads ticking up, votes, presence). Optimize for that feel, not
   for throughput we'll never hit. No Kafka, no microservices, no Redis until proven.
2. **Lean v1, robust foundations.** Pick boring, managed, well-integrated tools. Defer
   anything not needed to ship, but leave clean seams (interfaces) where deferred things
   will plug in — notably the messaging channel.
3. **Privacy-defensible by construction.** The product measures individual reading
   behavior. Retention limits, visibility scoping, export/delete are designed in, not
   bolted on. See review #1.
4. **One backend, two clients.** A single TypeScript API serves the admin console (web)
   and the parent app (Android/web). Types are shared, not duplicated.
5. **Schema is the source of truth.** The Drizzle schema file is canonical for data
   shape; migrations are generated from it.

## 2. v1 scope decisions (locked)

| Decision | Choice | Why |
|---|---|---|
| iOS | **Deferred.** Android-only for v1. | No Apple account/Mac/review cost. Parent app also runs as a web/PWA so iPhone parents aren't locked out (no push there). |
| Phone/SMS | **Deferred.** Email-only for v1. | No +856 deliverability/cost gamble. Behind a `Notifier` interface so SMS/WhatsApp slot in later — the **first** post-v1 item. |
| Search | **Postgres FTS**, Meilisearch deferred. | Trivial at this scale. Revisit Meilisearch only if Lao *content* search becomes a feature (Lao word-segmentation is the one real reason). |
| Push abstraction | **FCM directly** (Capacitor), no OneSignal. | Single platform (Android) — OneSignal's multi-platform value isn't needed yet. Kept behind a `Pusher` interface. |
| Auth | **Self-managed.** | 312 users; keeps the GDPR data-control story in our hands. No Auth0/Clerk. |

**The standing risk** behind "email-only": in Laos many parents live on phone/WhatsApp
and may not check email — yet email is our only invite/OTP/alert channel. Validate email
coverage with the APE before building the invite flow; if coverage is poor, pull
WhatsApp Business API forward into v1. See review #4.

## 3. System overview

```
            ┌─────────────────┐         ┌──────────────────┐
            │  Admin console   │         │   Parent app     │
            │  React + Vite    │         │  React + Vite    │
            │  (web)           │         │  → Capacitor     │
            │                  │         │    Android       │
            └────────┬─────────┘         │  + web/PWA       │
                     │                   └────────┬─────────┘
                     │   tRPC (HTTPS)             │  tRPC + SSE
                     └─────────────┬──────────────┘
                                   │
                        ┌──────────▼───────────┐
                        │   API (Node + TS)     │
                        │   Fastify · tRPC      │
                        │   SSE · job worker    │
                        └─┬─────────┬────────┬──┘
            Drizzle/SQL   │         │ FCM    │ Resend
                          │         │        │
              ┌───────────▼──┐  ┌───▼───┐ ┌──▼─────────┐
              │ Neon Postgres│  │  FCM  │ │  Resend    │
              │ (+ FTS)      │  │(push) │ │  (email)   │
              └──────────────┘  └───────┘ └────────────┘
                     │
              ┌──────▼───────┐
              │ Cloudflare R2│  (post images, PDFs)
              └──────────────┘
```

Hosting: your server runs the API + serves the two web bundles, behind **Caddy**
(auto-HTTPS) with **Cloudflare** in front (TLS, cache, DDoS). Secrets via **Doppler**.
The server is **stateless** — DB on Neon, files on R2, jobs in Postgres — so it's
disposable and easy to redeploy.

## 4. Monorepo layout

```
pnpm workspaces + Turborepo
apps/
  api/        Node + TypeScript · Fastify · tRPC · SSE · graphile-worker
  admin/      React + Vite — web console
  parent/     React + Vite — PWA, wrapped by Capacitor for Android
packages/
  db/         Drizzle schema + migrations  ← source of truth for data shape
  shared/     zod schemas · tRPC client/types · domain enums · i18n keys
  ui/         design tokens (#2E4BD8, Hanken Grotesk, Space Mono) + components
```

## 5. Core layers

- **API — Fastify + tRPC.** End-to-end type safety to both React clients. Keep the API
  **backward-compatible** (a store-distributed app can run an old client against a new
  server). Zod validates every input.
- **Data — Neon Postgres + Drizzle.** Use the **pooled** connection string for the API;
  a **direct** connection for the job worker. Search via `tsvector`/`pg_trgm`.
- **Files — Cloudflare R2.** Presigned uploads from the console; public-read via
  Cloudflare for parent-facing images/PDFs.
- **Realtime — SSE.** Server→client only (live activity feed, vote/read counters,
  "parents en ligne", new-notification pings). Client→server signals (read-time
  telemetry, heartbeat) are batched POSTs. No WebSockets at this scale.
- **Jobs/scheduler — graphile-worker** (Postgres-backed, no Redis). Powers scheduled
  post sends, reminders, retries, and digest emails. Worker uses a direct Neon
  connection.

## 6. Notifications (first-class)

Notifications are the parent app's reason to exist. Treat them as a subsystem, not a
side-effect.

### 6.1 Channels
- **Push (FCM / Android)** — the primary nudge. Best-effort; never the source of truth
  for "read."
- **In-app center** — the `Notifs` tab. A persisted, per-user, read/unread feed. Always
  populated (even if push fails), updated live via SSE while the app is open.
- **Email (Resend)** — for alerts (always), for parents without a reachable device, and
  for a periodic digest of unread items. De-duplicated against push so active installed
  users aren't double-notified for the same event.

### 6.2 Notification types (from the mockup)
| Type | Trigger | Android channel | Priority |
|---|---|---|---|
| `alert` | Urgent post (`ALERTE`) | `alerts` | High — sound + vibrate |
| `new_post` | New annonce / event / poll to your audience | `posts` | Default |
| `reminder` | RSVP not given / poll closing soon | `reminders` | Default |
| `question_reply` | The APE answered your question | `replies` | Default |
| `admin_followup` | Targeted relance ("Pensez à confirmer 🙏") | `reminders` | Default |

**Android notification channels** are declared client-side so the OS gives parents
per-category control (and so `alert` can be high-importance with sound while the rest
stay quiet). This is an Android-specific design point, not optional polish.

### 6.3 Pipeline (event-driven)
```
Domain event              e.g. PostPublished, QuestionAnswered, PollClosingSoon,
  │                            AdminFollowup, RsvpReminderDue
  ▼ enqueue job (graphile-worker)
Dispatcher
  ├─ resolve audience → recipients   (post targeting: école·niveau·classe)
  ├─ apply per-user prefs + mutes + per-child filter + quiet hours
  ├─ write Notification rows         (in-app center, unread)
  └─ fan out to channels:
       • Push  → recipients with a valid Android token & push enabled for this type
       • Email → not-installed / alert / digest, de-duped vs push
  ▼ record delivery attempts (channel, status, error) → retry w/ backoff
```
Scheduled sends ("Programmer l'envoi"), poll-closing and RSVP reminders are jobs with a
`run_at`. Delivery is **idempotent** (no double-send on retry).

### 6.4 Device & token lifecycle
- `@capacitor/push-notifications` registers the device → FCM token stored in a `devices`
  table (`user_id, fcm_token, platform, app_version, last_seen_at`).
- Handle token **refresh** (plugin event) and prune tokens FCM reports as `UNREGISTERED`.
- Foreground: `pushNotificationReceived` updates the in-app center (optional in-app
  toast). Background/tap: `pushNotificationActionPerformed` → **deep-link** via payload
  (`type` + entity id) to the post / poll / center.

### 6.5 Read vs delivered — keep them separate
Push **delivery** is best-effort and only loosely confirmable. The reach funnel
(`Délivré → Vu → Lu ≥30s → temps moyen`) is measured **in-app** from read-time telemetry,
**not** from FCM receipts. Two different signals; never conflate them in the data model
or the console.

### 6.6 Preferences (ties to privacy, review #1)
Per-user `notification_preferences`: per-type on/off, per-child filtering, quiet hours.
Parents control their own noise; the APE can't override an opt-out except (policy
decision) for `alert`. Surface this in the parent profile.

## 7. Auth

- **Parents:** invitation code (issued by the APE, children pre-attached) + **email OTP**
  verification. *(Mockup shows phone OTP `+856…`; v1 swaps it to email — UI change.)*
- **Admins:** email + password, with reset (Resend). Roles for the rotating Bureau
  (review note: admin roles/handover) — at minimum `admin` vs `member`, with an audit of
  who sent what.
- **Sessions** (httpOnly cookies) for web; **JWT** access/refresh for the Capacitor app
  (stored in secure storage). Self-managed — no external IdP.

## 8. i18n & content translation

- **UI:** `react-i18next`, three locales (`lo`, `fr`, `en`), Lao script support in the
  type stack (Hanken Grotesk + a Lao fallback).
- **Content:** per-locale fields on posts; each parent reads their preferred language;
  define the **missing-version fallback** (review #3) explicitly in the model.
- **Translation assist:** **Google Cloud Translation** for FR↔Lao drafts (DeepL has no
  Lao). Draft → human edit; never auto-publish a machine translation silently.

## 9. Messaging / delivery abstraction

All outbound non-push messaging goes through a single `Notifier` interface with a
`ResendEmailNotifier` implementation for v1. SMS / WhatsApp Business API become new
implementations behind the same interface — no call-site changes when added. This is the
seam that makes "email-only now, phone later" cheap.

## 10. Infrastructure & deployment

- **Containers:** docker-compose — `api` (Node) + static web bundles. DB/files/jobs are
  external or in-Postgres, so no stateful containers.
- **Proxy/TLS:** Caddy (auto Let's Encrypt) on the server; Cloudflare in front.
- **Secrets:** Doppler → injected at deploy/runtime; nothing secret in the repo (FCM
  service account, Resend key, Neon URL, R2 keys, JWT secret).
- **CI/CD:** GitHub Actions — typecheck/test/build, build & deploy the API + web bundles
  via SSH `docker compose pull && up`. **Android** builds run on Linux (Capacitor +
  Android SDK); Play Console ($25 one-time) for release.
- **Backups:** Neon PITR for data; R2 is durable; the server holds nothing irreplaceable.

## 11. Explicitly deferred (and why)

| Deferred | Why | Seam left for it |
|---|---|---|
| iOS / Apple Developer | $99/yr + Mac/CI + App Review; Android-first | Parent app is a clean PWA; Capacitor iOS later |
| SMS / WhatsApp | +856 cost/deliverability unvalidated | `Notifier` interface |
| Meilisearch | PG FTS is enough at this scale | Search behind a query module |
| OneSignal | Single push platform (Android) | `Pusher` interface |
| WebSockets | SSE covers server→client at this scale | — |
| Managed auth (Auth0/Clerk) | 312 users; data-control | Self-managed sessions/JWT |
| Redis | No throughput need; jobs live in Postgres | graphile-worker |

## 12. Open risks (track in review)

- **Email coverage** of families (gates the email-only invite flow) — validate with APE.
- **School↔APE roster** data-sharing agreement (review #2) — the real linchpin.
- **Moderation** of the public parent Q&A (review #5) — needs a model before launch.
