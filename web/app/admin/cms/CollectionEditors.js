'use client';
import { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, Edit3, Copy, Upload, Check } from 'lucide-react';
import { api } from '../../authContext';
import { Modal, rupee, useToast } from '../../ui';
import { mediaUrl, StarRating, formatDate, ROLE_LABELS } from '../../components/CmsUi';

const tok = () => localStorage.getItem('token');

/* ---------- Generic helper for CRUD collections ---------- */
function useAdminList(path) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    return api(path, { token: tok() })
      .then(data => { setError(''); setItems(data); })
      .catch(err => setError(err.message));
  }, [path]);
  useEffect(() => {
    let active = true;
    api(path, { token: tok() })
      .then(data => { if (active) { setError(''); setItems(data); } })
      .catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [path]);
  return { items, error, load, setItems };
}

/* ---------- 1. Services Manager ---------- */
const EMPTY_SVC = {
  title: '', slug: '', category: 'package', summary: '', description: '',
  price: 0, billingPeriod: 'month', features: '', badge: '', imageUrl: '', videoUrl: '',
  featured: false, published: true, order: 0
};

export function ServicesManager() {
  const toast = useToast();
  const { items, error, load } = useAdminList('/admin/cms/services');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_SVC);
  const [busy, setBusy] = useState(false);

  function openNew() { setEditing('new'); setForm(EMPTY_SVC); }
  function openEdit(item) {
    setEditing(item._id);
    setForm({ ...EMPTY_SVC, ...item, features: (item.features || []).join('\n') });
  }
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const body = { ...form, price: Number(form.price), order: Number(form.order) };
      if (editing === 'new') {
        await api('/admin/cms/services', { method: 'POST', token: tok(), body });
        toast('Service created.');
      } else {
        await api(`/admin/cms/services/${editing}`, { method: 'PUT', token: tok(), body });
        toast('Service updated.');
      }
      setEditing(null);
      await load();
    } catch (err) {
      toast(err.message, 'bad');
    } finally {
      setBusy(false);
    }
  }

  async function remove(item) {
    if (!confirm(`Delete "${item.title}"?`)) return;
    try {
      await api(`/admin/cms/services/${item._id}`, { method: 'DELETE', token: tok() });
      toast('Service deleted.');
      await load();
    } catch (err) { toast(err.message, 'bad'); }
  }

  return (
    <div className="panel stack">
      <div className="cms-head">
        <div><h2>Services &amp; Products</h2><p className="note">Manage offerings, pricing details, features, and media.</p></div>
        <button type="button" className="btn dark small" onClick={openNew}><Plus size={15} /> Add service</button>
      </div>
      {error && <p className="fielderr">{error}</p>}
      {!items && !error && <div className="skel card" />}
      <div className="stack">
        {items?.map(s => (
          <div key={s._id} className="request">
            <div>
              <strong>{s.title}</strong>{' '}
              <span className="badge">{s.category}</span>{' '}
              {s.published ? <span className="badge accepted">Published</span> : <span className="badge wait">Draft</span>}{' '}
              {s.featured && <span className="badge">Featured</span>}
              <p className="muted">{s.price > 0 ? `${rupee(s.price)} / ${s.billingPeriod}` : 'Free'} · {s.summary}</p>
            </div>
            <div className="actions">
              <button type="button" className="btn ghost small" onClick={() => openEdit(s)}><Edit3 size={14} /> Edit</button>
              <button type="button" className="btn danger small" onClick={() => remove(s)}><Trash2 size={14} /> Delete</button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={!!editing} title={editing === 'new' ? 'Add service' : 'Edit service'} onClose={() => !busy && setEditing(null)}>
        <form onSubmit={save} className="stack" style={{ maxHeight: '70vh', overflowY: 'auto', paddingRight: 4 }}>
          <div className="field"><label>Title *</label><input required value={form.title} onChange={set('title')} /></div>
          <div className="two-col-tight">
            <div className="field">
              <label>Category</label>
              <select value={form.category} onChange={set('category')}>
                <option value="package">Package / Bundle</option>
                <option value="accommodation">Accommodation</option>
                <option value="language">Language</option>
                <option value="community">Community</option>
                <option value="addon">Add-on</option>
              </select>
            </div>
            <div className="field"><label>Badge (e.g. Popular)</label><input value={form.badge} onChange={set('badge')} /></div>
          </div>
          <div className="two-col-tight">
            <div className="field"><label>Price (₹)</label><input type="number" min="0" value={form.price} onChange={set('price')} /></div>
            <div className="field">
              <label>Billing period</label>
              <select value={form.billingPeriod} onChange={set('billingPeriod')}>
                <option value="month">Per month</option>
                <option value="session">Per session</option>
                <option value="stay">Per stay</option>
                <option value="one-time">One-time</option>
              </select>
            </div>
          </div>
          <div className="field"><label>Short summary</label><input value={form.summary} onChange={set('summary')} /></div>
          <div className="field"><label>Full description</label><textarea rows={3} value={form.description} onChange={set('description')} /></div>
          <div className="field"><label>Features (one per line)</label><textarea rows={3} value={form.features} onChange={set('features')} /></div>
          <div className="two-col-tight">
            <div className="field"><label>Image URL</label><input value={form.imageUrl} onChange={set('imageUrl')} placeholder="/uploads/... or https://..." /></div>
            <div className="field"><label>Video URL</label><input value={form.videoUrl} onChange={set('videoUrl')} placeholder="/uploads/... or https://..." /></div>
          </div>
          <div className="two-col-tight">
            <div className="field"><label>Order</label><input type="number" value={form.order} onChange={set('order')} /></div>
            <div className="field"><label>Slug (optional)</label><input value={form.slug} onChange={set('slug')} placeholder="auto-generated" /></div>
          </div>
          <div className="checkrow">
            <label><input type="checkbox" checked={form.published} onChange={set('published')} /> Published</label>
            <label><input type="checkbox" checked={form.featured} onChange={set('featured')} /> Featured</label>
          </div>
          <div className="actions">
            <button type="button" className="btn ghost small" onClick={() => setEditing(null)}>Cancel</button>
            <button type="submit" className="btn dark small" disabled={busy}>{busy ? 'Saving...' : 'Save service'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* ---------- 2. Blog Manager ---------- */
const EMPTY_POST = {
  title: '', slug: '', category: 'article', excerpt: '', content: '',
  author: 'Slow-Travel Team', coverImage: '', videoUrl: '', tags: '', readTime: '4 min read',
  featured: false, published: true
};

export function BlogManager() {
  const toast = useToast();
  const { items, error, load } = useAdminList('/admin/cms/blog');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_POST);
  const [busy, setBusy] = useState(false);

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  function openNew() { setEditing('new'); setForm(EMPTY_POST); }
  function openEdit(item) {
    setEditing(item._id);
    setForm({ ...EMPTY_POST, ...item, tags: (item.tags || []).join(', ') });
  }

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      if (editing === 'new') {
        await api('/admin/cms/blog', { method: 'POST', token: tok(), body: form });
        toast('Article published.');
      } else {
        await api(`/admin/cms/blog/${editing}`, { method: 'PUT', token: tok(), body: form });
        toast('Article updated.');
      }
      setEditing(null);
      await load();
    } catch (err) { toast(err.message, 'bad'); } finally { setBusy(false); }
  }

  async function remove(item) {
    if (!confirm(`Delete article "${item.title}"?`)) return;
    try {
      await api(`/admin/cms/blog/${item._id}`, { method: 'DELETE', token: tok() });
      toast('Article deleted.');
      await load();
    } catch (err) { toast(err.message, 'bad'); }
  }

  return (
    <div className="panel stack">
      <div className="cms-head">
        <div><h2>Blog &amp; Insights</h2><p className="note">Publish articles, city guides, announcements, and news.</p></div>
        <button type="button" className="btn dark small" onClick={openNew}><Plus size={15} /> New article</button>
      </div>
      {error && <p className="fielderr">{error}</p>}
      <div className="stack">
        {items?.map(p => (
          <div key={p._id} className="request">
            <div>
              <strong>{p.title}</strong>{' '}
              <span className="badge">{p.category}</span>{' '}
              {p.published ? <span className="badge accepted">Published</span> : <span className="badge wait">Draft</span>}
              <p className="muted">{p.author} · {formatDate(p.publishedAt)} · /blog/{p.slug}</p>
            </div>
            <div className="actions">
              <button type="button" className="btn ghost small" onClick={() => openEdit(p)}><Edit3 size={14} /> Edit</button>
              <button type="button" className="btn danger small" onClick={() => remove(p)}><Trash2 size={14} /> Delete</button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={!!editing} title={editing === 'new' ? 'New article' : 'Edit article'} onClose={() => !busy && setEditing(null)}>
        <form onSubmit={save} className="stack" style={{ maxHeight: '72vh', overflowY: 'auto', paddingRight: 4 }}>
          <div className="field"><label>Title *</label><input required value={form.title} onChange={set('title')} /></div>
          <div className="two-col-tight">
            <div className="field">
              <label>Category</label>
              <select value={form.category} onChange={set('category')}>
                <option value="article">Article</option>
                <option value="guide">City Guide</option>
                <option value="news">Company News</option>
                <option value="update">Update</option>
              </select>
            </div>
            <div className="field"><label>Author</label><input value={form.author} onChange={set('author')} /></div>
          </div>
          <div className="two-col-tight">
            <div className="field"><label>Read time</label><input value={form.readTime} onChange={set('readTime')} /></div>
            <div className="field"><label>Slug (optional)</label><input value={form.slug} onChange={set('slug')} placeholder="auto-generated" /></div>
          </div>
          <div className="field"><label>Excerpt</label><textarea rows={2} value={form.excerpt} onChange={set('excerpt')} /></div>
          <div className="field"><label>Article content * (blank lines split paragraphs)</label><textarea rows={6} required value={form.content} onChange={set('content')} /></div>
          <div className="field"><label>Tags (comma separated)</label><input value={form.tags} onChange={set('tags')} placeholder="Slow Travel, Goa, Guide" /></div>
          <div className="two-col-tight">
            <div className="field"><label>Cover image URL</label><input value={form.coverImage} onChange={set('coverImage')} /></div>
            <div className="field"><label>Video URL</label><input value={form.videoUrl} onChange={set('videoUrl')} /></div>
          </div>
          <div className="checkrow">
            <label><input type="checkbox" checked={form.published} onChange={set('published')} /> Published</label>
            <label><input type="checkbox" checked={form.featured} onChange={set('featured')} /> Featured</label>
          </div>
          <div className="actions">
            <button type="button" className="btn ghost small" onClick={() => setEditing(null)}>Cancel</button>
            <button type="submit" className="btn dark small" disabled={busy}>{busy ? 'Saving...' : 'Save article'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* ---------- 3. Careers Manager ---------- */
const EMPTY_JOB = {
  title: '', department: 'Operations', location: 'Remote / India', type: 'full-time',
  workMode: 'remote', compensation: '', summary: '', responsibilities: '', requirements: '',
  deadline: '', published: true
};

export function CareersManager() {
  const toast = useToast();
  const { items, error, load } = useAdminList('/admin/cms/careers');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_JOB);
  const [busy, setBusy] = useState(false);

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  function openNew() { setEditing('new'); setForm(EMPTY_JOB); }
  function openEdit(item) {
    setEditing(item._id);
    setForm({
      ...EMPTY_JOB, ...item,
      responsibilities: (item.responsibilities || []).join('\n'),
      requirements: (item.requirements || []).join('\n')
    });
  }

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      if (editing === 'new') {
        await api('/admin/cms/careers', { method: 'POST', token: tok(), body: form });
        toast('Job opening posted.');
      } else {
        await api(`/admin/cms/careers/${editing}`, { method: 'PUT', token: tok(), body: form });
        toast('Job opening updated.');
      }
      setEditing(null);
      await load();
    } catch (err) { toast(err.message, 'bad'); } finally { setBusy(false); }
  }

  async function remove(item) {
    if (!confirm(`Delete "${item.title}"?`)) return;
    try {
      await api(`/admin/cms/careers/${item._id}`, { method: 'DELETE', token: tok() });
      toast('Job deleted.');
      await load();
    } catch (err) { toast(err.message, 'bad'); }
  }

  return (
    <div className="panel stack">
      <div className="cms-head">
        <div><h2>Careers &amp; Internships</h2><p className="note">Post, edit, close, or remove job and internship openings.</p></div>
        <button type="button" className="btn dark small" onClick={openNew}><Plus size={15} /> Post opening</button>
      </div>
      {error && <p className="fielderr">{error}</p>}
      <div className="stack">
        {items?.map(j => (
          <div key={j._id} className="request">
            <div>
              <strong>{j.title}</strong>{' '}
              <span className="badge">{j.type}</span>{' '}
              <span className="badge">{j.workMode}</span>{' '}
              {j.published ? <span className="badge accepted">Open</span> : <span className="badge wait">Hidden</span>}
              <p className="muted">{j.department} · {j.location} {j.compensation ? `· ${j.compensation}` : ''}</p>
            </div>
            <div className="actions">
              <button type="button" className="btn ghost small" onClick={() => openEdit(j)}><Edit3 size={14} /> Edit</button>
              <button type="button" className="btn danger small" onClick={() => remove(j)}><Trash2 size={14} /> Delete</button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={!!editing} title={editing === 'new' ? 'Post job opening' : 'Edit job opening'} onClose={() => !busy && setEditing(null)}>
        <form onSubmit={save} className="stack" style={{ maxHeight: '72vh', overflowY: 'auto', paddingRight: 4 }}>
          <div className="field"><label>Job title *</label><input required value={form.title} onChange={set('title')} /></div>
          <div className="two-col-tight">
            <div className="field"><label>Department</label><input value={form.department} onChange={set('department')} /></div>
            <div className="field"><label>Location</label><input value={form.location} onChange={set('location')} /></div>
          </div>
          <div className="two-col-tight">
            <div className="field">
              <label>Type</label>
              <select value={form.type} onChange={set('type')}>
                <option value="full-time">Full-time</option>
                <option value="part-time">Part-time</option>
                <option value="internship">Internship</option>
                <option value="contract">Contract</option>
              </select>
            </div>
            <div className="field">
              <label>Work mode</label>
              <select value={form.workMode} onChange={set('workMode')}>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
                <option value="onsite">Onsite</option>
              </select>
            </div>
          </div>
          <div className="two-col-tight">
            <div className="field"><label>Compensation / stipend</label><input value={form.compensation} onChange={set('compensation')} /></div>
            <div className="field"><label>Deadline (YYYY-MM-DD)</label><input value={form.deadline} onChange={set('deadline')} /></div>
          </div>
          <div className="field"><label>Summary</label><textarea rows={2} value={form.summary} onChange={set('summary')} /></div>
          <div className="field"><label>Responsibilities (one per line)</label><textarea rows={3} value={form.responsibilities} onChange={set('responsibilities')} /></div>
          <div className="field"><label>Requirements (one per line)</label><textarea rows={3} value={form.requirements} onChange={set('requirements')} /></div>
          <label><input type="checkbox" checked={form.published} onChange={set('published')} /> Published on Careers page</label>
          <div className="actions">
            <button type="button" className="btn ghost small" onClick={() => setEditing(null)}>Cancel</button>
            <button type="submit" className="btn dark small" disabled={busy}>{busy ? 'Saving...' : 'Save opening'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* ---------- 4. Job Applications ---------- */
export function ApplicationsManager() {
  const toast = useToast();
  const { items, error, load } = useAdminList('/admin/cms/applications');

  async function setStatus(app, status) {
    try {
      await api(`/admin/cms/applications/${app._id}`, { method: 'PATCH', token: tok(), body: { status } });
      toast(`Marked ${app.applicantName} as ${status}.`);
      await load();
    } catch (err) { toast(err.message, 'bad'); }
  }

  async function remove(app) {
    if (!confirm(`Delete application from ${app.applicantName}?`)) return;
    try {
      await api(`/admin/cms/applications/${app._id}`, { method: 'DELETE', token: tok() });
      toast('Application removed.');
      await load();
    } catch (err) { toast(err.message, 'bad'); }
  }

  return (
    <div className="panel stack">
      <div><h2>Job Applications</h2><p className="note">Review candidates submitted from the Careers page.</p></div>
      {error && <p className="fielderr">{error}</p>}
      {items?.length === 0 && <p className="empty">No applications submitted yet.</p>}
      <div className="stack">
        {items?.map(app => (
          <article key={app._id} className="request" style={{ flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <strong>{app.applicantName}</strong> <span className={`badge ${app.status === 'shortlisted' || app.status === 'hired' ? 'accepted' : app.status === 'rejected' ? 'rejected' : 'wait'}`}>{app.status}</span>
                <p className="muted">Role: {app.jobTitle} · {app.email} {app.phone ? `· ${app.phone}` : ''}</p>
                <p className="muted">{formatDate(app.createdAt)} {app.experience ? `· ${app.experience}` : ''}</p>
              </div>
              <div className="actions">
                <select value={app.status} onChange={e => setStatus(app, e.target.value)} aria-label="Application status" className="compact-select">
                  {['new', 'reviewing', 'shortlisted', 'hired', 'rejected'].map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <button type="button" className="btn danger small" onClick={() => remove(app)}><Trash2 size={14} /></button>
              </div>
            </div>
            <p style={{ fontSize: 14.5, whiteSpace: 'pre-line' }}>{app.coverLetter}</p>
            <div className="actions">
              {app.resumeUrl && <a href={app.resumeUrl} target="_blank" rel="noreferrer" className="btn ghost small">Resume</a>}
              {app.portfolioUrl && <a href={app.portfolioUrl} target="_blank" rel="noreferrer" className="btn ghost small">Portfolio</a>}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

/* ---------- 5. Partners & Clients Manager ---------- */
const EMPTY_PARTNER = { name: '', type: 'partner', logoUrl: '', websiteUrl: '', description: '', highlight: '', featured: false, published: true, order: 0 };

export function PartnersManager() {
  const toast = useToast();
  const { items, error, load } = useAdminList('/admin/cms/partners');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_PARTNER);
  const [busy, setBusy] = useState(false);

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  function openNew() { setEditing('new'); setForm(EMPTY_PARTNER); }
  function openEdit(item) { setEditing(item._id); setForm({ ...EMPTY_PARTNER, ...item }); }

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const body = { ...form, order: Number(form.order) };
      if (editing === 'new') {
        await api('/admin/cms/partners', { method: 'POST', token: tok(), body });
        toast('Partner added.');
      } else {
        await api(`/admin/cms/partners/${editing}`, { method: 'PUT', token: tok(), body });
        toast('Partner updated.');
      }
      setEditing(null);
      await load();
    } catch (err) { toast(err.message, 'bad'); } finally { setBusy(false); }
  }

  async function remove(item) {
    if (!confirm(`Delete "${item.name}"?`)) return;
    try {
      await api(`/admin/cms/partners/${item._id}`, { method: 'DELETE', token: tok() });
      toast('Deleted.');
      await load();
    } catch (err) { toast(err.message, 'bad'); }
  }

  return (
    <div className="panel stack">
      <div className="cms-head">
        <div><h2>Clients &amp; Partners</h2><p className="note">Manage logos, alliances, clients, and collaborations.</p></div>
        <button type="button" className="btn dark small" onClick={openNew}><Plus size={15} /> Add partner</button>
      </div>
      {error && <p className="fielderr">{error}</p>}
      <div className="stack">
        {items?.map(p => (
          <div key={p._id} className="request">
            <div>
              <strong>{p.name}</strong> <span className="badge">{p.type}</span>{' '}
              {p.published ? <span className="badge accepted">Published</span> : <span className="badge wait">Draft</span>}
              <p className="muted">{p.highlight || p.description}</p>
            </div>
            <div className="actions">
              <button type="button" className="btn ghost small" onClick={() => openEdit(p)}><Edit3 size={14} /> Edit</button>
              <button type="button" className="btn danger small" onClick={() => remove(p)}><Trash2 size={14} /></button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={!!editing} title={editing === 'new' ? 'Add client / partner' : 'Edit client / partner'} onClose={() => !busy && setEditing(null)}>
        <form onSubmit={save} className="stack">
          <div className="field"><label>Name *</label><input required value={form.name} onChange={set('name')} /></div>
          <div className="two-col-tight">
            <div className="field">
              <label>Type</label>
              <select value={form.type} onChange={set('type')}>
                <option value="client">Client</option>
                <option value="partner">Partner</option>
                <option value="alliance">Strategic Alliance</option>
                <option value="collaboration">Collaboration</option>
              </select>
            </div>
            <div className="field"><label>Order</label><input type="number" value={form.order} onChange={set('order')} /></div>
          </div>
          <div className="field"><label>Highlight tag (e.g. 30+ workshops)</label><input value={form.highlight} onChange={set('highlight')} /></div>
          <div className="field"><label>Description</label><textarea rows={2} value={form.description} onChange={set('description')} /></div>
          <div className="two-col-tight">
            <div className="field"><label>Logo URL</label><input value={form.logoUrl} onChange={set('logoUrl')} placeholder="/uploads/... or https://..." /></div>
            <div className="field"><label>Website URL</label><input value={form.websiteUrl} onChange={set('websiteUrl')} placeholder="https://..." /></div>
          </div>
          <div className="checkrow">
            <label><input type="checkbox" checked={form.published} onChange={set('published')} /> Published</label>
            <label><input type="checkbox" checked={form.featured} onChange={set('featured')} /> Featured on Home</label>
          </div>
          <div className="actions">
            <button type="button" className="btn ghost small" onClick={() => setEditing(null)}>Cancel</button>
            <button type="submit" className="btn dark small" disabled={busy}>{busy ? 'Saving...' : 'Save'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* ---------- 6. Testimonials Manager ---------- */
const EMPTY_TEST = { authorName: '', authorRole: '', city: '', serviceUsed: '', rating: 5, headline: '', quote: '', avatarUrl: '', featured: false, published: true };

export function TestimonialsManager() {
  const toast = useToast();
  const { items, error, load } = useAdminList('/admin/cms/testimonials');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_TEST);
  const [busy, setBusy] = useState(false);

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  function openNew() { setEditing('new'); setForm(EMPTY_TEST); }
  function openEdit(item) { setEditing(item._id); setForm({ ...EMPTY_TEST, ...item }); }

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const body = { ...form, rating: Number(form.rating) };
      if (editing === 'new') {
        await api('/admin/cms/testimonials', { method: 'POST', token: tok(), body });
        toast('Testimonial added.');
      } else {
        await api(`/admin/cms/testimonials/${editing}`, { method: 'PUT', token: tok(), body });
        toast('Testimonial updated.');
      }
      setEditing(null);
      await load();
    } catch (err) { toast(err.message, 'bad'); } finally { setBusy(false); }
  }

  async function approve(item) {
    try {
      await api(`/admin/cms/testimonials/${item._id}`, { method: 'PUT', token: tok(), body: { ...item, published: true } });
      toast('Review approved and published live.');
      await load();
    } catch (err) { toast(err.message, 'bad'); }
  }

  async function remove(item) {
    if (!confirm(`Delete review from "${item.authorName}"?`)) return;
    try {
      await api(`/admin/cms/testimonials/${item._id}`, { method: 'DELETE', token: tok() });
      toast('Deleted.');
      await load();
    } catch (err) { toast(err.message, 'bad'); }
  }

  return (
    <div className="panel stack">
      <div className="cms-head">
        <div><h2>Testimonials &amp; Reviews</h2><p className="note">Approve submitted reviews or publish featured customer stories.</p></div>
        <button type="button" className="btn dark small" onClick={openNew}><Plus size={15} /> Add review</button>
      </div>
      {error && <p className="fielderr">{error}</p>}
      <div className="stack">
        {items?.map(t => (
          <div key={t._id} className="request">
            <div style={{ maxWidth: 680 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <strong>{t.authorName}</strong>
                <StarRating value={t.rating} size={14} />
                {t.published ? <span className="badge accepted">Published</span> : <span className="badge wait">Pending approval</span>}
                {t.verifiedStay && <span className="badge accepted">Verified stay</span>}
                {t.source === 'traveler' && <span className="badge">Traveler booking</span>}
                {t.source === 'submitted' && <span className="badge">Public submission</span>}
              </div>
              <p className="muted" style={{ fontSize: 13.5 }}>{[t.authorRole, t.city, t.serviceUsed].filter(Boolean).join(' · ')}</p>
              <p style={{ marginTop: 4 }}>&ldquo;{t.quote}&rdquo;</p>
            </div>
            <div className="actions">
              {!t.published && (
                <button type="button" className="btn teal small" onClick={() => approve(t)}><Check size={14} /> Approve</button>
              )}
              <button type="button" className="btn ghost small" onClick={() => openEdit(t)}><Edit3 size={14} /> Edit</button>
              <button type="button" className="btn danger small" onClick={() => remove(t)}><Trash2 size={14} /></button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={!!editing} title={editing === 'new' ? 'Add testimonial' : 'Edit testimonial'} onClose={() => !busy && setEditing(null)}>
        <form onSubmit={save} className="stack" style={{ maxHeight: '72vh', overflowY: 'auto', paddingRight: 4 }}>
          <div className="two-col-tight">
            <div className="field"><label>Author name *</label><input required value={form.authorName} onChange={set('authorName')} /></div>
            <div className="field"><label>Rating</label><select value={form.rating} onChange={set('rating')}>{[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} stars</option>)}</select></div>
          </div>
          <div className="two-col-tight">
            <div className="field"><label>Role / profession</label><input value={form.authorRole} onChange={set('authorRole')} /></div>
            <div className="field"><label>City</label><input value={form.city} onChange={set('city')} /></div>
          </div>
          <div className="two-col-tight">
            <div className="field"><label>Service used</label><input value={form.serviceUsed} onChange={set('serviceUsed')} /></div>
            <div className="field"><label>Avatar URL</label><input value={form.avatarUrl} onChange={set('avatarUrl')} /></div>
          </div>
          <div className="field"><label>Headline</label><input value={form.headline} onChange={set('headline')} /></div>
          <div className="field"><label>Quote *</label><textarea rows={3} required value={form.quote} onChange={set('quote')} /></div>
          <div className="checkrow">
            <label><input type="checkbox" checked={form.published} onChange={set('published')} /> Published</label>
            <label><input type="checkbox" checked={form.featured} onChange={set('featured')} /> Featured on Home</label>
          </div>
          <div className="actions">
            <button type="button" className="btn ghost small" onClick={() => setEditing(null)}>Cancel</button>
            <button type="submit" className="btn dark small" disabled={busy}>{busy ? 'Saving...' : 'Save'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* ---------- 7. FAQs Manager ---------- */
const EMPTY_FAQ = { category: 'General', question: '', answer: '', featured: false, published: true, order: 0 };

export function FaqsManager() {
  const toast = useToast();
  const { items, error, load } = useAdminList('/admin/cms/faqs');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FAQ);
  const [busy, setBusy] = useState(false);

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  function openNew() { setEditing('new'); setForm(EMPTY_FAQ); }
  function openEdit(item) { setEditing(item._id); setForm({ ...EMPTY_FAQ, ...item }); }

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const body = { ...form, order: Number(form.order) };
      if (editing === 'new') {
        await api('/admin/cms/faqs', { method: 'POST', token: tok(), body });
        toast('FAQ added.');
      } else {
        await api(`/admin/cms/faqs/${editing}`, { method: 'PUT', token: tok(), body });
        toast('FAQ updated.');
      }
      setEditing(null);
      await load();
    } catch (err) { toast(err.message, 'bad'); } finally { setBusy(false); }
  }

  async function remove(item) {
    if (!confirm('Delete this FAQ?')) return;
    try {
      await api(`/admin/cms/faqs/${item._id}`, { method: 'DELETE', token: tok() });
      toast('FAQ deleted.');
      await load();
    } catch (err) { toast(err.message, 'bad'); }
  }

  return (
    <div className="panel stack">
      <div className="cms-head">
        <div><h2>FAQs Manager</h2><p className="note">Manage questions shown on the FAQs page and featured on Home.</p></div>
        <button type="button" className="btn dark small" onClick={openNew}><Plus size={15} /> Add FAQ</button>
      </div>
      {error && <p className="fielderr">{error}</p>}
      <div className="stack">
        {items?.map(f => (
          <div key={f._id} className="request">
            <div style={{ maxWidth: 680 }}>
              <strong>{f.question}</strong>{' '}
              <span className="badge">{f.category}</span>{' '}
              {f.featured && <span className="badge accepted">Home</span>}
              {!f.published && <span className="badge wait">Hidden</span>}
              <p className="muted" style={{ marginTop: 4 }}>{f.answer}</p>
            </div>
            <div className="actions">
              <button type="button" className="btn ghost small" onClick={() => openEdit(f)}><Edit3 size={14} /> Edit</button>
              <button type="button" className="btn danger small" onClick={() => remove(f)}><Trash2 size={14} /></button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={!!editing} title={editing === 'new' ? 'Add FAQ' : 'Edit FAQ'} onClose={() => !busy && setEditing(null)}>
        <form onSubmit={save} className="stack">
          <div className="two-col-tight">
            <div className="field">
              <label>Category</label>
              <select value={form.category} onChange={set('category')}>
                {['General', 'Booking & Pricing', 'Hosts & Services', 'Community & Safety', 'Support'].map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="field"><label>Order</label><input type="number" value={form.order} onChange={set('order')} /></div>
          </div>
          <div className="field"><label>Question *</label><input required value={form.question} onChange={set('question')} /></div>
          <div className="field"><label>Answer *</label><textarea rows={4} required value={form.answer} onChange={set('answer')} /></div>
          <div className="checkrow">
            <label><input type="checkbox" checked={form.published} onChange={set('published')} /> Published</label>
            <label><input type="checkbox" checked={form.featured} onChange={set('featured')} /> Show on Home page</label>
          </div>
          <div className="actions">
            <button type="button" className="btn ghost small" onClick={() => setEditing(null)}>Cancel</button>
            <button type="submit" className="btn dark small" disabled={busy}>{busy ? 'Saving...' : 'Save FAQ'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* ---------- 8. Enquiries Manager ---------- */
export function EnquiriesManager() {
  const toast = useToast();
  const { items, error, load } = useAdminList('/admin/cms/enquiries');

  async function setStatus(item, status) {
    try {
      await api(`/admin/cms/enquiries/${item._id}`, { method: 'PATCH', token: tok(), body: { status } });
      toast(`Enquiry marked as ${status}.`);
      await load();
    } catch (err) { toast(err.message, 'bad'); }
  }

  async function remove(item) {
    if (!confirm(`Delete enquiry from ${item.name}?`)) return;
    try {
      await api(`/admin/cms/enquiries/${item._id}`, { method: 'DELETE', token: tok() });
      toast('Deleted.');
      await load();
    } catch (err) { toast(err.message, 'bad'); }
  }

  return (
    <div className="panel stack">
      <div><h2>Contact Enquiries</h2><p className="note">Messages submitted through the Contact Us page.</p></div>
      {error && <p className="fielderr">{error}</p>}
      {items?.length === 0 && <p className="empty">No contact enquiries yet.</p>}
      <div className="stack">
        {items?.map(enq => (
          <article key={enq._id} className="request" style={{ flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <strong>{enq.subject}</strong> <span className={`badge ${enq.status === 'resolved' ? 'accepted' : 'wait'}`}>{enq.status}</span>
                <p className="muted">From {enq.name} ({enq.email}{enq.phone ? ` · ${enq.phone}` : ''}) · {formatDate(enq.createdAt)}</p>
              </div>
              <div className="actions">
                <select value={enq.status} onChange={e => setStatus(enq, e.target.value)} aria-label="Enquiry status" className="compact-select">
                  {['new', 'in-progress', 'resolved', 'archived'].map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <button type="button" className="btn danger small" onClick={() => remove(enq)}><Trash2 size={14} /></button>
              </div>
            </div>
            <p style={{ fontSize: 14.5, whiteSpace: 'pre-line' }}>{enq.message}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

/* ---------- 9. Media Library ---------- */
export function MediaLibrary() {
  const toast = useToast();
  const { items, error, load } = useAdminList('/admin/cms/media');
  const [urlForm, setUrlForm] = useState({ title: '', altText: '', kind: 'image', url: '' });
  const [uploading, setUploading] = useState(false);

  async function addUrl(e) {
    e.preventDefault();
    try {
      await api('/admin/cms/media/url', { method: 'POST', token: tok(), body: urlForm });
      setUrlForm({ title: '', altText: '', kind: 'image', url: '' });
      toast('Media URL saved.');
      await load();
    } catch (err) { toast(err.message, 'bad'); }
  }

  async function onFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Could not read file'));
        reader.readAsDataURL(file);
      });
      await api('/admin/cms/media/upload', {
        method: 'POST',
        token: tok(),
        body: { title: file.name.replace(/\.[^.]+$/, ''), altText: file.name, dataUrl }
      });
      toast('File uploaded securely.');
      e.target.value = '';
      await load();
    } catch (err) {
      toast(err.message, 'bad');
    } finally {
      setUploading(false);
    }
  }

  async function remove(item) {
    if (!confirm(`Delete "${item.title}"?`)) return;
    try {
      await api(`/admin/cms/media/${item._id}`, { method: 'DELETE', token: tok() });
      toast('Media deleted.');
      await load();
    } catch (err) { toast(err.message, 'bad'); }
  }

  function copyUrl(url) {
    navigator.clipboard?.writeText(url);
    toast('Copied URL to clipboard.');
  }

  return (
    <div className="panel stack">
      <div><h2>Media Library</h2><p className="note">Upload images (JPG/PNG/WebP/GIF, max 5MB) or videos (MP4/WebM, max 10MB), or register external URLs.</p></div>
      <div className="two-col">
        <div className="cms-listblock stack">
          <p className="legend">Upload from computer</p>
          <label className="btn dark small" style={{ width: 'fit-content', cursor: 'pointer' }}>
            <Upload size={15} /> {uploading ? 'Uploading...' : 'Choose image or video'}
            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm" onChange={onFile} hidden disabled={uploading} />
          </label>
          <p className="note">Files are verified by content type and magic bytes before saving.</p>
        </div>

        <form onSubmit={addUrl} className="cms-listblock stack">
          <p className="legend">Add external image / video URL</p>
          <div className="two-col-tight">
            <input required placeholder="Title" value={urlForm.title} onChange={e => setUrlForm({ ...urlForm, title: e.target.value })} className="compact-input" />
            <select value={urlForm.kind} onChange={e => setUrlForm({ ...urlForm, kind: e.target.value })} className="compact-select">
              <option value="image">Image</option>
              <option value="video">Video</option>
            </select>
          </div>
          <input required type="url" placeholder="https://..." value={urlForm.url} onChange={e => setUrlForm({ ...urlForm, url: e.target.value })} className="compact-input" />
          <button type="submit" className="btn ghost small" style={{ width: 'fit-content' }}>Save URL</button>
        </form>
      </div>

      {error && <p className="fielderr">{error}</p>}
      <div className="mediagrid">
        {items?.map(m => (
          <div key={m._id} className="listingcard">
            <div className="mediapreview">
              {m.kind === 'video' ? (
                <video src={mediaUrl(m.url)} muted controls preload="metadata" />
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={mediaUrl(m.url)} alt={m.altText || m.title} />
              )}
            </div>
            <strong>{m.title}</strong>
            <span className="note" style={{ wordBreak: 'break-all' }}>{m.url}</span>
            <div className="actions">
              <button type="button" className="btn ghost small" onClick={() => copyUrl(m.url)}><Copy size={14} /> Copy URL</button>
              <button type="button" className="btn danger small" onClick={() => remove(m)}><Trash2 size={14} /></button>
            </div>
          </div>
        ))}
        {items?.length === 0 && <p className="empty" style={{ gridColumn: '1 / -1' }}>No media assets yet. Upload a file or add a URL above.</p>}
      </div>
    </div>
  );
}

/* ---------- 10. Cities Manager ---------- */
export function CitiesManager() {
  const toast = useToast();
  const { items, error, load } = useAdminList('/admin/cms/cities');
  const [name, setName] = useState('');
  const [country, setCountry] = useState('India');

  async function add(e) {
    e.preventDefault();
    try {
      await api('/admin/cms/cities', { method: 'POST', token: tok(), body: { name, country } });
      setName('');
      toast('City added.');
      await load();
    } catch (err) { toast(err.message, 'bad'); }
  }

  async function remove(city) {
    if (!confirm(`Delete city "${city.name}"?`)) return;
    try {
      await api(`/admin/cms/cities/${city._id}`, { method: 'DELETE', token: tok() });
      toast('City removed.');
      await load();
    } catch (err) { toast(err.message, 'bad'); }
  }

  return (
    <div className="panel stack">
      <div><h2>Destinations / Cities</h2><p className="note">Manage cities shown in the Home Page booking planner.</p></div>
      <form onSubmit={add} className="actions" style={{ alignItems: 'center' }}>
        <input required placeholder="City name" value={name} onChange={e => setName(e.target.value)} className="compact-input" />
        <input placeholder="Country" value={country} onChange={e => setCountry(e.target.value)} className="compact-input" />
        <button type="submit" className="btn dark small"><Plus size={15} /> Add city</button>
      </form>
      {error && <p className="fielderr">{error}</p>}
      <div className="stack">
        {items?.map(c => (
          <div key={c._id} className="request">
            <strong>{c.name}, {c.country}</strong>
            <button type="button" className="btn danger small" onClick={() => remove(c)}><Trash2 size={14} /> Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- 11. Users & Role-Based Access (Super Admin Only) ---------- */
const ALL_ROLE_KEYS = ['traveler', 'provider', 'editor', 'hr', 'support', 'admin'];

export function UsersRoleManager() {
  const toast = useToast();
  const { items, error, load } = useAdminList('/admin/cms/users');

  async function toggleRole(user, role) {
    const has = (user.roles || []).includes(role);
    const next = has ? user.roles.filter(r => r !== role) : [...(user.roles || []), role];
    if (!next.length) return toast('A user must keep at least one role.', 'bad');
    try {
      await api(`/admin/cms/users/${user._id}/roles`, { method: 'PATCH', token: tok(), body: { roles: next } });
      toast(`Updated roles for ${user.name}.`);
      await load();
    } catch (err) { toast(err.message, 'bad'); }
  }

  return (
    <div className="panel stack">
      <div>
        <h2>Admin Department &amp; Roles</h2>
        <p className="note">Assign least-privilege roles: <strong>Content Editor</strong> (pages, services, blog, media, partners, FAQs), <strong>HR Manager</strong> (careers &amp; applications), <strong>Support Manager</strong> (enquiries &amp; reviews), <strong>Super Admin</strong> (full access).</p>
      </div>
      {error && <p className="fielderr">{error}</p>}
      <div className="stack">
        {items?.map(u => (
          <article key={u._id} className="request" style={{ flexDirection: 'column', gap: 10 }}>
            <div>
              <strong>{u.name}</strong> <span className="muted">· {u.email}</span>
            </div>
            <div className="chips">
              {ALL_ROLE_KEYS.map(role => {
                const on = (u.roles || []).includes(role);
                return (
                  <button
                    key={role}
                    type="button"
                    className={`chip${on ? ' on' : ''}`}
                    aria-pressed={on}
                    onClick={() => toggleRole(u, role)}
                  >
                    {ROLE_LABELS[role]}
                  </button>
                );
              })}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

/* ---------- 12. Audit Log (Super Admin Only) ---------- */
export function AuditLogViewer() {
  const { items, error } = useAdminList('/admin/cms/audit');
  return (
    <div className="panel stack">
      <div><h2>Security &amp; Audit Log</h2><p className="note">Recent administrative updates across all CMS modules.</p></div>
      {error && <p className="fielderr">{error}</p>}
      {items?.length === 0 && <p className="empty">No admin activity logged yet.</p>}
      <div className="stack">
        {items?.map(log => (
          <div key={log._id} className="request" style={{ padding: '12px 14px' }}>
            <div>
              <strong>{log.summary || `${log.action} ${log.resource}`}</strong>
              <p className="muted" style={{ fontSize: 13 }}>{log.actorName} · {log.resource} · {log.action}</p>
            </div>
            <span className="muted" style={{ fontSize: 13 }}>{new Date(log.createdAt).toLocaleString('en-IN')}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
