import './globals.css';
import { Suspense } from 'react';
import { Playfair_Display, Inter } from 'next/font/google';
import { AuthProvider, CmsProvider } from './authContext';
import Nav from './nav';
import Footer from './Footer';
import { ToastProvider } from './ui';

const display = Playfair_Display({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-display',
  display: 'swap'
});
const body = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-body',
  display: 'swap'
});

export const metadata = {
  title: 'Slow-Travel Planner',
  description: 'Live in a city for one to three months. One home, one tutor, one community, one price.'
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <AuthProvider>
          <CmsProvider>
            <ToastProvider>
              <Suspense fallback={<header className="tnav" aria-hidden="true" />}>
              <Nav />
            </Suspense>
              {children}
              <Footer />
            </ToastProvider>
          </CmsProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
