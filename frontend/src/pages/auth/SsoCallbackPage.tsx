import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';

const SSO_CALLBACK_TIMEOUT_MS = 10_000;

export function SsoCallbackPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setError('Sign-in timed out. Please try again.');
    }, SSO_CALLBACK_TIMEOUT_MS);

    try {
      const hash = window.location.hash.substring(1);
      // Clear hash immediately to prevent token leakage via browser history
      window.history.replaceState(null, '', '/auth/sso/callback');

      const params = new URLSearchParams(hash);
      const accessToken = params.get('accessToken');
      const refreshToken = params.get('refreshToken');

      if (!accessToken || !refreshToken) {
        clearTimeout(timeoutId);
        setError('Missing authentication tokens. Please try again.');
        return;
      }

      // Validate JWT structure
      const parts = accessToken.split('.');
      if (parts.length !== 3) {
        clearTimeout(timeoutId);
        setError('Invalid token format. Please try again.');
        return;
      }

      const payload = JSON.parse(atob(parts[1]));
      if (!payload.sub || !payload.email || !payload.orgId) {
        clearTimeout(timeoutId);
        setError('Incomplete token data. Please try again.');
        return;
      }

      // Validate token is not expired
      if (payload.exp && payload.exp * 1000 < Date.now()) {
        clearTimeout(timeoutId);
        setError('Authentication token has expired. Please try again.');
        return;
      }

      login({
        accessToken,
        refreshToken,
        tokenType: 'Bearer',
        userId: payload.sub,
        email: payload.email,
        displayName: payload.email,
        organizationId: payload.orgId,
        permissions: payload.permissions || [],
      });

      clearTimeout(timeoutId);
      navigate('/', { replace: true });
    } catch {
      clearTimeout(timeoutId);
      setError('Failed to process SSO authentication. Please try again.');
    }

    return () => clearTimeout(timeoutId);
  }, [login, navigate]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--oqh-page)]">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-2xl shadow-sm border border-[var(--oqh-border)] p-8 text-center">
            <div className="text-red-500 text-4xl mb-4">!</div>
            <h2 className="text-lg font-semibold text-[var(--oqh-text)] mb-2">Authentication Error</h2>
            <p className="text-sm text-[var(--oqh-text-muted)] mb-6">{String(error)}</p>
            <a
              href="/login"
              className="inline-block px-6 py-2.5 bg-[var(--oqh-primary)] text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
            >
              Back to Login
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--oqh-page)]">
      <div className="text-center">
        <div className="animate-spin h-8 w-8 border-4 border-[var(--oqh-primary)] border-t-transparent rounded-full mx-auto mb-4" />
        <p className="text-sm text-[var(--oqh-text-muted)]">Completing sign-in...</p>
      </div>
    </div>
  );
}
