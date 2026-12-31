import './globals.css';
import { Suspense } from 'react';
import { Fraunces, Inter } from 'next/font/google';
import { AuthProvider, CmsProvider } from './authContext';
import Nav from './nav';
import Footer from './Footer';
import { ToastProvider } from './ui';

const display = Fraunces({ subsets: ['latin'], variable: '--font-display', display: 'swap' });
const body = Inter({ subsets: ['latin'], variable: '--font-body', display: 'swap' });

export const metadata = {
  title: 'Slow-Travel Planner',
  description: 'Live in a city for one to three months. One home, one tutor, one community, one price.'
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${display.variable} ${body.variable}`}>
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
