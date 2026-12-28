'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BedDouble, Languages, Users, Check } from 'lucide-react';
import { api, useAuth } from './authContext';
import Hero from './hero';
import { rupee, useCount, Reveal, DESTINATIONS, coverStyle, useToast } from './ui';

const FAQ = [
  ['How long can I stay?', 'One, two or three months. The price is each monthly rate times the months you choose, plus a 10% bundle fee.'],
  ['What is in the bundle?', 'A place to stay, a language tutor and a community club, sent as one request with one total.'],
  ['When is a stay confirmed?', 'Each host accepts their own part. You can follow all three from My bookings.'],
  ['Who are the hosts?', 'Local home owners, tutors and club organisers. A reviewer approves every new host before a listing appears.']
];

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

export default function Page() {
  const { user, loading } = useAuth();
  const toast = useToast();
  const [cities, setCities] = useState([]);
  const [cityId, setCityId] = useState('');
  const [options, setOptions] = useState(null);
  const [optLoading, setOptLoading] = useState(false);
  const [pick, setPick] = useState({});
  const [months, setMonths] = useState(1);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    api('/cities').then(setCities).catch(() => setError('We could not load cities. Check your connection and refresh.'));
  }, []);

  async function chooseCity(id) {
    setMessage('');
    setError('');
    setPick({});
    setCityId(id);
    if (!id) { setOptions(null); return; }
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
  const city = cities.find(item => item._id === cityId);
  const missing = [
    !pick.rental && 'a home',
    !pick.tutor && 'a tutor',
    !pick.club && 'a club'
  ].filter(Boolean);

  async function book(e) {
    e.preventDefault();
    if (!complete || !isTraveler) return;
    setBusy(true);
    setMessage('');
    setError('');
    try {
      await api('/bookings', {
        method: 'POST',
        token: localStorage.getItem('token'),
        body: { months, ...pick }
      });
      setMessage('Request sent. Track it under My bookings.');
      toast('Request sent. The hosts will answer one by one.');
      setPick({});
    } catch (err) {
      setError(err.message);
      toast(err.message, 'bad');
    } finally {
      setBusy(false);
    }
  }

  function openDest(name) {
    const found = cities.find(item => item.name.toLowerCase() === name.toLowerCase());
    if (found) {
      chooseCity(found._id);
      document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' });
    } else {
      document.getElementById('plan')?.scrollIntoView({ behavior: 'smooth' });
    }
  }

  return (
    <>
      <Hero cities={cities} cityId={cityId} months={months} setMonths={setMonths} onCity={chooseCity} />
      <main id="main">
        <div className="wrap">
          <div id="results" className="results">
            {error && <p className="fielderr" role="alert">{error}</p>}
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
                <h2 style={{ marginBottom: 6 }}>{city ? `Your month in ${city.name}` : 'Build your bundle'}</h2>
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
                      complete
                        ? <Link href="/login" className="btn dark block">Log in to book</Link>
                        : <button className="btn dark block" type="button" disabled>Log in to book</button>
                    )}
                    {user && !isTraveler && <p className="helper">Booking is for traveler accounts. This sign-in is a host or admin account.</p>}
                    {isTraveler && (
                      <button className="btn dark block" disabled={!complete || busy}>
                        {busy ? 'Sending...' : 'Request booking'}
                      </button>
                    )}
                    {!complete && <p className="helper">Still need {missing.join(' and ')}.</p>}
                    {message && <p className="okmsg" role="status">{message}</p>}
                  </aside>
                </div>
              </form>
            )}
          </div>

          <Reveal>
            <section id="about" className="section about">
              <p className="eyebrow">About us</p>
              <h2>Don&apos;t just visit. <span className="accent">Live there</span> for a while.</h2>
              <p>Slow-Travel Planner is for a one to three month stay. You build one bundle with local hosts: a home, a language tutor and a community club.</p>
              <p>You see one price and send one request. Each host then accepts or declines their own part, and you follow it from My bookings.</p>
            </section>
          </Reveal>

          <Reveal>
            <section id="offer" className="section">
              <p className="eyebrow">What we offer</p>
              <h2>Three things that make a place feel like <span className="accent">home</span></h2>
              <div className="offergrid">
                <article className="offer"><BedDouble size={28} aria-hidden="true" /><h3>A place to stay</h3><p>Studios, homestays and apartments from people who live in the city.</p></article>
                <article className="offer"><Languages size={28} aria-hidden="true" /><h3>A language to learn</h3><p>Group classes or a private tutor, so the neighbourhood is easier to join.</p></article>
                <article className="offer"><Users size={28} aria-hidden="true" /><h3>A community to join</h3><p>Walking, cooking and photography clubs with people who already live nearby.</p></article>
              </div>
            </section>
          </Reveal>

          <Reveal>
            <section id="destinations" className="section">
              <p className="eyebrow">Places</p>
              <h2>Popular destinations</h2>
              <div className="dests">
                {DESTINATIONS.map(dest => (
                  <button key={dest.file} type="button" className="dest" style={coverStyle(dest, 0.62)} onClick={() => openDest(dest.name)}>
                    {dest.name}
                  </button>
                ))}
              </div>
            </section>
          </Reveal>

          <Reveal>
            <section id="how" className="section">
              <p className="eyebrow">How it works</p>
              <h2>Three calm steps</h2>
              <div className="steps">
                <article className="step"><div className="stepnum">1</div><h3>Pick a city</h3><p>Choose where to live, and stay for one, two or three months.</p></article>
                <article className="step"><div className="stepnum">2</div><h3>Build your bundle</h3><p>Choose a home, a language tutor and a community club.</p></article>
                <article className="step"><div className="stepnum">3</div><h3>Request and settle in</h3><p>Hosts confirm their own part. You track every answer in My bookings.</p></article>
              </div>
            </section>
          </Reveal>

          <Reveal>
            <section className="trust" aria-label="Why people trust this">
              <div>
                <strong>Every host is reviewed before they appear</strong>
                <p>New hosts wait for approval. Hidden listings stay off the page.</p>
              </div>
              <div>
                <strong>One price</strong>
                <p>Monthly rates, times your months, plus a 10% bundle fee. Nothing else is added later on this page.</p>
              </div>
              <div>
                <strong>One request</strong>
                <p>Three hosts, three answers, one place to follow them.</p>
              </div>
            </section>
          </Reveal>

          <Reveal>
            <section className="section" aria-labelledby="faq-title">
              <p className="eyebrow">Questions</p>
              <h2 id="faq-title">Before you book</h2>
              <div className="faq">
                {FAQ.map(([q, a], index) => (
                  <div className="faqitem" key={q}>
                    <button type="button" aria-expanded={openFaq === index} onClick={() => setOpenFaq(openFaq === index ? -1 : index)}>
                      {q}
                      <span aria-hidden="true">{openFaq === index ? '–' : '+'}</span>
                    </button>
                    {openFaq === index && <p className="ans">{a}</p>}
                  </div>
                ))}
              </div>
            </section>
          </Reveal>

          <section className="hostband">
            <div>
              <h2>Have a spare room, a skill or a community?</h2>
              <p>Join as a host. List what you offer, and meet people who want to stay long enough to belong.</p>
            </div>
            <Link href="/register" className="btn tan">Become a host</Link>
          </section>
        </div>
      </main>
    </>
  );
}
