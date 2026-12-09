import { Camera } from 'lucide-react';
import { GROUP_PHOTOS } from '@/data/groupPhotos';
import { ProgressiveImage } from '@/components/common/ProgressiveImage';
import type { LightboxItem } from '@/components/lightbox/Lightbox';

/**
 * Normalizes an image path or URL so identical assets match even across thumbnail/full variants.
 */
export function normalizeMemorySrc(src?: string): string {
  if (!src) return '';
  return src
    .trim()
    .split('?')[0]
    .replace('/thumbnails/', '/full/')
    .toLowerCase();
}

/**
 * Converts batch group photos into Lightbox-compatible entries, skipping any already present.
 */
export function toGroupLightboxItems(existing?: ReadonlyArray<{ id?: string; src?: string }>): LightboxItem[] {
  const seenIds = new Set((existing ?? []).map((x) => x.id).filter(Boolean));
  const seenSrcs = new Set((existing ?? []).map((x) => normalizeMemorySrc(x.src)).filter(Boolean));

  return GROUP_PHOTOS.filter((g) => {
    const keyFull = normalizeMemorySrc(g.full);
    const keyThumb = normalizeMemorySrc(g.thumbnail);
    if (seenIds.has(g.id)) return false;
    if ((keyFull && seenSrcs.has(keyFull)) || (keyThumb && seenSrcs.has(keyThumb))) return false;
    seenIds.add(g.id);
    if (keyFull) seenSrcs.add(keyFull);
    if (keyThumb) seenSrcs.add(keyThumb);
    return true;
  }).map((g) => ({
    id: g.id,
    src: g.full,
    title: g.title,
    caption: g.caption,
    meta: [g.event, g.year].filter(Boolean).join(' · '),
  }));
}

interface SharedGroupMemoriesSectionProps {
  accentColor: string;
  onSelectPhoto: (id: string) => void;
  excludeSrcs?: ReadonlyArray<string>;
}

/**
 * Displays unique shared class group photographs inside themed rooms' Memories sections.
 */
export function SharedGroupMemoriesSection({
  accentColor,
  onSelectPhoto,
  excludeSrcs = [],
}: SharedGroupMemoriesSectionProps) {
  const excluded = new Set(excludeSrcs.map((s) => normalizeMemorySrc(s)).filter(Boolean));
  const seen = new Set<string>();
  const items = GROUP_PHOTOS.filter((gp) => {
    const kFull = normalizeMemorySrc(gp.full);
    const kThumb = normalizeMemorySrc(gp.thumbnail);
    if (excluded.has(kFull) || excluded.has(kThumb)) return false;
    if (seen.has(kFull) || seen.has(kThumb)) return false;
    if (kFull) seen.add(kFull);
    if (kThumb) seen.add(kThumb);
    return true;
  });

  if (items.length === 0) return null;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#0e0e2c]/15 pb-2">
        <div className="flex items-center gap-2">
          <span
            className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-[#0e0e2c] text-[#0e0e2c]"
            style={{ backgroundColor: accentColor }}
          >
            <Camera className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-display text-xl font-extrabold text-[#0e0e2c]">
              Shared Group Memories ({items.length})
            </h2>
            <p className="text-xs font-semibold text-[#4b4b63]">
              Class group moments preserved across the gallery walls and Memory Books
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((gp) => (
          <button
            key={gp.id}
            type="button"
            onClick={() => onSelectPhoto(gp.id)}
            className="wood-frame content-auto group block rounded-2xl p-3 text-left transition hover:-translate-y-1 hover:bg-[#fff3b0]"
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border-2 border-[#0e0e2c] bg-[#fff8ec]">
              <ProgressiveImage
                src={gp.thumbnail}
                alt={gp.caption || gp.title}
                width={520}
                height={390}
                className="h-full w-full transition-transform duration-300 group-hover:scale-105"
              />
            </div>
            <div className="mt-2 px-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="truncate font-display text-base font-extrabold text-[#0e0e2c]">
                  {gp.title}
                </h3>
                <span className="shrink-0 rounded-full border border-[#0e0e2c] bg-[#fff3b0] px-2 py-0.5 text-[10px] font-extrabold text-[#0e0e2c]">
                  {gp.year}
                </span>
              </div>
              {gp.caption && (
                <p className="mt-0.5 truncate font-hand text-lg font-bold text-[#4b4b63]">
                  “{gp.caption}”
                </p>
              )}
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
