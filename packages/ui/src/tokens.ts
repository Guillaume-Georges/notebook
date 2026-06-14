/**
 * Design tokens — derived from the mockup (mockups/school-app-v1.html, §01 Système).
 * The brand blue is exact; state/audience colors are placeholders to refine against
 * the mockup HTML in Phase 1. Keep this the single source of truth for design values.
 */

export const colors = {
  /** Primary brand blue — exact from the mockup. */
  brand: '#2E4BD8',

  /** Semantic states (refine from mockup). */
  read: '#2E4BD8',
  presence: '#16A34A',
  alert: '#DC2626',

  ink: '#11161F',
  muted: '#6B7280',
  surface: '#FFFFFF',
  background: '#F5F6F8',
  border: '#E5E7EB',
} as const;

/** Color per audience level (placeholder palette — refine from mockup). */
export const audienceColors = {
  maternelle: '#F59E0B',
  primaire: '#2E4BD8',
  college: '#7C3AED',
  lycee: '#0EA5E9',
  ecole: '#11161F',
} as const;

export const fonts = {
  /** Titles & interface. */
  sans: "'Hanken Grotesk', system-ui, -apple-system, sans-serif",
  /** Data, labels, percentages. */
  mono: "'Space Mono', ui-monospace, monospace",
} as const;
