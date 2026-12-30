import { supabase } from '@/lib/supabase';

export const CHAT_MEDIA_BUCKET = 'chat-media';
export const MAX_CHAT_IMAGE_BYTES = 10 * 1024 * 1024;
export const CHAT_IMAGE_MAX_EDGE = 1600;

const signedUrlCache = new Map<string, { url: string; expiresAt: number }>();

export function chatMediaObjectPath(groupKey: string, userId: string, filename: string): string {
  return `${groupKey.replace(/:/g, '__')}/${userId}/${filename}`;
}

export function isRemoteUrl(value: string): boolean {
  return /^https?:\/\//i.test(value);
}

export async function compressChatImage(source: Blob): Promise<Blob> {
  if (source.size > MAX_CHAT_IMAGE_BYTES && source.type !== 'image/jpeg' && source.type !== 'image/png' && source.type !== 'image/webp' && source.type !== 'image/heic') {
    throw new Error('Please choose a photo under 10 MB.');
  }

  const bitmap = await createImageBitmap(source);
  const scale = Math.min(1, CHAT_IMAGE_MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not prepare this photo.');
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
  if (!blob) throw new Error('Could not compress this photo.');
  if (blob.size > MAX_CHAT_IMAGE_BYTES) throw new Error('This photo is still over 10 MB after compression.');
  return blob;
}

export async function uploadChatImage(groupKey: string, userId: string, blob: Blob): Promise<string> {
  const path = chatMediaObjectPath(groupKey, userId, `${Date.now()}.jpg`);
  const { error } = await supabase.storage.from(CHAT_MEDIA_BUCKET).upload(path, blob, {
    contentType: 'image/jpeg',
    upsert: false,
  });
  if (error) throw error;
  return path;
}

export async function resolveChatMediaUrl(value?: string | null): Promise<string | null> {
  if (!value) return null;
  if (isRemoteUrl(value) || value.startsWith('blob:') || value.startsWith('data:')) return value;

  const cached = signedUrlCache.get(value);
  if (cached && cached.expiresAt > Date.now()) return cached.url;

  const { data, error } = await supabase.storage.from(CHAT_MEDIA_BUCKET).createSignedUrl(value, 60 * 60);
  if (error || !data?.signedUrl) return null;
  signedUrlCache.set(value, { url: data.signedUrl, expiresAt: Date.now() + 50 * 60 * 1000 });
  return data.signedUrl;
}

export async function removeChatMedia(path?: string | null): Promise<void> {
  if (!path || isRemoteUrl(path)) return;
  await supabase.storage.from(CHAT_MEDIA_BUCKET).remove([path]);
}
