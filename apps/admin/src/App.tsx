import { colors, fonts } from '@liaison/ui/tokens';
import { Login } from './screens/Login';
import { Shell } from './screens/Shell';
import { trpc } from './trpc';

/** Auth gate: `admin.me` returns the admin when a valid session cookie is
 *  present (→ Shell), or 401s (→ Login). `retry: false` so an unauthenticated
 *  visitor lands on Login immediately instead of retrying the 401. */
export function App() {
  const me = trpc.admin.me.useQuery(undefined, { retry: false });

  if (me.isLoading) {
    return (
      <div
        style={{
          minHeight: '100%',
          display: 'grid',
          placeItems: 'center',
          fontFamily: fonts.sans,
          color: colors.muted,
        }}
      >
        …
      </div>
    );
  }

  return me.data ? <Shell admin={me.data} /> : <Login />;
}
