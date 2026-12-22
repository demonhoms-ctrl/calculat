import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
} from 'react';

interface Ripple {
  id: number;
  x: number;
  y: number;
  size: number;
}

interface TapPadProps {
  onTap: () => void;
  count: number;
  tapSequence: number;
}

export function TapPad({ onTap, count, tapSequence }: TapPadProps) {
  const padRef = useRef<HTMLButtonElement>(null);
  const rippleIdRef = useRef(0);
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const [isPressed, setIsPressed] = useState(false);
  const lastKeyboardSeqRef = useRef(tapSequence);

  const spawnRipple = useCallback((clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const size = Math.max(Math.min(Math.max(rect.width, rect.height) * 0.42, 300), 150);
    const id = ++rippleIdRef.current;

    setRipples((prev) => [...prev.slice(-8), { id, x, y, size }]);
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((item) => item.id !== id));
    }, 560);
  }, []);

  // Trigger a centered pulse ripple when incremented via keyboard (Space / Enter / ArrowUp)
  useEffect(() => {
    if (tapSequence > lastKeyboardSeqRef.current) {
      lastKeyboardSeqRef.current = tapSequence;
      const el = padRef.current;
      if (el && !isPressed) {
        const rect = el.getBoundingClientRect();
        spawnRipple(rect.left + rect.width / 2, rect.top + rect.height / 2);
      }
    } else {
      lastKeyboardSeqRef.current = tapSequence;
    }
  }, [tapSequence, isPressed, spawnRipple]);

  const handlePointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    setIsPressed(true);
    lastKeyboardSeqRef.current = tapSequence + 1;
    spawnRipple(e.clientX, e.clientY);
    onTap();
  };

  const handlePointerRelease = () => {
    setIsPressed(false);
  };

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' && !e.repeat) {
      e.preventDefault();
      onTap();
    }
  };

  return (
    <button
      ref={padRef}
      type="button"
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerRelease}
      onPointerLeave={handlePointerRelease}
      onPointerCancel={handlePointerRelease}
      onKeyDown={handleKeyDown}
      aria-label={`اضغط للعد. العدد الحالي ${count}.`}
      style={{ touchAction: 'manipulation' }}
      className={`group relative w-full h-full rounded-[20px] sm:rounded-[24px] border border-[#CFD4CE] bg-[#F5F6F3] tap-pad-texture overflow-hidden select-none cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626] focus-visible:ring-offset-2 focus-visible:ring-offset-[#E3E6E1] transition-[transform,background-color,box-shadow] duration-100 ease-out ${
        isPressed
          ? 'scale-[0.992] bg-[#ECEEE9] tap-pad-surface-pressed'
          : 'hover:bg-[#F9FAF8] tap-pad-surface'
      }`}
    >
      {/* Subtle corner registration marks */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-3 left-3 w-2.5 h-2.5 border-t border-l border-[#C5CAC3]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-3 right-3 w-2.5 h-2.5 border-t border-r border-[#C5CAC3]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-3 left-3 w-2.5 h-2.5 border-b border-l border-[#C5CAC3]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-3 right-3 w-2.5 h-2.5 border-b border-r border-[#C5CAC3]"
      />

      {/* Expanding tactile ripples originating from exact tap coordinates */}
      {ripples.map((ripple) => (
        <span
          key={ripple.id}
          aria-hidden="true"
          className="pointer-events-none absolute rounded-full bg-[#DC2626]/20 border border-[#DC2626]/30 animate-tap-ripple"
          style={{
            left: `${ripple.x}px`,
            top: `${ripple.y}px`,
            width: `${ripple.size}px`,
            height: `${ripple.size}px`,
          }}
        />
      ))}

      {/* Central tactile affordance sized cleanly for a 1/3 viewport band */}
      <div className="pointer-events-none relative z-10 flex items-center justify-center h-full px-4 gap-4 sm:gap-6" dir="rtl">
        <div
          className={`flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 rounded-full border shrink-0 transition-transform duration-100 ${
            isPressed
              ? 'scale-[0.91] border-[#DC2626] bg-[#DC2626]/10'
              : 'border-[#C9CEC7] bg-white/90 group-hover:border-[#AEB5AD]'
          }`}
        >
          <span
            dir="ltr"
            className={`font-mono text-2xl sm:text-3xl font-bold leading-none transition-colors duration-100 ${
              isPressed ? 'text-[#DC2626]' : 'text-[#1A1D21]'
            }`}
          >
            +1
          </span>
        </div>

        <div className="flex flex-col items-start gap-1 text-right">
          <span className="text-xl sm:text-2xl font-bold tracking-tight text-[#1A1D21] leading-snug">
            اضغط هنا للعد
          </span>
          <span className="text-sm sm:text-base font-medium text-[#585E65] tabular-nums">
            <span className="hidden sm:inline">أو اضغط مسافة على لوحة المفاتيح</span>
            <span className="sm:hidden">مساحة اللمس فعّالة</span>
          </span>
        </div>
      </div>
    </button>
  );
}
