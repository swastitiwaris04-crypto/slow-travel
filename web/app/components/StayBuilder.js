'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  MapPin, Calendar, Wallet, Wifi, SlidersHorizontal,
  Home, Languages, Users, Check, ArrowRight, Compass,
  Sparkles, X
} from 'lucide-react';
import { api, useAuth } from '../authContext';
import { Modal, rupee, useCount, useToast } from '../ui';

const BLURB = {
  rental: 'A local home for a month or more.',
  tutor: 'Lessons so you can talk to the city.',
  club: 'A regular group of people who live here.'
};

const WORK_SETUPS = [
  'Fast WiFi + Desk',
  'Quiet Writing Corner',
  'Coworking Nearby',
  'Flexible / Leisure'
];

const TIER_META = {
  budget: {
    id: 'budget',
    label: 'Budget',
    image: '/images/bundle-budget.png',
    alt: 'Sunlit studio apartment with writing desk',
    summary: 'Best for keeping costs light while securing a calm local home, language practice, and neighbourhood community.'
  },
  balanced: {
    id: 'balanced',
    label: 'Balanced',
    image: '/images/bundle-balanced.png',
    alt: 'Spacious one-bedroom apartment with oak work desk',
    summary: 'A well-rounded stay combining comfort, dedicated language tutoring, and active community circles.'
  },
  premium: {
    id: 'premium',
    label: 'Premium',
    image: '/images/bundle-premium.png',
    alt: 'Bright terrace loft with architectural windows and studio desk',
    summary: 'Elevated living with top-tier accommodation, immersive tutoring, and curated local experiences.'
  }
};

function sortByPrice(items = []) {
  return [...items].sort((a, b) => (Number(a.monthlyPrice) || 0) - (Number(b.monthlyPrice) || 0));
}

function pickAt(sorted, position) {
  if (!sorted.length) return null;
  if (position === 'low') return sorted[0];
  if (position === 'high') return sorted[sorted.length - 1];
  return sorted[Math.floor((sorted.length - 1) / 2)];
}

function calcTotals(rental, tutor, club, months) {
  const monthlyItems = (Number(rental?.monthlyPrice) || 0)
    + (Number(tutor?.monthlyPrice) || 0)
    + (Number(club?.monthlyPrice) || 0);
  const subtotal = monthlyItems * months;
  const fee = Math.round(subtotal * 0.1);
  const total = subtotal + fee;
  const perMonth = Math.round(total / Math.max(1, months));
  return { monthlyItems, subtotal, fee, total, perMonth };
}

function buildCuratedBundles(options, months, targetBudget) {
  if (!options) return [];
  const rentals = sortByPrice(options.rentals);
  const tutors = sortByPrice(options.tutors);
  const clubs = sortByPrice(options.clubs);
  if (!rentals.length || !tutors.length || !clubs.length) return [];

  const defs = [
    { ...TIER_META.budget, pos: 'low' },
    { ...TIER_META.balanced, pos: 'mid' },
    { ...TIER_META.premium, pos: 'high' }
  ];

  const seen = new Set();
  const list = [];
  for (const def of defs) {
    const rental = pickAt(rentals, def.pos);
    const tutor = pickAt(tutors, def.pos);
    const club = pickAt(clubs, def.pos);
    if (!rental || !tutor || !club) continue;
    const key = `${rental._id}|${tutor._id}|${club._id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    list.push({
      ...def,
      rental,
      tutor,
      club,
      ...calcTotals(rental, tutor, club, months)
    });
  }

  if (!list.length) return [];

  let bestId = list.find(b => b.id === 'balanced')?.id || list[0].id;
  const budgetNum = Number(targetBudget);
  if (budgetNum > 0) {
    const within = list.filter(b => b.total <= budgetNum);
    if (within.length) {
      bestId = within.reduce((acc, cur) => (cur.total > acc.total ? cur : acc), within[0]).id;
    } else {
      bestId = list.reduce(
        (acc, cur) => (Math.abs(cur.total - budgetNum) < Math.abs(acc.total - budgetNum) ? cur : acc),
        list[0]
      ).id;
    }
  }

  return list.map(b => ({
    ...b,
    bestMatch: b.id === bestId
  }));
}

function Group({ title, type, items, picked, onPick }) {
  return (
    <section className="group" aria-labelledby={type + '-label'}>
      <h3 id={type + '-label'}>{title}</h3>
      {items.length === 0 && (
        <p className="empty">Nothing listed here yet. Try another city, or check back soon.</p>
      )}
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
                {type === 'rental' ? <Home size={20} aria-hidden="true" /> : type === 'tutor' ? <Languages size={20} aria-hidden="true" /> : <Users size={20} aria-hidden="true" />}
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
  const [months, setMonths] = useState(2);
  const [targetBudget, setTargetBudget] = useState('');
  const [workSetup, setWorkSetup] = useState(WORK_SETUPS[0]);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [viewMode, setViewMode] = useState('curated');
  const [detailBundle, setDetailBundle] = useState(null);
  const [booked, setBooked] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function loadCityOptions(id) {
    if (!id) {
      setOptions(null);
      return;
    }
    setOptLoading(true);
    setError('');
    try {
      const data = await api(`/cities/${id}/options`);
      setOptions(data);
    } catch (err) {
      setOptions(null);
      setError(err.message);
    } finally {
      setOptLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    api('/cities')
      .then(data => {
        if (!active) return;
        const list = Array.isArray(data) ? data : [];
        setCities(list);
        if (list.length > 0) {
          const initialId = list[0]._id;
          setCityId(initialId);
          setOptLoading(true);
          api(`/cities/${initialId}/options`)
            .then(opts => {
              if (!active) return;
              setOptions(opts);
            })
            .catch(err => {
              if (!active) return;
              setOptions(null);
              setError(err.message);
            })
            .finally(() => {
              if (active) setOptLoading(false);
            });
        }
      })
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
    setPick({});
    setDetailBundle(null);
    setCityId(id);
    await loadCityOptions(id);
  }

  const bundles = useMemo(
    () => buildCuratedBundles(options, months, targetBudget),
    [options, months, targetBudget]
  );

  const city = (cities || []).find(item => item._id === cityId);
  const isTraveler = Boolean(user?.roles?.includes('traveler'));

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
  const missing = [
    !pick.rental && 'a home',
    !pick.tutor && 'a tutor',
    !pick.club && 'a club'
  ].filter(Boolean);

  async function submitBooking(selection) {
    if (!isTraveler || busy) return;
    setBusy(true);
    setBooked(false);
    setError('');
    try {
      await api('/bookings', {
        method: 'POST',
        token: localStorage.getItem('token'),
        body: {
          months,
          rental: selection.rental,
          tutor: selection.tutor,
          club: selection.club
        }
      });
      setBooked(true);
      setDetailBundle(null);
      setPick({});
      toast('Request sent. The hosts will answer one by one.');
      if (onBooked) onBooked();
    } catch (err) {
      setError(err.message);
      toast(err.message, 'bad');
    } finally {
      setBusy(false);
    }
  }

  async function bookCustom(e) {
    e.preventDefault();
    if (!complete) return;
    await submitBooking(pick);
  }

  function customizeBundle(bundle) {
    setPick({
      rental: bundle.rental._id,
      tutor: bundle.tutor._id,
      club: bundle.club._id
    });
    setDetailBundle(null);
    setViewMode('custom');
  }

  const cityLabel = city ? `${city.name}${city.country ? `, ${city.country}` : ''}` : 'Choose a city';
  const budgetLabel = Number(targetBudget) > 0 ? rupee(Number(targetBudget)) : 'Flexible';

  if (cities === null) {
    return (
      <section className="stitch-bundles" aria-busy="true" aria-label="Loading cities">
        <div className="skel tile" />
        <div className="bundle-grid">
          <div className="bundle-skel"><div className="skel h" style={{ width: '40%' }} /><div className="skel bundle-skel-img" /><div className="skel h" style={{ width: '55%' }} /><div className="skel tile" /><div className="skel h" style={{ height: 44, borderRadius: 999 }} /></div>
          <div className="bundle-skel"><div className="skel h" style={{ width: '40%' }} /><div className="skel bundle-skel-img" /><div className="skel h" style={{ width: '55%' }} /><div className="skel tile" /><div className="skel h" style={{ height: 44, borderRadius: 999 }} /></div>
          <div className="bundle-skel"><div className="skel h" style={{ width: '40%' }} /><div className="skel bundle-skel-img" /><div className="skel h" style={{ width: '55%' }} /><div className="skel tile" /><div className="skel h" style={{ height: 44, borderRadius: 999 }} /></div>
        </div>
      </section>
    );
  }

  const hasAnyOptions = Boolean(
    options && (
      (options.rentals?.length || 0) > 0
      || (options.tutors?.length || 0) > 0
      || (options.clubs?.length || 0) > 0
    )
  );

  return (
    <section className="stitch-bundles" aria-label="Stay bundles and builder">
      {/* Stitch Page Header + View Switcher */}
      <div className="bundle-head">
        <div className="bundle-head-copy">
          <h1>{city ? `Your personalised ${city.name} bundles` : 'Explore your slow-travel bundles'}</h1>
          <p className="lede">
            {bundles.length > 0
              ? `${bundles.length === 3 ? 'Three' : bundles.length} complete ${months}-month ${bundles.length === 1 ? 'stay' : 'stays'} built from live local homes, tutors, and community clubs.`
              : `Pick a city to compare curated ${months}-month stays or build your own bundle from live host listings.`}
          </p>
        </div>

        <div className="state-switcher" role="tablist" aria-label="Bundle view mode">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'curated'}
            className={`state-tab${viewMode === 'curated' ? ' active' : ''}`}
            onClick={() => setViewMode('curated')}
          >
            Curated
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'custom'}
            className={`state-tab${viewMode === 'custom' ? ' active' : ''}`}
            onClick={() => setViewMode('custom')}
          >
            Customize
          </button>
        </div>
      </div>

      {/* Stitch Traveler Preferences Summary Bar */}
      <div className="pref-bar">
        <div className="pref-grid">
          <button type="button" className="pref-item pref-item-btn" onClick={() => setPrefsOpen(v => !v)} title="Click to change city">
            <span className="pref-icon" aria-hidden="true"><MapPin size={18} /></span>
            <span className="pref-text">
              <span className="pref-label">City</span>
              <span className="pref-value">{cityLabel}</span>
            </span>
          </button>
          <button type="button" className="pref-item pref-item-btn" onClick={() => setPrefsOpen(v => !v)} title="Click to change duration">
            <span className="pref-icon" aria-hidden="true"><Calendar size={18} /></span>
            <span className="pref-text">
              <span className="pref-label">Duration</span>
              <span className="pref-value tabular">{months} month{months > 1 ? 's' : ''}</span>
            </span>
          </button>
          <button type="button" className="pref-item pref-item-btn" onClick={() => setPrefsOpen(v => !v)} title="Click to set target budget">
            <span className="pref-icon" aria-hidden="true"><Wallet size={18} /></span>
            <span className="pref-text">
              <span className="pref-label">Target budget</span>
              <span className="pref-value tabular">{budgetLabel}</span>
            </span>
          </button>
          <button type="button" className="pref-item pref-item-btn" onClick={() => setPrefsOpen(v => !v)} title="Click to adjust work setup">
            <span className="pref-icon" aria-hidden="true"><Wifi size={18} /></span>
            <span className="pref-text">
              <span className="pref-label">Work setup</span>
              <span className="pref-value">{workSetup}</span>
            </span>
          </button>
        </div>

        <button
          type="button"
          className="btn outline-primary small pref-edit-btn"
          aria-expanded={prefsOpen}
          onClick={() => setPrefsOpen(v => !v)}
        >
          <SlidersHorizontal size={16} aria-hidden="true" />
          <span>{prefsOpen ? 'Done' : 'Edit preferences'}</span>
        </button>
      </div>

      {/* Expandable Preferences Editor */}
      {prefsOpen && (
        <div className="pref-editor" aria-label="Edit stay preferences">
          <div className="field">
            <label htmlFor="builder-city">City</label>
            <select id="builder-city" value={cityId} onChange={e => chooseCity(e.target.value)}>
              <option value="">Where do you want to live?</option>
              {cities.map(c => (
                <option key={c._id} value={c._id}>{c.name}{c.country ? `, ${c.country}` : ''}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="builder-months">Length of stay</label>
            <select id="builder-months" value={months} onChange={e => setMonths(Number(e.target.value))}>
              {[1, 2, 3].map(m => (
                <option key={m} value={m}>{m} month{m > 1 ? 's' : ''}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="builder-budget">Target total budget (₹ optional)</label>
            <input
              id="builder-budget"
              type="number"
              min="0"
              step="5000"
              inputMode="numeric"
              placeholder="e.g. 90000"
              value={targetBudget}
              onChange={e => setTargetBudget(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="builder-work">Preferred work setup</label>
            <select id="builder-work" value={workSetup} onChange={e => setWorkSetup(e.target.value)}>
              {WORK_SETUPS.map(opt => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {error && <p className="fielderr" role="alert">{error}</p>}

      {booked && (
        <div className="banner good" role="status" style={{ margin: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <span><strong>Booking request sent!</strong> Each host will review and confirm their own part.</span>
          <Link href="/bookings" className="btn dark small">
            Track your request <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      )}

      {/* Loading State (Stitch Skeleton Cards) */}
      {optLoading && (
        <section className="bundle-grid" aria-busy="true" aria-label="Loading bundles">
          {[1, 2, 3].map(n => (
            <div key={n} className="bundle-skel">
              <div className="skel h" style={{ width: '42%', height: 22 }} />
              <div className="skel bundle-skel-img" />
              <div className="skel h" style={{ width: '58%', height: 30 }} />
              <div className="skel" style={{ height: 64, borderRadius: 10 }} />
              <div className="skel" style={{ height: 96, borderRadius: 10 }} />
              <div className="skel" style={{ height: 44, borderRadius: 999, marginTop: 8 }} />
            </div>
          ))}
        </section>
      )}

      {/* Empty State (Stitch Empty Card) */}
      {!optLoading && (!cityId || !hasAnyOptions) && (
        <section className="bundle-empty">
          <span className="bundle-empty-icon" aria-hidden="true">
            <Compass size={28} />
          </span>
          <h2>{cityId ? `No matching bundles for ${city?.name || 'this city'}` : 'Select a city to see stay bundles'}</h2>
          <p>
            {cityId
              ? 'We do not have active homes, tutors, and clubs in this city yet. Try choosing another destination in your stay preferences.'
              : 'Pick a destination and stay duration so we can match real local homes, language tutors, and community clubs.'}
          </p>
          <button type="button" className="btn dark" onClick={() => setPrefsOpen(true)}>
            Adjust stay preferences
          </button>
        </section>
      )}

      {/* Curated 3-Column Bundles View (Stitch Primary Design) */}
      {!optLoading && cityId && hasAnyOptions && viewMode === 'curated' && (
        <>
          {bundles.length === 0 ? (
            <section className="bundle-empty">
              <span className="bundle-empty-icon" aria-hidden="true">
                <Sparkles size={26} />
              </span>
              <h2>Partial listings available in {city?.name || 'this city'}</h2>
              <p>
                A complete bundle needs at least one home, one tutor, and one club. You can still browse the available listings in Customize mode.
              </p>
              <div className="actions" style={{ justifyContent: 'center' }}>
                <button type="button" className="btn dark" onClick={() => setViewMode('custom')}>
                  Browse available listings
                </button>
                <button type="button" className="btn outline-primary" onClick={() => setPrefsOpen(true)}>
                  Choose another city
                </button>
              </div>
            </section>
          ) : (
            <section className="bundle-grid" aria-label="Personalised bundle options">
              {bundles.map(bundle => {
                const withinBudget = Number(targetBudget) > 0 && bundle.total <= Number(targetBudget);
                return (
                  <article
                    key={bundle.id}
                    className={`bundle-card${bundle.bestMatch ? ' best' : ''}`}
                  >
                    <div className="bundle-card-body">
                      <header className="bundle-card-head">
                        <h2>{bundle.label}</h2>
                        {bundle.bestMatch ? (
                          <span className="badge-best" role="status">Best Match</span>
                        ) : (
                          <span className="bundle-dur tabular">{months} month{months > 1 ? 's' : ''}</span>
                        )}
                      </header>

                      <div className="bundle-media">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={bundle.image} alt={`${bundle.rental.title || 'Stay'} — ${bundle.alt}`} />
                      </div>

                      <div className="bundle-price-row">
                        <div className="bundle-price-main">
                          <span className="bundle-total tabular">{rupee(bundle.total)}</span>
                          <span className="bundle-total-sub">total</span>
                        </div>
                        <span className="bundle-monthly tabular">{rupee(bundle.perMonth)} / mo</span>
                      </div>

                      <p className={`bundle-callout${bundle.bestMatch ? ' best-note' : ''}`}>
                        {withinBudget
                          ? `Fits within your ${rupee(Number(targetBudget))} target budget, including the 10% SlowTravel bundle fee.`
                          : bundle.summary}
                      </p>

                      <div className="bundle-includes">
                        <div className="bundle-inc-row">
                          <Home size={18} className="bundle-inc-icon" aria-hidden="true" />
                          <div>
                            <p className="bundle-inc-title">{bundle.rental.title}</p>
                            <p className="bundle-inc-sub">
                              {bundle.rental.description || BLURB.rental}
                            </p>
                          </div>
                        </div>

                        <div className="bundle-inc-row">
                          <Languages size={18} className="bundle-inc-icon" aria-hidden="true" />
                          <div>
                            <p className="bundle-inc-title">
                              {bundle.tutor.name}{bundle.tutor.language ? ` · ${bundle.tutor.language}` : ''}
                            </p>
                            <p className="bundle-inc-sub">
                              {bundle.tutor.description || BLURB.tutor}
                            </p>
                          </div>
                        </div>

                        <div className="bundle-inc-row">
                          <Users size={18} className="bundle-inc-icon" aria-hidden="true" />
                          <div>
                            <p className="bundle-inc-title">{bundle.club.name}</p>
                            <p className="bundle-inc-sub">
                              {bundle.club.description || BLURB.club}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <footer className="bundle-card-foot">
                      <button
                        type="button"
                        className={`btn block ${bundle.bestMatch ? 'dark' : 'outline-primary'}`}
                        onClick={() => setDetailBundle(bundle)}
                      >
                        <span>View details</span>
                        <ArrowRight size={17} aria-hidden="true" />
                      </button>
                    </footer>
                  </article>
                );
              })}
            </section>
          )}
        </>
      )}

      {/* Customize Bundle Builder View (Full Existing Manual Selection) */}
      {!optLoading && cityId && hasAnyOptions && viewMode === 'custom' && (
        <form onSubmit={bookCustom} className="custom-builder-wrap">
          <div className="section-head" style={{ marginBottom: 6 }}>
            <div>
              <h2 style={{ fontSize: 'clamp(24px, 3vw, 32px)' }}>
                {city ? `Build your ${city.name} stay` : 'Build your bundle'}
              </h2>
              <p className="lede">Pick one home, one tutor, and one club. You will see one transparent total.</p>
            </div>
            {bundles.length > 0 && (
              <button type="button" className="btn outline-primary small" onClick={() => setViewMode('curated')}>
                Back to curated bundles
              </button>
            )}
          </div>

          <div className="builder">
            <div>
              <Group title="Where you'll stay" type="rental" items={options.rentals || []} picked={pick.rental} onPick={id => setPick({ ...pick, rental: id })} />
              <Group title="Learn the language" type="tutor" items={options.tutors || []} picked={pick.tutor} onPick={id => setPick({ ...pick, tutor: id })} />
              <Group title="Join a community" type="club" items={options.clubs || []} picked={pick.club} onPick={id => setPick({ ...pick, club: id })} />
            </div>
            <aside className="sheet" aria-label="Bundle summary">
              <p className="eyebrow">Your bundle</p>
              <div className="sheetline"><span>City</span><span>{city?.name || '—'}</span></div>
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

      {/* Bundle Detail Modal (Stitch Card -> Real Booking Submission) */}
      <Modal
        open={Boolean(detailBundle)}
        title={detailBundle ? `${detailBundle.label} bundle · ${city?.name || ''}` : 'Bundle details'}
        onClose={() => !busy && setDetailBundle(null)}
        wide
      >
        {detailBundle && (
          <div className="bundle-modal-content">
            <div className="bundle-modal-media">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={detailBundle.image} alt={`${detailBundle.rental.title || 'Stay'} — ${detailBundle.alt}`} />
              {detailBundle.bestMatch && <span className="badge-best modal-best-badge">Best Match</span>}
              <button type="button" className="modal-close-icon" aria-label="Close bundle details" onClick={() => !busy && setDetailBundle(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="bundle-modal-list">
              <div className="bundle-modal-item">
                <Home size={18} className="bundle-inc-icon" aria-hidden="true" />
                <div className="bundle-modal-item-text">
                  <strong>{detailBundle.rental.title}</strong>
                  <p className="muted">{detailBundle.rental.description || BLURB.rental}</p>
                </div>
                <span className="price tabular">{rupee(detailBundle.rental.monthlyPrice)}<small>/mo</small></span>
              </div>

              <div className="bundle-modal-item">
                <Languages size={18} className="bundle-inc-icon" aria-hidden="true" />
                <div className="bundle-modal-item-text">
                  <strong>{detailBundle.tutor.name}{detailBundle.tutor.language ? ` · ${detailBundle.tutor.language}` : ''}</strong>
                  <p className="muted">{detailBundle.tutor.description || BLURB.tutor}</p>
                </div>
                <span className="price tabular">{rupee(detailBundle.tutor.monthlyPrice)}<small>/mo</small></span>
              </div>

              <div className="bundle-modal-item">
                <Users size={18} className="bundle-inc-icon" aria-hidden="true" />
                <div className="bundle-modal-item-text">
                  <strong>{detailBundle.club.name}</strong>
                  <p className="muted">{detailBundle.club.description || BLURB.club}</p>
                </div>
                <span className="price tabular">{rupee(detailBundle.club.monthlyPrice)}<small>/mo</small></span>
              </div>
            </div>

            <div className="bundle-modal-pricing">
              <div className="sheetline"><span>Duration</span><span>{months} month{months > 1 ? 's' : ''}</span></div>
              <div className="sheetline"><span>Work preference</span><span>{workSetup}</span></div>
              <div className="sheetline fee"><span>Subtotal</span><span>{rupee(detailBundle.subtotal)}</span></div>
              <div className="sheetline"><span>Bundle fee (10%)</span><span>{rupee(detailBundle.fee)}</span></div>
              <div className="totalrow"><span>Total</span><strong>{rupee(detailBundle.total)}</strong></div>
            </div>

            {error && <p className="fielderr" role="alert">{error}</p>}

            <div className="bundle-modal-actions">
              <button
                type="button"
                className="btn outline-primary"
                onClick={() => customizeBundle(detailBundle)}
                disabled={busy}
              >
                Swap / customize
              </button>
              {!loading && !user && (
                <Link href="/login?next=/explore" className="btn dark">
                  Log in to book
                </Link>
              )}
              {user && !isTraveler && <p className="helper">Booking is for traveler accounts.</p>}
              {isTraveler && (
                <button
                  type="button"
                  className="btn dark"
                  disabled={busy}
                  aria-busy={busy}
                  onClick={() => submitBooking({
                    rental: detailBundle.rental._id,
                    tutor: detailBundle.tutor._id,
                    club: detailBundle.club._id
                  })}
                >
                  {busy ? 'Sending request...' : 'Request this bundle'}
                  {!busy && <ArrowRight size={16} aria-hidden="true" />}
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
