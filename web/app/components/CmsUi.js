'use client';
import { useState } from 'react';
import { Star } from 'lucide-react';
import { API_ORIGIN } from '../authContext';

export const ROLE_LABELS = {
  traveler: 'Traveler',
  provider: 'Host / Provider',
  admin: 'Super Admin',
  editor: 'Content Editor',
  hr: 'HR Manager',
  support: 'Support Manager'
};

export function mediaUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/uploads/')) return `${API_ORIGIN}${trimmed}`;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return trimmed;
  } catch {
    return '';
  }
  return '';
}

export function safeHref(url) {
  if (!url || typeof url !== 'string') return '#';
  const trimmed = url.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:' || parsed.protocol === 'tel:') {
      return trimmed;
    }
  } catch {
    return '#';
  }
  return '#';
}

export function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function isVideoUrl(url) {
  return /\.(mp4|webm|ogg)(\?|#|$)/i.test(String(url || ''));
}

export function MediaFrame({ imageUrl, videoUrl, alt = '', className = '', tone = '#5d5347', children }) {
  const srcImg = mediaUrl(imageUrl);
  const srcVid = mediaUrl(videoUrl);

  if (srcVid) {
    return (
      <div className={`mediaframe ${className}`} style={{ backgroundColor: tone }}>
        <video src={srcVid} poster={srcImg || undefined} controls playsInline preload="metadata" aria-label={alt || 'Video media'} />
        {children}
      </div>
    );
  }
  if (srcImg) {
    return (
      <div className={`mediaframe ${className}`} style={{ backgroundColor: tone }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={srcImg} alt={alt} loading="lazy" />
        {children}
      </div>
    );
  }
  return (
    <div className={`mediaframe mediaempty ${className}`} style={{ background: `linear-gradient(135deg, ${tone}, #2a241e)` }}>
      {children}
    </div>
  );
}

export function StarRating({ value = 5, size = 16 }) {
  const rating = Math.min(5, Math.max(0, Math.round(Number(value) || 0)));
  return (
    <span className="stars" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map(i => (
        <Star
          key={i}
          size={size}
          aria-hidden="true"
          fill={i <= rating ? '#d4a373' : 'none'}
          stroke={i <= rating ? '#a8743f' : '#c6bcb0'}
        />
      ))}
    </span>
  );
}

const RATING_LABELS = {
  1: 'Needs work',
  2: 'Fair',
  3: 'Good',
  4: 'Very good',
  5: 'Outstanding'
};

export function StarPicker({ value = 5, onChange, size = 28 }) {
  const [hover, setHover] = useState(0);
  const shown = hover || Number(value) || 0;
  return (
    <div className="starpicker" role="radiogroup" aria-label="Rating out of 5 stars">
      <div className="starpicker-row" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map(n => {
          const active = n <= shown;
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={Number(value) === n}
              aria-label={`${n} star${n > 1 ? 's' : ''} — ${RATING_LABELS[n]}`}
              className={`starpicker-btn${active ? ' on' : ''}`}
              onMouseEnter={() => setHover(n)}
              onClick={() => onChange(n)}
            >
              <Star
                size={size}
                aria-hidden="true"
                fill={active ? '#d4a373' : 'none'}
                stroke={active ? '#a8743f' : '#c6bcb0'}
              />
            </button>
          );
        })}
      </div>
      {shown > 0 && <span className="muted" style={{ fontSize: 13.5 }}>{shown}/5 · {RATING_LABELS[shown]}</span>}
    </div>
  );
}

export function PageHero({ eyebrow, title, subtitle, bannerUrl, videoUrl, children }) {
  const img = mediaUrl(bannerUrl);
  const vid = mediaUrl(videoUrl);
  return (
    <section className={`subhero${img || vid ? ' hasmedia' : ''}`}>
      {vid && (
        <video className="subhero-media" src={vid} autoPlay muted loop playsInline aria-hidden="true" />
      )}
      {!vid && img && (
        <div className="subhero-media" style={{ backgroundImage: `url("${img}")` }} aria-hidden="true" />
      )}
      {(img || vid) && <div className="subhero-shade" aria-hidden="true" />}
      <div className="wrap subhero-in">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {subtitle && <p className="lede">{subtitle}</p>}
        {children}
      </div>
    </section>
  );
}
