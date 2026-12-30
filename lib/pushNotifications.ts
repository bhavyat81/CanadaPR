import { supabase } from '@/lib/supabase';
import { isNativeCapacitor } from '@/lib/capacitor';

let initialized = false;

export async function savePushToken(userId: string, token: string): Promise<void> {
  const { error } = await supabase.from('push_tokens').upsert(
    { user_id: userId, token, platform: 'ios', updated_at: new Date().toISOString() },
    { onConflict: 'user_id,token' }
  );
  if (error) {
    console.error('Failed to save push token:', error);
  }
}

export async function getNotificationsEnabled(userId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('profiles')
    .select('notifications_enabled')
    .eq('id', userId)
    .maybeSingle();

  if (error || !data) return false;
  return !!data.notifications_enabled;
}

export async function setNotificationsEnabled(userId: string, enabled: boolean): Promise<boolean> {
  const { error } = await supabase
    .from('profiles')
    .update({ notifications_enabled: enabled })
    .eq('id', userId);

  if (error) {
    console.error('Failed to update notification preference:', error);
    return false;
  }

  if (enabled) {
    initialized = false;
    await initPushNotifications(userId);
  }
  return true;
}

export async function initPushNotifications(userId: string): Promise<void> {
  if (initialized) return;
  if (!isNativeCapacitor()) return;

  const enabled = await getNotificationsEnabled(userId);
  if (!enabled) return;

  initialized = true;
  try {
    const { PushNotifications } = await import('@capacitor/push-notifications');

    const permResult = await PushNotifications.requestPermissions();
    if (permResult.receive !== 'granted') {
      console.log('Push notification permission not granted');
      return;
    }

    await PushNotifications.register();

    PushNotifications.addListener('registration', (token) => {
      savePushToken(userId, token.value);
    });

    PushNotifications.addListener('registrationError', (err) => {
      console.error('Push registration error:', err);
    });

    PushNotifications.addListener('pushNotificationReceived', (notification) => {
      console.log('Push notification received in foreground:', notification);
    });

    PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
      const data = action.notification.data as { group_key?: string } | undefined;
      const groupKey = data?.group_key;
      if (!groupKey || typeof window === 'undefined') return;
      const colon = groupKey.indexOf(':');
      if (colon === -1) return;
      const category = encodeURIComponent(groupKey.slice(0, colon));
      const month = encodeURIComponent(groupKey.slice(colon + 1));
      window.location.href = `/chat/?category=${category}&month=${month}`;
    });
  } catch (err) {
    console.log('Push notifications not available:', err);
  }
}
