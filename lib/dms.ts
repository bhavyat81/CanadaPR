import { supabase } from '@/lib/supabase';
import { APP_VERSION } from '@/lib/appVersion';

export interface DmThread {
  id: string;
  user_a: string;
  user_b: string;
  started_by: string;
  created_at: string;
  last_message_at: string;
}

export interface DmMessage {
  id: string;
  thread_id: string;
  sender_id: string;
  content: string;
  created_at: string;
}

export function otherUserId(thread: DmThread, me: string): string {
  return thread.user_a === me ? thread.user_b : thread.user_a;
}

export async function startDmThread(otherUserIdValue: string): Promise<{ thread?: DmThread; error?: string }> {
  const { data, error } = await supabase.rpc('start_dm_thread', { other_user: otherUserIdValue });
  if (error) {
    const text = `${error.message} ${error.hint ?? ''}`.toLowerCase();
    if (text.includes('premium_required')) {
      return { error: 'premium_required' };
    }
    if (text.includes('blocked')) return { error: 'blocked' };
    return { error: error.message };
  }
  return { thread: data as DmThread };
}

export async function sendDmMessage(threadId: string, senderId: string, content: string) {
  return supabase
    .from('dm_messages')
    .insert({
      thread_id: threadId,
      sender_id: senderId,
      content,
      client_app_version: APP_VERSION,
    })
    .select()
    .single();
}

export async function requestPremium(requesterId: string, targetId: string, threadId: string) {
  return supabase.from('premium_requests').insert({
    requester_id: requesterId,
    target_id: targetId,
    thread_id: threadId,
    status: 'pending',
  });
}
