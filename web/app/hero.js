'use client';
import { useEffect, useState } from 'react';
import { Search, CalendarDays } from 'lucide-react';

const BG = [
  ['goa', '#6b5344'],
  ['jaipur', '#8a5340'],
  ['pondicherry', '#3e6670'],
  ['mountains', '#3d5648']
];

export default function Hero({ cities, cityId, months, setMonths, onCity }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => setI(n => (n + 1) % BG.length), 7000);
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="hero" id="plan" aria-label="Plan a stay">
      {BG.map(([file, tone], n) => (
        <div
          key={file}
          className={'hero-bg' + (n === i ? ' on' : '')}
          style={{ backgroundColor: tone, backgroundImage: `url(/images/${file}.jpg)` }}
        />
      ))}
      <div className="hero-shade" />
      <div className="hero-in">
        <h1>Explore your place to stay</h1>
        <div className="searchbar">
          <label className="sfield">
            <Search size={20} aria-hidden="true" />
            <select value={cityId} onChange={e => onCity(e.target.value)} aria-label="City">
              <option value="">Where do you want to live?</option>
              {cities.map(city => <option key={city._id} value={city._id}>{city.name}{city.country ? `, ${city.country}` : ''}</option>)}
            </select>
          </label>
          <label className="sfield">
            <CalendarDays size={20} aria-hidden="true" />
            <select value={months} onChange={e => setMonths(Number(e.target.value))} aria-label="Length of stay">
              {[1, 2, 3].map(m => <option key={m} value={m}>{m} month{m > 1 ? 's' : ''}</option>)}
            </select>
          </label>
          <a href="#results" className="btn tan searchbtn">Plan my stay</a>
        </div>
        <div className="tagline">
          <p>We provide a variety of the best lodging, lessons and clubs for a longer stay.</p>
          <small>Don&apos;t worry about the quality of the service.</small>
        </div>
      </div>
    </section>
  );
}
