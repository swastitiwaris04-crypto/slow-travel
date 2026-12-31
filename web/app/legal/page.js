'use client';
import { useEffect, useState } from 'react';
import { api } from '../authContext';
import { PageHero } from '../components/CmsUi';

export default function LegalPage() {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('privacy');
  const [error, setError] = useState('');

  useEffect(() => {
    api('/cms/pages/legal').then(setData).catch(err => setError(err.message));
  }, []);

  if (!data && !error) {
    return <main id="main" className="page"><div className="wrap stack"><div className="skel tile" /><div className="skel card" /></div></main>;
  }

  const sections = tab === 'privacy' ? (data?.privacySections || []) : (data?.termsSections || []);
  const title = tab === 'privacy' ? (data?.privacyTitle || 'Privacy Policy') : (data?.termsTitle || 'Terms of Service');

  return (
    <main id="main">
      <PageHero
        eyebrow={data?.eyebrow || 'Legal & policies'}
        title={data?.heading || 'Privacy Policy & Terms of Service'}
        subtitle={data?.lastUpdated ? `Last updated: ${data.lastUpdated}` : 'Clear policies covering privacy, user responsibilities, and platform terms.'}
      />

      <div className="wrap" style={{ padding: '28px 0 64px', maxWidth: 880 }}>
        {error && <p className="fielderr" role="alert">{error}</p>}
        <div className="tabs" role="tablist" aria-label="Legal documents">
          <button type="button" role="tab" aria-selected={tab === 'privacy'} className={`tab${tab === 'privacy' ? ' on' : ''}`} onClick={() => setTab('privacy')}>
            Privacy Policy
          </button>
          <button type="button" role="tab" aria-selected={tab === 'terms'} className={`tab${tab === 'terms' ? ' on' : ''}`} onClick={() => setTab('terms')}>
            Terms of Service
          </button>
        </div>

        <article className="panel stack" style={{ padding: '28px 28px' }}>
          <h2>{title}</h2>
          {sections.map((sec, idx) => (
            <section key={sec.heading || idx} className="legal-section">
              <h3>{sec.heading}</h3>
              <p className="muted" style={{ marginTop: 6, whiteSpace: 'pre-line' }}>{sec.body}</p>
            </section>
          ))}
          {data?.legalEmail && (
            <p className="note" style={{ borderTop: '1px solid var(--line)', paddingTop: 14 }}>
              Questions regarding these policies? Email <a href={`mailto:${data.legalEmail}`}>{data.legalEmail}</a>.
            </p>
          )}
        </article>
      </div>
    </main>
  );
}
