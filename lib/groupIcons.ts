export interface GroupIcon {
  emoji: string;
  color: string;
}

const GROUP_ICONS: Record<string, GroupIcon> = {
  'ee-fsw': { emoji: '🎯', color: '#D42630' },
  'ee-fst': { emoji: '🔧', color: '#B45309' },
  'ee-cec': { emoji: '🍁', color: '#D42630' },
  'ee-french': { emoji: '🗣️', color: '#1D4ED8' },
  'ee-healthcare': { emoji: '🩺', color: '#0F766E' },
  'ee-stem': { emoji: '🔬', color: '#4338CA' },
  'ee-trades': { emoji: '🛠️', color: '#B45309' },
  'ee-education': { emoji: '📚', color: '#7C3AED' },
  'ee-transport': { emoji: '✈️', color: '#0369A1' },
  pnp: { emoji: '🏛️', color: '#9B171E' },
  'family-spousal': { emoji: '💍', color: '#BE185D' },
  'family-pgp': { emoji: '👨‍👩‍👧', color: '#BE185D' },
  aip: { emoji: '🌊', color: '#0369A1' },
  rnip: { emoji: '🌲', color: '#166534' },
  rcip: { emoji: '🏡', color: '#166534' },
  fcip: { emoji: '⚜️', color: '#1D4ED8' },
  caregiver: { emoji: '❤️', color: '#BE185D' },
  startup: { emoji: '🚀', color: '#4338CA' },
  quebec: { emoji: '⚜️', color: '#1D4ED8' },
  'self-employed': { emoji: '💼', color: '#B45309' },
  other: { emoji: '🌐', color: '#475569' },
};

export function getGroupIcon(category: string): GroupIcon {
  return GROUP_ICONS[category] ?? { emoji: '💬', color: '#D42630' };
}
