import { supabase } from '@/lib/supabase';

function storageKey(userId: string) {
  return `canada-chat-home-hidden-${userId}`;
}

export function readHiddenGroups(userId: string): string[] {
  try {
    const raw = localStorage.getItem(storageKey(userId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

export function writeHiddenGroups(userId: string, keys: string[]) {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(keys));
  } catch {
    // Local persistence is best-effort.
  }
}

export async function loadHiddenGroups(userId: string): Promise<string[]> {
  const local = readHiddenGroups(userId);
  const { data, error } = await supabase.from('profiles').select('home_hidden_groups').eq('id', userId).maybeSingle();
  if (error || !Array.isArray(data?.home_hidden_groups)) return local;
  writeHiddenGroups(userId, data.home_hidden_groups);
  return data.home_hidden_groups;
}

export async function saveHiddenGroups(userId: string, keys: string[]) {
  writeHiddenGroups(userId, keys);
  await supabase.from('profiles').update({ home_hidden_groups: keys }).eq('id', userId);
}
