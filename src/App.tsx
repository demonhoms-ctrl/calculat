import { useCallback, useEffect, useRef, useState } from 'react';
import { Minus, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { AnalogDial } from './components/AnalogDial';
import { CountdownTimer } from './components/CountdownTimer';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { TapPad } from './components/TapPad';
import { playMechanicalClick, triggerHaptic } from './utils/sound';

const STORAGE_KEY = 'dial_count_state_v1';

interface PersistedState {
  count: number;
  soundEnabled: boolean;
}

function loadPersistedState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { count: 0, soundEnabled: true };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const count =
      typeof parsed.count === 'number' && Number.isFinite(parsed.count) && parsed.count >= 0
        ? Math.floor(parsed.count)
        : 0;
    const soundEnabled = typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true;
    return { count, soundEnabled };
  } catch {
    return { count: 0, soundEnabled: true };
  }
}

export default function App() {
  const [state, setState] = useState<PersistedState>(() => loadPersistedState());
  const stateRef = useRef<PersistedState>(state);
  const [now, setNow] = useState<Date>(() => new Date());
  const [tapSequence, setTapSequence] = useState(0);
  const [confirmReset, setConfirmReset] = useState(false);
  const resetTimerRef = useRef<number | null>(null);

  const { count, soundEnabled } = state;

  // Keep the real-time clock synchronized to each second boundary
  useEffect(() => {
    let timerId: number;

    const scheduleTick = () => {
      const current = new Date();
      setNow(current);
      const delay = 1000 - current.getMilliseconds() + 10;
      timerId = window.setTimeout(scheduleTick, delay);
    };

    const delay = 1000 - new Date().getMilliseconds() + 10;
    timerId = window.setTimeout(scheduleTick, delay);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        window.clearTimeout(timerId);
        scheduleTick();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearTimeout(timerId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  useEffect(() => {
    stateRef.current = state;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota or privacy-mode errors
    }
  }, [state]);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const clearResetConfirm = useCallback(() => {
    setConfirmReset(false);
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
  }, []);

  const handleIncrement = useCallback(() => {
    clearResetConfirm();
    const prev = stateRef.current;
    const nextCount = prev.count + 1;
    const nextState: PersistedState = { ...prev, count: nextCount };
    stateRef.current = nextState;
    setState(nextState);

    const isMilestone = nextCount % 100 === 0;
    if (prev.soundEnabled) {
      playMechanicalClick(isMilestone ? 'milestone' : 'tap');
    }
    triggerHaptic(isMilestone ? 'milestone' : 'tap');
    setTapSequence((s) => s + 1);
  }, [clearResetConfirm]);

  const handleDecrement = useCallback(() => {
    clearResetConfirm();
    const prev = stateRef.current;
    if (prev.count === 0) return;
    const nextState: PersistedState = { ...prev, count: prev.count - 1 };
    stateRef.current = nextState;
    setState(nextState);

    if (prev.soundEnabled) {
      playMechanicalClick('undo');
    }
    triggerHaptic('undo');
  }, [clearResetConfirm]);

  const handleResetClick = useCallback(() => {
    const prev = stateRef.current;
    if (prev.count === 0) return;
    if (!confirmReset) {
      setConfirmReset(true);
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
      resetTimerRef.current = window.setTimeout(() => {
        setConfirmReset(false);
        resetTimerRef.current = null;
      }, 3000);
      return;
    }
    clearResetConfirm();
    const nextState: PersistedState = { ...prev, count: 0 };
    stateRef.current = nextState;
    setState(nextState);

    if (prev.soundEnabled) {
      playMechanicalClick('reset');
    }
    triggerHaptic('reset');
  }, [confirmReset, clearResetConfirm]);

  const handleToggleSound = useCallback(() => {
    setState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  }, []);

  // Desktop keyboard shortcuts: Space / ArrowUp to count, Backspace / ArrowDown to undo, Escape to cancel reset confirm.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }

      if (e.code === 'Space' || e.key === 'ArrowUp') {
        e.preventDefault();
        handleIncrement();
      } else if (e.key === 'ArrowDown' || e.key === 'Backspace') {
        e.preventDefault();
        handleDecrement();
      } else if (e.key === 'Escape' && confirmReset) {
        clearResetConfirm();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleIncrement, handleDecrement, confirmReset, clearResetConfirm]);

  const liveTimeText = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const liveDateText = now.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const countDigits = (() => {
    const raw = String(Math.max(0, count));
    const width = Math.max(3, raw.length);
    const padded = raw.padStart(width, '0');
    const firstNonZero = padded.search(/[1-9]/);
    return padded.split('').map((char, idx) => ({
      char,
      isLeadingZero: idx < padded.length - 1 && (firstNonZero === -1 || idx < firstNonZero),
    }));
  })();

  return (
    <main className="h-[100dvh] w-full pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] grid grid-rows-[1.38fr_0.9fr_0.72fr] overflow-hidden bg-[#ECEEEA] text-[#16181B]">
      <OfflineIndicator />
      {/* Part 1 (Top): Real-Time Analog Clock + Large 3-Digit Press Counter Below */}
      <section
        aria-label="الساعة التناظرية وعداد النقرات"
        className="min-h-0 w-full flex items-center justify-center px-2 sm:px-5 py-1.5 sm:py-2 border-b border-[#D5D9D3]"
      >
        <div className="relative w-full max-w-5xl h-full flex items-center justify-center gap-6 md:gap-12">
          <div className="h-full w-full sm:w-auto min-h-0 flex flex-col items-center justify-center gap-1.5">
            <div className="flex-1 min-h-0 flex items-center justify-center w-full">
              <AnalogDial now={now} count={count} tapSequence={tapSequence} />
            </div>

            {/* Large 3-digit mechanical click counter directly below the clock */}
            <div
              className="shrink-0 inline-flex items-center gap-2.5 sm:gap-3 rounded-xl bg-[#16191D] border border-[#2C3138] px-3 sm:px-4 py-1 sm:py-1.5 shadow-[inset_0_2px_6px_rgba(0,0,0,0.5),0_1px_0_rgba(255,255,255,0.85)]"
              aria-label={`عدد النقرات ${count}`}
            >
              <span className="text-sm sm:text-base font-semibold text-[#B4BCC6] whitespace-nowrap" dir="rtl">
                النقرات
              </span>
              <div className="flex items-center" dir="ltr">
                {countDigits.map((digit, index) => (
                  <span
                    key={`${index}-${countDigits.length}`}
                    className={`inline-flex items-center justify-center w-[34px] sm:w-[42px] h-[38px] sm:h-[46px] font-mono text-[28px] sm:text-[36px] font-bold leading-none tabular-nums ${
                      index > 0 ? 'border-l border-white/10' : ''
                    } ${digit.isLeadingZero ? 'text-[#555D67]' : 'text-[#F8F9F8]'}`}
                  >
                    {digit.char}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Subtle digital reference alongside the clock on wider screens */}
          <div className="hidden sm:flex flex-col items-start gap-1 text-left shrink-0" dir="ltr">
            <span className="font-mono text-3xl md:text-4xl font-bold tracking-tight tabular-nums text-[#1A1D21]">
              {liveTimeText}
            </span>
            <span className="text-base md:text-lg font-semibold text-[#555B62]">
              {liveDateText}
            </span>
          </div>
        </div>
      </section>

      {/* Part 2 (Middle 1/3): Countdown Timer with Completion Alert */}
      <section
        aria-label="المؤقت التنازلي"
        className="min-h-0 w-full flex items-center justify-center bg-[#E7EAE5] px-3 sm:px-5 py-2.5 sm:py-3.5 border-b border-[#D5D9D3]"
      >
        <CountdownTimer soundEnabled={soundEnabled} />
      </section>

      {/* Part 3 (Bottom 1/3): Tap Counter with Compact Controls */}
      <section
        aria-label="عداد النقرات"
        className="min-h-0 w-full bg-[#E3E6E1] px-3 sm:px-5 py-2.5 sm:py-3.5 flex flex-col"
      >
        <div className="w-full max-w-5xl h-full mx-auto flex flex-col gap-2 min-h-0">
          {/* Compact header inside the bottom third */}
          <div className="shrink-0 flex items-center justify-between gap-2 min-h-[42px]" dir="rtl">
            <div className="flex items-center gap-2 text-sm sm:text-base text-[#1A1D21] whitespace-nowrap">
              <span className="font-semibold text-[#4A5057]">النقرات</span>
              <span
                dir="ltr"
                className="font-mono text-lg sm:text-xl font-bold tabular-nums text-[#16181B]"
              >
                {count.toLocaleString()}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0" dir="ltr">
              <PWAInstallButton />

              <button
                type="button"
                onClick={handleToggleSound}
                aria-label={soundEnabled ? 'كتم الصوت' : 'تشغيل الصوت'}
                aria-pressed={soundEnabled}
                className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] sm:min-h-[42px] sm:min-w-[42px] rounded-lg text-[#3D434A] hover:text-[#16181B] hover:bg-[#D5D9D3]/80 active:scale-95 transition-[background-color,color,transform] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]"
              >
                {soundEnabled ? (
                  <Volume2 className="w-5 h-5" />
                ) : (
                  <VolumeX className="w-5 h-5" />
                )}
              </button>

              <button
                type="button"
                onClick={handleDecrement}
                disabled={count === 0}
                aria-label="إنقاص نقرة واحدة"
                className="inline-flex items-center justify-center gap-1 min-h-[40px] min-w-[46px] sm:min-h-[42px] px-2.5 rounded-lg text-sm sm:text-base font-semibold text-[#1F242A] hover:bg-[#D5D9D3]/80 active:scale-95 disabled:opacity-35 disabled:pointer-events-none transition-[background-color,opacity,transform] duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]"
              >
                <Minus className="w-4 h-4" />
                <span className="font-mono font-bold">1</span>
              </button>

              <button
                type="button"
                onClick={handleResetClick}
                disabled={count === 0}
                aria-label={confirmReset ? 'تأكيد تصفير العداد' : 'تصفير العداد'}
                className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-[42px] px-3 rounded-lg text-sm sm:text-base font-semibold transition-[background-color,color,opacity,transform] duration-150 active:scale-95 disabled:opacity-35 disabled:pointer-events-none cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626] ${
                  confirmReset
                    ? 'bg-[#DC2626] text-white hover:bg-[#B91C1C]'
                    : 'text-[#1F242A] hover:bg-[#D5D9D3]/80'
                }`}
              >
                <RotateCcw className="w-4 h-4" />
                <span>{confirmReset ? 'تأكيد' : 'تصفير'}</span>
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-0">
            <TapPad onTap={handleIncrement} count={count} tapSequence={tapSequence} />
          </div>
          <p className="sr-only" aria-live="polite">
            العدد {count}
          </p>
        </div>
      </section>
    </main>
  );
}
