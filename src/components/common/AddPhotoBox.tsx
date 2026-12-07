import { useRef, useState } from 'react';
import { ImagePlus, Link as LinkIcon, Plus, Trash2, Upload, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import type { StoredRoomPhoto } from '@/lib/storage';
import { addStoredRoomPhoto, removeStoredRoomPhoto } from '@/lib/storage';
import { useMascot } from '@/hooks/useMascot';

interface AddPhotoBoxProps {
  roomKey: string;
  roomLabel: string;
  accentColor?: string;
  categories?: { value: string; label: string }[];
  onPhotosChange: (photos: StoredRoomPhoto[]) => void;
  uploadedPhotos: StoredRoomPhoto[];
  onOpenLightbox?: (photoId: string) => void;
}

async function compressFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const maxDim = 960;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const webp = canvas.toDataURL('image/webp', 0.82);
        resolve(webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function AddPhotoBox({
  roomKey,
  roomLabel,
  accentColor = '#3ed48c',
  categories,
  onPhotosChange,
  uploadedPhotos,
  onOpenLightbox,
}: AddPhotoBoxProps) {
  const { celebrate } = useMascot();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [category, setCategory] = useState(categories?.[0]?.value ?? '');
  const [urlInput, setUrlInput] = useState('');
  const [previewSrc, setPreviewSrc] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setErrorMsg('');
    try {
      const dataUrl = await compressFileToDataUrl(file);
      setPreviewSrc(dataUrl);
      if (!title.trim()) {
        setTitle(file.name.replace(/\.[^/.]+$/, ''));
      }
    } catch {
      setErrorMsg('Please select a valid image file (JPG, PNG, or WebP).');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalSrc = previewSrc || urlInput.trim();
    if (!finalSrc) {
      setErrorMsg('Upload an image file or paste an image URL first.');
      return;
    }

    const entry: StoredRoomPhoto = {
      id: `up-${Date.now()}`,
      roomKey,
      title: title.trim() || `${roomLabel} Photo`,
      caption: caption.trim() || undefined,
      category: category || undefined,
      src: finalSrc,
      createdAt: new Date().toISOString(),
    };

    const next = addStoredRoomPhoto(roomKey, entry);
    onPhotosChange(next);
    setTitle('');
    setCaption('');
    setUrlInput('');
    setPreviewSrc('');
    setErrorMsg('');
    setIsOpen(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
    celebrate(`Photo added to ${roomLabel}!`);
  };

  const handleRemove = (id: string) => {
    const next = removeStoredRoomPhoto(roomKey, id);
    onPhotosChange(next);
  };

  return (
    <section aria-label={`Add photos to ${roomLabel}`} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          className="ink-pill inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-extrabold text-[#0e0e2c]"
          style={{ backgroundColor: accentColor }}
        >
          {isOpen ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {isOpen ? 'Close Add Photo' : `Add Photo to ${roomLabel}`}
        </button>

        {uploadedPhotos.length > 0 && (
          <span className="rounded-full border-2 border-[#0e0e2c] bg-white px-3 py-1 text-xs font-extrabold text-[#0e0e2c]">
            {uploadedPhotos.length} added photo{uploadedPhotos.length === 1 ? '' : 's'}
          </span>
        )}
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.form
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            onSubmit={handleSubmit}
            className="ink-card rounded-3xl bg-white p-5 space-y-4"
          >
            <div className="flex items-center gap-2">
              <ImagePlus className="h-5 w-5 text-[#0e0e2c]" />
              <h3 className="font-display text-lg font-extrabold text-[#0e0e2c]">
                Add a Photo to {roomLabel}
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
              {/* File Upload or URL */}
              <div className="space-y-3 md:col-span-5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={busy}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#0e0e2c] bg-[#fff8ec] px-4 py-5 text-xs font-extrabold text-[#0e0e2c] transition hover:bg-[#fff3b0]"
                >
                  <Upload className="h-4 w-4" />
                  {busy ? 'Preparing image...' : 'Choose Photo from Device'}
                </button>

                <div className="relative">
                  <LinkIcon className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#4b4b63]" />
                  <input
                    type="url"
                    value={urlInput}
                    onChange={(e) => {
                      setUrlInput(e.target.value);
                      setPreviewSrc('');
                    }}
                    placeholder="Or paste image URL (https://...)"
                    className="w-full rounded-xl border-2 border-[#0e0e2c] bg-[#fff8ec] py-2 pl-9 pr-3 text-xs font-medium text-[#0e0e2c] focus:bg-white focus:outline-none"
                  />
                </div>

                {(previewSrc || urlInput.trim()) && (
                  <div className="overflow-hidden rounded-xl border-2 border-[#0e0e2c] bg-[#fff8ec] p-1">
                    <img
                      src={previewSrc || urlInput.trim()}
                      alt="Preview"
                      className="h-32 w-full rounded-lg object-cover"
                    />
                  </div>
                )}
              </div>

              {/* Title, Caption & Category */}
              <div className="flex flex-col justify-between gap-3 md:col-span-7">
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-extrabold text-[#0e0e2c]">
                      Title / Name
                    </label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder={`e.g. Unforgettable ${roomLabel} moment`}
                      className="mt-1 w-full rounded-xl border-2 border-[#0e0e2c] bg-[#fff8ec] px-3.5 py-2 text-sm font-medium text-[#0e0e2c] focus:bg-white focus:outline-none"
                    />
                  </div>

                  {categories && categories.length > 0 && (
                    <div>
                      <label className="block text-xs font-extrabold text-[#0e0e2c]">
                        Section / Category
                      </label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="mt-1 w-full rounded-xl border-2 border-[#0e0e2c] bg-[#fff8ec] px-3.5 py-2 text-sm font-semibold text-[#0e0e2c] focus:bg-white focus:outline-none"
                      >
                        {categories.map((c) => (
                          <option key={c.value} value={c.value}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-extrabold text-[#0e0e2c]">
                      Caption / Story (optional)
                    </label>
                    <input
                      type="text"
                      value={caption}
                      onChange={(e) => setCaption(e.target.value)}
                      placeholder="Write a short memory caption..."
                      className="mt-1 w-full rounded-xl border-2 border-[#0e0e2c] bg-[#fff8ec] px-3.5 py-2 text-sm font-medium text-[#0e0e2c] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                {errorMsg && (
                  <p className="text-xs font-bold text-red-600">{errorMsg}</p>
                )}

                <button
                  type="submit"
                  className="ink-pill inline-flex items-center justify-center gap-2 rounded-xl bg-[#ffd93b] px-5 py-2.5 text-xs font-extrabold text-[#0e0e2c]"
                >
                  <ImagePlus className="h-4 w-4" />
                  Save Photo to {roomLabel}
                </button>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Locally Added Photos Grid */}
      {uploadedPhotos.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {uploadedPhotos.map((photo) => (
            <article key={photo.id} className="wood-frame group relative rounded-2xl p-3">
              <button
                type="button"
                onClick={() => handleRemove(photo.id)}
                aria-label={`Remove ${photo.title}`}
                className="absolute right-5 top-5 z-10 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#0e0e2c] bg-white text-[#0e0e2c] opacity-0 transition group-hover:opacity-100 hover:bg-[#ff86b8]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onOpenLightbox?.(photo.id)}
                className="block aspect-[4/3] w-full overflow-hidden rounded-xl border-2 border-[#0e0e2c] bg-[#fff8ec]"
              >
                <img
                  src={photo.src}
                  alt={photo.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </button>
              <div className="mt-2.5 px-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="truncate font-display text-base font-extrabold text-[#0e0e2c]">
                    {photo.title}
                  </h3>
                  {photo.category && (
                    <span className="shrink-0 rounded-full border border-[#0e0e2c] bg-[#ffd93b] px-2 py-0.5 text-[10px] font-extrabold text-[#0e0e2c]">
                      {photo.category}
                    </span>
                  )}
                </div>
                {photo.caption && (
                  <p className="mt-1 truncate font-hand text-xl font-bold text-[#4b4b63]">
                    “{photo.caption}”
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
