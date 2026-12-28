'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, useAuth } from '../authContext';
import { rupee, photoFor, coverStyle } from '../ui';

const PART = { rental: 'Home', tutor: 'Tutor', club: 'Club' };

function overall(parts) {
  if (parts.some(part => part.status === 'rejected')) return ['Some parts were declined', 'bad'];
  if (parts.every(part => part.status === 'accepted')) return ['Confirmed', 'good'];
  return ['Waiting for hosts', 'wait'];
}

export default function MyBookings() {
  const { user, loading } = useAuth();
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    api('/bookings/mine', { token: localStorage.getItem('token') })
      .then(setBookings)
      .catch(err => setError(err.message));
  }, [user]);

  if (loading || (user && !bookings && !error)) {
    return (
      <main id="main" className="page">
        <div className="wrap narrow">
          <div className="skel h" style={{ width: '40%', marginBottom: 16 }} />
          <div className="skel card" />
        </div>
      </main>
    );
  }
  if (!user) {
    return (
      <main id="main" className="page">
        <div className="narrow panel">
          <h1>My bookings</h1>
          <p className="lede" style={{ margin: '8px 0 16px' }}>Log in to see the stays you have requested.</p>
          <Link href="/login" className="btn dark">Log in</Link>
        </div>
      </main>
    );
  }
  if (error) {
    return (
      <main id="main" className="page">
        <div className="narrow panel"><p className="fielderr" role="alert">{error}</p></div>
      </main>
    );
  }

  return (
    <main id="main" className="page">
      <div className="wrap" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <p className="eyebrow">Traveler</p>
          <h1>My bookings</h1>
        </div>
        {bookings.length === 0 && (
          <div className="panel" style={{ textAlign: 'center', padding: 36 }}>
            <h2>No stays yet</h2>
            <p className="lede" style={{ margin: '8px auto 16px' }}>When you request a bundle, the three host answers will show up here.</p>
            <Link href="/#plan" className="btn dark">Explore cities</Link>
          </div>
        )}
        {bookings.map(booking => {
          const parts = booking.parts || [];
          const [label, tone] = overall(parts);
          const photo = photoFor(booking.city?.name);
          return (
            <article key={booking._id} className="panel">
              <div className="bookhead">
                <div className="thumb" style={coverStyle(photo, 0.35)} role="img" aria-label={booking.city?.name || 'City'} />
                <div>
                  <h2 style={{ fontSize: 28 }}>{booking.city?.name || 'City'}</h2>
                  <p className="muted">{booking.months} month{booking.months > 1 ? 's' : ''} · {rupee(booking.total)}</p>
                </div>
                <span className={'badge ' + tone} style={{ marginLeft: 'auto' }}>{label}</span>
              </div>
              <ol className="timeline">
                {parts.map(part => (
                  <li key={part.type} className="tstep">
                    <span className={'dot ' + part.status} aria-hidden="true" />
                    <div>
                      <strong>{PART[part.type] || part.type}</strong>
                      <p className="muted">{part.title} · {rupee(part.monthlyPrice)} / month</p>
                      <span className={'badge ' + part.status}>{part.status}</span>
                    </div>
                  </li>
                ))}
              </ol>
            </article>
          );
        })}
      </div>
    </main>
  );
}
