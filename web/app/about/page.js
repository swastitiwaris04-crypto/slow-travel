'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Target, Eye, Sparkles } from 'lucide-react';
import { api } from '../authContext';
import { PageHero, MediaFrame } from '../components/CmsUi';

export default function AboutPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/cms/pages/about').then(setData).catch(err => setError(err.message));
  }, []);

  if (!data && !error) {
    return (
      <main id="main" className="page">
        <div className="wrap stack"><div className="skel tile" /><div className="skel card" /></div>
      </main>
    );
  }

  const values = data?.values || [];
  const achievements = data?.achievements || [];
  const team = data?.team || [];
  const journey = data?.journey || [];

  return (
    <main id="main">
      <PageHero
        eyebrow={data?.eyebrow || 'About us'}
        title={data?.heading || 'Helping travelers settle in, not rush through.'}
        subtitle={data?.intro}
        bannerUrl={data?.bannerUrl}
        videoUrl={data?.bannerVideoUrl}
      />

      <div className="wrap" style={{ paddingBottom: 64 }}>
        {error && <p className="fielderr" role="alert" style={{ marginTop: 20 }}>{error}</p>}

        {achievements.length > 0 && (
          <section className="stats" style={{ marginTop: 28 }}>
            {achievements.map((a, idx) => (
              <div className="stat" key={a.label || idx}>
                <strong>{a.metric}</strong>
                <span>{a.label}</span>
              </div>
            ))}
          </section>
        )}

        <section className="section">
          <p className="eyebrow">Story</p>
          <h2>{data?.backgroundHeading || 'Our background'}</h2>
          <p className="lede" style={{ maxWidth: '72ch' }}>{data?.backgroundBody}</p>

          <div className="two-col" style={{ marginTop: 28 }}>
            <article className="panel">
              <Target size={26} color="#a8743f" aria-hidden="true" />
              <h3 style={{ marginTop: 12 }}>{data?.missionTitle || 'Our mission'}</h3>
              <p>{data?.missionBody}</p>
            </article>
            <article className="panel">
              <Eye size={26} color="#3b8686" aria-hidden="true" />
              <h3 style={{ marginTop: 12 }}>{data?.visionTitle || 'Our vision'}</h3>
              <p>{data?.visionBody}</p>
            </article>
          </div>
        </section>

        {values.length > 0 && (
          <section className="section">
            <p className="eyebrow">Principles</p>
            <h2>What guides us</h2>
            <div className="two-col" style={{ marginTop: 20 }}>
              {values.map((v, idx) => (
                <article className="panel" key={v.title || idx}>
                  <Sparkles size={20} color="#a8743f" aria-hidden="true" />
                  <h3 style={{ marginTop: 8 }}>{v.title}</h3>
                  <p>{v.description}</p>
                </article>
              ))}
            </div>
          </section>
        )}

        {team.length > 0 && (
          <section className="section">
            <p className="eyebrow">People</p>
            <h2>Meet the team</h2>
            <div className="teamgrid" style={{ marginTop: 20 }}>
              {team.map((member, idx) => (
                <article className="panel teamcard" key={member.name || idx}>
                  <MediaFrame imageUrl={member.imageUrl} alt={member.name} className="teamphoto" tone="#5a4e42">
                    {!member.imageUrl && (
                      <span className="initials">{(member.name || '?').split(' ').map(s => s[0]).slice(0, 2).join('').toUpperCase()}</span>
                    )}
                  </MediaFrame>
                  <div style={{ paddingTop: 12 }}>
                    <h3>{member.name}</h3>
                    <p className="role-label">{member.role}</p>
                    {member.bio && <p className="muted" style={{ marginTop: 6, fontSize: 14 }}>{member.bio}</p>}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {journey.length > 0 && (
          <section className="section">
            <p className="eyebrow">Milestones</p>
            <h2>Our journey</h2>
            <div className="panel" style={{ marginTop: 20 }}>
              <ol className="timeline">
                {journey.map((step, idx) => (
                  <li className="tstep" key={step.year + idx}>
                    <span className="dot accepted" aria-hidden="true" />
                    <div>
                      <span className="badge">{step.year}</span>
                      <h3 style={{ marginTop: 6 }}>{step.title}</h3>
                      <p className="muted">{step.description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        )}

        <section className="hostband">
          <div>
            <h2>Want to build the future of slow travel with us?</h2>
            <p>Explore open roles or partner with our growing city network.</p>
          </div>
          <div className="actions">
            <Link href="/careers" className="btn tan">View careers</Link>
            <Link href="/contact" className="btn ghost" style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.4)' }}>
              Contact us <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
