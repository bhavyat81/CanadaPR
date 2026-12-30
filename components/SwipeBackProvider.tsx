'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { isNativeCapacitor } from '@/lib/capacitor';
import { navigateBack, parentRoute } from '@/lib/navigation';

const SWIPE_EDGE_THRESHOLD = 30;
const SWIPE_MIN_DISTANCE = 100;
const SWIPE_MAX_VERTICAL = 100;

export default function SwipeBackProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  useEffect(() => {
    if (!isNativeCapacitor()) return;

    import('@capacitor/splash-screen')
      .then(({ SplashScreen }) => SplashScreen.hide())
      .catch(() => {});
  }, []);

  useEffect(() => {
    let touchStartX = 0;
    let touchStartY = 0;

    const handleTouchStart = (e: TouchEvent) => {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    };

    const handleTouchEnd = (e: TouchEvent) => {
      const touchEndX = e.changedTouches[0].clientX;
      const touchEndY = e.changedTouches[0].clientY;
      const deltaX = touchEndX - touchStartX;
      const deltaY = Math.abs(touchEndY - touchStartY);

      if (
        touchStartX <= SWIPE_EDGE_THRESHOLD &&
        deltaX >= SWIPE_MIN_DISTANCE &&
        deltaY < SWIPE_MAX_VERTICAL
      ) {
        if (window.history.state?.canadaChatPhoto || document.querySelector('[data-chat-photo-viewer="true"]')) {
          window.history.back();
          return;
        }
        const fallback = parentRoute(window.location.pathname, window.location.search);
        navigateBack(router, fallback);
      }
    };

    document.addEventListener('touchstart', handleTouchStart, { passive: true });
    document.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchend', handleTouchEnd);
    };
  }, [router]);

  return <>{children}</>;
}
