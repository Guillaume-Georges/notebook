import { colors } from '@liaison/ui/tokens';
import type { ParentMe } from '../trpc';
import { card, ChildRow, label } from './kit';

/** Profil — account & privacy (profil_page.png). The data-rights actions land
 *  in Phase 7 (privacy & hardening); shown here as the disclosed entry points. */
export function Profile({ me, onLogout }: { me: ParentMe; onLogout: () => void }) {
  const initials = me.fullName
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div style={{ padding: 24 }}>
      <h1 style={{ fontSize: 24, margin: '0 0 18px' }}>Profil</h1>

      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 22 }}>
        <span
          style={{
            display: 'grid',
            placeItems: 'center',
            width: 52,
            height: 52,
            borderRadius: 26,
            background: '#EEF1FE',
            color: colors.brand,
            fontWeight: 700,
          }}
        >
          {initials}
        </span>
        <div>
          <div style={{ fontWeight: 700, fontSize: 18 }}>{me.fullName}</div>
          <div style={{ color: colors.muted, fontSize: 13 }}>
            Parent · {me.children.length} enfant{me.children.length > 1 ? 's' : ''}
          </div>
        </div>
      </div>

      <div style={{ ...label, marginBottom: 8 }}>Coordonnées</div>
      <div style={{ ...card, marginBottom: 22, padding: 0 }}>
        <Row k="Email" v={me.email} />
        <Divider />
        <Row k="Téléphone" v={me.phone ?? '—'} />
      </div>

      <div style={{ ...label, marginBottom: 8 }}>Mes enfants</div>
      <div style={{ ...card, marginBottom: 8 }}>
        {me.children.map((c) => (
          <ChildRow key={c.id} firstName={c.firstName} lastName={c.lastName} classLabel={c.classLabel} />
        ))}
      </div>
      <p style={{ color: colors.muted, fontSize: 12, margin: '0 0 22px' }}>
        L'inscription des enfants est gérée par l'école.
      </p>

      <div style={{ ...label, marginBottom: 8 }}>Confidentialité & compte</div>
      <div style={{ ...card, marginBottom: 22, padding: 0 }}>
        <ActionRow text="Télécharger mes données" />
        <Divider />
        <ActionRow text="Supprimer mes données personnelles" danger />
        <Divider />
        <ActionRow text="Supprimer mon compte" danger />
      </div>
      <p style={{ color: colors.muted, fontSize: 12, margin: '0 0 22px' }}>
        La suppression est définitive et efface vos réactions, réponses et messages.
        (Disponible en Phase 7.)
      </p>

      <button onClick={onLogout} style={logoutStyle}>
        Se déconnecter
      </button>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '14px 18px' }}>
      <span style={{ color: colors.muted, fontSize: 14 }}>{k}</span>
      <span style={{ fontWeight: 600, fontSize: 14 }}>{v}</span>
    </div>
  );
}

function ActionRow({ text, danger = false }: { text: string; danger?: boolean }) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        padding: '14px 18px',
        color: danger ? colors.alert : colors.ink,
        fontWeight: 500,
        fontSize: 14,
        opacity: 0.55,
        cursor: 'not-allowed',
      }}
      title="Disponible en Phase 7"
    >
      <span>{text}</span>
      <span>›</span>
    </div>
  );
}

function Divider() {
  return <div style={{ height: 1, background: colors.border }} />;
}

const logoutStyle = {
  width: '100%',
  padding: '12px 16px',
  borderRadius: 12,
  border: `1px solid ${colors.border}`,
  background: colors.surface,
  color: colors.ink,
  fontSize: 15,
  fontWeight: 600,
  cursor: 'pointer',
} as const;
