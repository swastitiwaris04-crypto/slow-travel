'use client';
import Link from 'next/link';
import { useAuth } from './authContext';

export default function Nav() {
  const { user, loading, logout } = useAuth();
  return (
    <nav className="nav">
      <Link href="/" className="brand">Slow-Travel</Link>
      <div className="navlinks">
        {loading ? null : user ? (
          <>
            <>
            <span className="who">{user.name}</span>
            {user.roles.includes('traveler') && <Link href="/booking">My bookings</Link>}
            {user.roles.includes('provider') && <Link href="/dashboard">Dashboard</Link>}
            {user.roles.includes('provider') && <Link href="/requests">Requests</Link>}
            {user.roles.includes('admin') && <Link href="/admin">Admin</Link>}
            <button onClick={logout}>Log out</button>
</>
          </>
        ) : (
          <>
            <Link href="/login">Log in</Link>
            <Link href="/register" className="cta">Register</Link>
          </>
        )}
      </div>
    </nav>
  );
}