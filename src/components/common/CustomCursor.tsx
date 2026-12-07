import { useEffect, useRef } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export function CustomCursor() {
  const reducedMotion = useReducedMotion();
  const cursorRef = useRef<HTMLDivElement>(null);
  const fillPathRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    const isFine = window.matchMedia?.('(pointer: fine)').matches;
    if (!isFine || reducedMotion) {
      document.body.classList.remove('has-custom-cursor');
      return;
    }

    let x = -100;
    let y = -100;
    let isDown = false;
    let isHover = false;
    let isVisible = false;

    const applyTransformAndFill = () => {
      const el = cursorRef.current;
      if (!el) return;
      el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${isDown ? 0.9 : 1})`;
      el.style.opacity = isVisible ? '1' : '0';
      if (fillPathRef.current) {
        fillPathRef.current.setAttribute(
          'fill',
          isDown ? '#3ed48c' : isHover ? '#ff86b8' : '#ffffff',
        );
      }
    };

    const onMove = (e: PointerEvent | MouseEvent) => {
      x = e.clientX;
      y = e.clientY;
      if (!isVisible) {
        isVisible = true;
        document.body.classList.add('has-custom-cursor');
      }
      const target = e.target as HTMLElement | null;
      isHover = Boolean(target?.closest('a, button, input, select, textarea, [role="button"]'));
      applyTransformAndFill();
    };

    const onDown = () => {
      isDown = true;
      applyTransformAndFill();
    };

    const onUp = () => {
      isDown = false;
      applyTransformAndFill();
    };

    const onLeave = () => {
      isVisible = false;
      applyTransformAndFill();
    };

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

  if (reducedMotion) return null;

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[100000] will-change-transform"
      style={{ opacity: 0, transform: 'translate3d(-100px, -100px, 0)' }}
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
          ref={fillPathRef}
          d="M3 3 L3 27 L9.5 21 L14.5 31.5 L19.5 29.2 L14.6 18.8 L23 18.2 Z"
          fill="#ffffff"
          stroke="#0e0e2c"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
