import { colors, fonts } from '@liaison/ui/tokens';
import { useTranslation } from 'react-i18next';
import { trpc } from './trpc';

export function App() {
  const { t } = useTranslation();
  const ping = trpc.health.ping.useQuery();
  const dbCheck = trpc.health.db.useQuery();

  return (
    <main style={{ fontFamily: fonts.sans, maxWidth: 420, margin: '0 auto', padding: 24 }}>
      <h1 style={{ color: colors.brand }}>Liaison</h1>
      <p style={{ color: colors.muted }}>
        {t('surface')} · {t('skeleton')}
      </p>

      <h2>API</h2>
      <pre style={{ fontFamily: fonts.mono, background: colors.background, padding: 12 }}>
        {ping.isLoading ? '…' : JSON.stringify(ping.data, null, 2)}
      </pre>

      <h2>DB (Neon)</h2>
      <pre style={{ fontFamily: fonts.mono, background: colors.background, padding: 12 }}>
        {dbCheck.isLoading
          ? '…'
          : dbCheck.error
            ? `Not connected yet — set DATABASE_URL. (${dbCheck.error.message})`
            : JSON.stringify(dbCheck.data, null, 2)}
      </pre>
    </main>
  );
}
