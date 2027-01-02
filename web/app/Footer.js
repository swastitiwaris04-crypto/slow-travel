'use client';
import Link from 'next/link';
import { Compass } from 'lucide-react';
import { useSite } from './authContext';
import { safeHref } from './components/CmsUi';

export default function Footer() {
  const { settings, contact } = useSite();
  const brandName = settings?.brandName || 'Slow-Travel';
  const tagline = settings?.tagline || 'Stay one to three months. One home, one tutor, one community.';
  const footerNote = settings?.footerNote || '© 2026 Slow-Travel Planner. Live like a local.';
  const supportEmail = settings?.supportEmail || contact?.email || 'hello@slowtravel.example';
  const supportPhone = settings?.supportPhone || contact?.phone || '';
  const socials = Array.isArray(settings?.socialLinks) && settings.socialLinks.length
    ? settings.socialLinks
    : [
      { label: 'Instagram', url: 'https://instagram.com' },
      { label: 'Facebook', url: 'https://facebook.com' },
      { label: 'X', url: 'https://x.com' },
      { label: 'YouTube', url: 'https://youtube.com' }
    ];

  return (
    <footer className="footer">
      <div className="fgrid">
        <div>
          <Link href="/" className="brand">
            <span className="mark" aria-hidden="true">
              <Compass size={18} aria-hidden="true" />
            </span>
            <span className="brand-text">{brandName}</span>
          </Link>
          <p style={{ marginTop: 10, maxWidth: '30ch' }}>{tagline}</p>
          {supportEmail && (
            <p style={{ marginTop: 12, fontSize: 14 }}>
              <a href={`mailto:${supportEmail}`}>{supportEmail}</a>
            </p>
          )}
          {supportPhone && (
            <p style={{ marginTop: 4, fontSize: 14 }}>
              <a href={`tel:${supportPhone.replace(/[^+\d]/g, '')}`}>{supportPhone}</a>
            </p>
          )}
          <div className="social">
            {socials.filter(s => s?.label && s?.url).map(item => (
              <a key={item.label} href={safeHref(item.url)} aria-label={item.label} target="_blank" rel="noreferrer" className="social-pill">
                {item.label}
              </a>
            ))}
          </div>
        </div>
        <div>
          <h2>Explore</h2>
          <ul>
            <li><Link href="/">Home</Link></li>
            <li><Link href="/services">Services / Products</Link></li>
            <li><Link href="/blog">Blog / Insights</Link></li>
            <li><Link href="/faqs">FAQs</Link></li>
          </ul>
        </div>
        <div>
          <h2>Company</h2>
          <ul>
            <li><Link href="/about">About Us</Link></li>
            <li><Link href="/partners">Clients &amp; Partners</Link></li>
            <li><Link href="/testimonials">Testimonials</Link></li>
            <li><Link href="/careers">Careers</Link></li>
          </ul>
        </div>
        <div>
          <h2>Support &amp; Account</h2>
          <ul>
            <li><Link href="/contact">Contact Us</Link></li>
            <li><Link href="/legal">Privacy &amp; Terms</Link></li>
            <li><Link href="/register">Become a host</Link></li>
            <li><Link href="/bookings">My bookings</Link></li>
            <li><Link href="/admin">Admin CMS</Link></li>
          </ul>
        </div>
      </div>
      <div className="copy-bar">
        <p>{footerNote}</p>
        <p>All bundle totals include accommodation, tutor, club memberships &amp; 10% fee</p>
      </div>
    </footer>
  );
}
