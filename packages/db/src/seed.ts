// Dev seed — loads the mockup's data so the app has something real to render.
// Re-runnable: truncates everything, then inserts. NEVER run against prod.
//
//   pnpm --filter @liaison/db db:seed

import { hashPassword } from '@liaison/shared/password';
import { sql } from 'drizzle-orm';
import { createDb } from './index';
import * as s from './schema';

// Dev credentials — printed at the end so they're easy to use locally.
const ADMIN_EMAIL = 'bureau@ape.example';
const ADMIN_PASSWORD = 'liaison-dev';
const INVITE_CODE = 'LAO-7K2P';

for (const p of ['.env', '../../.env']) {
  try {
    process.loadEnvFile(p);
    break;
  } catch {
    // try next
  }
}

const db = createDb();

async function main() {
  console.log('Resetting tables…');
  await db.execute(sql`
    truncate table
      grade_levels, classes, families, parents, children, guardianships, admins,
      admin_sessions, verification_codes, invitations, posts, post_translations,
      post_audiences, post_attachments, post_events, polls, poll_options,
      poll_option_translations, reactions, questions, answers, rsvps, votes,
      notifications, devices, notification_preferences, post_views, post_read_state
    restart identity cascade
  `);

  // --- grade levels: the French ladder ---
  const gradeRows = [
    ['maternelle', 'ps', 'PS'],
    ['maternelle', 'ms', 'MS'],
    ['maternelle', 'gs', 'GS'],
    ['primaire', 'cp', 'CP'],
    ['primaire', 'ce1', 'CE1'],
    ['primaire', 'ce2', 'CE2'],
    ['primaire', 'cm1', 'CM1'],
    ['primaire', 'cm2', 'CM2'],
    ['college', '6e', '6ᵉ'],
    ['college', '5e', '5ᵉ'],
    ['college', '4e', '4ᵉ'],
    ['college', '3e', '3ᵉ'],
    ['lycee', '2nde', '2ⁿᵈᵉ'],
    ['lycee', '1re', '1ʳᵉ'],
    ['lycee', 'tle', 'Tle'],
  ] as const;
  const grades = await db
    .insert(s.gradeLevels)
    .values(gradeRows.map(([stage, code, label], i) => ({ stage, code, label, position: i + 1 })))
    .returning({ id: s.gradeLevels.id, code: s.gradeLevels.code });
  const gradeId = (code: string) => grades.find((g) => g.code === code)!.id;

  // --- classes (from the mockup) ---
  const year = '2025-2026';
  const [cm1a, , sixB] = await db
    .insert(s.classes)
    .values([
      { gradeLevelId: gradeId('cm1'), section: 'A', label: 'CM1 A', academicYear: year, teacherName: 'Mme Dubois' },
      { gradeLevelId: gradeId('cm1'), section: 'B', label: 'CM1 B', academicYear: year },
      { gradeLevelId: gradeId('6e'), section: 'B', label: '6ᵉ B', academicYear: year, teacherName: 'M. Phong' },
    ])
    .returning({ id: s.classes.id });

  // --- the Sisombat family ---
  const [family] = await db.insert(s.families).values({ name: 'Famille Sisombat' }).returning({ id: s.families.id });
  const [parent] = await db
    .insert(s.parents)
    .values({
      familyId: family!.id,
      fullName: 'Souphaphone Sisombat',
      email: 'souphaphone.sisombat@example.com',
      phone: '+856 20 5512 3480',
      preferredLocale: 'fr',
    })
    .returning({ id: s.parents.id });
  const kids = await db
    .insert(s.children)
    .values([
      { familyId: family!.id, classId: cm1a!.id, firstName: 'Léa', lastName: 'Sisombat', birthYear: 2015 },
      { familyId: family!.id, classId: sixB!.id, firstName: 'Hugo', lastName: 'Sisombat', birthYear: 2013 },
    ])
    .returning({ id: s.children.id });
  await db.insert(s.guardianships).values(kids.map((k) => ({ parentId: parent!.id, childId: k.id })));

  // --- a second, un-onboarded family with a pending invitation (onboarding demo) ---
  const [martinFamily] = await db
    .insert(s.families)
    .values({ name: 'Famille Martin' })
    .returning({ id: s.families.id });
  await db.insert(s.children).values([
    { familyId: martinFamily!.id, classId: cm1a!.id, firstName: 'Emma', lastName: 'Martin', birthYear: 2015 },
  ]);
  await db.insert(s.invitations).values({
    familyId: martinFamily!.id,
    code: INVITE_CODE,
    parentFullName: 'Claire Martin',
    email: 'claire.martin@example.com',
    status: 'pending',
    sentAt: new Date(),
  });

  // --- APE Bureau admin ---
  const [admin] = await db
    .insert(s.admins)
    .values({
      fullName: 'Bureau APE',
      email: ADMIN_EMAIL,
      passwordHash: hashPassword(ADMIN_PASSWORD),
      role: 'admin',
    })
    .returning({ id: s.admins.id });

  // --- a published annonce, an event, and a poll ---
  const [annonce] = await db
    .insert(s.posts)
    .values({ authorAdminId: admin!.id, type: 'annonce', status: 'published', publishedAt: new Date() })
    .returning({ id: s.posts.id });
  await db.insert(s.postTranslations).values({
    postId: annonce!.id,
    locale: 'fr',
    title: 'Vente de gâteaux 🧁',
    subtitle: '20 juin · sortie des classes · préau',
    body: "Chers parents, l'APE organise une vente de gâteaux à la sortie des classes. Venez nombreux soutenir les projets de l'année !",
  });
  await db.insert(s.postAudiences).values({ postId: annonce!.id, scope: 'school' });
  await db.insert(s.postAttachments).values({ postId: annonce!.id, kind: 'image', url: 'https://example.com/vente-gateaux.jpg', label: 'Affiche' });

  const [event] = await db
    .insert(s.posts)
    .values({ authorAdminId: admin!.id, type: 'evenement', status: 'published', publishedAt: new Date() })
    .returning({ id: s.posts.id });
  await db.insert(s.postTranslations).values({
    postId: event!.id,
    locale: 'fr',
    title: 'Café au Jardin ☕',
    subtitle: "Vend. 08h00 · Jardin de l'école · café offert",
    body: "L'APE vous invite — toutes les familles — à un café convivial dans le jardin de l'école.",
  });
  await db.insert(s.postEvents).values({ postId: event!.id, startsAt: new Date('2026-06-24T01:00:00Z'), location: "Jardin de l'école", allowRsvp: true });
  await db.insert(s.postAudiences).values({ postId: event!.id, scope: 'school' });

  const [survey] = await db
    .insert(s.posts)
    .values({ authorAdminId: admin!.id, type: 'sondage', status: 'published', publishedAt: new Date() })
    .returning({ id: s.posts.id });
  await db.insert(s.postTranslations).values({
    postId: survey!.id,
    locale: 'fr',
    title: "Assemblée Générale de l'APE : quelle date ?",
    body: 'Choisissez le créneau qui vous convient le mieux.',
  });
  await db.insert(s.postAudiences).values({ postId: survey!.id, scope: 'school' });
  const [poll] = await db
    .insert(s.polls)
    .values({ postId: survey!.id, closesAt: new Date('2026-06-28T17:00:00Z'), isAnonymous: true })
    .returning({ id: s.polls.id });
  const options = await db
    .insert(s.pollOptions)
    .values([{ pollId: poll!.id, position: 1 }, { pollId: poll!.id, position: 2 }, { pollId: poll!.id, position: 3 }])
    .returning({ id: s.pollOptions.id });
  const optionLabels = ['Mardi 1ᵉʳ juil. · 18h30', 'Jeudi 3 juil. · 19h00', 'Samedi 5 juil. · 10h00'];
  await db
    .insert(s.pollOptionTranslations)
    .values(options.map((o, i) => ({ optionId: o.id, locale: 'fr' as const, label: optionLabels[i]! })));

  console.log('Seed complete:');
  console.log(`  ${grades.length} grade levels, 3 classes, 2 families, 1 parent, 3 children`);
  console.log('  1 admin, 3 posts (annonce, event, poll), 1 pending invitation');
  console.log('');
  console.log('  Admin login:   ', ADMIN_EMAIL, '/', ADMIN_PASSWORD);
  console.log('  Parent invite: ', INVITE_CODE, '(email claire.martin@example.com)');
}

main()
  .then(() => process.exit(0))
  .catch((err: unknown) => {
    console.error(err);
    process.exit(1);
  });
