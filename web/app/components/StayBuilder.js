'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BedDouble, Languages, Users, Check, ArrowRight } from 'lucide-react';
import { api, useAuth } from '../authContext';
import { rupee, useCount, useToast } from '../ui';

const BLURB = {
  rental: 'A local home for a month or more.',
  tutor: 'Lessons so you can talk to the city.',
  club: 'A regular group of people who live here.'
};

function Group({ title, type, items, picked, onPick }) {
  return (
    <section className="group" aria-labelledby={type + '-label'}>
      <h3 id={type + '-label'}>{title}</h3>
      {items.length === 0 && <p className="empty">Nothing listed here yet. Try another city, or check back soon.</p>}
      <div className="cards">
        {items.map(item => {
          const on = picked === item._id;
          return (
            <button
              type="button"
              key={item._id}
              className={'pickcard' + (on ? ' picked' : '')}
              aria-pressed={on}
              onClick={() => onPick(item._id)}
            >
              <span className={'pickhead ' + type}>
                {type === 'rental' ? <BedDouble aria-hidden="true" /> : type === 'tutor' ? <Languages aria-hidden="true" /> : <Users aria-hidden="true" />}
                {on && <span className="tick" aria-hidden="true"><Check size={16} /></span>}
              </span>
              <span className="pickbody">
                <strong>{item.title || item.name}</strong>
                {item.language && <span className="lang">{item.language}</span>}
                <span className="desc">{item.description || BLURB[type]}</span>
                <span className="price">{rupee(item.monthlyPrice)} <small>/ month</small></span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default function StayBuilder({ onBooked }) {
  const { user, loading } = useAuth();
  const toast = useToast();
  const [cities, setCities] = useState(null);
  const [cityId, setCityId] = useState('');
  const [options, setOptions] = useState(null);
  const [optLoading, setOptLoading] = useState(false);
  const [pick, setPick] = useState({});
  const [months, setMonths] = useState(1);
  const [booked, setBooked] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    api('/cities')
      .then(data => { if (active) setCities(Array.isArray(data) ? data : []); })
      .catch(() => {
        if (active) {
          setCities([]);
          setError('We could not load cities. Check your connection and refresh.');
        }
      });
    return () => { active = false; };
  }, []);

  async function chooseCity(id) {
    setBooked(false);
    setError('');
    setPick({});
    setCityId(id);
    if (!id) {
      setOptions(null);
      return;
    }
    setOptLoading(true);
    try {
      setOptions(await api(`/cities/${id}/options`));
    } catch (err) {
      setOptions(null);
      setError(err.message);
    } finally {
      setOptLoading(false);
    }
  }

  const chosen = options ? [
    options.rentals.find(item => item._id === pick.rental),
    options.tutors.find(item => item._id === pick.tutor),
    options.clubs.find(item => item._id === pick.club)
  ] : [];
  const complete = chosen.length === 3 && chosen.every(Boolean);
  const subtotal = chosen.filter(Boolean).reduce((sum, item) => sum + item.monthlyPrice, 0) * months;
  const fee = Math.round(subtotal * 0.1);
  const total = subtotal + fee;
  const shownTotal = useCount(total);
  const isTraveler = user?.roles?.includes('traveler');
  const city = (cities || []).find(item => item._id === cityId);
  const missing = [
    !pick.rental && 'a home',
    !pick.tutor && 'a tutor',
    !pick.club && 'a club'
  ].filter(Boolean);

  async function book(e) {
    e.preventDefault();
    if (!complete || !isTraveler) return;
    setBusy(true);
    setBooked(false);
    setError('');
    try {
      await api('/bookings', {
        method: 'POST',
        token: localStorage.getItem('token'),
        body: { months, ...pick }
      });
      setBooked(true);
      toast('Request sent. The hosts will answer one by one.');
      setPick({});
      if (onBooked) onBooked();
    } catch (err) {
      setError(err.message);
      toast(err.message, 'bad');
    } finally {
      setBusy(false);
    }
  }

  if (cities === null) {
    return (
      <div className="stack" aria-busy="true">
        <div className="skel tile" />
        <div className="cards">
          <div className="skel card" /><div className="skel card" /><div className="skel card" />
        </div>
      </div>
    );
  }

  return (
    <section className="stack" aria-label="Stay builder">
      <div className="panel" style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div className="field" style={{ flex: '1 1 240px' }}>
          <label htmlFor="builder-city">City</label>
          <select id="builder-city" value={cityId} onChange={e => chooseCity(e.target.value)}>
            <option value="">Where do you want to live?</option>
            {cities.map(c => (
              <option key={c._id} value={c._id}>{c.name}{c.country ? `, ${c.country}` : ''}</option>
            ))}
          </select>
        </div>
        <div className="field" style={{ flex: '0 1 180px' }}>
          <label htmlFor="builder-months">Length of stay</label>
          <select id="builder-months" value={months} onChange={e => setMonths(Number(e.target.value))}>
            {[1, 2, 3].map(m => <option key={m} value={m}>{m} month{m > 1 ? 's' : ''}</option>)}
          </select>
        </div>
      </div>

      {error && <p className="fielderr" role="alert">{error}</p>}

      {booked && (
        <div className="banner good" role="status" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <span><strong>Booking request sent!</strong> Each host will review and confirm their own part.</span>
          <Link href="/bookings" className="btn dark small">
            Track your request <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      )}

      {!options && !optLoading && (
        <p className="empty">Choose a city above to see homes, tutors and clubs.</p>
      )}

      {optLoading && (
        <div className="cards" aria-hidden="true">
          <div className="skel card" /><div className="skel card" /><div className="skel card" />
        </div>
      )}

      {options && (
        <form onSubmit={book}>
          <h2 style={{ marginBottom: 6 }}>{city ? `Your stay in ${city.name}` : 'Build your bundle'}</h2>
          <p className="lede">Pick one home, one tutor and one club. You will see one price.</p>
          <div className="builder">
            <div>
              <Group title="Where you'll stay" type="rental" items={options.rentals} picked={pick.rental} onPick={id => setPick({ ...pick, rental: id })} />
              <Group title="Learn the language" type="tutor" items={options.tutors} picked={pick.tutor} onPick={id => setPick({ ...pick, tutor: id })} />
              <Group title="Join a community" type="club" items={options.clubs} picked={pick.club} onPick={id => setPick({ ...pick, club: id })} />
            </div>
            <aside className="sheet" aria-label="Bundle summary">
              <p className="eyebrow">Your bundle</p>
              <div className="sheetline"><span>Home</span><span>{chosen[0] ? chosen[0].title : 'Not chosen'}</span></div>
              <div className="sheetline"><span>Tutor</span><span>{chosen[1] ? chosen[1].name : 'Not chosen'}</span></div>
              <div className="sheetline"><span>Club</span><span>{chosen[2] ? chosen[2].name : 'Not chosen'}</span></div>
              <div className="sheetline"><span>Months</span><span>{months}</span></div>
              <div className="sheetline fee"><span>Subtotal</span><span>{rupee(subtotal)}</span></div>
              <div className="sheetline"><span>Bundle fee (10%)</span><span>{rupee(fee)}</span></div>
              <div className="totalrow"><span>Total</span><strong>{rupee(shownTotal)}</strong></div>
              {!loading && !user && (
                <Link href="/login?next=/explore" className="btn dark block">Log in to book</Link>
              )}
              {user && !isTraveler && <p className="helper">Booking is for traveler accounts.</p>}
              {isTraveler && (
                <button className="btn dark block" disabled={!complete || busy} aria-busy={busy}>
                  {busy ? 'Sending...' : 'Request booking'}
                </button>
              )}
              {!complete && <p className="helper">Still need {missing.join(' and ')}.</p>}
            </aside>
          </div>
        </form>
      )}
    </section>
  );
}
