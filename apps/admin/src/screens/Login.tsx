import { colors, fonts } from '@liaison/ui/tokens';
import { useState, type FormEvent } from 'react';
import { trpc } from '../trpc';

/** APE Bureau sign-in. On success the session cookie is set and `admin.me`
 *  is invalidated, which flips the app to the authenticated shell. */
export function Login() {
  const utils = trpc.useUtils();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const login = trpc.admin.login.useMutation({
    onSuccess: () => utils.admin.me.invalidate(),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    login.mutate({ email, password });
  }

  return (
    <div
      style={{
        minHeight: '100%',
        display: 'grid',
        placeItems: 'center',
        fontFamily: fonts.sans,
        padding: 24,
      }}
    >
      <form
        onSubmit={onSubmit}
        style={{
          width: 360,
          background: colors.surface,
          border: `1px solid ${colors.border}`,
          borderRadius: 16,
          padding: 28,
          boxShadow: '0 1px 2px rgba(17,22,31,0.04)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
          <span
            style={{
              display: 'grid',
              placeItems: 'center',
              width: 32,
              height: 32,
              borderRadius: 9,
              background: colors.brand,
              color: '#fff',
              fontWeight: 700,
            }}
          >
            L
          </span>
          <strong style={{ fontSize: 18 }}>liaison</strong>
          <span style={{ color: colors.muted, fontSize: 13 }}>· Console APE</span>
        </div>

        <h1 style={{ fontSize: 20, margin: '0 0 4px' }}>Connexion</h1>
        <p style={{ color: colors.muted, fontSize: 13, margin: '0 0 20px' }}>
          Réservé au Bureau de l'APE.
        </p>

        <Field label="Email">
          <input
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={inputStyle}
          />
        </Field>
        <Field label="Mot de passe">
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={inputStyle}
          />
        </Field>

        {login.error && (
          <p style={{ color: colors.alert, fontSize: 13, margin: '4px 0 0' }}>
            {login.error.data?.code === 'UNAUTHORIZED'
              ? 'Identifiants invalides'
              : 'Une erreur est survenue'}
          </p>
        )}

        <button type="submit" disabled={login.isPending} style={buttonStyle}>
          {login.isPending ? '…' : 'Se connecter'}
        </button>
      </form>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label style={{ display: 'block', marginBottom: 14 }}>
      <span style={{ display: 'block', fontSize: 13, fontWeight: 500, marginBottom: 6 }}>
        {label}
      </span>
      {children}
    </label>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: 10,
  border: `1px solid ${colors.border}`,
  fontSize: 14,
  fontFamily: fonts.sans,
  outlineColor: colors.brand,
};

const buttonStyle: React.CSSProperties = {
  width: '100%',
  marginTop: 8,
  padding: '11px 12px',
  borderRadius: 10,
  border: 'none',
  background: colors.brand,
  color: '#fff',
  fontSize: 15,
  fontWeight: 600,
  fontFamily: fonts.sans,
  cursor: 'pointer',
};
