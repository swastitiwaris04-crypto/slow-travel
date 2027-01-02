'use client';
import { useState, useEffect, useRef, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Compass, Luggage, LayoutDashboard, Inbox, ShieldCheck,
  LogOut, ChevronDown, Menu, X
} from 'lucide-react';
import { useAuth, useSite, isAdminStaff } from './authContext';
import { mediaUrl } from './components/CmsUi';
import { homeFor } from '../lib/roleHome';

const emptySubscribe = () => () => {};
const useHydrated = () => useSyncExternalStore(emptySubscribe, () => true, () => false);

const PRIMARY_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/services', label: 'Services' },
  { href: '/blog', label: 'Blog' },
  { href: '/contact', label: 'Contact' }
];

const COMPANY_LINKS = [
  { href: '/about', label: 'About Us' },
  { href: '/partners', label: 'Clients & Partners' },
  { href: '/testimonials', label: 'Testimonials' },
  { href: '/careers', label: 'Careers' },
  { href: '/faqs', label: 'FAQs' },
  { href: '/legal', label: 'Privacy & Terms' }
];

const ALL_PAGES = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About Us' },
  { href: '/services', label: 'Services / Products' },
  { href: '/blog', label: 'Blog / Insights' },
  { href: '/careers', label: 'Careers' },
  { href: '/contact', label: 'Contact Us' },
  { href: '/partners', label: 'Clients / Partners' },
  { href: '/testimonials', label: 'Testimonials / Reviews' },
  { href: '/faqs', label: 'FAQs' },
  { href: '/legal', label: 'Privacy & Terms' }
];

export default function Nav() {
  const hydrated = useHydrated();
  const { user, loading, logout } = useAuth();
  const { settings } = useSite();
  const path = usePathname() || '/';
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const dropRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    function onDocClick(e) {
      if (dropRef.current && !dropRef.current.contains(e.target)) setMenuOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    }
    function onKey(e) {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setProfileOpen(false);
        setDrawerOpen(false);
      }
    }
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const ready = hydrated && !loading;
  const brandName = settings?.brandName || 'Slow-Travel';
  const logoSrc = hydrated ? mediaUrl(settings?.logoUrl) : '';
  const announcement = hydrated ? settings?.announcementBar?.trim() : '';
  const hasAdmin = ready && isAdminStaff(user);
  const isTraveler = ready && Boolean(user?.roles?.includes('traveler'));
  const isProvider = ready && Boolean(user?.roles?.includes('provider'));
  const logoHref = ready && user ? homeFor(user) : '/';

  const accountLinks = [];
  if (ready && user) {
    if (isTraveler) {
      accountLinks.push({ href: '/explore', label: 'Explore', Icon: Compass });
      accountLinks.push({ href: '/bookings', label: 'My bookings', Icon: Luggage });
    }
    if (isProvider) {
      accountLinks.push({ href: '/dashboard', label: 'Dashboard', Icon: LayoutDashboard });
      accountLinks.push({ href: '/requests', label: 'Requests', Icon: Inbox });
    }
    if (hasAdmin) {
      accountLinks.push({ href: '/admin', label: 'Admin', Icon: ShieldCheck });
    }
  }

  const active = href => (href === '/' ? path === '/' : path === href || path.startsWith(href + '/'));
  const companyActive = COMPANY_LINKS.some(item => active(item.href));
  const initials = (user?.name || 'U')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part.slice(0, 1).toUpperCase())
    .join('') || 'U';

  function handleLogout() {
    setDrawerOpen(false);
    setMenuOpen(false);
    setProfileOpen(false);
    logout();
    router.replace('/');
  }

  const bottomTabs = ready && user
    ? accountLinks.slice(0, 4)
    : [
      { href: '/', label: 'Home', Icon: Compass },
      { href: '/services', label: 'Services', Icon: LayoutDashboard },
      { href: '/blog', label: 'Blog', Icon: Inbox },
      { href: '/contact', label: 'Contact', Icon: Luggage }
    ];

  return (
    <>
      {announcement && (
        <div className="announcebar" role="status">
          {announcement}
        </div>
      )}
      <header className={`tnav${announcement ? ' withannounce' : ''}`}>
        <div className="tnav-in">
          <Link href={logoHref} className="brand">
            {logoSrc ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={logoSrc} alt="" className="brandimg" />
            ) : (
              <span className="mark" aria-hidden="true">
                <Compass size={18} aria-hidden="true" />
              </span>
            )}
            <span className="brand-text">{brandName}</span>
          </Link>

          <nav className="tlinks" aria-label="Main">
            {PRIMARY_LINKS.map(item => (
              <Link key={item.href} href={item.href} className={active(item.href) ? 'on' : ''} aria-current={active(item.href) ? 'page' : undefined}>
                {item.label}
              </Link>
            ))}

            <div className="navdrop" ref={dropRef}>
              <button
                type="button"
                className={`navdrop-btn${companyActive ? ' on' : ''}`}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                onClick={() => setMenuOpen(v => !v)}
              >
                Company <ChevronDown size={15} aria-hidden="true" />
              </button>
              {menuOpen && (
                <div className="navdrop-menu" role="menu">
                  {COMPANY_LINKS.map(item => (
                    <Link key={item.href} href={item.href} role="menuitem" className={active(item.href) ? 'on' : ''} onClick={() => setMenuOpen(false)}>
                      {item.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {accountLinks.map(item => (
              <Link key={item.href} href={item.href} className={active(item.href) ? 'on' : ''} aria-current={active(item.href) ? 'page' : undefined}>
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="tright">
            <div className="authbtns">
              {ready && !user && (
                <>
                  <Link href="/login" className="btn ghost small">Log in</Link>
                  <Link href="/register" className="btn dark small">Register</Link>
                </>
              )}
              {ready && user && (
                <div className="navdrop" ref={profileRef}>
                  <button
                    type="button"
                    className="profile-pill"
                    aria-expanded={profileOpen}
                    aria-haspopup="menu"
                    onClick={() => setProfileOpen(v => !v)}
                  >
                    <span className="avatar-initials" aria-hidden="true">{initials}</span>
                    <span className="tname">{user.name}</span>
                  </button>
                  {profileOpen && (
                    <div className="navdrop-menu profile-menu" role="menu">
                      {accountLinks.map(item => (
                        <Link key={item.href} href={item.href} role="menuitem" className={active(item.href) ? 'on' : ''} onClick={() => setProfileOpen(false)}>
                          {item.label}
                        </Link>
                      ))}
                      <button type="button" role="menuitem" className="profile-logout" onClick={handleLogout}>
                        <LogOut size={15} aria-hidden="true" /> Log out
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
            <button
              type="button"
              className="menubtn"
              aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen(v => !v)}
            >
              {drawerOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>

      {drawerOpen && (
        <div className="drawerback" onClick={() => setDrawerOpen(false)}>
          <nav className="drawer" aria-label="Mobile navigation" onClick={e => e.stopPropagation()}>
            <div className="drawer-head">
              <span className="brand">{brandName}</span>
              <button type="button" className="menubtn" aria-label="Close menu" onClick={() => setDrawerOpen(false)}>
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            <p className="drawer-label">Explore</p>
            <div className="drawer-links">
              {ALL_PAGES.map(item => (
                <Link key={item.href} href={item.href} className={active(item.href) ? 'on' : ''} onClick={() => setDrawerOpen(false)}>
                  {item.label}
                </Link>
              ))}
            </div>
            <p className="drawer-label">Account</p>
            <div className="drawer-links">
              {accountLinks.map(item => (
                <Link key={item.href} href={item.href} className={active(item.href) ? 'on' : ''} onClick={() => setDrawerOpen(false)}>
                  {item.label}
                </Link>
              ))}
              {ready && !user && (
                <>
                  <Link href="/login" onClick={() => setDrawerOpen(false)}>Log in</Link>
                  <Link href="/register" onClick={() => setDrawerOpen(false)}>Register</Link>
                </>
              )}
              {ready && user && (
                <button type="button" className="btn ghost small block" style={{ marginTop: 8 }} onClick={handleLogout}>
                  <LogOut size={16} aria-hidden="true" /> Log out ({user.name})
                </button>
              )}
            </div>
          </nav>
        </div>
      )}

      <nav className="bottomnav" aria-label="Quick tabs">
        {bottomTabs.map(item => (
          <Link key={item.href} href={item.href} className={active(item.href) ? 'active' : ''} aria-current={active(item.href) ? 'page' : undefined}>
            <item.Icon size={20} aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}
