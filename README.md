# Liaison

**L'app de l'APE.** L'APE propose, les parents répondent — et vous le voyez enfin.

Liaison is a communication app for an **APE** (Association des Parents d'Élèves) to
broadcast events, polls, alerts and volunteer call-outs to parents — and to actually
measure who **received, saw, read and responded**. It is built to do what a WhatsApp
group cannot: turn a broadcast-into-the-void into measurable reach.

> Status: **concept — mockups v1.** No code yet. This repo currently holds the design
> source (`mockups/`) and the product overview. Stack and infrastructure are TBD —
> see [docs/mockup-review.md](docs/mockup-review.md) for the open questions that shape
> those choices.

---

## Context & assumptions

- **Emitter:** the APE — the parents' association, not the school itself.
- **Audience:** parents of a French-curriculum school. The class system is French —
  Maternelle → Lycée (PS, CE1, CM1, 6ᵉ, 2ⁿᵈᵉ, Tle…).
- **Locale:** Laos. Trilingual throughout — **ລາວ · Français · English**; phone
  numbers are +856; each parent reads content in their preferred language.
- **Family model:** one parent = several children across several classes. Children are
  **pre-attached** by the APE from the school roster — parents never type a class.
- **Targeting:** every post is addressed by **école · niveau · classe**.

## The problem → the solution

On WhatsApp the admin sends into the void: no signal on whether a message was read, by
how many, or who signed up for the outing. Liaison provides **real reading time**
(no "mark as read" button), **read rate by class**, reactions, parent questions, and
**one-tap relances** to the parents who haven't read yet.

## Two surfaces

| Surface | Platform | For |
|---|---|---|
| **App parents** | iOS (mobile) | Receiving, reading, RSVP, polls, reactions, questions, notifications |
| **Console** | Web (`admin.liaison.app`) | The command post — create & target posts, act on what needs a reply, track live activity, analyze reach |

## Core concepts

**Post types:** `Annonce` · `Événement` (with attendance/RSVP) · `Sondage` (poll) ·
`Alerte` (urgent).

**The reach funnel** — the heart of the product:

```
Délivré  →  Vu  →  Lu (≥30s)  →  Temps moyen de lecture
  312       287      214             0:52
            92%      69%
```

**Engagement signals:** reactions (emoji), parent questions/threads, event attendance
(Oui / Peut-être / Sans réponse), and poll votes — surfaced live in the console.

**Trilingual content:** each post has up to 3 language versions; every parent reads it
in their preferred language. (Authoring all three is an open operational question — see
the review.)

---

## What's in the mockup

The mockup deck (`mockups/school-app-v1.html`) is organized in six sections.

### 01 — Design system
Clean, modern. Single brand blue `#2E4BD8`; color states for `lu` / `présence` /
`alerte`; a distinct color per audience level (Maternelle, Primaire, Collège, Lycée,
Toute l'école). Typography: **Hanken Grotesk** (titles & UI, 400→800) +
**Space Mono** (data, labels, %). Lao script supported. Reusable components: `✓ Lu`,
`Vu`, `Délivré`, `ALERTE`, `💬 Question`, primary/secondary buttons.

### 02 — Inscription (onboarding)
By invitation from the APE. Invitation **code + email/phone verification**; the parent's
children are already attached. Trilingual language picker on first launch.

### 03 — App parents (iOS)
- **Fil** — feed of upcoming events/polls/alerts, filterable per child/class, with an
  urgent volunteer call-out pinned on top.
- **Détail** — post detail with attendance, emoji reactions, and a parent Q&A thread.
- **Sondage** — poll voting with live results.
- **Notifs** — notifications tied to messages & posts.
- **Profil** — account & privacy (download / delete my data, delete account). Child
  enrollment is managed by the school, not editable by the parent.

### 04 — Console · Tableau de bord (dashboard)
The "act now & watch live" screen: messages awaiting a reply, parents online in the
last 5 min, 7-day read average, active-families ratio, posts in progress (live vs.
calm), and a live feed of reads / reactions / typing / votes.

### 05 — Console · Posts
- **Overview & trends** — average read rate by post type / class / level, comparison,
  history of sent posts.
- **Composer** — create, pick type, **target by level or class**, write the 3 language
  versions, attach image/PDF/link, toggle read-tracking / reactions / urgency, schedule,
  preview as a parent.
- **Post analytics** — the reach funnel, per-level & per-class breakdown
  (read / attendance / reactions), the parent list, and **targeted personalized
  follow-up** to a filtered set (e.g. all non-readers in CM1 A).

### 06 — Console · Familles
- **Table** — 184 families / 312 parents, with engagement state (Actif / Dormant /
  Invité / Non inscrit), search, filters, multi-select, bulk invite & re-engage.
- **Import & invite** — CSV import + invitation flow (SMS/email link → unique code →
  verification → children already attached).
- **Family detail** — edit contact/language, add a child, resend invite, reset password,
  suspend or delete.

---

## Viewing the mockup

```bash
# open in a browser
xdg-open mockups/school-app-v1.html      # Linux
open mockups/school-app-v1.html          # macOS
```

The file is a self-contained bundled export (fonts and assets inline); no server needed.

## Repository layout

```
README.md                  this overview
docs/mockup-review.md       product/UX review — risks & open questions to resolve
mockups/school-app-v1.html  design source of truth (bundled, self-contained)
```

## Stack

Chosen to ship fast but stay robust long-term — full rationale in
[docs/architecture.md](docs/architecture.md).

- **Clients:** React + Vite — admin console (web) and parent app (Android via Capacitor,
  also served as a web/PWA).
- **API:** Node + TypeScript, Fastify + tRPC, SSE for live activity.
- **Data:** Neon Postgres + Drizzle; Postgres FTS for search; Cloudflare R2 for files.
- **Notifications:** FCM push (Android) + in-app center + Resend email, dispatched via a
  Postgres job queue (graphile-worker). See the architecture doc's Notifications section.
- **Infra:** self-hosted (docker-compose, Caddy + Cloudflare), Doppler for secrets.

**v1 scope:** Android-only and email-only, by design — iOS, SMS/WhatsApp, and Meilisearch
are deferred behind clean seams (see architecture §11). The open risks that still shape
the build — email coverage, the school↔APE roster agreement, and Q&A moderation — are
tracked in [docs/mockup-review.md](docs/mockup-review.md).
