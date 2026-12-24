'use client';
import { useEffect, useState } from 'react';
import { api, useAuth } from '../authContext';

export default function Requests() {
  const { user, loading } = useAuth();
  const [list, setList] = useState(null);
  const token = () => localStorage.getItem('token');
  const load = () => api('/provider/requests', { token: token() }).then(setList);

  useEffect(() => { if (user?.roles.includes('provider')) load(); }, [user]);

  async function answer(r, status) {
    await api(`/provider/requests/${r.bookingId}/${r.type}`, {
      method: 'PATCH', token: token(), body: { status }
    });
    load();
  }

  if (loading) return null;
  if (!user?.roles.includes('provider'))
    return <main className="authbox"><p>This page is for service providers.</p></main>;
  if (!list) return <main className="authbox"><p>Loading...</p></main>;

  return (
    <main>
      <h1>Booking requests</h1>
      {list.length === 0 && <p className="sub">No requests yet.</p>}
      {list.map(r => (
        <div key={r.bookingId + r.type} className="listing">
          <div>
            <strong>{r.title}</strong> ({r.type})
            <div className="sub">
              {r.traveler} · {r.city} · {r.months} month{r.months > 1 && 's'} · ₹{r.monthlyPrice * r.months}
              {r.travelerEmail && ` · ${r.travelerEmail}`}
            </div>
          </div>
          {r.status === 'pending' ? (
            <div className="actions">
              <button onClick={() => answer(r, 'accepted')}>Accept</button>
              <button onClick={() => answer(r, 'rejected')}>Reject</button>
            </div>
          ) : <span className={'badge ' + r.status}>{r.status}</span>}
        </div>
      ))}
    </main>
  );
}