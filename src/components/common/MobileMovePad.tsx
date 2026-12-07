import { useEffect, useRef, useState, type MutableRefObject } from 'react';

interface MobileMovePadProps {
  touchVectorRef: MutableRefObject<{ x: number; y: number }>;
  className?: string;
}

/**
 * Minimal follow-touch circular thumbstick rendered only on coarse/touch screens.
 * Zero boxy directional grid; the inner dot follows your thumb in 360 degrees.
 */
export function MobileMovePad({ touchVectorRef, className = '' }: MobileMovePadProps) {
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const padRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);

  useEffect(() => {
    const mq = window.matchMedia?.('(pointer: coarse)');
    const update = () => {
      setIsTouchDevice(Boolean(mq?.matches || navigator.maxTouchPoints > 0));
    };
    update();
    mq?.addEventListener?.('change', update);
    return () => mq?.removeEventListener?.('change', update);
  }, []);

  if (!isTouchDevice) return null;

  const MAX_RADIUS = 26;

  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_RADIUS) {
      dx = (dx / dist) * MAX_RADIUS;
      dy = (dy / dist) * MAX_RADIUS;
    }
    setKnobOffset({ x: dx, y: dy });
    // Normalized [-1..1]: y < 0 means thumb pushed forward -> forward speed > 0
    touchVectorRef.current = {
      x: dx / MAX_RADIUS,
      y: -dy / MAX_RADIUS,
    };
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    touchVectorRef.current = { x: 0, y: 0 };
  };

  return (
    <div
      ref={padRef}
      role="slider"
      aria-label="Touch movement stick"
      aria-valuetext="Drag in any direction to walk"
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
        pointerIdRef.current = e.pointerId;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore if pointer capture is unavailable
        }
        updateStick(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        e.stopPropagation();
        updateStick(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        e.stopPropagation();
        resetStick();
      }}
      onPointerCancel={resetStick}
      onLostPointerCapture={resetStick}
      onContextMenu={(e) => e.preventDefault()}
      className={`touch-none select-none relative grid h-20 w-20 place-items-center rounded-full border-2 border-[#0e0e2c]/70 bg-white/45 shadow-md backdrop-blur-sm ${className}`}
    >
      <div
        className="pointer-events-none h-9 w-9 rounded-full border-2 border-[#0e0e2c] bg-[#ffd93b]/95 shadow-[0_3px_0_0_#0e0e2c] transition-transform duration-75"
        style={{
          transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
        }}
      />
    </div>
  );
}
