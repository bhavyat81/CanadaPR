import type { Metadata } from 'next';
import type { Viewport } from 'next';
import './globals.css';
import { AuthProvider } from '@/components/AuthProvider';
import Navbar from '@/components/Navbar';
import SwipeBackProvider from '@/components/SwipeBackProvider';
import ThemeProvider from '@/components/ThemeProvider';
import DisclaimerGate from '@/components/DisclaimerGate';
import TabBar from '@/components/TabBar';
import AppMain from '@/components/AppMain';
import AppBootstrap from '@/components/AppBootstrap';
import LanguageProvider from '@/components/LanguageProvider';
import PremiumProvider from '@/components/PremiumProvider';
import PriaFab from '@/components/PriaFab';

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
  themeColor: '#D42630',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full" suppressHydrationWarning>
      <body className="h-full bg-[#F4F6F6] dark:bg-slate-900 text-gray-900 dark:text-slate-100 flex flex-col">
        <ThemeProvider>
          <LanguageProvider>
            <AuthProvider>
              <PremiumProvider>
                <SwipeBackProvider>
                  <DisclaimerGate>
                    <AppBootstrap />
                    <Navbar />
                    <AppMain>{children}</AppMain>
                    <PriaFab />
                    <TabBar />
                  </DisclaimerGate>
                </SwipeBackProvider>
              </PremiumProvider>
            </AuthProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
