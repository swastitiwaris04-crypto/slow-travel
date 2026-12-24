'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, useAuth } from './authContext';

function Group({ title, items, picked, onPick }) {
  return (
    <section>
      <h3>{title}</h3>
      <div className="cards">
        {items.map(i => (
          <button type="button" key={i._id}
            className={'card' + (picked === i._id ? ' picked' : '')}
            onClick={() => onPick(i._id)}>
            <strong>{i.title || i.name}</strong>
            <span>₹{i.monthlyPrice}/month</span>
          </button>
        ))}
      </div>
    </section>
  );
}

export default function Page() {
  const { user, loading } = useAuth();
  const [cities, setCities] = useState([]);
  const [options, setOptions] = useState(null);
  const [pick, setPick] = useState({});
  const [months, setMonths] = useState(1);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { api('/cities').then(setCities).catch(() => setMessage('Cannot reach server')); }, []);

  async function chooseCity(id) {
    setMessage(''); setPick({});
    setOptions(id ? await api(`/cities/${id}/options`) : null);
  }

  const chosen = options ? [
    options.rentals.find(i => i._id === pick.rental),
    options.tutors.find(i => i._id === pick.tutor),
    options.clubs.find(i => i._id === pick.club)
  ] : [];
  const complete = chosen.length === 3 && chosen.every(Boolean);
  const subtotal = chosen.filter(Boolean).reduce((s, i) => s + i.monthlyPrice, 0) * months;
  const fee = Math.round(subtotal * 0.1);
  const isTraveler = user?.roles.includes('traveler');

  async function book(e) {
    e.preventDefault();
    setBusy(true); setMessage('');
    try {
      await api('/bookings', {
        method: 'POST', token: localStorage.getItem('token'),
        body: { months, ...pick }
      });
      setMessage('Request sent! Track it under My bookings.');
      setPick({});
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main>
      <section className="hero">
        <h1>Live somewhere new for a month or three.</h1>
        <p>One bundle: a home, a language tutor and a community club, all from local hosts.</p>
        <a href="#plan" className="heroBtn">Plan my stay</a>
     </section>

    <section className="steps">
      <div className="step"><b>1</b><h3>Pick a city</h3><p>Choose where to stay and for how long, from 1 to 3 months.</p></div>
      <div className="step"><b>2</b><h3>Build your bundle</h3><p>Choose a home, a language tutor and a community club.</p></div>
      <div className="step"><b>3</b><h3>Request and settle in</h3><p>Hosts confirm each part, and you track it under My bookings.</p></div>
    </section>
      <div className="row" id="plan">
        <select onChange={e => chooseCity(e.target.value)}>
          <option value="">Pick a city</option>
          {cities.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
        </select>
        <select value={months} onChange={e => setMonths(Number(e.target.value))}>
          {[1, 2, 3].map(m => <option key={m} value={m}>{m} month{m > 1 && 's'}</option>)}
        </select>
      </div>

      {options && (
        <form onSubmit={book}>
          <Group title="Where you'll stay" items={options.rentals} picked={pick.rental} onPick={id => setPick({ ...pick, rental: id })} />
          <Group title="Learn the language" items={options.tutors} picked={pick.tutor} onPick={id => setPick({ ...pick, tutor: id })} />
          <Group title="Join a community" items={options.clubs} picked={pick.club} onPick={id => setPick({ ...pick, club: id })} />

          <div className="summary">
            <p>Stay cost: ₹{subtotal} + 10% bundle fee ₹{fee}</p>
            <h2>Total: ₹{subtotal + fee}</h2>
            {!loading && !user && (
              <p><Link href="/login">Log in</Link> or <Link href="/register">register</Link> as a traveler to book.</p>
            )}
            {user && !isTraveler && <p className="note">Booking needs a traveler account.</p>}
            <button className="book" disabled={!complete || !isTraveler || busy}>
              {complete ? (busy ? 'Sending...' : 'Request booking') : 'Pick one of each to continue'}
            </button>
            <p>{message}</p>
          </div>
        </form>
      )}
    </main>
  );
}