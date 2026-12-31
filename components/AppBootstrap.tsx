'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { isNativeCapacitor } from '@/lib/capacitor';
import { logAppEvent, logFirstOpenOnce } from '@/lib/appEvents';
import { configurePurchases, logOutPurchases, syncPurchaseWithServer } from '@/lib/purchases';

function routeFromUrl(raw: string, router: ReturnType<typeof useRouter>) {
  try {
    const url = new URL(raw);
    const path = url.pathname.replace(/\/$/, '') || '/';
    const hash = url.hash.startsWith('#') ? url.hash.slice(1) : url.hash;
    const params = new URLSearchParams(hash || url.search.replace(/^\?/, ''));
    const type = params.get('type');

    if (path.includes('reset-password') || type === 'recovery') {
      router.push(`/reset-password/${url.search}${url.hash}`);
      return;
    }
    if (type === 'signup' || path.includes('login')) {
      router.push('/login/');
      return;
    }
    if (path && path !== '/') {
      router.push(`${path}/${url.search}${url.hash}`);
    }
  } catch {
    // Ignore malformed URLs.
  }
}

export default function AppBootstrap() {
  const router = useRouter();

  useEffect(() => {
    logFirstOpenOnce();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN') logAppEvent('login');
      if (event === 'PASSWORD_RECOVERY') router.push('/reset-password/');
      if (event === 'SIGNED_OUT') logOutPurchases().catch(() => undefined);
      if (session?.user?.id) {
        configurePurchases(session.user.id)
          .then(() => syncPurchaseWithServer())
          .catch(() => undefined);
      }
    });

    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user?.id) {
        configurePurchases(data.session.user.id)
          .then(() => syncPurchaseWithServer())
          .catch(() => undefined);
      }
    });

    let remove: (() => void) | undefined;
    if (isNativeCapacitor()) {
      import('@capacitor/app').then(({ App }) => {
        App.addListener('appUrlOpen', (event) => {
          routeFromUrl(event.url, router);
        }).then((handle) => {
          remove = () => handle.remove();
        });
      }).catch(() => undefined);
    }

    return () => {
      subscription.unsubscribe();
      remove?.();
    };
  }, [router]);

  return null;
}
