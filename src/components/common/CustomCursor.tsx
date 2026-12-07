import { useEffect, useState } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export function CustomCursor() {
  const reducedMotion = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const [visible, setVisible] = useState(false);
  const [cursorMode, setCursorMode] = useState<'idle' | 'hover' | 'drag'>('idle');

  useEffect(() => {
    const isFine = window.matchMedia?.('(pointer: fine)').matches;
    if (!isFine || reducedMotion) {
      document.body.classList.remove('has-custom-cursor');
      setEnabled(false);
      return;
    }

    setEnabled(true);
    document.body.classList.add('has-custom-cursor');

    const onMove = (e: PointerEvent) => {
      setPos({ x: e.clientX, y: e.clientY });
      setVisible(true);
      const target = e.target as HTMLElement | null;
      if (target?.closest('a, button, input, select, textarea, [role="button"]')) {
        setCursorMode((prev) => (prev === 'drag' ? 'drag' : 'hover'));
      } else {
        setCursorMode((prev) => (prev === 'drag' ? 'drag' : 'idle'));
      }
    };

    const onDown = () => setCursorMode('drag');
    const onUp = () => setCursorMode('idle');
    const onLeave = () => setVisible(false);

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    return () => {
      document.body.classList.remove('has-custom-cursor');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [reducedMotion]);

  if (!enabled || !visible) return null;

  const fillColor =
    cursorMode === 'drag'
      ? '#3ed48c'
      : cursorMode === 'hover'
        ? '#ff86b8'
        : '#ffffff';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[100000] will-change-transform"
      style={{
        transform: `translate3d(${pos.x}px, ${pos.y}px, 0) scale(${cursorMode === 'drag' ? 0.9 : 1})`,
      }}
    >
      <svg width="32" height="36" viewBox="0 0 32 36" fill="none">
        <path
          d="M3 3 L3 27 L9.5 21 L14.5 31.5 L19.5 29.2 L14.6 18.8 L23 18.2 Z"
          transform="translate(2.5 3.5)"
          fill="#0e0e2c"
          stroke="#0e0e2c"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d="M3 3 L3 27 L9.5 21 L14.5 31.5 L19.5 29.2 L14.6 18.8 L23 18.2 Z"
          fill={fillColor}
          stroke="#0e0e2c"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
