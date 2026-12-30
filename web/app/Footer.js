import Link from 'next/link';

const SOCIAL = [
  {
    label: 'Instagram',
    href: 'https://instagram.com',
    svg: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg>
  },
  {
    label: 'Facebook',
    href: 'https://facebook.com',
    svg: <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 9h3V6h-3c-2.2 0-4 1.8-4 4v2H8v3h2v7h3v-7h2.6l.4-3H13v-2c0-.6.4-1 1-1z" /></svg>
  },
  {
    label: 'X',
    href: 'https://x.com',
    svg: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14.7 10.3 22 2h-2.2l-6.2 7.1L8.4 2H2l7.7 11.1L2 22h2.2l6.8-7.8L15.6 22H22l-7.3-11.7zm-2.4 2.8-.8-1.1L5 3.5h2.7l5 7.1.8 1.1 6.6 9.3h-2.7l-5.1-7.9z" /></svg>
  },
  {
    label: 'YouTube',
    href: 'https://youtube.com',
    svg: <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23 12.2s0-3.2-.4-4.6c-.2-.9-.9-1.6-1.8-1.8C19.2 5.4 12 5.4 12 5.4s-7.2 0-8.8.4c-.9.2-1.6.9-1.8 1.8C1 9 1 12.2 1 12.2s0 3.2.4 4.6c.2.9.9 1.6 1.8 1.8 1.6.4 8.8.4 8.8.4s7.2 0 8.8-.4c.9-.2 1.6-.9 1.8-1.8.4-1.4.4-4.6.4-4.6zM9.8 15.5v-6.6l6.2 3.3-6.2 3.3z" /></svg>
  }
];

export default function Footer() {
  return (
    <footer className="footer">
      <div className="fgrid">
        <div>
          <Link href="/" className="brand"><span className="mark" aria-hidden="true">S</span> Slow-Travel</Link>
          <p style={{ marginTop: 10, maxWidth: '28ch' }}>Stay one to three months. One home, one tutor, one community.</p>
          <div className="social">
            {SOCIAL.map(item => (
              <a key={item.label} href={item.href} aria-label={item.label} target="_blank" rel="noreferrer">{item.svg}</a>
            ))}
          </div>
        </div>
        <div>
          <h2>Explore</h2>
          <ul>
            <li><Link href="/#plan">Plan a stay</Link></li>
            <li><Link href="/#destinations">Destinations</Link></li>
            <li><Link href="/#how">How it works</Link></li>
          </ul>
        </div>
        <div>
          <h2>Hosts</h2>
          <ul>
            <li><Link href="/register">Become a host</Link></li>
            <li><Link href="/dashboard">Dashboard</Link></li>
            <li><Link href="/requests">Requests</Link></li>
          </ul>
        </div>
        <div>
          <h2>Account</h2>
          <ul>
            <li><Link href="/login">Log in</Link></li>
            <li><Link href="/register">Register</Link></li>
            <li><Link href="/bookings">My bookings</Link></li>
          </ul>
        </div>
      </div>
      <p className="copy">© 2026 Slow-Travel Planner. Live like a local. Test maker-1.</p>
    </footer>
  );
}
