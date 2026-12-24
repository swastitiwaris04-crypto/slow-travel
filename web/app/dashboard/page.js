'use client';
import { useEffect, useState } from 'react';
import { api, useAuth } from '../authContext';

const LABEL = { rental: 'Rental', tutor: 'Tutoring', club: 'Club' };
const empty = { type: '', city: '', title: '', price: '', language: '', description: '' };

export default function Dashboard() {
  const { user, loading } = useAuth();
  const [data, setData] = useState(null);
  const [cities, setCities] = useState([]);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');
  const token = () => localStorage.getItem('token');
  const set = key => e => setForm({ ...form, [key]: e.target.value });

  const load = () =>
    api('/provider/listings', { token: token() }).then(setData).catch(e => setError(e.message));

  useEffect(() => {
    if (!user?.roles.includes('provider')) return;
    load();
    api('/cities').then(setCities);
  }, [user]);

  if (loading) return null;
  if (!user) return <main className="authbox"><p>Please log in first.</p></main>;
  if (!user.roles.includes('provider'))
    return <main className="authbox"><p>This page is for service providers.</p></main>;
  if (!data) return <main className="authbox"><p>{error || 'Loading...'}</p></main>;

  const services = data.profile?.services || [];
  const all = [
    ...data.rentals.map(i => ({ ...i, type: 'rental' })),
    ...data.tutors.map(i => ({ ...i, type: 'tutor' })),
    ...data.clubs.map(i => ({ ...i, type: 'club' }))
  ];
  const cityName = id => cities.find(c => c._id === id)?.name || '';

  async function add(e) {
    e.preventDefault();
    setError('');
    try {
      await api('/provider/listings', {
        method: 'POST', token: token(),
        body: { ...form, price: Number(form.price) }
      });
      setForm(empty);
      load();
    } catch (err) { setError(err.message); }
  }

  async function toggle(item) {
    await api(`/provider/listings/${item.type}/${item._id}`, {
      method: 'PATCH', token: token(), body: { active: !item.active }
    });
    load();
  }

  async function remove(item) {
    if (!window.confirm('Delete this listing?')) return;
    await api(`/provider/listings/${item.type}/${item._id}`, { method: 'DELETE', token: token() });
    load();
  }

  return (
    <main>
      <h1>Provider dashboard</h1>
      <p className="sub">
        Profile status: <strong>{data.profile?.status}</strong> · You offer:{' '}
        {services.map(s => LABEL[s]).join(', ')}
      </p>
      {data.profile?.status !== 'approved' && (
        <p className="note">
            {data.profile?.status === 'rejected'
            ? 'Your profile was not approved. Travelers cannot see your listings.'
            : 'Your profile is waiting for admin approval. Travelers will see your listings once approved.'}
        </p>
)}

      <form onSubmit={add} className="authform box">
        <h3>Add a listing</h3>
        <label>Type
          <select required value={form.type} onChange={set('type')}>
            <option value="">Choose</option>
            {services.map(s => <option key={s} value={s}>{LABEL[s]}</option>)}
          </select>
        </label>
        <label>City
          <select required value={form.city} onChange={set('city')}>
            <option value="">Choose</option>
            {cities.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
        </label>
        <label>Title <input required value={form.title} onChange={set('title')}
          placeholder="e.g. Sea-view studio, Konkani classes, Sunday trek club" /></label>
        {form.type === 'tutor' && (
          <label>Language <input required value={form.language} onChange={set('language')} /></label>
        )}
        <label>Price per month (₹) <input required type="number" min="1" value={form.price} onChange={set('price')} /></label>
        <label>Description <textarea rows={2} value={form.description} onChange={set('description')} /></label>
        {error && <p className="error">{error}</p>}
        <button className="book">Add listing</button>
      </form>

      <h3>Your listings</h3>
      {all.length === 0 && <p className="sub">Nothing yet. Add your first listing above.</p>}
      {all.map(item => (
        <div key={item._id} className={'listing' + (item.active ? '' : ' off')}>
          <div>
            <strong>{item.title || item.name}</strong>
            <div className="sub">
              {LABEL[item.type]} · {cityName(item.city)} · ₹{item.monthlyPrice}/month
              {!item.active && ' · hidden'}
            </div>
          </div>
          <div className="actions">
            <button onClick={() => toggle(item)}>{item.active ? 'Hide' : 'Show'}</button>
            <button onClick={() => remove(item)}>Delete</button>
          </div>
        </div>
      ))}
    </main>
  );
}