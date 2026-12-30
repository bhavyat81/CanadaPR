import type { Metadata } from 'next';
import type { Viewport } from 'next';
import './globals.css';
import { AuthProvider } from '@/components/AuthProvider';
import Navbar from '@/components/Navbar';
import SwipeBackProvider from '@/components/SwipeBackProvider';
import ThemeProvider from '@/components/ThemeProvider';
import DisclaimerGate from '@/components/DisclaimerGate';

export const metadata: Metadata = {
  title: 'Canada Chat',
  description: 'Connect with fellow Canada PR applicants who applied in the same month as you',
  icons: {
    icon: '/logo.png',
    shortcut: '/logo.png',
    apple: '/logo.png',
  },
  openGraph: {
    title: 'Canada Chat',
    description: 'Connect with fellow Canada PR applicants who applied in the same month as you',
    images: [{ url: '/logo.png', width: 512, height: 512, alt: 'Canada Chat' }],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full" suppressHydrationWarning>
      <body className="h-full bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100 font-sans flex flex-col">
        <ThemeProvider>
          <AuthProvider>
            <SwipeBackProvider>
              <DisclaimerGate>
                <Navbar />
                <main className="flex-1 min-h-0">{children}</main>
              </DisclaimerGate>
            </SwipeBackProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
