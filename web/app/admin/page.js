'use client';
import { useEffect, useState } from 'react';
import { api, useAuth } from '../authContext';

const TABS = ['pending', 'approved', 'rejected'];

export default function Admin() {
  const { user, loading } = useAuth();
  const [tab, setTab] = useState('pending');
  const [list, setList] = useState(null);
  const [stats, setStats] = useState(null);
  const token = () => localStorage.getItem('token');

  const load = () => {
    api(`/admin/providers?status=${tab}`, { token: token() }).then(setList);
    api('/admin/stats', { token: token() }).then(setStats);
  };
  useEffect(() => { if (user?.roles.includes('admin')) load(); }, [user, tab]);

  async function setStatus(p, status) {
    await api(`/admin/providers/${p._id}`, { method: 'PATCH', token: token(), body: { status } });
    load();
  }

  if (loading) return null;
  if (!user?.roles.includes('admin'))
    return <main className="authbox"><p>This page is for admins.</p></main>;

  return (
    <main>
      <h1>Admin</h1>
      {stats && (
        <div className="stats">
          <div><strong>{stats.bookings}</strong><span>Bookings</span></div>
          <div><strong>₹{stats.volume}</strong><span>Booking value</span></div>
          <div><strong>₹{stats.commission}</strong><span>Commission</span></div>
          <div><strong>{stats.pendingProviders}</strong><span>Awaiting approval</span></div>
        </div>
      )}

      <div className="switch tabs">
        {TABS.map(t => (
          <button key={t} className={tab === t ? 'on' : ''} onClick={() => { setList(null); setTab(t); }}>{t}</button>
        ))}
      </div>

      {!list && <p className="sub">Loading...</p>}
      {list?.length === 0 && <p className="sub">No {tab} providers.</p>}
      {list?.map(p => (
        <div key={p._id} className="listing">
          <div>
            <strong>{p.user?.name}</strong> · {p.user?.email}
            <div className="sub">{p.city} · {p.phone} · offers: {p.services.join(', ')}</div>
            {p.bio && <div className="sub">{p.bio}</div>}
          </div>
          <div className="actions">
            {p.status !== 'approved' && <button onClick={() => setStatus(p, 'approved')}>Approve</button>}
            {p.status !== 'rejected' && <button onClick={() => setStatus(p, 'rejected')}>Reject</button>}
          </div>
        </div>
      ))}
    </main>
  );
}