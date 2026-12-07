import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { getMascotEnabled, setMascotEnabled } from '@/lib/storage';
import type { MascotState } from '@/types';

interface MascotContextValue {
  enabled: boolean;
  state: MascotState;
  message: string | null;
  confettiKey: number;
  toggleEnabled: () => void;
  guide: (tip: string, durationMs?: number) => void;
  celebrate: (message?: string) => void;
  wakeUp: () => void;
}

const MascotContext = createContext<MascotContextValue | null>(null);

const INACTIVITY_MS = 15000;

export function MascotProvider({ children }: { children: React.ReactNode }) {
  const [enabled, setEnabled] = useState<boolean>(() => getMascotEnabled());
  const [state, setState] = useState<MascotState>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const [confettiKey, setConfettiKey] = useState<number>(0);

  const inactivityTimerRef = useRef<number | null>(null);
  const stateTimerRef = useRef<number | null>(null);

  const resetInactivity = useCallback(() => {
    if (inactivityTimerRef.current) {
      window.clearTimeout(inactivityTimerRef.current);
    }
    setState((prev) => (prev === 'sleeping' ? 'idle' : prev));
    inactivityTimerRef.current = window.setTimeout(() => {
      setState((prev) => (prev === 'celebrating' ? prev : 'sleeping'));
      setMessage(null);
    }, INACTIVITY_MS);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    resetInactivity();

    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll'] as const;
    const onActivity = () => resetInactivity();
    events.forEach((ev) => window.addEventListener(ev, onActivity, { passive: true }));

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, onActivity));
      if (inactivityTimerRef.current) window.clearTimeout(inactivityTimerRef.current);
      if (stateTimerRef.current) window.clearTimeout(stateTimerRef.current);
    };
  }, [enabled, resetInactivity]);

  const toggleEnabled = useCallback(() => {
    setEnabled((prev) => {
      const next = !prev;
      setMascotEnabled(next);
      return next;
    });
  }, []);

  const guide = useCallback((tip: string, durationMs = 4500) => {
    if (stateTimerRef.current) window.clearTimeout(stateTimerRef.current);
    setState('guiding');
    setMessage(tip);
    stateTimerRef.current = window.setTimeout(() => {
      setState('idle');
      setMessage(null);
    }, durationMs);
  }, []);

  const celebrate = useCallback((celebrationMessage?: string) => {
    if (stateTimerRef.current) window.clearTimeout(stateTimerRef.current);
    setState('celebrating');
    setMessage(celebrationMessage ?? 'Yay! Welcome!');
    setConfettiKey((k) => k + 1);
    stateTimerRef.current = window.setTimeout(() => {
      setState('idle');
      setMessage(null);
    }, 3400);
  }, []);

  const wakeUp = useCallback(() => {
    resetInactivity();
  }, [resetInactivity]);

  return (
    <MascotContext.Provider
      value={{
        enabled,
        state,
        message,
        confettiKey,
        toggleEnabled,
        guide,
        celebrate,
        wakeUp,
      }}
    >
      {children}
    </MascotContext.Provider>
  );
}

export function useMascot(): MascotContextValue {
  const ctx = useContext(MascotContext);
  if (!ctx) {
    throw new Error('useMascot must be used within a MascotProvider');
  }
  return ctx;
}
