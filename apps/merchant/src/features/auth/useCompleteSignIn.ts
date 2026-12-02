import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useSession } from '@/shared/session/useSession';

/** Stores the token and returns the user to the page that sent them to sign in. */
export function useCompleteSignIn() {
  const { signIn } = useSession();
  const navigate = useNavigate();
  const location = useLocation();

  return useCallback(
    (token: string) => {
      signIn(token);
      const from = (location.state as { from?: string } | null)?.from;
      void navigate(from?.startsWith('/cabinet') ? from : '/cabinet', { replace: true });
    },
    [signIn, navigate, location.state],
  );
}
