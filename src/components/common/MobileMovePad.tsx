import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ChevronDown, ChevronUp } from 'lucide-react';
import { useState, type MutableRefObject } from 'react';

export type MoveDirectionKey = 'w' | 'a' | 's' | 'd' | 'look-up' | 'look-down';

interface MobileMovePadProps {
  virtualKeysRef: MutableRefObject<Set<string>>;
  className?: string;
}

/**
 * Hold-to-move D-pad + vertical look buttons for touch / mobile 3D exploration.
 */
export function MobileMovePad({ virtualKeysRef, className = '' }: MobileMovePadProps) {
  const [activeKeys, setActiveKeys] = useState<Record<string, boolean>>({});
  const [collapsed, setCollapsed] = useState(false);

  const setKey = (key: MoveDirectionKey, down: boolean) => {
    if (down) {
      virtualKeysRef.current.add(key);
    } else {
      virtualKeysRef.current.delete(key);
    }
    setActiveKeys((prev) => (Boolean(prev[key]) === down ? prev : { ...prev, [key]: down }));
  };

  const holdProps = (key: MoveDirectionKey, label: string) => ({
    'aria-label': label,
    type: 'button' as const,
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
      setKey(key, true);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      setKey(key, false);
    },
    onPointerCancel: () => setKey(key, false),
    onLostPointerCapture: () => setKey(key, false),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => setCollapsed(false)}
        className={`ink-pill touch-none select-none rounded-full bg-[#ffd93b] px-3 py-1.5 text-[11px] font-extrabold text-[#0e0e2c] ${className}`}
      >
        Move Controls
      </button>
    );
  }

  return (
    <div
      className={`touch-none select-none flex items-end gap-2 ${className}`}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* 4-way Walk D-Pad */}
      <div className="rounded-2xl border-2 border-[#0e0e2c] bg-white/90 p-1.5 shadow-[0_4px_0_0_#0e0e2c] backdrop-blur-xs">
        <div className="mb-1 flex items-center justify-between px-1">
          <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#0e0e2c]">
            Move
          </span>
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            aria-label="Hide move buttons"
            className="text-[10px] font-extrabold text-[#4b4b63] hover:text-[#0e0e2c]"
          >
            ×
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1">
          <div />
          <button
            {...holdProps('w', 'Move forward')}
            className={`grid h-10 w-10 place-items-center rounded-xl border-2 border-[#0e0e2c] text-[#0e0e2c] transition-transform active:scale-95 ${
              activeKeys.w ? 'bg-[#3ed48c]' : 'bg-[#ffd93b]'
            }`}
          >
            <ArrowUp className="h-4 w-4 stroke-[2.6]" />
          </button>
          <div />

          <button
            {...holdProps('a', 'Move left')}
            className={`grid h-10 w-10 place-items-center rounded-xl border-2 border-[#0e0e2c] text-[#0e0e2c] transition-transform active:scale-95 ${
              activeKeys.a ? 'bg-[#3ed48c]' : 'bg-white'
            }`}
          >
            <ArrowLeft className="h-4 w-4 stroke-[2.5]" />
          </button>
          <button
            {...holdProps('s', 'Move backward')}
            className={`grid h-10 w-10 place-items-center rounded-xl border-2 border-[#0e0e2c] text-[#0e0e2c] transition-transform active:scale-95 ${
              activeKeys.s ? 'bg-[#3ed48c]' : 'bg-white'
            }`}
          >
            <ArrowDown className="h-4 w-4 stroke-[2.5]" />
          </button>
          <button
            {...holdProps('d', 'Move right')}
            className={`grid h-10 w-10 place-items-center rounded-xl border-2 border-[#0e0e2c] text-[#0e0e2c] transition-transform active:scale-95 ${
              activeKeys.d ? 'bg-[#3ed48c]' : 'bg-white'
            }`}
          >
            <ArrowRight className="h-4 w-4 stroke-[2.5]" />
          </button>
        </div>
      </div>

      {/* Vertical Look Tilt Buttons (Look Up / Look Down for Overhead & Floor Views) */}
      <div className="flex flex-col gap-1 rounded-2xl border-2 border-[#0e0e2c] bg-white/90 p-1.5 shadow-[0_4px_0_0_#0e0e2c]">
        <button
          {...holdProps('look-up', 'Look up')}
          className={`grid h-8 w-8 place-items-center rounded-lg border-2 border-[#0e0e2c] text-[#0e0e2c] ${
            activeKeys['look-up'] ? 'bg-[#8fb8ff]' : 'bg-[#fff8ec]'
          }`}
        >
          <ChevronUp className="h-4 w-4 stroke-[2.5]" />
        </button>
        <button
          {...holdProps('look-down', 'Look down')}
          className={`grid h-8 w-8 place-items-center rounded-lg border-2 border-[#0e0e2c] text-[#0e0e2c] ${
            activeKeys['look-down'] ? 'bg-[#8fb8ff]' : 'bg-[#fff8ec]'
          }`}
        >
          <ChevronDown className="h-4 w-4 stroke-[2.5]" />
        </button>
      </div>
    </div>
  );
}
