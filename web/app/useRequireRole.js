'use client';
import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from './authContext';
import { homeFor } from '../lib/roleHome';

/**
 * Client-side route guard.
 * - Never redirects while auth is loading.
 * - Unauthenticated users are redirected to /login?next=<currentPath>.
 * - Users without a required role are redirected to their own role home.
 */
export function useRequireRole(allowedRoles = []) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const rolesKey = allowedRoles.join(',');

  const hasAccess = Boolean(
    user && (allowedRoles.length === 0 || allowedRoles.some(r => (user.roles || []).includes(r)))
  );

  useEffect(() => {
    if (loading) return;
    if (!user) {
      const next = pathname && pathname !== '/' ? `?next=${encodeURIComponent(pathname)}` : '';
      router.replace(`/login${next}`);
      return;
    }
    if (allowedRoles.length > 0 && !allowedRoles.some(r => (user.roles || []).includes(r))) {
      router.replace(homeFor(user));
    }
  }, [loading, user, pathname, router, rolesKey]); // eslint-disable-line react-hooks/exhaustive-deps

  return { user, loading, allowed: !loading && hasAccess };
}

/**
 * Redirects already-authenticated users away from /login or /register to their role home.
 * Pass skip = true while an auth submit is actively handling navigation.
 */
export function useRedirectIfAuthed(skipRef) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading || !user || skipRef?.current) return;
    router.replace(homeFor(user));
  }, [loading, user, router, skipRef]);

  return { user, loading };
}

export function GuardSkeleton() {
  return (
    <main id="main" className="page">
      <div className="wrap stack">
        <div className="skel h" style={{ width: '28%' }} />
        <div className="skel tile" />
        <div className="skel card" />
      </div>
    </main>
  );
}
