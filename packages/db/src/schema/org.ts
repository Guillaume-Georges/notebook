import { integer, pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { primaryId, timestamps } from './columns';
import { stageEnum } from './enums';

/** Grade levels of the French system: PS…GS, CP…CM2, 6ᵉ…3ᵉ, 2ⁿᵈᵉ…Tle. */
export const gradeLevels = pgTable('grade_levels', {
  id: primaryId(),
  stage: stageEnum('stage').notNull(),
  code: text('code').notNull().unique(), // 'cm1', '6e', '2nde'
  label: text('label').notNull(), // 'CM1', '6ᵉ'
  position: integer('position').notNull(), // ordering across the school
  ...timestamps(),
});

/** A concrete class: a grade + section, for one academic year. */
export const classes = pgTable('classes', {
  id: primaryId(),
  gradeLevelId: uuid('grade_level_id')
    .notNull()
    .references(() => gradeLevels.id),
  section: text('section'), // 'A', 'B', or null when a grade has a single class
  label: text('label').notNull(), // 'CM1 A'
  academicYear: text('academic_year').notNull(), // '2025-2026'
  teacherName: text('teacher_name'),
  ...timestamps(),
});
