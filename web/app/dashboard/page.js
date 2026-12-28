'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api, useAuth } from '../authContext';
import { Modal, rupee, useToast } from '../ui';

const LABEL = { rental: 'Rental', tutor: 'Tutoring', club: 'Club' };
const empty = { type: '', city: '', title: '', price: '', language: '', description: '' };

export default function Dashboard() {
  const { user, loading } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [cities, setCities] = useState([]);
  const [requests, setRequests] = useState([]);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    const token = localStorage.getItem('token');
    return Promise.all([
      api('/provider/listings', { token }),
      api('/cities'),
      api('/provider/requests', { token }).catch(() => [])
    ]).then(([listings, cityList, reqs]) => {
      setData(listings);
      setCities(cityList);
      setRequests(Array.isArray(reqs) ? reqs : []);
      setLoadError('');
    }).catch(err => setLoadError(err.message));
  }, []);

  useEffect(() => {
    if (user?.roles?.includes('provider')) load();
  }, [user, load]);

  if (loading) {
    return <main id="main" className="page"><div className="wrap"><div className="skel tile" /><div className="skel card" style={{ marginTop: 16 }} /></div></main>;
  }
  if (!user) {
    return (
      <main id="main" className="page"><div className="narrow panel">
        <h1>Provider dashboard</h1>
        <p className="lede" style={{ margin: '8px 0 16px' }}>Log in with your host account to manage listings.</p>
        <Link href="/login" className="btn dark">Log in</Link>
      </div></main>
    );
  }
  if (!user.roles?.includes('provider')) {
    return (
      <main id="main" className="page"><div className="narrow panel">
        <h1>This page is for hosts</h1>
        <p className="lede" style={{ margin: '8px 0 16px' }}>Traveler accounts plan a stay. Host accounts list a home, lessons or a club.</p>
        <Link href="/register" className="btn dark">Become a host</Link>
      </div></main>
    );
  }
  if (!data) {
    return (
      <main id="main" className="page"><div className="wrap">
        {loadError ? <p className="fielderr" role="alert">{loadError} <button className="btn ghost small" onClick={load}>Try again</button></p> : <div className="skel card" />}
      </div></main>
    );
  }

  const services = data.profile?.services || [];
  const all = [
    ...data.rentals.map(item => ({ ...item, type: 'rental' })),
    ...data.tutors.map(item => ({ ...item, type: 'tutor' })),
    ...data.clubs.map(item => ({ ...item, type: 'club' }))
  ];
  const cityName = id => cities.find(city => city._id === id)?.name || '';
  const activeCount = all.filter(item => item.active !== false).length;
  const pendingCount = requests.filter(item => item.status === 'pending').length;
  const status = data.profile?.status;
  const set = key => e => setForm({ ...form, [key]: e.target.value });

  async function add(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api('/provider/listings', {
        method: 'POST',
        token: localStorage.getItem('token'),
        body: { ...form, price: Number(form.price) }
      });
      setForm(empty);
      toast('Listing added.');
      await load();
    } catch (err) {
      setError(err.message);
      toast(err.message, 'bad');
    } finally {
      setBusy(false);
    }
  }

  async function toggle(item) {
    try {
      await api(`/provider/listings/${item.type}/${item._id}`, {
        method: 'PATCH',
        token: localStorage.getItem('token'),
        body: { active: !item.active }
      });
      toast(item.active ? 'Listing hidden.' : 'Listing visible again.');
      await load();
    } catch (err) {
      toast(err.message, 'bad');
    }
  }

  async function remove() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await api(`/provider/listings/${pendingDelete.type}/${pendingDelete._id}`, {
        method: 'DELETE',
        token: localStorage.getItem('token')
      });
      toast('Listing deleted.');
      setPendingDelete(null);
      await load();
    } catch (err) {
      toast(err.message, 'bad');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <main id="main" className="page">
      <div className="wrap">
        <p className="eyebrow">Host</p>
        <h1>Your listings</h1>
        <p className="lede">You offer {services.map(service => LABEL[service] || service).join(', ') || 'no services yet'}.</p>
        {status === 'pending' && <div className="banner wait" role="status">Your profile is waiting for approval. Travelers will see listings after it is approved.</div>}
        {status === 'rejected' && <div className="banner bad" role="status">Your profile was not approved. Travelers cannot see your listings.</div>}
        {status === 'approved' && <div className="banner good" role="status">Approved. Active listings can appear to travelers.</div>}

        <div className="stats">
          <div className="stat"><strong>{activeCount}</strong><span>Active listings</span></div>
          <div className="stat"><strong>{pendingCount}</strong><span>Pending requests</span></div>
          <div className="stat"><strong>{all.length}</strong><span>All listings</span></div>
          <div className="stat"><strong className="badge" style={{ fontSize: 16 }}>{status || 'unknown'}</strong><span>Profile status</span></div>
        </div>

        <form id="add" onSubmit={add} className="panel stack" style={{ marginBottom: 28 }}>
          <h2>Add a listing</h2>
          <div className="formgrid" style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
            <div className="field">
              <label htmlFor="type">Type</label>
              <select id="type" required value={form.type} onChange={set('type')}>
                <option value="">Choose</option>
                {services.map(service => <option key={service} value={service}>{LABEL[service]}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="city">City</label>
              <select id="city" required value={form.city} onChange={set('city')}>
                <option value="">Choose</option>
                {cities.map(city => <option key={city._id} value={city._id}>{city.name}</option>)}
              </select>
            </div>
            <div className="field" style={{ gridColumn: '1 / -1' }}>
              <label htmlFor="title">Title</label>
              <input id="title" required value={form.title} onChange={set('title')} placeholder="Sea-view studio, Konkani classes, Sunday walk" />
            </div>
            {form.type === 'tutor' && (
              <div className="field">
                <label htmlFor="language">Language</label>
                <input id="language" required value={form.language} onChange={set('language')} placeholder="Hindi, Konkani, French" />
              </div>
            )}
            <div className="field">
              <label htmlFor="price">Price per month (₹)</label>
              <input id="price" required type="number" inputMode="numeric" min="1" value={form.price} onChange={set('price')} />
            </div>
            <div className="field" style={{ gridColumn: '1 / -1' }}>
              <label htmlFor="description">Description</label>
              <textarea id="description" rows={2} value={form.description} onChange={set('description')} />
            </div>
          </div>
          {error && <p className="fielderr" role="alert">{error}</p>}
          <button className="btn dark" disabled={busy} aria-busy={busy}>{busy ? 'Adding...' : 'Add listing'}</button>
        </form>

        <h2>What you have listed</h2>
        {all.length === 0 && (
          <div className="panel" style={{ marginTop: 12, textAlign: 'center', padding: 32 }}>
            <h3>No listings yet</h3>
            <p className="lede" style={{ margin: '8px auto 16px' }}>Add a home, a class or a club. It stays hidden from travelers until your profile is approved.</p>
            <a href="#add" className="btn dark">Add your first listing</a>
          </div>
        )}
        <div className="listinggrid" style={{ marginTop: 14 }}>
          {all.map(item => (
            <article key={item.type + item._id} className={'listingcard' + (item.active === false ? ' off' : '')}>
              <span className="badge">{LABEL[item.type]}</span>
              <h3>{item.title || item.name}</h3>
              <p className="muted">{cityName(item.city) || 'City'} · {rupee(item.monthlyPrice)} / month{item.active === false ? ' · hidden' : ''}</p>
              {item.description && <p className="muted">{item.description}</p>}
              <div className="actions">
                <button className="btn ghost small" onClick={() => toggle(item)}>{item.active === false ? 'Show' : 'Hide'}</button>
                <button className="btn danger small" onClick={() => setPendingDelete(item)}>Delete</button>
              </div>
            </article>
          ))}
        </div>
      </div>

      <Modal open={!!pendingDelete} title="Delete this listing?" onClose={() => !deleting && setPendingDelete(null)}>
        <p>{pendingDelete ? (pendingDelete.title || pendingDelete.name) : ''} will be removed. This cannot be undone.</p>
        <div className="actions">
          <button className="btn ghost small" onClick={() => setPendingDelete(null)} disabled={deleting}>Keep it</button>
          <button className="btn dark small" onClick={remove} disabled={deleting}>{deleting ? 'Deleting...' : 'Delete'}</button>
        </div>
      </Modal>
    </main>
  );
}
