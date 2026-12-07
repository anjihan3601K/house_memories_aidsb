const AVATAR_PALETTE = [
  { bg: '#1e596b', text: '#faf3e0', border: '#ffd23f' },
  { bg: '#6e3d20', text: '#faf3e0', border: '#f08a4b' },
  { bg: '#284d3e', text: '#faf3e0', border: '#a8e6cf' },
  { bg: '#4e3556', text: '#faf3e0', border: '#f7b2bd' },
  { bg: '#704e1e', text: '#faf3e0', border: '#ffd23f' },
  { bg: '#244663', text: '#faf3e0', border: '#8ecae6' },
  { bg: '#5e2e37', text: '#faf3e0', border: '#ffb4a2' },
] as const;

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function getAvatarColor(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
}

export function getMemberPhotoPaths(regNo: string) {
  const normalized = regNo.trim().toUpperCase();
  return {
    thumbnail: `/photos/members/thumbnails/${normalized}.webp`,
    full: `/photos/members/full/${normalized}.webp`,
  };
}
