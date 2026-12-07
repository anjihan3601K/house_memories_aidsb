import { getAvatarColor, getInitials } from '@/lib/imageProcessing';

interface InitialsAvatarProps {
  name: string;
  seed?: string;
  className?: string;
  sizeClass?: string;
}

export function InitialsAvatar({
  name,
  seed,
  className = '',
  sizeClass = 'text-2xl',
}: InitialsAvatarProps) {
  const initials = getInitials(name);
  const palette = getAvatarColor(seed || name);

  return (
    <div
      className={`flex items-center justify-center select-none font-display font-bold tracking-wide ${sizeClass} ${className}`}
      style={{
        backgroundColor: palette.bg,
        color: palette.text,
        boxShadow: `inset 0 0 0 2px ${palette.border}40`,
      }}
      aria-label={name}
    >
      <span>{initials}</span>
    </div>
  );
}
