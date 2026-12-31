'use client';
import { useEffect, useState } from 'react';
import { Mail, Phone, MapPin, Clock, MessageSquare } from 'lucide-react';
import { api } from '../authContext';
import { useToast } from '../ui';
import { PageHero, safeHref } from '../components/CmsUi';

const emptyForm = { name: '', email: '', phone: '', subject: '', message: '' };

export default function ContactPage() {
  const toast = useToast();
  const [info, setInfo] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api('/cms/pages/contact').then(setInfo).catch(() => {});
  }, []);

  const set = key => e => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setDone('');
    setBusy(true);
    try {
      const res = await api('/cms/contact', { method: 'POST', body: form });
      setDone(res.message || 'Message received. Our support team will reply shortly.');
      toast('Enquiry sent successfully.');
      setForm(emptyForm);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main id="main">
      <PageHero
        eyebrow={info?.eyebrow || 'Contact us'}
        title={info?.heading || 'We are here to help you plan calmly.'}
        subtitle={info?.intro || 'Questions about a city bundle, hosting, partnerships, or support? Send us a message anytime.'}
        bannerUrl={info?.bannerUrl}
      />

      <div className="wrap" style={{ padding: '28px 0 64px' }}>
        <div className="contactgrid">
          <div className="stack">
            <article className="panel stack">
              <h2>Get in touch</h2>
              <div className="contactrow">
                <Mail size={19} color="#3b8686" aria-hidden="true" />
                <div>
                  <strong>General enquiries</strong>
                  <p><a href={`mailto:${info?.email || 'hello@slowtravel.example'}`}>{info?.email || 'hello@slowtravel.example'}</a></p>
                </div>
              </div>
              {info?.supportEmail && (
                <div className="contactrow">
                  <MessageSquare size={19} color="#3b8686" aria-hidden="true" />
                  <div>
                    <strong>Customer support</strong>
                    <p><a href={`mailto:${info.supportEmail}`}>{info.supportEmail}</a></p>
                  </div>
                </div>
              )}
              {info?.phone && (
                <div className="contactrow">
                  <Phone size={19} color="#3b8686" aria-hidden="true" />
                  <div>
                    <strong>Phone</strong>
                    <p><a href={`tel:${info.phone.replace(/[^+\d]/g, '')}`}>{info.phone}</a></p>
                  </div>
                </div>
              )}
              {info?.address && (
                <div className="contactrow">
                  <MapPin size={19} color="#a8743f" aria-hidden="true" />
                  <div>
                    <strong>Business address</strong>
                    <p className="muted">{info.address}</p>
                  </div>
                </div>
              )}
              {info?.hours && (
                <div className="contactrow">
                  <Clock size={19} color="#a8743f" aria-hidden="true" />
                  <div>
                    <strong>Support hours</strong>
                    <p className="muted">{info.hours}</p>
                  </div>
                </div>
              )}
              {info?.supportNote && <p className="note" style={{ marginTop: 6 }}>{info.supportNote}</p>}
            </article>

            {info?.mapEmbedUrl && safeHref(info.mapEmbedUrl) !== '#' && (
              <div className="panel" style={{ padding: 0, overflow: 'hidden' }}>
                <iframe
                  title="Office location map"
                  src={safeHref(info.mapEmbedUrl)}
                  width="100%"
                  height="260"
                  style={{ border: 0, display: 'block' }}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            )}
          </div>

          <form onSubmit={submit} className="panel stack">
            <h2>Send an enquiry</h2>
            <p className="muted">Our support team reads every message inside the Admin dashboard.</p>
            <div className="two-col-tight">
              <div className="field">
                <label htmlFor="c-name">Full name *</label>
                <input id="c-name" required value={form.name} onChange={set('name')} />
              </div>
              <div className="field">
                <label htmlFor="c-email">Email *</label>
                <input id="c-email" type="email" required value={form.email} onChange={set('email')} />
              </div>
            </div>
            <div className="two-col-tight">
              <div className="field">
                <label htmlFor="c-phone">Phone (optional)</label>
                <input id="c-phone" type="tel" value={form.phone} onChange={set('phone')} />
              </div>
              <div className="field">
                <label htmlFor="c-subject">Subject *</label>
                <input id="c-subject" required value={form.subject} onChange={set('subject')} placeholder="Booking help, Partnership, Press..." />
              </div>
            </div>
            <div className="field">
              <label htmlFor="c-msg">Message *</label>
              <textarea id="c-msg" rows={5} required minLength={10} value={form.message} onChange={set('message')} placeholder="How can we help you?" />
            </div>
            {error && <p className="fielderr" role="alert">{error}</p>}
            {done && <p className="okmsg" role="status">{done}</p>}
            <button type="submit" className="btn dark" disabled={busy}>
              {busy ? 'Sending...' : 'Send message'}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
