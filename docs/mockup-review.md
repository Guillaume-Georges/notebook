# Mockup review — Liaison v1

Review of `mockups/school-app-v1.html` (design system + onboarding + parent iOS app +
3-screen web console). Decoded and rendered all six sections.

**Overall:** strong, above typical v1 fidelity. Coherent design system, internally
consistent numbers (184 families / 312 parents holds across screens; Café au Jardin
présence 156 + 42 + 114 = 312 reconciles), and a console that genuinely answers the
"did it land?" question the pitch makes. The product thinking is real.

The notes below are about risks and gaps that decide whether it survives contact with
reality — roughly in priority order. They should also drive the stack/infra choices.

## Priority risks & open questions

### 1. Privacy is the central tension — and it *is* the value prop
The differentiator is "temps de lecture réel, sans bouton." But the console surfaces, per
**named** parent: read status, **time spent** (`✓ Lu · 1:24`), even `Survolé · 0:07`
(hover time), live typing indicators (`EN TRAIN D'ÉCRIRE`), and live named votes
(`Khamla V. il y a 22 s`). That is individual-level behavioral tracking, operated by
**rotating volunteers**, not professionals. To resolve before build:
- **Honest framing.** `Lu · ≥30s` is labeled "lecture réelle" — it's a proxy (screen
  open ≠ read). Overclaiming is a trust risk and a fairness risk when it drives targeted
  relances. Prefer "ouvert ≥30s" / "temps d'affichage."
- **Vote secrecy.** Named live votes are fine for "quelle date pour l'AG", wrong for
  anything sensitive. Make anonymity a **per-poll** setting, defaulting to anonymous.
- **Consent + transparency.** There's a `Télécharger / Supprimer mes données` block
  (good) but no onboarding screen stating *what* is tracked and shown to the APE. For a
  French-school community, GDPR expectations travel with the families even outside the
  EU. A one-screen disclosure at signup de-risks this a lot.

### 2. The school ↔ APE roster dependency is understated — and it's the linchpin
"L'inscription des enfants est gérée par l'école" + "enfants pré-rattachés par l'APE"
means the **APE must hold the school's roster** (every child, class, parent contact) to
pre-attach families. That is the most sensitive data-sharing relationship in the product
and the mockup treats it as a given ("Importer CSV"). In practice it's a governance/legal
agreement between school and association that can sink the project. Surface it as an
explicit dependency; design the import/consent flow around it.

### 3. Trilingual authoring is a volunteer-burden landmine
Every post needs 3 versions (`⚠ English à compléter`). Unpaid volunteers will not
hand-write FR/LO/EN for every gâteau sale — they'll write one and the feature decays.
Recommend **machine-translation assist** (draft → human edits) and a defined
**fallback** when a version is missing (show which language? hide? translate on the fly?).
Currently undefined.

### 4. Adoption / install friction vs. WhatsApp's gravity
WhatsApp wins because everyone is already there. Liaison requires invitation code → app
install → verification. The console already shows the tax: **15% dormants, 11% non
inscrits, 22% invités en attente** — nearly half not reliably reachable. You cannot
"measure who received" a parent who never installed. For v1:
- **Fallback channel for critical alerts** (SMS/email) so an urgent "sortie annulée"
  reaches non-installed families — otherwise the APE can't trust it for emergencies.
- Be honest about the **parent's** reason to install/keep it — the value is heavily
  admin-side.

### 5. Moderation is missing
Parent Q&A (`Questions & échanges`) is public to all recipients. No visible moderation:
who deletes an inappropriate question, abuse handling, whether parents can DM, who on the
"Bureau" speaks officially. Add at minimum delete/hide + a single clear "official voice."

## Smaller notes (mockup craft)

- **Admin roles / handover.** "L'APE · Bureau" implies multiple admins, but there's no
  role/permission or audit model. APE boards rotate yearly — handover and "who sent this"
  history matter.
- **`Survolé · 0:07`.** Neat detail, but reconsider whether showing hover-time per parent
  to other parents' reps is a line you want to cross (see #1).
- **Define "actif / en ligne" once.** Dashboard mixes "142 parents en ligne (5 min)" and
  "96/184 familles actives (7 j)" — make the windows legible so the two don't read as
  contradictory.

## Implications for stack / infra (to discuss next)

- **Real-time** is a first-class requirement, not a nice-to-have (live reads, votes,
  typing, "parents en ligne"). The data layer needs a realtime/push story, not just CRUD.
- **Read-time tracking** needs a client telemetry → ingestion → aggregation pipeline that
  is privacy-defensible (retention limits, per-parent visibility scoping).
- **Multi-channel delivery** (push + SMS + email fallback) — pick providers that work
  from/within Laos and for +856 numbers.
- **i18n + translation** baked in from day one (3 locales, Lao script, per-user preferred
  language on content, not just UI).
- **Data residency / GDPR-grade** controls (export, delete, consent) as table stakes.
- **iOS app + web console** sharing one backend — argues for a stack that serves both
  cleanly.
