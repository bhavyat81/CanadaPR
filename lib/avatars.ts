export const AVATAR_OPTIONS: string[] = [
  '🍁', '😊', '🙂', '😎', '🤗', '🥳', '🤓', '😇',
  '🐻', '🦊', '🦉', '🐧', '🌟', '⭐', '🌈', '☀️',
];

export const DP_AVATARS = [
  { id: 'maple-leaf', label: 'Maple leaf', src: '/avatars/maple-leaf.svg' },
  { id: 'cn-tower', label: 'CN Tower', src: '/avatars/cn-tower.svg' },
  { id: 'mountains', label: 'Mountains', src: '/avatars/mountains.svg' },
  { id: 'moose', label: 'Moose', src: '/avatars/moose.svg' },
  { id: 'plane', label: 'Plane', src: '/avatars/plane.svg' },
  { id: 'passport', label: 'Passport', src: '/avatars/passport.svg' },
  { id: 'beaver', label: 'Beaver', src: '/avatars/beaver.svg' },
  { id: 'aurora', label: 'Aurora', src: '/avatars/aurora.svg' },
  { id: 'hockey', label: 'Hockey', src: '/avatars/hockey.svg' },
  { id: 'canoe', label: 'Canoe', src: '/avatars/canoe.svg' },
  { id: 'lighthouse', label: 'Lighthouse', src: '/avatars/lighthouse.svg' },
  { id: 'wheat', label: 'Wheat', src: '/avatars/wheat.svg' },
  { id: 'inukshuk', label: 'Inukshuk', src: '/avatars/inukshuk.svg' },
  { id: 'ferry', label: 'Ferry', src: '/avatars/ferry.svg' },
] as const;

export function getDefaultAvatar(userId: string): string {
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = ((hash << 5) - hash) + userId.charCodeAt(i);
    hash |= 0;
  }
  return `emoji:${AVATAR_OPTIONS[Math.abs(hash) % AVATAR_OPTIONS.length]}`;
}

export function isAdminRole(role?: string | null): boolean {
  return role === 'admin' || role === 'creator_admin';
}

export function resolveAvatar(avatar: string | null | undefined, userId: string, role?: string | null): string {
  if (isAdminRole(role)) return 'admin';
  if (avatar) return avatar;
  return getDefaultAvatar(userId);
}
