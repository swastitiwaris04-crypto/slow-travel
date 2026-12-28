'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, useAuth } from '../authContext';
import { rupee, useToast } from '../ui';

const TABS = ['pending', 'accepted', 'rejected'];
const LABEL = { rental: 'Home', tutor: 'Tutor', club: 'Club' };

export default function Requests() {
  const { user, loading } = useAuth();
  const toast = useToast();
  const [list, setList] = useState(null);
  const [tab, setTab] = useState('pending');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  function load() {
    const token = localStorage.getItem('token');
    return api('/provider/requests', { token })
      .then(setList)
      .catch(err => setError(err.message));
  }

  useEffect(() => {
    if (!user?.roles?.includes('provider')) return;
    const token = localStorage.getItem('token');
    api('/provider/requests', { token }).then(setList).catch(err => setError(err.message));
  }, [user]);

  async function answer(item, status) {
    const key = item.bookingId + item.type;
    setBusy(key + status);
    try {
      await api(`/provider/requests/${item.bookingId}/${item.type}`, {
        method: 'PATCH',
        token: localStorage.getItem('token'),
        body: { status }
      });
      toast(status === 'accepted' ? 'Accepted. Their email is now visible.' : 'Request declined.');
      await load();
    } catch (err) {
      toast(err.message, 'bad');
    } finally {
      setBusy('');
    }
  }

  function onTabKey(e) {
    const index = TABS.indexOf(tab);
    if (e.key === 'ArrowRight') setTab(TABS[(index + 1) % TABS.length]);
    if (e.key === 'ArrowLeft') setTab(TABS[(index - 1 + TABS.length) % TABS.length]);
  }

  if (loading || (user?.roles?.includes('provider') && !list && !error)) {
    return <main id="main" className="page"><div className="wrap"><div className="skel card" /></div></main>;
  }
  if (!user?.roles?.includes('provider')) {
    return (
      <main id="main" className="page"><div className="narrow panel">
        <h1>Booking requests</h1>
        <p className="lede" style={{ margin: '8px 0 16px' }}>This inbox is for host accounts.</p>
        <Link href={user ? '/' : '/login'} className="btn dark">{user ? 'Back home' : 'Log in'}</Link>
      </div></main>
    );
  }

  const shown = (list || []).filter(item => item.status === tab);

  return (
    <main id="main" className="page">
      <div className="wrap">
        <p className="eyebrow">Host</p>
        <h1>Booking requests</h1>
        <p className="lede">Accept or decline your part. The traveler&apos;s email appears only after you accept.</p>
        {error && <p className="fielderr" role="alert">{error}</p>}
        <div className="tabs" role="tablist" aria-label="Request status" onKeyDown={onTabKey}>
          {TABS.map(name => (
            <button key={name} role="tab" className={'tab' + (tab === name ? ' on' : '')} aria-selected={tab === name} onClick={() => setTab(name)}>
              {name}
            </button>
          ))}
        </div>
        <div className="inbox" role="tabpanel">
          {shown.length === 0 && (
            <div className="empty">
              {tab === 'pending' && 'No requests waiting. New ones will land here.'}
              {tab === 'accepted' && 'You have not accepted a request yet.'}
              {tab === 'rejected' && 'No declined requests.'}
            </div>
          )}
          {shown.map(item => (
            <article key={item.bookingId + item.type} className="request">
              <div>
                <strong>{item.traveler || 'Traveler'}</strong>
                <p>{item.title}</p>
                <p className="muted">
                  {LABEL[item.type] || item.type} · {item.city} · {item.months} month{item.months > 1 ? 's' : ''} · {rupee(item.monthlyPrice * item.months)}
                </p>
                {item.travelerEmail && <p>Email: {item.travelerEmail}</p>}
              </div>
              {item.status === 'pending' ? (
                <div className="actions">
                  <button className="btn teal small" disabled={!!busy} onClick={() => answer(item, 'accepted')}>
                    {busy === item.bookingId + item.type + 'accepted' ? 'Saving...' : 'Accept'}
                  </button>
                  <button className="btn danger small" disabled={!!busy} onClick={() => answer(item, 'rejected')}>
                    {busy === item.bookingId + item.type + 'rejected' ? 'Saving...' : 'Reject'}
                  </button>
                </div>
              ) : <span className={'badge ' + item.status}>{item.status}</span>}
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
