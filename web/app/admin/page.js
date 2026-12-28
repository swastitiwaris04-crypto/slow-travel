'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, useAuth } from '../authContext';
import { rupee, useToast } from '../ui';

const TABS = ['pending', 'approved', 'rejected'];
const LABEL = { rental: 'home', tutor: 'tutoring', club: 'club' };

export default function Admin() {
  const { user, loading } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState('pending');
  const [list, setList] = useState(null);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  function load(nextTab = tab) {
    const token = localStorage.getItem('token');
    setError('');
    api(`/admin/providers?status=${nextTab}`, { token }).then(setList).catch(err => setError(err.message));
    api('/admin/stats', { token }).then(setStats).catch(() => {});
  }

  useEffect(() => {
    if (!user?.roles?.includes('admin')) return;
    const token = localStorage.getItem('token');
    api(`/admin/providers?status=${tab}`, { token }).then(setList).catch(err => setError(err.message));
    api('/admin/stats', { token }).then(setStats).catch(() => {});
  }, [user, tab]);

  async function setStatus(provider, status) {
    setBusy(provider._id + status);
    try {
      await api(`/admin/providers/${provider._id}`, {
        method: 'PATCH',
        token: localStorage.getItem('token'),
        body: { status }
      });
      toast(status === 'approved' ? `${provider.user?.name || 'Host'} approved.` : `${provider.user?.name || 'Host'} declined.`);
      load();
    } catch (err) {
      toast(err.message, 'bad');
    } finally {
      setBusy('');
    }
  }

  function onTabKey(e) {
    const index = TABS.indexOf(tab);
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      const next = e.key === 'ArrowRight' ? (index + 1) % TABS.length : (index - 1 + TABS.length) % TABS.length;
      setList(null);
      setTab(TABS[next]);
    }
  }

  if (loading) {
    return <main id="main" className="page"><div className="wrap"><div className="skel tile" /></div></main>;
  }
  if (!user?.roles?.includes('admin')) {
    return (
      <main id="main" className="page"><div className="narrow panel">
        <h1>Admin</h1>
        <p className="lede" style={{ margin: '8px 0 16px' }}>This page is only for the admin account.</p>
        <Link href={user ? '/' : '/login'} className="btn dark">{user ? 'Back home' : 'Log in'}</Link>
      </div></main>
    );
  }

  return (
    <main id="main" className="page">
      <div className="wrap">
        <p className="eyebrow">Admin</p>
        <h1>Hosts and numbers</h1>
        {stats ? (
          <div className="stats">
            <div className="stat"><strong>{stats.bookings}</strong><span>Bookings</span></div>
            <div className="stat"><strong>{rupee(stats.volume)}</strong><span>Booking value</span></div>
            <div className="stat"><strong>{rupee(stats.commission)}</strong><span>Commission</span></div>
            <div className="stat"><strong>{stats.pendingProviders}</strong><span>Awaiting approval</span></div>
          </div>
        ) : <div className="skel tile" />}

        <div className="tabs" role="tablist" aria-label="Provider status" onKeyDown={onTabKey}>
          {TABS.map(name => (
            <button key={name} role="tab" className={'tab' + (tab === name ? ' on' : '')} aria-selected={tab === name}
              onClick={() => { setList(null); setTab(name); }}>
              {name}
            </button>
          ))}
        </div>
        {error && <p className="fielderr" role="alert">{error}</p>}
        {!list && !error && <div className="skel card" />}
        {list?.length === 0 && <p className="empty">No {tab} hosts.</p>}
        <div className="inbox">
          {list?.map(provider => (
            <article key={provider._id} className="request">
              <div>
                <strong>{provider.user?.name}</strong>
                <span className={'badge ' + provider.status} style={{ marginLeft: 8 }}>{provider.status}</span>
                <p className="muted">{provider.user?.email}</p>
                <p className="muted">{provider.city} · {provider.phone} · offers {(provider.services || []).map(service => LABEL[service] || service).join(', ')}</p>
                {provider.bio && <p>{provider.bio}</p>}
              </div>
              <div className="actions">
                {provider.status !== 'approved' && (
                  <button className="btn teal small" disabled={!!busy} onClick={() => setStatus(provider, 'approved')}>
                    {busy === provider._id + 'approved' ? 'Saving...' : 'Approve'}
                  </button>
                )}
                {provider.status !== 'rejected' && (
                  <button className="btn danger small" disabled={!!busy} onClick={() => setStatus(provider, 'rejected')}>
                    {busy === provider._id + 'rejected' ? 'Saving...' : 'Reject'}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
