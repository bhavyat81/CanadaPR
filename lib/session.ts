import { supabase } from '@/lib/supabase';
import { logOutPurchases } from '@/lib/purchases';

export async function signOutApp(): Promise<void> {
  await logOutPurchases();
  await supabase.auth.signOut();
}
