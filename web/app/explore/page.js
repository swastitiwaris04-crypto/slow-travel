'use client';
import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { api } from '../authContext';
import { useRequireRole, GuardSkeleton } from '../useRequireRole';
import { firstName } from '../../lib/roleHome';
import { rupee } from '../ui';
import StayBuilder from '../components/StayBuilder';

const PART_LABEL = { rental: 'Home', tutor: 'Tutor', club: 'Club' };

function ExploreInner() {
  const { user, loading, allowed } = useRequireRole(['traveler']);
  const [bookings, setBookings] = useState(null);
  const [bookErr, setBookErr] = useState('');
  const [showWelcome, setShowWelcome] = useState(false);

  const loadRecent = useCallback(() => {
    return api('/bookings/mine', { token: localStorage.getItem('token') })
      .then(list => {
        setBookErr('');
        setBookings(Array.isArray(list) ? list.slice(0, 2) : []);
      })
      .catch(err => setBookErr(err.message));
  }, []);

  useEffect(() => {
    if (!allowed) return;
    if (sessionStorage.getItem('welcome_banner') === '1') {
      sessionStorage.removeItem('welcome_banner');
      queueMicrotask(() => setShowWelcome(true));
    }
    let active = true;
    api('/bookings/mine', { token: localStorage.getItem('token') })
      .then(list => {
        if (!active) return;
        setBookErr('');
        setBookings(Array.isArray(list) ? list.slice(0, 2) : []);
      })
      .catch(err => { if (active) setBookErr(err.message); });
    return () => { active = false; };
  }, [allowed]);

  if (loading || !allowed) {
    return <GuardSkeleton />;
  }

  return (
    <main id="main" className="page">
      <div className="wrap stack" style={{ gap: 24 }}>
        <div>
          <p className="eyebrow">Traveler</p>
          <h1>Welcome back, {firstName(user)}</h1>
          <p className="lede" style={{ marginTop: 6 }}>
            Pick a city, build your 1 to 3 month bundle, and track host responses from one calm place.
          </p>
        </div>

        {showWelcome && (
          <div className="banner good" role="status" style={{ margin: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <span>Account created. Let&apos;s plan your first stay.</span>
            <button type="button" className="btn ghost small" onClick={() => setShowWelcome(false)}>Dismiss</button>
          </div>
        )}

        <section className="panel stack" aria-label="Your recent bookings">
          <div className="section-head" style={{ alignItems: 'center' }}>
            <div>
              <h2 style={{ fontSize: 24 }}>Your recent bookings</h2>
            </div>
            <Link href="/bookings" className="btn ghost small">
              View all <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          {bookErr && <p className="fielderr" role="alert">{bookErr}</p>}

          {bookings === null && !bookErr && (
            <div className="two-col" aria-busy="true">
              <div className="skel tile" />
              <div className="skel tile" />
            </div>
          )}

          {bookings && bookings.length === 0 && (
            <p className="empty">No bookings yet, pick a city to start.</p>
          )}

          {bookings && bookings.length > 0 && (
            <div className="two-col">
              {bookings.map(booking => (
                <article key={booking._id} className="listingcard">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <h3>{booking.city?.name || 'City'}</h3>
                    <span className="muted" style={{ fontSize: 14 }}>
                      {booking.months} month{booking.months > 1 ? 's' : ''} · {rupee(booking.total)}
                    </span>
                  </div>
                  <div className="chips" style={{ marginTop: 4 }}>
                    {(booking.parts || []).map(part => (
                      <span key={part.type} className={`badge ${part.status}`}>
                        {PART_LABEL[part.type] || part.type}: {part.status}
                      </span>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <StayBuilder onBooked={loadRecent} />
      </div>
    </main>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<GuardSkeleton />}>
      <ExploreInner />
    </Suspense>
  );
}
