'use client';
import { Suspense, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { api, useAuth } from '../authContext';
import { useRedirectIfAuthed, GuardSkeleton } from '../useRequireRole';
import { homeFor, safeNext } from '../../lib/roleHome';

function LoginInner() {
  const { login } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const justAuthedRef = useRef(false);
  const { user, loading } = useRedirectIfAuthed(justAuthedRef);

  const [form, setForm] = useState({ email: '', password: '' });
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (loading || (user && !busy)) {
    return <GuardSkeleton />;
  }

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      const data = await api('/auth/login', { method: 'POST', body: form });
      justAuthedRef.current = true;
      login(data);
      const next = safeNext(searchParams.get('next'));
      router.replace(next || homeFor(data.user));
    } catch (err) {
      justAuthedRef.current = false;
      setError(err.message || 'That email or password did not match.');
      setBusy(false);
    }
  }

  return (
    <div className="split">
      <aside className="splitphoto" aria-hidden="true">
        <p>Welcome back. Your city can wait a little longer.</p>
      </aside>
      <main id="main" className="splitform">
        <div className="inner">
          <p className="eyebrow">Account</p>
          <h1>Log in</h1>
          <p className="lede" style={{ margin: '8px 0 18px' }}>Travelers, hosts, and the Admin Department all use this door.</p>
          <form onSubmit={submit} className="stack" noValidate>
            <div className="field">
              <label htmlFor="email">Email</label>
              <input id="email" type="email" autoComplete="email" inputMode="email" required value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <div className="pw">
                <input id="password" type={show ? 'text' : 'password'} autoComplete="current-password" required value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })} />
                <button type="button" className="toggle" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(v => !v)}>
                  {show ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
            {error && <p className="fielderr" role="alert">{error}</p>}
            <button className="btn dark block" disabled={busy} aria-busy={busy}>{busy ? 'Logging in...' : 'Log in'}</button>
          </form>
          <p style={{ marginTop: 16 }}>New here? <Link href="/register">Create an account</Link></p>
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<GuardSkeleton />}>
      <LoginInner />
    </Suspense>
  );
}
