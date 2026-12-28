'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Compass, Luggage, LayoutDashboard, Inbox, ShieldCheck, LogIn, UserPlus, LogOut } from 'lucide-react';
import { useAuth } from './authContext';

export default function Nav() {
  const { user, loading, logout } = useAuth();
  const path = usePathname();

  const tabs = [{ href: '/', label: 'Explore', Icon: Compass }];
  if (!loading && user) {
    if (user.roles?.includes('traveler')) tabs.push({ href: '/bookings', label: 'My bookings', Icon: Luggage });
    if (user.roles?.includes('provider')) {
      tabs.push({ href: '/dashboard', label: 'Dashboard', Icon: LayoutDashboard });
      tabs.push({ href: '/requests', label: 'Requests', Icon: Inbox });
    }
    if (user.roles?.includes('admin')) tabs.push({ href: '/admin', label: 'Admin', Icon: ShieldCheck });
  }
  if (!loading && !user) {
    tabs.push({ href: '/login', label: 'Log in', Icon: LogIn });
    tabs.push({ href: '/register', label: 'Register', Icon: UserPlus });
  }

  const info = [
    { href: '/#about', label: 'About us' },
    { href: '/#offer', label: 'What we offer' },
    { href: '/#how', label: 'How it works' }
  ];
  const account = tabs.filter(item => !['/', '/login', '/register'].includes(item.href));
  const active = href => (href === '/' ? path === '/' : path.startsWith(href));

  return (
    <>
      <header className="tnav">
        <Link href="/" className="brand"><span className="mark" aria-hidden="true">S</span> Slow-Travel</Link>
        <nav className="tlinks" aria-label="Main">
          {info.map(item => <Link key={item.href} href={item.href}>{item.label}</Link>)}
          {account.map(item => (
            <Link key={item.href} href={item.href} className={active(item.href) ? 'on' : ''} aria-current={active(item.href) ? 'page' : undefined}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="tright">
          {!loading && !user && (
            <>
              <Link href="/login" className="btn ghost small">Log in</Link>
              <Link href="/register" className="btn dark small">Register</Link>
            </>
          )}
          {user && (
            <>
              <span className="tname">{user.name}</span>
              <button className="btn ghost small" onClick={logout}><LogOut size={16} aria-hidden="true" /> Log out</button>
            </>
          )}
        </div>
      </header>
      <nav className="bottomnav" aria-label="Tabs">
        {tabs.map(item => (
          <Link key={item.href} href={item.href} className={active(item.href) ? 'active' : ''} aria-current={active(item.href) ? 'page' : undefined}>
            <item.Icon size={20} aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}
