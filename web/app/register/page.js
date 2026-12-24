'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api, useAuth } from '../authContext';

const SERVICES = [
  ['rental', 'Rentals (I have a place to rent)'],
  ['tutor', 'Tutoring (I teach a language)'],
  ['club', 'Club or community (I run activities)']
];

export default function RegisterPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [type, setType] = useState('traveler');
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', city: '', bio: '' });
  const [services, setServices] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = key => e => setForm({ ...form, [key]: e.target.value });
  const toggle = s => setServices(
    services.includes(s) ? services.filter(x => x !== s) : [...services, s]);

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (type === 'provider' && !services.length)
      return setError('Choose at least one service you offer');
    setBusy(true);
    try {
      const body = { ...form, accountType: type, ...(type === 'provider' && { services }) };
      login(await api('/auth/register', { method: 'POST', body }));
      router.push('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="authbox">
      <h1>Create your account</h1>

      <div className="switch">
        <button type="button" className={type === 'traveler' ? 'on' : ''}
          onClick={() => setType('traveler')}>I'm a traveler</button>
        <button type="button" className={type === 'provider' ? 'on' : ''}
          onClick={() => setType('provider')}>I offer services</button>
      </div>

      <form onSubmit={submit} className="authform">
        <label>Full name <input required value={form.name} onChange={set('name')} /></label>
        <label>Email <input type="email" required value={form.email} onChange={set('email')} /></label>
        <label>Password (8+ characters)
          <input type="password" required minLength={8} value={form.password} onChange={set('password')} />
        </label>

        {type === 'provider' && (
          <>
            <label>Phone <input required value={form.phone} onChange={set('phone')} /></label>
            <label>City where you offer services <input required value={form.city} onChange={set('city')} /></label>
            <label>About you
              <textarea rows={3} value={form.bio} onChange={set('bio')}
                placeholder="A few lines about you and what you offer" />
            </label>
            <fieldset>
              <legend>What do you offer? (pick any, or all three)</legend>
              {SERVICES.map(([key, label]) => (
                <label key={key} className="check">
                  <input type="checkbox" checked={services.includes(key)} onChange={() => toggle(key)} />
                  {label}
                </label>
              ))}
            </fieldset>
            <p className="note">New providers are reviewed before their listings go live.</p>
          </>
        )}

        {error && <p className="error">{error}</p>}
        <button className="book" disabled={busy}>{busy ? 'Creating...' : 'Create account'}</button>
      </form>
      <p>Already have an account? <Link href="/login">Log in</Link></p>
    </main>
  );
}