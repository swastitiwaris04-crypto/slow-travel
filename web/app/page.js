'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BedDouble, Languages, Users, ArrowRight } from 'lucide-react';
import { api, useAuth } from './authContext';
import Hero from './hero';
import { Reveal } from './ui';
import { mediaUrl, StarRating } from './components/CmsUi';
import { homeFor } from '../lib/roleHome';

const OFFER_ICONS = [BedDouble, Languages, Users];

export default function Page() {
  const { user, loading } = useAuth();
  const [home, setHome] = useState(null);
  const [faqs, setFaqs] = useState([]);
  const [partners, setPartners] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    api('/cms/pages/home').then(setHome).catch(() => {});
    api('/cms/faqs?featured=true').then(d => setFaqs(Array.isArray(d) ? d.slice(0, 6) : [])).catch(() => {});
    api('/cms/partners?featured=true').then(d => setPartners(Array.isArray(d) ? d.slice(0, 6) : [])).catch(() => {});
    api('/cms/testimonials?featured=true').then(d => setTestimonials(Array.isArray(d?.items) ? d.items.slice(0, 3) : [])).catch(() => {});
  }, []);

  const planHref = !loading && user ? homeFor(user) : '/register';
  const travelerPlanHref = !loading && user ? (user.roles?.includes('traveler') ? '/explore' : homeFor(user)) : '/register';

  const offerings = home?.offerings?.length ? home.offerings : [
    { title: 'A place to stay', description: 'Studios, homestays and apartments from people who live in the city.' },
    { title: 'A language to learn', description: 'Group classes or a private tutor, so the neighbourhood is easier to join.' },
    { title: 'A community to join', description: 'Walking, cooking and photography clubs with people who already live nearby.' }
  ];
  const destinations = home?.destinations?.length ? home.destinations : [
    { name: 'Goa', tone: '#6b5344', imageUrl: '' },
    { name: 'Jaipur', tone: '#8a5340', imageUrl: '' },
    { name: 'Pondicherry', tone: '#3e6670', imageUrl: '' },
    { name: 'The hills', tone: '#3d5648', imageUrl: '' }
  ];
  const steps = home?.steps?.length ? home.steps : [
    { title: 'Pick a city', description: 'Choose where to live, and stay for one, two or three months.' },
    { title: 'Build your bundle', description: 'Choose a home, a language tutor and a community club.' },
    { title: 'Request and settle in', description: 'Hosts confirm their own part. You track every answer in My bookings.' }
  ];
  const usps = home?.usps?.length ? home.usps : [
    { title: 'Every host is reviewed before they appear', description: 'New hosts wait for approval. Hidden listings stay off the page.' },
    { title: 'One price', description: 'Monthly rates, times your months, plus a 10% bundle fee. Nothing else is added later.' },
    { title: 'One request', description: 'Three hosts, three answers, one place to follow them.' }
  ];

  return (
    <>
      <Hero home={home} ctaHref={travelerPlanHref} />
      <main id="main">
        <div className="wrap">
          <Reveal>
            <section id="about" className="section about">
              <p className="eyebrow">{home?.visionEyebrow || 'About us'}</p>
              <h2>{home?.visionHeading || "Don't just visit. Live there for a while."}</h2>
              <p>{home?.visionBody || 'Slow-Travel Planner is for a one to three month stay. You build one bundle with local hosts: a home, a language tutor and a community club.'}</p>
              {home?.visionBody2 && <p>{home.visionBody2}</p>}
              <div style={{ marginTop: 18 }}>
                <Link href="/about" className="btn ghost small">Read our full story <ArrowRight size={16} aria-hidden="true" /></Link>
              </div>
            </section>
          </Reveal>

          <Reveal>
            <section id="offer" className="section">
              <div className="section-head">
                <div>
                  <p className="eyebrow">{home?.offeringsEyebrow || 'What we offer'}</p>
                  <h2>{home?.offeringsHeading || 'Three things that make a place feel like home'}</h2>
                </div>
                <Link href="/services" className="btn ghost small">All services <ArrowRight size={16} aria-hidden="true" /></Link>
              </div>
              <div className="offergrid">
                {offerings.map((item, idx) => {
                  const Icon = OFFER_ICONS[idx % OFFER_ICONS.length];
                  return (
                    <article className="offer" key={item.title || idx}>
                      <Icon size={28} aria-hidden="true" />
                      <h3>{item.title}</h3>
                      <p>{item.description}</p>
                    </article>
                  );
                })}
              </div>
            </section>
          </Reveal>

          <Reveal>
            <section id="destinations" className="section">
              <p className="eyebrow">{home?.destinationsEyebrow || 'Places'}</p>
              <h2>{home?.destinationsHeading || 'Popular destinations'}</h2>
              <div className="dests">
                {destinations.map((dest, idx) => {
                  const img = mediaUrl(dest.imageUrl);
                  const style = {
                    backgroundColor: dest.tone || '#5a4a3d',
                    backgroundImage: img
                      ? `linear-gradient(180deg, rgba(20,16,12,0.18), rgba(20,16,12,0.68)), url("${img}")`
                      : `radial-gradient(circle at 20% 25%, rgba(212,163,115,0.28), transparent 60%), linear-gradient(160deg, ${dest.tone || '#5a4a3d'}, #241e19)`
                  };
                  return (
                    <Link key={dest.name || idx} href={travelerPlanHref} className="dest" style={style}>
                      <div>
                        <span>{dest.name}</span>
                        {dest.subtitle && <small className="dest-sub">{dest.subtitle}</small>}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          </Reveal>

          <Reveal>
            <section id="how" className="section">
              <p className="eyebrow">{home?.stepsEyebrow || 'How it works'}</p>
              <h2>{home?.stepsHeading || 'Three calm steps'}</h2>
              <div className="steps">
                {steps.map((step, idx) => (
                  <article className="step" key={step.title || idx}>
                    <div className="stepnum">{idx + 1}</div>
                    <h3>{step.title}</h3>
                    <p>{step.description}</p>
                  </article>
                ))}
              </div>
            </section>
          </Reveal>

          <Reveal>
            <section className="trust" aria-label="Why people trust this">
              {usps.map((usp, idx) => (
                <div key={usp.title || idx}>
                  <strong>{usp.title}</strong>
                  <p>{usp.description}</p>
                </div>
              ))}
            </section>
          </Reveal>

          {partners.length > 0 && (
            <Reveal>
              <section className="section">
                <div className="section-head">
                  <div>
                    <p className="eyebrow">Trusted network</p>
                    <h2>Our clients &amp; partners</h2>
                  </div>
                  <Link href="/partners" className="btn ghost small">View all <ArrowRight size={16} aria-hidden="true" /></Link>
                </div>
                <div className="partnerstrip">
                  {partners.map(p => (
                    <div key={p._id} className="partnerchip">
                      {mediaUrl(p.logoUrl) ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={mediaUrl(p.logoUrl)} alt={p.name} className="partnerlogo-sm" />
                      ) : (
                        <span className="partner-initial" aria-hidden="true">{p.name.slice(0, 1).toUpperCase()}</span>
                      )}
                      <div>
                        <strong>{p.name}</strong>
                        <small>{p.type}</small>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </Reveal>
          )}

          {testimonials.length > 0 && (
            <Reveal>
              <section className="section">
                <div className="section-head">
                  <div>
                    <p className="eyebrow">Reviews</p>
                    <h2>Stories from slow travelers</h2>
                  </div>
                  <Link href="/testimonials" className="btn ghost small">All reviews <ArrowRight size={16} aria-hidden="true" /></Link>
                </div>
                <div className="offergrid">
                  {testimonials.map(t => (
                    <article key={t._id} className="panel quote-card">
                      <StarRating value={t.rating} />
                      {t.headline && <h3>{t.headline}</h3>}
                      <p className="muted">&ldquo;{t.quote}&rdquo;</p>
                      <div className="quote-meta">
                        <strong>{t.authorName}</strong>
                        <span className="muted">{[t.authorRole, t.city].filter(Boolean).join(' · ')}</span>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            </Reveal>
          )}

          <Reveal>
            <section className="section" aria-labelledby="faq-title">
              <div className="section-head">
                <div>
                  <p className="eyebrow">Questions</p>
                  <h2 id="faq-title">Before you book</h2>
                </div>
                <Link href="/faqs" className="btn ghost small">All FAQs <ArrowRight size={16} aria-hidden="true" /></Link>
              </div>
              <div className="faq">
                {faqs.map((item, index) => (
                  <div className="faqitem" key={item._id || index}>
                    <button type="button" aria-expanded={openFaq === index} onClick={() => setOpenFaq(openFaq === index ? -1 : index)}>
                      {item.question}
                      <span aria-hidden="true">{openFaq === index ? '–' : '+'}</span>
                    </button>
                    {openFaq === index && <p className="ans">{item.answer}</p>}
                  </div>
                ))}
                {faqs.length === 0 && <p className="empty">Visit our FAQs page for answers to common questions.</p>}
              </div>
            </section>
          </Reveal>

          <section className="hostband">
            <div>
              <h2>{home?.hostCtaHeading || 'Have a spare room, a skill or a community?'}</h2>
              <p>{home?.hostCtaBody || 'Join as a host. List what you offer, and meet people who want to stay long enough to belong.'}</p>
            </div>
            <Link href={home?.hostCtaLink || planHref} className="btn tan">{home?.hostCtaButton || 'Become a host'}</Link>
          </section>
        </div>
      </main>
    </>
  );
}
