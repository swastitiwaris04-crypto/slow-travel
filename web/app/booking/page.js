'use client';
import { useEffect, useState } from 'react';
import { api, useAuth } from '../authContext';

function overall(parts) {
  if (parts.some(p => p.status === 'rejected')) return ['Some parts were declined', 'bad'];
  if (parts.every(p => p.status === 'accepted')) return ['Confirmed', 'good'];
  return ['Waiting for providers', 'wait'];
}

export default function MyBookings() {
  const { user, loading } = useAuth();
  const [bookings, setBookings] = useState(null);

  useEffect(() => {
    if (user) api('/bookings/mine', { token: localStorage.getItem('token') }).then(setBookings);
  }, [user]);

  if (loading) return null;
  if (!user) return <main className="authbox"><p>Please log in first.</p></main>;
  if (!bookings) return <main className="authbox"><p>Loading...</p></main>;

  return (
    <main>
      <h1>My bookings</h1>
      {bookings.length === 0 && <p className="sub">No bookings yet.</p>}
      {bookings.map(b => {
        const [label, tone] = overall(b.parts || []);
        return (
          <div key={b._id} className="box">
            <h3>{b.city?.name} · {b.months} month{b.months > 1 && 's'}</h3>
            <span className={'badge ' + tone}>{label}</span>
            {(b.parts || []).map(p => (
              <p key={p.type}>{p.type}: {p.title} <span className={'badge ' + p.status}>{p.status}</span></p>
            ))}
            <p><strong>Total ₹{b.total}</strong></p>
          </div>
        );
      })}
    </main>
  );
}