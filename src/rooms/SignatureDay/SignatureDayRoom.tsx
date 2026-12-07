import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, Eraser, PenTool, Shirt } from 'lucide-react';
import { SIGNATURE_DAY_ENTRIES } from '@/data/signatureDay';
import type { SignatureEntry } from '@/types';
import { addStoredSignature, getStoredSignatures } from '@/lib/storage';
import { ProgressiveImage } from '@/components/common/ProgressiveImage';
import { EmptyState } from '@/components/common/EmptyState';
import { Lightbox, type LightboxItem } from '@/components/lightbox/Lightbox';
import { AddPhotoBox } from '@/components/common/AddPhotoBox';
import { Room3DGallery } from '@/components/room-3d/Room3DGallery';
import { getStoredRoomPhotos, type StoredRoomPhoto } from '@/lib/storage';
import { useAudio } from '@/hooks/useAudio';
import { useMascot } from '@/hooks/useMascot';

const INK_COLORS = ['#0e0e2c', '#d96b38', '#e11d48', '#1d4ed8', '#15803d'];

export default function SignatureDayRoom() {
  const { setRoomAudio } = useAudio();
  const { celebrate } = useMascot();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const [hasStroke, setHasStroke] = useState(false);
  const [inkColor, setInkColor] = useState(INK_COLORS[0]);
  const [signerName, setSignerName] = useState('');
  const [signerNote, setSignerNote] = useState('');
  const [drawnSignatures, setDrawnSignatures] = useState<SignatureEntry[]>(() => getStoredSignatures());
  const [addedPhotos, setAddedPhotos] = useState<StoredRoomPhoto[]>(() =>
    getStoredRoomPhotos('signature-day'),
  );
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    setRoomAudio('signature-day');
  }, [setRoomAudio]);

  const resetCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setHasStroke(false);
  };

  useEffect(() => {
    resetCanvas();
  }, []);

  const getPointerPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  const startDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.setPointerCapture(e.pointerId);
    const { x, y } = getPointerPos(e);
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    isDrawingRef.current = true;
    setHasStroke(true);
  };

  const moveDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getPointerPos(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const endDraw = () => {
    isDrawingRef.current = false;
  };

  const handleSubmitSignature = (e: React.FormEvent) => {
    e.preventDefault();
    if (!signerName.trim() || !hasStroke || !canvasRef.current) return;
    const dataUrl = canvasRef.current.toDataURL('image/png');
    const entry: SignatureEntry = {
      id: `sig-${Date.now()}`,
      name: signerName.trim(),
      note: signerNote.trim() || undefined,
      signatureDataUrl: dataUrl,
      kind: 'drawn',
      createdAt: new Date().toISOString(),
    };
    const next = addStoredSignature(entry);
    setDrawnSignatures(next);
    setSignerName('');
    setSignerNote('');
    resetCanvas();
    celebrate('Signature pinned to the board!');
  };

  const allEntries = useMemo(() => [...drawnSignatures, ...SIGNATURE_DAY_ENTRIES], [drawnSignatures]);

  const photoItems: LightboxItem[] = useMemo(
    () => [
      ...SIGNATURE_DAY_ENTRIES.filter((s) => Boolean(s.photo?.full)).map((s) => ({
        id: s.id,
        src: s.photo!.full,
        title: s.name,
        caption: s.note,
      })),
      ...drawnSignatures
        .filter((s) => Boolean(s.signatureDataUrl))
        .map((s) => ({
          id: s.id,
          src: s.signatureDataUrl!,
          title: `${s.name} · Signed`,
          caption: s.note,
          meta: 'Wall Signature',
        })),
      ...addedPhotos.map((p) => ({
        id: p.id,
        src: p.src,
        title: p.title,
        caption: p.caption,
        meta: 'Signature Day',
      })),
    ],
    [addedPhotos, drawnSignatures],
  );

  return (
    <main className="hall-wall min-h-[calc(100vh-57px)] pb-16">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="ink-card flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ff86b8] text-[#0e0e2c]">
              <Shirt className="h-6 w-6" />
            </span>
            <div>
              <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#4b4b63]">
                Room 103 · Signature Wall
              </span>
              <h1 className="font-display text-3xl font-extrabold text-[#0e0e2c]">
                Signature Day
              </h1>
            </div>
          </div>

          <Link
            to="/floor"
            className="ink-pill inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-[#0e0e2c]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to First Floor
          </Link>
        </div>

        <Room3DGallery
          roomKey="signature-day"
          roomNumber="103"
          roomTitle="Signature Day"
          roomSubtitle="Signature Wall"
          accentColor="#ff86b8"
          photos={photoItems.map((item) => ({
            id: item.id,
            src: item.src,
            title: item.title || 'Signature Memory',
            caption: item.caption,
            meta: item.meta,
          }))}
          onOpenLightbox={(id) => {
            const idx = photoItems.findIndex((x) => x.id === id);
            if (idx >= 0) setLightboxIndex(idx);
          }}
        />

        <section className="ink-card rounded-3xl bg-[#ffd3e6] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <PenTool className="h-5 w-5 text-[#0e0e2c]" />
              <h2 className="font-display text-xl font-extrabold text-[#0e0e2c]">Sign the Wall</h2>
            </div>

            <div className="flex items-center gap-2">
              {INK_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setInkColor(color)}
                  aria-label={`Select ink color ${color}`}
                  className={`h-6 w-6 rounded-full border-2 transition ${
                    inkColor === color ? 'scale-110 border-[#0e0e2c] ring-2 ring-white' : 'border-[#0e0e2c]/40'
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
              <button
                type="button"
                onClick={resetCanvas}
                className="ink-pill ml-2 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-extrabold text-[#0e0e2c]"
              >
                <Eraser className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmitSignature} className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <canvas
                ref={canvasRef}
                width={640}
                height={240}
                onPointerDown={startDraw}
                onPointerMove={moveDraw}
                onPointerUp={endDraw}
                onPointerCancel={endDraw}
                className="w-full touch-none rounded-2xl border-[2.5px] border-[#0e0e2c] bg-white shadow-[0_4px_0_0_#0e0e2c] cursor-crosshair"
              />
              <p className="mt-2 text-xs font-semibold text-[#0e0e2c]/80">
                Draw your autograph or doodle above using mouse or finger
              </p>
            </div>

            <div className="flex flex-col justify-between gap-3 lg:col-span-5">
              <div className="space-y-3">
                <div>
                  <label htmlFor="signer-name" className="block text-xs font-extrabold text-[#0e0e2c]">
                    Your Name
                  </label>
                  <input
                    id="signer-name"
                    type="text"
                    required
                    value={signerName}
                    onChange={(e) => setSignerName(e.target.value)}
                    placeholder="Enter your name"
                    className="mt-1 w-full rounded-xl border-2 border-[#0e0e2c] bg-white px-3.5 py-2.5 text-sm font-medium text-[#0e0e2c] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="signer-note" className="block text-xs font-extrabold text-[#0e0e2c]">
                    Short Note (optional)
                  </label>
                  <input
                    id="signer-note"
                    type="text"
                    value={signerNote}
                    onChange={(e) => setSignerNote(e.target.value)}
                    placeholder="See you at the top!"
                    className="mt-1 w-full rounded-xl border-2 border-[#0e0e2c] bg-white px-3.5 py-2.5 text-sm font-medium text-[#0e0e2c] focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={!hasStroke || !signerName.trim()}
                className="ink-pill inline-flex items-center justify-center gap-2 rounded-xl bg-[#ffd93b] px-5 py-3 text-sm font-extrabold text-[#0e0e2c] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Check className="h-4 w-4" />
                Pin Signature to Board
              </button>
            </div>
          </form>
        </section>

        <AddPhotoBox
          roomKey="signature-day"
          roomLabel="Signature Day"
          accentColor="#ff86b8"
          uploadedPhotos={addedPhotos}
          onPhotosChange={setAddedPhotos}
          onOpenLightbox={(id) => {
            const idx = photoItems.findIndex((x) => x.id === id);
            if (idx >= 0) setLightboxIndex(idx);
          }}
        />

        <section className="space-y-4">
          <h2 className="font-display text-2xl font-extrabold text-[#0e0e2c]">
            Memory Board ({allEntries.length})
          </h2>

          {allEntries.length === 0 ? (
            <EmptyState
              icon={<Shirt className="h-6 w-6" />}
              title="Signature board is ready"
              description="Draw your signature above or add Signature Day photographs and signed shirts in /src/data/signatureDay.ts."
              hint="/src/data/signatureDay.ts"
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {allEntries.map((entry) => {
                const photoIdx = photoItems.findIndex((p) => p.id === entry.id);
                return (
                  <article key={entry.id} className="ink-card rounded-2xl bg-white p-3 space-y-2.5">
                    {entry.signatureDataUrl && (
                      <div className="overflow-hidden rounded-xl border-2 border-[#0e0e2c] bg-[#fff8ec] p-2">
                        <img
                          src={entry.signatureDataUrl}
                          alt={`Signature by ${entry.name}`}
                          className="h-36 w-full object-contain"
                        />
                      </div>
                    )}
                    {entry.photo?.thumbnail && (
                      <button
                        type="button"
                        onClick={() => photoIdx >= 0 && setLightboxIndex(photoIdx)}
                        className="block w-full overflow-hidden rounded-xl border-2 border-[#0e0e2c]"
                      >
                        <ProgressiveImage
                          src={entry.photo.thumbnail}
                          alt={entry.name}
                          width={500}
                          height={375}
                          className="aspect-[4/3] w-full"
                        />
                      </button>
                    )}
                    <div className="px-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-base font-extrabold text-[#0e0e2c]">
                          {entry.name}
                        </h3>
                        <span className="rounded-full border border-[#0e0e2c] bg-[#ffd3e6] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0e0e2c]">
                          {entry.kind}
                        </span>
                      </div>
                      {entry.note && (
                        <p className="mt-1 font-hand text-xl font-bold text-[#4b4b63]">“{entry.note}”</p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <Lightbox
        items={photoItems}
        currentIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={(next) => setLightboxIndex(next)}
      />
    </main>
  );
}
