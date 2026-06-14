import { colors, fonts } from '@liaison/ui/tokens';
import { useState } from 'react';
import type { ParentMe } from '../trpc';
import { BrandBadge, PhoneShell } from './kit';
import { Profile } from './Profile';

type Tab = 'fil' | 'notifs' | 'profil';

/** Authenticated parent app. Phase 2 ships the Profil tab + the navigation
 *  frame; the feed (Phase 3) and notifications center (Phase 4) are stubs. */
export function Home({ me, onLogout }: { me: ParentMe; onLogout: () => void }) {
  const [tab, setTab] = useState<Tab>('profil');

  return (
    <PhoneShell>
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {tab === 'fil' && <Placeholder title="Fil d'actualité" phase="Phase 3" />}
        {tab === 'notifs' && <Placeholder title="Notifications" phase="Phase 4" />}
        {tab === 'profil' && <Profile me={me} onLogout={onLogout} />}
      </div>

      <nav
        style={{
          display: 'flex',
          borderTop: `1px solid ${colors.border}`,
          background: colors.surface,
        }}
      >
        <TabButton label="Fil" active={tab === 'fil'} onClick={() => setTab('fil')} />
        <TabButton label="Notifs" active={tab === 'notifs'} onClick={() => setTab('notifs')} />
        <TabButton label="Profil" active={tab === 'profil'} onClick={() => setTab('profil')} />
      </nav>
    </PhoneShell>
  );
}

function Placeholder({ title, phase }: { title: string; phase: string }) {
  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
        <BrandBadge size={28} />
        <strong style={{ fontSize: 18 }}>liaison</strong>
      </div>
      <h1 style={{ fontSize: 22 }}>{title}</h1>
      <p style={{ color: colors.muted }}>Arrive en {phase}.</p>
    </div>
  );
}

function TabButton({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{
        flex: 1,
        padding: '12px 0 18px',
        border: 'none',
        background: 'none',
        cursor: 'pointer',
        fontFamily: fonts.sans,
        fontSize: 13,
        fontWeight: active ? 700 : 500,
        color: active ? colors.brand : colors.muted,
      }}
    >
      {label}
    </button>
  );
}
