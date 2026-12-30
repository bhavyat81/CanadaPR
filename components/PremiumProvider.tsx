'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { configureIap, syncPremiumWithServer } from '@/lib/iap';
import { fetchPremiumStatus, type PremiumStatus } from '@/lib/premium';

interface PremiumContextValue extends PremiumStatus {
  refresh: () => Promise<void>;
  loading: boolean;
}

const PremiumContext = createContext<PremiumContextValue>({
  isPremium: false,
  source: null,
  expiresAt: null,
  productId: null,
  dailyUsed: 0,
  dailyLimit: 100,
  loading: false,
  refresh: async () => {},
});

export function usePremium() {
  return useContext(PremiumContext);
}

export default function PremiumProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [status, setStatus] = useState<PremiumStatus>({
    isPremium: false,
    source: null,
    expiresAt: null,
    productId: null,
    dailyUsed: 0,
    dailyLimit: 100,
  });
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) {
      setStatus({
        isPremium: false,
        source: null,
        expiresAt: null,
        productId: null,
        dailyUsed: 0,
        dailyLimit: 100,
      });
      return;
    }
    setLoading(true);
    await configureIap(user.id).catch(() => undefined);
    await syncPremiumWithServer().catch(() => undefined);
    const next = await fetchPremiumStatus();
    setStatus(next);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo(() => ({ ...status, refresh, loading }), [status, refresh, loading]);
  return <PremiumContext.Provider value={value}>{children}</PremiumContext.Provider>;
}
