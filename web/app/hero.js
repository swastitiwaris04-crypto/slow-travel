'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { mediaUrl } from './components/CmsUi';

const DEFAULT_BG = [
  { key: 'stay-balanced', tone: '#344b3d', imageUrl: '/images/bundle-balanced.png' },
  { key: 'stay-premium', tone: '#2d3b32', imageUrl: '/images/bundle-premium.png' },
  { key: 'stay-budget', tone: '#4f463c', imageUrl: '/images/bundle-budget.png' }
];

export default function Hero({ home, ctaHref = '/register' }) {
  const [i, setI] = useState(0);

  const heroVideo = mediaUrl(home?.heroVideoUrl);
  const heroMedia = mediaUrl(home?.heroMediaUrl);
  const customSlides = (home?.destinations || [])
    .filter(d => d?.imageUrl)
    .map((d, idx) => ({ key: d.name || `slide-${idx}`, tone: d.tone || '#5a4a3d', imageUrl: mediaUrl(d.imageUrl) }));

  const slides = heroMedia
    ? [{ key: 'hero-main', tone: '#3a322c', imageUrl: heroMedia }, ...customSlides]
    : (customSlides.length ? customSlides : DEFAULT_BG);

  useEffect(() => {
    if (slides.length <= 1) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => setI(n => (n + 1) % slides.length), 7000);
    return () => clearInterval(timer);
  }, [slides.length]);

  const title = home?.heroTitle || 'Explore your place to stay';
  const tagline = home?.heroTagline || 'We provide a variety of the best lodging, lessons and clubs for a longer stay.';
  const subtagline = home?.heroSubtagline || "Don't worry about the quality of the service.";
  const ctaLabel = home?.heroCtaLabel || 'Plan my stay';

  return (
    <section className="hero" id="plan" aria-label="Plan a stay">
      {heroVideo ? (
        <video className="hero-video" src={heroVideo} autoPlay muted loop playsInline aria-hidden="true" />
      ) : (
        slides.map((slide, n) => (
          <div
            key={slide.key}
            className={'hero-bg' + (n === i % slides.length ? ' on' : '')}
            style={{
              backgroundColor: slide.tone,
              backgroundImage: slide.imageUrl
                ? `url("${slide.imageUrl}")`
                : `radial-gradient(circle at ${20 + n * 20}% 30%, rgba(212,163,115,0.28), transparent 55%), linear-gradient(135deg, ${slide.tone}, #1e1a16)`
            }}
          />
        ))
      )}
      <div className="hero-shade" />
      <div className="hero-in">
        <h1>{title}</h1>
        {home?.heroSubtitle && <p className="hero-sub">{home.heroSubtitle}</p>}
        <div className="actions">
          <Link href={ctaHref} className="btn tan searchbtn">
            {ctaLabel} <ArrowRight size={18} aria-hidden="true" />
          </Link>
          <Link href="/services" className="btn ghost searchbtn" style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.45)' }}>
            View services
          </Link>
        </div>
        <div className="tagline">
          <p>{tagline}</p>
          <small>{subtagline}</small>
        </div>
      </div>
    </section>
  );
}
