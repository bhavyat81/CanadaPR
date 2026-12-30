import { supabase } from '@/lib/supabase';
import { isNativeCapacitor } from '@/lib/capacitor';

const DEVICE_KEY = 'canada-chat-device-id';
const FIRST_OPEN_KEY = 'canada-chat-first-open-logged';

function platformLabel(): string {
  return isNativeCapacitor() ? 'ios' : 'web';
}

export function getDeviceId(): string {
  if (typeof window === 'undefined') return 'server';
  let id = window.localStorage.getItem(DEVICE_KEY);
  if (!id) {
    id = crypto.randomUUID();
    window.localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

export async function logAppEvent(eventType: string): Promise<void> {
  try {
    await supabase.rpc('log_app_event', {
      p_event_type: eventType,
      p_platform: platformLabel(),
      p_device_id: getDeviceId(),
    });
  } catch (err) {
    console.log('App event not logged:', err);
  }
}

export async function logFirstOpenOnce(): Promise<void> {
  if (typeof window === 'undefined') return;
  if (window.localStorage.getItem(FIRST_OPEN_KEY) === '1') return;
  await logAppEvent('first_open');
  window.localStorage.setItem(FIRST_OPEN_KEY, '1');
}
