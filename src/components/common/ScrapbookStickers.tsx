export type StickerKind =
  | 'graduation-cap'
  | 'polaroid'
  | 'coffee'
  | 'headphones'
  | 'friends-forever'
  | 'camera';

export function ScrapbookSticker({
  kind,
  className = 'h-10 w-10',
}: {
  kind: StickerKind;
  className?: string;
}) {
  if (kind === 'graduation-cap') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path
          d="M6 26 L32 14 L58 26 L32 38 Z"
          fill="#ffd93b"
          stroke="#0e0e2c"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M17 32 V44 Q32 52 47 44 V32"
          fill="#8fb8ff"
          stroke="#0e0e2c"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d="M52 28 V46" stroke="#0e0e2c" strokeWidth="3" strokeLinecap="round" />
        <circle cx="52" cy="48" r="3.5" fill="#ff86b8" stroke="#0e0e2c" strokeWidth="2.5" />
      </svg>
    );
  }
  if (kind === 'coffee') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path d="M16 26 H44 L40 52 H20 Z" fill="#ff8a3d" stroke="#0e0e2c" strokeWidth="3" strokeLinejoin="round" />
        <path d="M44 30 H50 A5 5 0 0 1 50 40 H43" fill="none" stroke="#0e0e2c" strokeWidth="3" />
        <path d="M24 18 Q26 12 24 8 M34 18 Q36 12 34 8" stroke="#0e0e2c" strokeWidth="2.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'headphones') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path d="M14 36 V30 A18 18 0 0 1 50 30 V36" fill="none" stroke="#0e0e2c" strokeWidth="4" />
        <rect x="10" y="34" width="10" height="18" rx="4" fill="#ff86b8" stroke="#0e0e2c" strokeWidth="3" />
        <rect x="44" y="34" width="10" height="18" rx="4" fill="#ff86b8" stroke="#0e0e2c" strokeWidth="3" />
      </svg>
    );
  }
  if (kind === 'camera') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect x="10" y="20" width="44" height="30" rx="6" fill="#8fb8ff" stroke="#0e0e2c" strokeWidth="3" />
        <path d="M22 20 L26 13 H38 L42 20" fill="#ffd93b" stroke="#0e0e2c" strokeWidth="3" strokeLinejoin="round" />
        <circle cx="32" cy="35" r="9" fill="#ffffff" stroke="#0e0e2c" strokeWidth="3" />
        <circle cx="32" cy="35" r="4" fill="#0e0e2c" />
      </svg>
    );
  }
  if (kind === 'polaroid') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect x="12" y="10" width="40" height="46" rx="4" fill="#ffffff" stroke="#0e0e2c" strokeWidth="3" transform="rotate(-6 32 32)" />
        <rect x="17" y="15" width="30" height="24" rx="2" fill="#3ed48c" stroke="#0e0e2c" strokeWidth="2.5" transform="rotate(-6 32 32)" />
      </svg>
    );
  }
  return (
    <span className="inline-block -rotate-2 rounded-full border-[2.5px] border-[#0e0e2c] bg-[#ffd93b] px-3 py-0.5 font-display text-xs font-extrabold text-[#0e0e2c] shadow-[0_3px_0_0_#0e0e2c]">
      friends forever
    </span>
  );
}
