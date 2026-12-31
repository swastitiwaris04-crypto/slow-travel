'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, ArrowRight } from 'lucide-react';
import { api } from '../authContext';
import { rupee } from '../ui';
import { PageHero, MediaFrame } from '../components/CmsUi';

const CATS = [
  ['all', 'All offerings'],
  ['package', 'Bundles'],
  ['accommodation', 'Homes'],
  ['language', 'Language'],
  ['community', 'Clubs'],
  ['addon', 'Add-ons']
];

const CAT_TONE = {
  package: '#3b8686',
  accommodation: '#8d6a45',
  language: '#3e6670',
  community: '#a86544',
  addon: '#4b5648'
};

export default function ServicesPage() {
  const [items, setItems] = useState(null);
  const [category, setCategory] = useState('all');
  const [error, setError] = useState('');

  useEffect(() => {
    const query = category === 'all' ? '' : `?category=${category}`;
    api(`/cms/services${query}`)
      .then(data => { setError(''); setItems(data); })
      .catch(err => setError(err.message));
  }, [category]);

  return (
    <main id="main">
      <PageHero
        eyebrow="Services & products"
        title="Everything you need to feel at home in a new city."
        subtitle="Explore our curated homes, language tutoring, community clubs, complete stay bundles, and optional add-ons—with transparent pricing."
      >
        <div className="actions" style={{ marginTop: 20 }}>
          <Link href="/#plan" className="btn dark">Plan a bundle <ArrowRight size={16} aria-hidden="true" /></Link>
          <Link href="/contact" className="btn ghost">Request a custom plan</Link>
        </div>
      </PageHero>

      <div className="wrap" style={{ padding: '28px 0 64px' }}>
        <div className="tabs" role="tablist" aria-label="Service categories">
          {CATS.map(([val, label]) => (
            <button
              key={val}
              type="button"
              role="tab"
              aria-selected={category === val}
              className={`tab${category === val ? ' on' : ''}`}
              onClick={() => setCategory(val)}
            >
              {label}
            </button>
          ))}
        </div>

        {error && <p className="fielderr" role="alert">{error}</p>}
        {!items && !error && (
          <div className="offergrid"><div className="skel card" /><div className="skel card" /><div className="skel card" /></div>
        )}
        {items?.length === 0 && <p className="empty">No services listed in this category yet.</p>}

        <div className="servicegrid">
          {items?.map(service => (
            <article key={service._id} className="panel servicecard">
              <MediaFrame
                imageUrl={service.imageUrl}
                videoUrl={service.videoUrl}
                alt={service.title}
                className="service-media"
                tone={CAT_TONE[service.category] || '#5a4a3d'}
              >
                {service.badge && <span className="media-badge">{service.badge}</span>}
              </MediaFrame>
              <div className="service-body">
                <div className="service-top">
                  <span className="badge">{service.category}</span>
                  <span className="price">
                    {service.price > 0 ? (
                      <>
                        {rupee(service.price)} <small>/ {service.billingPeriod}</small>
                      </>
                    ) : 'Free'}
                  </span>
                </div>
                <h3>{service.title}</h3>
                {service.summary && <p className="muted">{service.summary}</p>}
                {service.description && <p style={{ fontSize: 14.5 }}>{service.description}</p>}
                {service.features?.length > 0 && (
                  <ul className="featlist">
                    {service.features.map(f => (
                      <li key={f}><Check size={16} aria-hidden="true" color="#3b8686" /> {f}</li>
                    ))}
                  </ul>
                )}
                <div className="actions" style={{ marginTop: 'auto', paddingTop: 12 }}>
                  <Link href="/#plan" className="btn dark small">Choose in planner</Link>
                  <Link href="/contact" className="btn ghost small">Enquire</Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
