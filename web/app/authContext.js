'use client';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ADMIN_ROLES, isAdminStaff } from '../lib/roleHome';

export { ADMIN_ROLES, isAdminStaff };
export const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
export const API_ORIGIN = API.replace(/\/api\/?$/, '');

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

const CmsCtx = createContext({ settings: null, refreshSite: () => {} });
export const useSite = () => useContext(CmsCtx);

export async function api(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(API + path, {
    method,
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` })
    },
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong');
  return data;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const token = localStorage.getItem('token');
    if (!token) {
      queueMicrotask(() => { if (active) setLoading(false); });
      return () => { active = false; };
    }
    api('/auth/me', { token })
      .then(d => { if (active) setUser(d.user); })
      .catch(() => {
        localStorage.removeItem('token');
        if (active) setUser(null);
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const login = useCallback(data => {
    localStorage.setItem('token', data.token);
    setUser(data.user);
    setLoading(false);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    sessionStorage.removeItem('welcome_banner');
    setUser(null);
    setLoading(false);
  }, []);

  return (
    <AuthCtx.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthCtx.Provider>
  );
}

export function CmsProvider({ children }) {
  const [site, setSite] = useState({ settings: null, contact: null });

  const refreshSite = useCallback(() => {
    return api('/cms/bootstrap')
      .then(d => setSite({ settings: d.settings || null, contact: d.contact || null }))
      .catch(() => {});
  }, []);

  useEffect(() => {
    refreshSite();
  }, [refreshSite]);

  return (
    <CmsCtx.Provider value={{ ...site, refreshSite }}>
      {children}
    </CmsCtx.Provider>
  );
}
