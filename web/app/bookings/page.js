'use client';
import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { MessageSquarePlus, Edit3 } from 'lucide-react';
import { api } from '../authContext';
import { useRequireRole, GuardSkeleton } from '../useRequireRole';
import { rupee, photoFor, coverStyle, Modal, useToast } from '../ui';
import { StarRating, StarPicker } from '../components/CmsUi';

const PART = { rental: 'Home', tutor: 'Tutor', club: 'Club' };
const EMPTY_FEEDBACK = { rating: 5, headline: '', quote: '' };

function overall(parts) {
  if (parts.some(part => part.status === 'rejected')) return ['Some parts were declined', 'bad'];
  if (parts.every(part => part.status === 'accepted')) return ['Confirmed', 'good'];
  return ['Waiting for hosts', 'wait'];
}

function MyBookingsInner() {
  const { loading, allowed } = useRequireRole(['traveler']);
  const toast = useToast();
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState('');
  const [activeBooking, setActiveBooking] = useState(null);
  const [form, setForm] = useState(EMPTY_FEEDBACK);
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadBookings = useCallback(() => {
    return api('/bookings/mine', { token: localStorage.getItem('token') })
      .then(data => {
        setError('');
        setBookings(data);
      })
      .catch(err => setError(err.message));
  }, []);

  useEffect(() => {
    if (!allowed) return;
    let active = true;
    api('/bookings/mine', { token: localStorage.getItem('token') })
      .then(data => {
        if (active) {
          setError('');
          setBookings(data);
        }
      })
      .catch(err => {
        if (active) setError(err.message);
      });
    return () => { active = false; };
  }, [allowed]);

  function openFeedback(booking) {
    setFormError('');
    setActiveBooking(booking);
    if (booking.feedback) {
      setForm({
        rating: booking.feedback.rating || 5,
        headline: booking.feedback.headline || '',
        quote: booking.feedback.quote || ''
      });
    } else {
      setForm(EMPTY_FEEDBACK);
    }
  }

  async function submitFeedback(e) {
    e.preventDefault();
    if (!activeBooking) return;
    setFormError('');
    setBusy(true);
    const isEdit = Boolean(activeBooking.feedback);
    try {
      const res = await api(`/bookings/${activeBooking._id}/feedback`, {
        method: isEdit ? 'PUT' : 'POST',
        token: localStorage.getItem('token'),
        body: {
          rating: Number(form.rating),
          headline: form.headline,
          quote: form.quote
        }
      });
      toast(res.message || (isEdit ? 'Feedback updated.' : 'Feedback submitted!'));
      setActiveBooking(null);
      await loadBookings();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (loading || !allowed) {
    return <GuardSkeleton />;
  }
  if (!bookings && !error) {
    return (
      <main id="main" className="page">
        <div className="wrap narrow stack">
          <div className="skel h" style={{ width: '40%' }} />
          <div className="skel card" />
          <div className="skel card" />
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
        <div className="section-head" style={{ alignItems: 'center' }}>
          <div>
            <p className="eyebrow">Traveler</p>
            <h1>My bookings &amp; feedback</h1>
            <p className="lede" style={{ marginTop: 6 }}>Track host responses and rate your stay experience to help future slow travelers.</p>
          </div>
          <Link href="/explore" className="btn dark small">Plan another stay</Link>
        </div>
        {bookings.length === 0 && (
          <div className="panel" style={{ textAlign: 'center', padding: 36 }}>
            <h2>No stays yet</h2>
            <p className="lede" style={{ margin: '8px auto 16px' }}>When you request a bundle, the three host answers and feedback options will show up here.</p>
            <Link href="/explore" className="btn dark">Explore cities</Link>
          </div>
        )}
        {bookings.map(booking => {
          const parts = booking.parts || [];
          const [label, tone] = overall(parts);
          const photo = photoFor(booking.city?.name);
          const fb = booking.feedback;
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

              <div className="feedback-box">
                {fb ? (
                  <div className="feedback-summary">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: 15 }}>Your feedback</strong>
                        <StarRating value={fb.rating} size={16} />
                        <span className={`badge ${fb.published ? 'accepted' : 'wait'}`}>
                          {fb.published ? 'Published' : 'Pending approval'}
                        </span>
                      </div>
                      {fb.headline && <p style={{ fontWeight: 600 }}>{fb.headline}</p>}
                      <p className="muted" style={{ fontSize: 14.5 }}>&ldquo;{fb.quote}&rdquo;</p>
                    </div>
                    <button type="button" className="btn ghost small" onClick={() => openFeedback(booking)}>
                      <Edit3 size={15} aria-hidden="true" /> Edit feedback
                    </button>
                  </div>
                ) : (
                  <div className="feedback-summary">
                    <div>
                      <strong style={{ fontSize: 15 }}>How was your experience in {booking.city?.name || 'this city'}?</strong>
                      <p className="muted" style={{ fontSize: 14 }}>Rate your stay and share verified traveler feedback.</p>
                    </div>
                    <button type="button" className="btn dark small" onClick={() => openFeedback(booking)}>
                      <MessageSquarePlus size={16} aria-hidden="true" /> Rate &amp; review
                    </button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <Modal
        open={!!activeBooking}
        title={activeBooking?.feedback ? 'Edit your stay feedback' : `Rate your stay in ${activeBooking?.city?.name || 'this city'}`}
        onClose={() => !busy && setActiveBooking(null)}
      >
        <form onSubmit={submitFeedback} className="stack">
          <div className="field">
            <label>Your rating *</label>
            <StarPicker value={form.rating} onChange={rating => setForm(f => ({ ...f, rating }))} />
          </div>
          <div className="field">
            <label htmlFor="fb-headline">Short headline (optional)</label>
            <input
              id="fb-headline"
              maxLength={140}
              value={form.headline}
              onChange={e => setForm(f => ({ ...f, headline: e.target.value }))}
              placeholder="e.g. A calm and welcoming month"
            />
          </div>
          <div className="field">
            <label htmlFor="fb-quote">Your feedback *</label>
            <textarea
              id="fb-quote"
              rows={4}
              required
              minLength={15}
              maxLength={1500}
              value={form.quote}
              onChange={e => setForm(f => ({ ...f, quote: e.target.value }))}
              placeholder="Share what went well with your home, tutor, or club—or what we can improve..."
            />
          </div>
          <p className="note">Your review is marked as a <strong>Verified Stay</strong> and published on the Testimonials page once approved by our team.</p>
          {formError && <p className="fielderr" role="alert">{formError}</p>}
          <div className="actions">
            <button type="button" className="btn ghost small" onClick={() => setActiveBooking(null)} disabled={busy}>Cancel</button>
            <button type="submit" className="btn dark small" disabled={busy}>
              {busy ? 'Saving...' : activeBooking?.feedback ? 'Update feedback' : 'Submit feedback'}
            </button>
          </div>
        </form>
      </Modal>
    </main>
  );
}

export default function MyBookings() {
  return (
    <Suspense fallback={<GuardSkeleton />}>
      <MyBookingsInner />
    </Suspense>
  );
}
