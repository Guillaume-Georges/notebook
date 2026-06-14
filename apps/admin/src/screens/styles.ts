// Shared console form/control styles — one definition for inputs, labels, cards
// and the primary button, used across Login and Invitations (and future Phase 6
// screens). Mirrors the parent app's kit.tsx role.

import { colors, fonts } from '@liaison/ui/tokens';
import type { CSSProperties } from 'react';

export const card: CSSProperties = {
  background: colors.surface,
  border: `1px solid ${colors.border}`,
  borderRadius: 14,
  padding: 20,
};

export const fieldLabel: CSSProperties = {
  display: 'block',
  fontSize: 12,
  fontWeight: 600,
  color: colors.muted,
  marginBottom: 6,
};

export const input: CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: 10,
  border: `1px solid ${colors.border}`,
  fontSize: 14,
  fontFamily: fonts.sans,
  background: colors.surface,
  outlineColor: colors.brand,
};

export const primaryButton: CSSProperties = {
  padding: '10px 16px',
  borderRadius: 10,
  border: 'none',
  background: colors.brand,
  color: '#fff',
  fontSize: 14,
  fontWeight: 600,
  fontFamily: fonts.sans,
  cursor: 'pointer',
};
