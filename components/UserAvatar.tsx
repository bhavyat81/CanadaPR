'use client';

import { DP_AVATARS, resolveAvatar } from '@/lib/avatars';

export default function UserAvatar({
  avatar,
  userId,
  role,
  size = 36,
}: {
  avatar?: string | null;
  userId: string;
  role?: string | null;
  size?: number;
}) {
  const value = resolveAvatar(avatar, userId, role);
  const style = { width: size, height: size };

  if (value === 'admin') {
    return (
      <img
        src="/avatars/admin.svg"
        alt="Admin"
        width={size}
        height={size}
        className="rounded-full flex-shrink-0"
        style={style}
      />
    );
  }

  if (value.startsWith('dp:')) {
    const id = value.slice(3);
    const dp = DP_AVATARS.find((item) => item.id === id);
    return (
      <img
        src={dp?.src ?? '/avatars/maple-leaf.svg'}
        alt={dp?.label ?? 'Avatar'}
        width={size}
        height={size}
        className="rounded-full flex-shrink-0"
        style={style}
      />
    );
  }

  const emoji = value.startsWith('emoji:') ? value.slice(6) : value;
  return (
    <div
      className="rounded-full bg-red-50 text-gray-900 flex items-center justify-center flex-shrink-0"
      style={{ ...style, fontSize: Math.round(size * 0.5) }}
      aria-label="Avatar"
    >
      {emoji}
    </div>
  );
}
