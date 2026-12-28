'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function BookingRedirect() {
  const router = useRouter();
  useEffect(() => { router.replace('/bookings'); }, [router]);
  return (
    <main id="main" className="page">
      <p className="lede">Opening your bookings...</p>
    </main>
  );
}
