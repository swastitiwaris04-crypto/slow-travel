'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BadgeCheck } from 'lucide-react';
import { api, useAuth } from '../authContext';
import { useToast } from '../ui';
import { PageHero, StarRating, StarPicker, mediaUrl } from '../components/CmsUi';

const emptyReview = { authorName: '', authorRole: '', city: '', serviceUsed: '', rating: 5, headline: '', quote: '' };

export default function TestimonialsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState(emptyReview);
  const [formError, setFormError] = useState('');
  const [formDone, setFormDone] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api('/cms/testimonials').then(setData).catch(err => setError(err.message));
  }, []);

  const set = key => e => setForm({ ...form, [key]: e.target.value });

  async function submitReview(e) {
    e.preventDefault();
    setFormError('');
    setFormDone('');
    setBusy(true);
    try {
      const res = await api('/cms/testimonials', {
        method: 'POST',
        body: { ...form, rating: Number(form.rating) }
      });
      setFormDone(res.message);
      toast('Review submitted for approval.');
      setForm(emptyReview);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const items = data?.items || [];
  const summary = data?.summary || { count: 0, average: 0, breakdown: [] };

  return (
    <main id="main">
      <PageHero
        eyebrow="Testimonials & reviews"
        title="Real stays, real neighbourhoods, real voices."
        subtitle="Read feedback, ratings, and success stories from slow travelers, hosts, and remote teams."
      />

      <div className="wrap" style={{ padding: '28px 0 64px' }}>
        {error && <p className="fielderr" role="alert">{error}</p>}

        {summary.count > 0 && (
          <section className="panel rating-summary">
            <div className="rating-big">
              <strong>{summary.average.toFixed(1)}</strong>
              <StarRating value={Math.round(summary.average)} size={20} />
              <span className="muted">Based on {summary.count} verified review{summary.count !== 1 ? 's' : ''}</span>
            </div>
            <div className="rating-bars">
              {summary.breakdown.map(row => {
                const pct = summary.count ? Math.round((row.count / summary.count) * 100) : 0;
                return (
                  <div className="bar-row" key={row.star}>
                    <span>{row.star}★</span>
                    <div className="bar-track"><div className="bar-fill" style={{ width: `${pct}%` }} /></div>
                    <span className="muted">{row.count}</span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {!data && !error && (
          <div className="offergrid" style={{ marginTop: 24 }}>
            <div className="skel card" /><div className="skel card" /><div className="skel card" />
          </div>
        )}

        {data && items.length === 0 && (
          <div className="panel" style={{ textAlign: 'center', padding: 36, marginTop: 12 }}>
            <h3>No reviews published yet</h3>
            <p className="muted" style={{ margin: '8px auto 16px', maxWidth: '52ch' }}>
              We only showcase real feedback from our community. Booked a stay? Rate it directly from My bookings, or share your experience below.
            </p>
            {user?.roles?.includes('traveler') && (
              <Link href="/bookings" className="btn dark small">Rate a booked stay</Link>
            )}
          </div>
        )}

        <div className="offergrid" style={{ marginTop: 24 }}>
          {items.map(t => (
            <article key={t._id} className="panel quote-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <StarRating value={t.rating} />
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {t.verifiedStay && (
                    <span className="badge accepted"><BadgeCheck size={13} aria-hidden="true" /> Verified stay</span>
                  )}
                  {t.featured && <span className="badge">Featured</span>}
                </div>
              </div>
              {t.headline && <h3>{t.headline}</h3>}
              <p>&ldquo;{t.quote}&rdquo;</p>
              <div className="quote-author">
                {mediaUrl(t.avatarUrl) ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={mediaUrl(t.avatarUrl)} alt={t.authorName} className="avatar-sm" />
                ) : (
                  <span className="partner-initial" aria-hidden="true">{t.authorName.slice(0, 1).toUpperCase()}</span>
                )}
                <div>
                  <strong>{t.authorName}</strong>
                  <span className="muted" style={{ display: 'block', fontSize: 13.5 }}>
                    {[t.authorRole, t.city, t.serviceUsed].filter(Boolean).join(' · ')}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>

        <section className="section">
          <form onSubmit={submitReview} className="panel stack narrow" style={{ maxWidth: 720 }}>
            <div>
              <p className="eyebrow">Share your story</p>
              <h2>Leave a review</h2>
              <p className="muted">Submitted reviews are moderated by our Support &amp; Admin team before appearing publicly.</p>
            </div>
            <div className="two-col-tight">
              <div className="field">
                <label htmlFor="r-name">Your name *</label>
                <input id="r-name" required value={form.authorName} onChange={set('authorName')} />
              </div>
              <div className="field">
                <label htmlFor="r-role">Role / profession</label>
                <input id="r-role" value={form.authorRole} onChange={set('authorRole')} placeholder="Designer, Writer, Founder..." />
              </div>
            </div>
            <div className="two-col-tight">
              <div className="field">
                <label htmlFor="r-city">City</label>
                <input id="r-city" value={form.city} onChange={set('city')} placeholder="Goa, Jaipur, Pondicherry..." />
              </div>
              <div className="field">
                <label>Rating *</label>
                <StarPicker value={form.rating} onChange={rating => setForm(f => ({ ...f, rating }))} size={24} />
              </div>
            </div>
            <div className="two-col-tight">
              <div className="field">
                <label htmlFor="r-service">Stay / service used</label>
                <input id="r-service" value={form.serviceUsed} onChange={set('serviceUsed')} placeholder="2-month Complete Bundle" />
              </div>
              <div className="field">
                <label htmlFor="r-headline">Short headline</label>
                <input id="r-headline" value={form.headline} onChange={set('headline')} placeholder="A memorable month..." />
              </div>
            </div>
            <div className="field">
              <label htmlFor="r-quote">Your experience *</label>
              <textarea id="r-quote" rows={4} required minLength={15} value={form.quote} onChange={set('quote')} placeholder="Tell future travelers what stood out..." />
            </div>
            {formError && <p className="fielderr" role="alert">{formError}</p>}
            {formDone && <p className="okmsg" role="status">{formDone}</p>}
            <button type="submit" className="btn dark" disabled={busy}>
              {busy ? 'Submitting...' : 'Submit review'}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
