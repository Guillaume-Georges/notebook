import { colors, fonts } from '@liaison/ui/tokens';
import type { CSSProperties, ReactNode } from 'react';

/** Centered phone-width column. The parent app is Android-first; on the web dev
 *  surface we frame it to a phone width so layouts match the mockups. */
export function PhoneShell({ children }: { children: ReactNode }) {
  return (
    <div style={{ minHeight: '100%', display: 'grid', justifyItems: 'center', fontFamily: fonts.sans }}>
      <div
        style={{
          width: '100%',
          maxWidth: 400,
          minHeight: '100%',
          background: colors.background,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {children}
      </div>
    </div>
  );
}

export function BrandBadge({ size = 36 }: { size?: number }) {
  return (
    <span
      style={{
        display: 'grid',
        placeItems: 'center',
        width: size,
        height: size,
        borderRadius: size * 0.28,
        background: colors.brand,
        color: '#fff',
        fontWeight: 700,
        fontSize: size * 0.5,
      }}
    >
      L
    </span>
  );
}

export function PrimaryButton({
  children,
  onClick,
  type = 'button',
  disabled = false,
}: {
  children: ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
}) {
  return (
    <button type={type} onClick={onClick} disabled={disabled} style={primaryButtonStyle(disabled)}>
      {children}
    </button>
  );
}

export function ChildRow({
  firstName,
  lastName,
  classLabel,
}: {
  firstName: string;
  lastName: string;
  classLabel: string | null;
}) {
  const initials = `${firstName[0] ?? ''}${lastName[0] ?? ''}`.toUpperCase();
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0' }}>
      <span
        style={{
          display: 'grid',
          placeItems: 'center',
          width: 34,
          height: 34,
          borderRadius: 17,
          background: '#EEF1FE',
          color: colors.brand,
          fontSize: 12,
          fontWeight: 700,
        }}
      >
        {initials}
      </span>
      <span style={{ flex: 1, fontWeight: 500 }}>
        {firstName} {lastName}
      </span>
      {classLabel && (
        <span
          style={{
            fontSize: 12,
            fontWeight: 600,
            color: colors.brand,
            background: '#EEF1FE',
            padding: '3px 9px',
            borderRadius: 8,
          }}
        >
          {classLabel}
        </span>
      )}
    </div>
  );
}

export const card: CSSProperties = {
  background: colors.surface,
  border: `1px solid ${colors.border}`,
  borderRadius: 16,
  padding: 20,
};

export const inputStyle: CSSProperties = {
  width: '100%',
  padding: '12px 14px',
  borderRadius: 12,
  border: `1px solid ${colors.border}`,
  fontSize: 15,
  fontFamily: fonts.sans,
  outlineColor: colors.brand,
  background: colors.surface,
};

export const label: CSSProperties = {
  display: 'block',
  fontSize: 12,
  fontWeight: 600,
  color: colors.muted,
  textTransform: 'uppercase',
  letterSpacing: 0.4,
  marginBottom: 6,
};

function primaryButtonStyle(disabled: boolean): CSSProperties {
  return {
    width: '100%',
    padding: '14px 16px',
    borderRadius: 12,
    border: 'none',
    background: colors.brand,
    color: '#fff',
    fontSize: 16,
    fontWeight: 600,
    fontFamily: fonts.sans,
    cursor: disabled ? 'default' : 'pointer',
    opacity: disabled ? 0.6 : 1,
  };
}
