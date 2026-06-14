# Roadmap — Liaison v1

Dependency-ordered implementation phases. Each phase is a **vertical slice** that ends in
something demoable, sequenced so the WhatsApp-beating **core loop (compose → deliver → read)**
lands as early as possible. Foundations: [architecture.md](architecture.md). Risks:
[mockup-review.md](mockup-review.md). Visual references: [../mockups/README.md](../mockups/README.md).

**Scope:** Android-only, email-only (per architecture §2). Sub-phases are expanded per phase
as we reach it.

## Dependency order

```
0 → 1 → 2 → 3 → { 4 , 5 } → 6 → 7 → 8
                  └ both depend on 3, can overlap
6 depends on 3 + 5 · 7 cross-cuts (dedicated pass) · 8 last
```

## Cross-cutting (built in from Phase 0, never retrofitted)

- **i18n-ready** — 3 locales (`lo` / `fr` / `en`), Lao script, per-user content language.
- **Privacy-by-construction** — consent, retention limits, visibility scoping (review #1).
- **"Delivered" ≠ "read"** — push is a nudge; the reach funnel is measured in-app.
- **Backward-compatible API** — a store-distributed app runs old clients against new servers.
- **Observability** — structured logging from the first endpoint.

---

## Phase 0 — Foundations & walking skeleton
Monorepo (pnpm + Turborepo): `apps/{api,admin,parent}`, `packages/{db,shared,ui}`. TS config,
lint/format, CI skeleton, docker-compose for local dev, Caddy config. Neon + Drizzle wired;
design tokens in `packages/ui` (`#2E4BD8`, Hanken Grotesk / Space Mono); empty `react-i18next`
scaffold; tRPC end-to-end with one trivial procedure reaching both clients; health check.
**Exit:** a request flows client → tRPC → Neon → back; both apps boot; deployable shell.

Sub-phases (`✅ done · 🔌 needs Neon URL · ⏳ pending`):

- **0.1 Monorepo scaffold** ✅ — pnpm workspaces + Turborepo, 3 apps + 3 packages, shared
  `tsconfig.base.json`, Prettier + ESLint (flat), `.env.example`.
- **0.2 API skeleton** ✅ — Fastify + tRPC (`@trpc/server`), `health.ping` (no DB) +
  `health.db` (Neon round-trip), `GET /health`, structured logging.
- **0.3 DB wiring** ✅ — Drizzle client (`packages/db`, node-postgres pool) + drizzle-kit
  config (direct conn for migrations). Neon connected & verified (`health.db`).
- **0.4 Web clients** ✅ — Vite + React 19 for `admin` and `parent`, `@trpc/react-query`
  client, design tokens, empty `react-i18next`.
- **0.5 Walking skeleton** ✅ — full client → tRPC → API → **Neon** → back round-trip
  verified end to end.
- **0.6 Infra** ✅ — API bundled to one self-contained file (tsup → CJS), multi-stage
  Dockerfile (229 MB image), docker-compose (api + Caddy), Caddyfile (TLS + SPA hosting),
  GitHub Actions CI (typecheck + build).

**Phase 0 complete.** Verified: `pnpm -r typecheck` clean (6/6); API serves `/health`,
`health.ping`, and `health.db` (live Neon `SELECT now()`); both clients `vite build` to
static bundles; API Docker image builds, runs standalone (no node_modules), and serves the
API; `pnpm -r build` (the CI path) green.

## Phase 1 — Data model & seed ✅
Full Drizzle schema (26 tables, `packages/db/src/schema/`): grade_levels / classes;
families / parents / children / **guardianships** / admins; invitations; posts +
post_translations / post_audiences / post_attachments / post_events / polls / poll_options
(+ translations); reactions / questions / answers / rsvps / votes; notifications / devices /
notification_preferences; post_views + post_read_state. Migration `0000_*` applied to Neon;
dev seed loads the mockup data.

**Key modeling decision:** parent→child access is via **`guardianships`** (per-parent links,
so separated parents / guardians see the right children); `families` is a household grouping
for the console & import only — not the access boundary. Per-locale content lives in
`*_translations` tables (missing row = version to write). "Delivered ≠ read": raw `post_views`
+ materialized `post_read_state`.

**Exit (met):** `drizzle-kit migrate` applied 26 tables to Neon; seed loads
families/classes/posts; guardianship & translation joins verified; `pnpm -r typecheck` clean.

## Phase 2 — Auth & onboarding (incl. consent) ✅
Admin: email + password, reset via Resend, roles, sessions. Parent: invitation code →
**email OTP** → **consent / transparency screen** → confirm pre-attached children → account
(JWT). Minimal console-side invite issue + CSV import.
*Refs:* `homescreen_sign_up_page.png`, `homescreen_sign_up_page_confirm.png`, `profil_page.png`.
**Exit:** both user types log in; a parent completes onboarding with children attached and
consent recorded.

Sub-phases:

- **2.0 Auth foundation (API)** ✅ — migrations `0001`–`0003` (verification_codes,
  admin_sessions; invitations.parent_full_name NOT NULL; parents.consent_version). Crypto
  is zero-dependency `node:crypto`: scrypt passwords (`@liaison/shared/password`, shared
  with the seed), HS256 parent JWTs, sha256-hashed session/OTP tokens. `Mailer` seam
  (Resend behind env; dev logs the OTP). Auth-aware context + `adminProcedure` /
  `parentProcedure`.
- **2.1 Admin auth (API)** ✅ — `admin.login/me/logout/requestPasswordReset/resetPassword`;
  HttpOnly cookie sessions; real password hash in the seed (`bureau@ape.example`).
- **2.2 Parent onboarding (API)** ✅ — `onboarding.checkCode → requestOtp → verifyOtp →
  complete` (short-lived ticket between verify and complete; account + guardianships +
  consent created in one transaction); `parent.me`. Seed invite `LAO-7K2P` (Famille Martin).
- **2.1-UI Admin console** ✅ — email/password login → HttpOnly cookie session →
  guarded shell (sidebar chrome + greeting + logout). `admin.me` gates Login vs Shell;
  cross-origin credentialed cookie flow (Vite → API) verified via CORS preflight.
- **2.3 Parent app UI** ✅ — onboarding wizard (welcome/code → email OTP → full-transparency
  consent → confirm pre-attached children → account), bearer-JWT in localStorage, logged-in
  shell with bottom tabs (Fil/Notifs stubs) + Profil screen (coordonnées, enfants, data-rights
  entry points). Locale switcher sets `preferredLocale`; full trilingual UI copy is Phase 7.
- **2.4 Console invite issue + CSV import** ✅ — `invitations.issue` (unique code from an
  unambiguous alphabet) + `invitations.list`; `families.listForInvite` + `families.importCsv`
  (group roster rows by family → create families/children/invitations in one transaction,
  match class by label, warn on unmatched). Console "Invitations" tab: issue form + CSV import
  + emitted-invitations table.

**Verified** (live Neon): admin login→cookie→`me` (401 without); parent funnel
code→OTP→ticket→JWT→`parent.me` with the pre-attached child linked via guardianship and
consent recorded; replayed onboarding ticket → `CONFLICT`; admin issue → code, CSV import →
families+children+codes with unmatched-class warning. `pnpm -r typecheck` (6/6) + `build` green.

*Design divergence (noted in code):* the confirm mockup shows a phone OTP (+856); v1 is
**email** OTP per architecture §2 — the PNG will be updated, not the code.

## Phase 3 — Post core loop (compose → deliver → read)
Console composer (type, target by niveau / classe, 3-locale content, R2 attachments, urgency,
schedule, parent preview). Publish → audience resolution → enqueue. Parent feed (per child /
class, localized cards) + post detail. Minimal in-app notification entry. Read-time telemetry
capture wired (IntersectionObserver + Page Visibility → batched ingest).
*Refs:* `homescreen_logged_in_app.png` (feed), `post_page.png` (detail).
**Exit:** APE sends a post; targeted parents see it in feed / detail in their language; a
"read" is recorded.

## Phase 4 — Notifications subsystem (full)
FCM / Capacitor Android device registration + token lifecycle; dispatcher with channels,
Android notification channels (alerts / posts / reminders / replies), prefs / quiet-hours,
dedup; in-app center live via SSE; email channel + digest (Resend); deep-linking on tap;
scheduled sends + reminders (poll-closing, RSVP) via graphile-worker.
*Refs:* `notification_page.png`.
**Exit:** a published / scheduled post reaches a parent via push + in-app + email, deep-links
correctly; reminders fire.

## Phase 5 — Engagement
Reactions (live counts via SSE); events + RSVP (Oui / Peut-être / Non) + attendance; polls
(options, vote, live results, closing, **per-poll anonymity**); Q&A threads (parent asks, APE
answers) + **moderation** (hide / delete, single official voice).
*Refs:* `post_page_with_chat_box.png` (Q&A), `post_page_poll_example.png` (poll).
**Exit:** parents react / RSVP / vote / ask; admin answers and moderates; signals stored.

## Phase 6 — Console measurement (the differentiator)
Live dashboard (to-handle, parents online, 7-day read avg, active families, live activity feed
via SSE). Post analytics (reach funnel Délivré / Vu / Lu / temps, per-level & per-class
breakdown, parent list, **targeted follow-up relances**). Posts overview (trends, read-by-type,
history). Families table (engagement states, search / filter, bulk invite / re-engage, family
detail).
*Refs:* console screens — see mockup HTML §04–06 (PNGs pending).
**Exit:** the console shows real reach and enables targeted relances — the value over WhatsApp.

## Phase 7 — i18n, privacy & hardening
Full trilingual UI + translation assist (Google Translate) in composer + missing-version
fallback; privacy (data export / delete, telemetry retention, prefs, per-poll anonymity
finalized); admin roles / audit; accessibility, rate limiting, error handling, observability.
**Exit:** defensible and polished; no top-risk gaps open.

## Phase 8 — Android release & production deploy
Capacitor Android build, FCM `google-services`, signing, Play Console ($25); prod deploy
(docker-compose on server, Caddy, Cloudflare, Doppler prod); CI / CD finalize; backups +
monitoring; closed beta with a few families.
**Exit:** shipped to beta.

---

## Open risks honored by this roadmap (from [mockup-review.md](mockup-review.md))

- **Email coverage** — accepted; proceeding email-only.
- **School ↔ APE roster** sharing agreement — Phase 1 / 2 depend on it; external blocker.
- **Q&A moderation** — landed in Phase 5, not deferred.
