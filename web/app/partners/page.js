'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, Handshake } from 'lucide-react';
import { api } from '../authContext';
import { PageHero, mediaUrl, safeHref } from '../components/CmsUi';

const FILTERS = [
  ['all', 'All'],
  ['client', 'Clients'],
  ['partner', 'Partners'],
  ['alliance', 'Strategic Alliances'],
  ['collaboration', 'Collaborations']
];

export default function PartnersPage() {
  const [items, setItems] = useState(null);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');

  useEffect(() => {
    const qs = filter === 'all' ? '' : `?type=${filter}`;
    api(`/cms/partners${qs}`)
      .then(data => { setError(''); setItems(data); })
      .catch(err => setError(err.message));
  }, [filter]);

  return (
    <main id="main">
      <PageHero
        eyebrow="Our network"
        title="Clients, partners & strategic alliances."
        subtitle="We collaborate with remote-friendly companies, local heritage collectives, language educators, and creative clubs across India."
      />

      <div className="wrap" style={{ padding: '28px 0 64px' }}>
        <div className="tabs" role="tablist" aria-label="Partner types">
          {FILTERS.map(([val, label]) => (
            <button
              key={val}
              type="button"
              role="tab"
              aria-selected={filter === val}
              className={`tab${filter === val ? ' on' : ''}`}
              onClick={() => setFilter(val)}
            >
              {label}
            </button>
          ))}
        </div>

        {error && <p className="fielderr" role="alert">{error}</p>}
        {!items && !error && (
          <div className="offergrid"><div className="skel card" /><div className="skel card" /><div className="skel card" /></div>
        )}
        {items?.length === 0 && <p className="empty">No entries in this category yet.</p>}

        <div className="offergrid">
          {items?.map(p => {
            const logo = mediaUrl(p.logoUrl);
            const href = safeHref(p.websiteUrl);
            return (
              <article key={p._id} className="panel partnercard">
                <div className="partnercard-head">
                  {logo ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={logo} alt={p.name} className="partnerlogo-lg" />
                  ) : (
                    <div className="partner-avatar" aria-hidden="true">
                      <Handshake size={22} />
                    </div>
                  )}
                  <span className="badge">{p.type}</span>
                </div>
                <h3>{p.name}</h3>
                {p.highlight && <p className="highlight-pill">{p.highlight}</p>}
                {p.description && <p className="muted">{p.description}</p>}
                {p.websiteUrl && href !== '#' && (
                  <a href={href} target="_blank" rel="noreferrer" className="readlink" style={{ marginTop: 'auto', paddingTop: 10 }}>
                    Visit website <ExternalLink size={14} aria-hidden="true" />
                  </a>
                )}
              </article>
            );
          })}
        </div>

        <section className="hostband" style={{ marginTop: 40 }}>
          <div>
            <h2>Interested in partnering with Slow-Travel?</h2>
            <p>From corporate sabbatical retreats to local community alliances, let us build together.</p>
          </div>
          <Link href="/contact" className="btn tan">Start a partnership</Link>
        </section>
      </div>
    </main>
  );
}
