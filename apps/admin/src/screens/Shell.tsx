import { colors, fonts } from '@liaison/ui/tokens';
import { useState } from 'react';
import type { AdminMe } from '../trpc';
import { trpc } from '../trpc';
import { Invitations } from './Invitations';

type View = 'home' | 'invitations';

/** Authenticated console frame. Phase 2 ships auth, the nav chrome, and the
 *  Invitations tools (2.4); the dashboard / posts / families table land in Phase 6. */
export function Shell({ admin }: { admin: AdminMe }) {
  const utils = trpc.useUtils();
  const [view, setView] = useState<View>('home');
  const logout = trpc.admin.logout.useMutation({
    onSuccess: () => utils.admin.me.invalidate(),
  });

  return (
    <div style={{ display: 'flex', minHeight: '100%', fontFamily: fonts.sans }}>
      <aside
        style={{
          width: 220,
          background: colors.surface,
          borderRight: `1px solid ${colors.border}`,
          padding: '20px 14px',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 6px 20px' }}>
          <span
            style={{
              display: 'grid',
              placeItems: 'center',
              width: 30,
              height: 30,
              borderRadius: 8,
              background: colors.brand,
              color: '#fff',
              fontWeight: 700,
            }}
          >
            L
          </span>
          <strong style={{ fontSize: 17 }}>liaison</strong>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <NavItem label="Tableau de bord" active={view === 'home'} onClick={() => setView('home')} />
          <NavItem label="Invitations" active={view === 'invitations'} onClick={() => setView('invitations')} />
          <NavItem label="Posts" />
          <NavItem label="Familles" />
        </nav>

        <div style={{ marginTop: 'auto', borderTop: `1px solid ${colors.border}`, paddingTop: 14 }}>
          <div style={{ fontSize: 13, fontWeight: 600 }}>{admin.fullName}</div>
          <div style={{ fontSize: 12, color: colors.muted, marginBottom: 10 }}>{admin.email}</div>
          <button
            onClick={() => logout.mutate()}
            disabled={logout.isPending}
            style={{
              width: '100%',
              padding: '8px 10px',
              borderRadius: 8,
              border: `1px solid ${colors.border}`,
              background: colors.surface,
              color: colors.ink,
              fontSize: 13,
              fontFamily: fonts.sans,
              cursor: 'pointer',
            }}
          >
            Se déconnecter
          </button>
        </div>
      </aside>

      <main style={{ flex: 1, padding: 32, overflowY: 'auto' }}>
        {view === 'invitations' ? (
          <Invitations />
        ) : (
          <>
            <h1 style={{ fontSize: 24, margin: '0 0 6px' }}>Bonjour 👋</h1>
            <p style={{ color: colors.muted, margin: '0 0 24px' }}>
              {admin.fullName} · {admin.role === 'admin' ? 'Administrateur' : 'Membre'}
            </p>

            <div
              style={{
                background: colors.surface,
                border: `1px solid ${colors.border}`,
                borderRadius: 14,
                padding: 24,
                maxWidth: 520,
              }}
            >
              <strong>Connexion réussie.</strong>
              <p style={{ color: colors.muted, fontSize: 14, lineHeight: 1.5 }}>
                Le tableau de bord (messages à traiter, lecture moyenne, activité en direct)
                arrive en Phase 6. Les invitations sont gérées dans l'onglet Invitations.
              </p>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function NavItem({
  label,
  active = false,
  onClick,
}: {
  label: string;
  active?: boolean;
  onClick?: () => void;
}) {
  const enabled = active || !!onClick;
  return (
    <button
      onClick={onClick}
      disabled={!onClick}
      style={{
        textAlign: 'left',
        border: 'none',
        padding: '8px 10px',
        borderRadius: 8,
        fontSize: 14,
        fontFamily: fonts.sans,
        fontWeight: active ? 600 : 400,
        color: active ? colors.brand : colors.ink,
        background: active ? '#EEF1FE' : 'transparent',
        cursor: enabled ? 'pointer' : 'not-allowed',
        opacity: enabled ? 1 : 0.55,
      }}
      title={onClick || active ? undefined : 'Disponible en Phase 6'}
    >
      {label}
    </button>
  );
}
