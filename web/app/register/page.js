'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { BedDouble, Languages, Users } from 'lucide-react';
import { api, useAuth } from '../authContext';
import { useRedirectIfAuthed, GuardSkeleton } from '../useRequireRole';
import { homeFor } from '../../lib/roleHome';

const SERVICES = [
  ['rental', 'A home to rent', BedDouble],
  ['tutor', 'Language tutoring', Languages],
  ['club', 'A community club', Users]
];

function validate(form, type, services) {
  const errors = {};
  if (!form.name.trim()) errors.name = 'Add your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errors.email = 'Enter a valid email.';
  if (form.password.length < 8) errors.password = 'Use at least 8 characters.';
  if (type === 'provider') {
    if (!form.phone.trim()) errors.phone = 'Add a phone number.';
    if (!form.city.trim()) errors.city = 'Which city do you offer this in?';
    if (!services.length) errors.services = 'Choose at least one service you offer.';
  }
  return errors;
}

export default function RegisterPage() {
  const { login } = useAuth();
  const router = useRouter();
  const justAuthedRef = useRef(false);
  const { user, loading } = useRedirectIfAuthed(justAuthedRef);

  const [type, setType] = useState('traveler');
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', city: '', bio: '' });
  const [services, setServices] = useState([]);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  if (loading || (user && !busy)) {
    return <GuardSkeleton />;
  }

  const set = key => e => setForm({ ...form, [key]: e.target.value });
  const toggle = key => setServices(list => list.includes(key) ? list.filter(item => item !== key) : [...list, key]);

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setError('');
    const next = validate(form, type, services);
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      const body = { ...form, accountType: type, ...(type === 'provider' && { services }) };
      const data = await api('/auth/register', { method: 'POST', body });
      justAuthedRef.current = true;
      sessionStorage.setItem('welcome_banner', '1');
      login(data);
      router.replace(homeFor(data.user));
    } catch (err) {
      justAuthedRef.current = false;
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="split">
      <aside className="splitphoto" aria-hidden="true">
        <p>Stay long enough for the city to know your name.</p>
      </aside>
      <main id="main" className="splitform">
        <div className="inner">
          <p className="eyebrow">Join</p>
          <h1>Create your account</h1>
          <div className="chooser" role="radiogroup" aria-label="Account type">
            <button type="button" role="radio" aria-checked={type === 'traveler'} className={'choice' + (type === 'traveler' ? ' on' : '')} onClick={() => setType('traveler')}>
              <strong>I&apos;m a traveler</strong>
              <small>Plan a one to three month stay.</small>
            </button>
            <button type="button" role="radio" aria-checked={type === 'provider'} className={'choice' + (type === 'provider' ? ' on' : '')} onClick={() => setType('provider')}>
              <strong>I offer services</strong>
              <small>List a home, lessons or a club.</small>
            </button>
          </div>

          <form onSubmit={submit} className="stack" noValidate>
            <div className="field">
              <label htmlFor="name">Full name</label>
              <input id="name" autoComplete="name" required value={form.name} onChange={set('name')} aria-invalid={!!errors.name} aria-describedby={errors.name ? 'name-err' : undefined} />
              {errors.name && <p className="fielderr" id="name-err">{errors.name}</p>}
            </div>
            <div className="field">
              <label htmlFor="email">Email</label>
              <input id="email" type="email" autoComplete="email" inputMode="email" required value={form.email} onChange={set('email')} aria-invalid={!!errors.email} />
              {errors.email && <p className="fielderr">{errors.email}</p>}
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <div className="pw">
                <input id="password" type={show ? 'text' : 'password'} autoComplete="new-password" required minLength={8} value={form.password} onChange={set('password')} aria-invalid={!!errors.password} />
                <button type="button" className="toggle" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(v => !v)}>{show ? 'Hide' : 'Show'}</button>
              </div>
              {errors.password && <p className="fielderr">{errors.password}</p>}
            </div>

            <div className={'expand' + (type === 'provider' ? ' open' : '')}>
              <div>
                <div className="stack" style={{ paddingTop: 4 }}>
                  <div className="field">
                    <label htmlFor="phone">Phone</label>
                    <input id="phone" type="tel" autoComplete="tel" inputMode="tel" value={form.phone} onChange={set('phone')} required={type === 'provider'} />
                    {errors.phone && <p className="fielderr">{errors.phone}</p>}
                  </div>
                  <div className="field">
                    <label htmlFor="city">City where you offer services</label>
                    <input id="city" autoComplete="address-level2" value={form.city} onChange={set('city')} required={type === 'provider'} placeholder="Goa, Jaipur, Pondicherry..." />
                    {errors.city && <p className="fielderr">{errors.city}</p>}
                  </div>
                  <div className="field">
                    <label htmlFor="bio">About you</label>
                    <textarea id="bio" rows={3} value={form.bio} onChange={set('bio')} placeholder="A few lines about you and what you offer" />
                  </div>
                  <div>
                    <p className="legend" id="services-label">What do you offer?</p>
                    <div className="chips" role="group" aria-labelledby="services-label">
                      {SERVICES.map(([key, label, Icon]) => (
                        <button type="button" key={key} className={'chip' + (services.includes(key) ? ' on' : '')} aria-pressed={services.includes(key)} onClick={() => toggle(key)}>
                          <Icon size={16} aria-hidden="true" /> {label}
                        </button>
                      ))}
                    </div>
                    {errors.services && <p className="fielderr">{errors.services}</p>}
                  </div>
                  <p className="note">New hosts are reviewed before their listings go live.</p>
                </div>
              </div>
            </div>

            {error && <p className="fielderr" role="alert">{error}</p>}
            <button className="btn dark block" disabled={busy} aria-busy={busy}>{busy ? 'Creating...' : 'Create account'}</button>
          </form>
          <p style={{ marginTop: 16 }}>Already have an account? <Link href="/login">Log in</Link></p>
        </div>
      </main>
    </div>
  );
}
