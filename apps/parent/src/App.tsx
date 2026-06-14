import { colors, fonts } from '@liaison/ui/tokens';
import { useEffect, useState } from 'react';
import { clearToken, getToken } from './auth';
import { Home } from './screens/Home';
import { Onboarding } from './screens/Onboarding';
import { trpc } from './trpc';

/** Auth gate. No token → onboarding. Token → `parent.me`: success shows the app,
 *  an error means the token is stale (cleared → back to onboarding). */
export function App() {
  const [token, setTokenState] = useState<string | null>(getToken());
  const [expired, setExpired] = useState(false);
  const utils = trpc.useUtils();
  const me = trpc.parent.me.useQuery(undefined, { enabled: !!token, retry: false });

  // Stale/invalid token → drop it, flag the expiry, and return to onboarding.
  useEffect(() => {
    if (token && me.isError) {
      clearToken();
      setTokenState(null);
      setExpired(true);
    }
  }, [token, me.isError]);

  function handleAuthenticated(newToken: string) {
    setExpired(false);
    setTokenState(newToken);
    void utils.parent.me.invalidate();
  }

  function handleLogout() {
    clearToken();
    setTokenState(null);
    setExpired(false);
    utils.parent.me.reset();
  }

  if (!token) {
    return <Onboarding onAuthenticated={handleAuthenticated} expired={expired} />;
  }
  if (me.data) {
    return <Home me={me.data} onLogout={handleLogout} />;
  }
  return <Splash />;
}

function Splash() {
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
