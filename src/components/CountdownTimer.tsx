import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BellRing, Pause, Play, RotateCcw } from 'lucide-react';
import { playTimerAlarm, triggerAlarmHaptic, unlockAudio } from '../utils/sound';

interface CountdownTimerProps {
  soundEnabled: boolean;
}

const TIMER_STORAGE_KEY = 'dial_count_timer_duration_v1';
const DEFAULT_DURATION_SEC = 5 * 60;
const MAX_DURATION_SEC = 99 * 60 + 59;
const PRESET_SECONDS = [
  { label: '1د', seconds: 60 },
  { label: '3د', seconds: 180 },
  { label: '5د', seconds: 300 },
  { label: '10د', seconds: 600 },
];

function loadSavedDuration(): number {
  try {
    const raw = window.localStorage.getItem(TIMER_STORAGE_KEY);
    const parsed = raw ? Number(raw) : NaN;
    if (Number.isFinite(parsed) && parsed >= 5 && parsed <= MAX_DURATION_SEC) {
      return Math.round(parsed);
    }
  } catch {
    // Ignore storage read errors
  }
  return DEFAULT_DURATION_SEC;
}

function formatRemaining(ms: number): string {
  const totalSeconds = Math.ceil(Math.max(0, ms) / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
}

function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

export function CountdownTimer({ soundEnabled }: CountdownTimerProps) {
  const [durationSec, setDurationSec] = useState<number>(() => loadSavedDuration());
  const [remainingMs, setRemainingMs] = useState<number>(() => loadSavedDuration() * 1000);
  const [status, setStatus] = useState<'idle' | 'running' | 'paused' | 'finished'>('idle');

  const endTimeRef = useRef<number | null>(null);
  const soundEnabledRef = useRef(soundEnabled);
  const originalTitleRef = useRef<string>(typeof document !== 'undefined' ? document.title : 'Dial Count');

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    try {
      window.localStorage.setItem(TIMER_STORAGE_KEY, String(durationSec));
    } catch {
      // Ignore storage write errors
    }
  }, [durationSec]);

  // Accurate timestamp-based countdown so background tab throttling never causes drift
  useEffect(() => {
    if (status !== 'running' || endTimeRef.current === null) return;

    const tick = () => {
      if (endTimeRef.current === null) return;
      const left = endTimeRef.current - Date.now();
      if (left <= 0) {
        endTimeRef.current = null;
        setRemainingMs(0);
        setStatus('finished');
      } else {
        setRemainingMs(left);
      }
    };

    tick();
    const intervalId = window.setInterval(tick, 100);
    return () => window.clearInterval(intervalId);
  }, [status]);

  // Repeating audio + haptic + tab title alert while status === 'finished'
  useEffect(() => {
    if (status !== 'finished') {
      document.title = originalTitleRef.current;
      return;
    }

    document.title = 'انتهى الوقت — Dial Count';
    if (soundEnabledRef.current) {
      playTimerAlarm();
    }
    triggerAlarmHaptic();

    const repeatId = window.setInterval(() => {
      if (soundEnabledRef.current) {
        playTimerAlarm();
      }
      triggerAlarmHaptic();
    }, 2400);

    return () => {
      window.clearInterval(repeatId);
      document.title = originalTitleRef.current;
    };
  }, [status]);

  const handleStartPause = useCallback(() => {
    unlockAudio();
    if (status === 'running') {
      const left = endTimeRef.current !== null ? Math.max(0, endTimeRef.current - Date.now()) : remainingMs;
      endTimeRef.current = null;
      setRemainingMs(left);
      setStatus(left > 0 ? 'paused' : 'finished');
      return;
    }

    if (status === 'finished') {
      endTimeRef.current = Date.now() + durationSec * 1000;
      setRemainingMs(durationSec * 1000);
      setStatus('running');
      return;
    }

    const baseMs = remainingMs > 0 ? remainingMs : durationSec * 1000;
    if (baseMs <= 0) return;
    endTimeRef.current = Date.now() + baseMs;
    setRemainingMs(baseMs);
    setStatus('running');
  }, [status, remainingMs, durationSec]);

  const handleReset = useCallback(() => {
    endTimeRef.current = null;
    setRemainingMs(durationSec * 1000);
    setStatus('idle');
  }, [durationSec]);

  const handlePreset = useCallback((seconds: number) => {
    endTimeRef.current = null;
    setDurationSec(seconds);
    setRemainingMs(seconds * 1000);
    setStatus('idle');
  }, []);

  const handleAdjust = useCallback(
    (deltaSeconds: number) => {
      if (status === 'running') return;
      const baseSec = status === 'paused' ? Math.ceil(remainingMs / 1000) : durationSec;
      const next = Math.min(MAX_DURATION_SEC, Math.max(10, baseSec + deltaSeconds));
      setDurationSec(next);
      setRemainingMs(next * 1000);
      setStatus('idle');
    },
    [status, remainingMs, durationSec]
  );

  const totalMs = Math.max(1, durationSec * 1000);
  const ratio = Math.min(1, Math.max(0, remainingMs / totalMs));
  const isFinalTen = status === 'running' && remainingMs <= 10_000;
  const isFinished = status === 'finished';

  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ratio);
  const headPos = polarToCartesian(80, 80, radius, ratio * 360);

  const ticks = useMemo(() => Array.from({ length: 12 }, (_, i) => i * 30), []);

  const statusText = isFinished
    ? 'انتهى الوقت'
    : status === 'running'
      ? 'جاري العد'
      : status === 'paused'
        ? 'متوقف'
        : 'مؤقت تنازلي';

  return (
    <div
      className={`relative w-full max-w-5xl h-full mx-auto rounded-[20px] sm:rounded-[24px] border transition-colors duration-200 flex items-center justify-center gap-3 sm:gap-8 md:gap-12 px-3 sm:px-6 py-2 overflow-hidden ${
        isFinished
          ? 'bg-[#FEF2F2] border-[#DC2626] shadow-[0_0_0_1px_rgba(220,38,38,0.22)]'
          : 'bg-[#F5F6F3] border-[#CFD4CE] tap-pad-surface'
      }`}
    >
      {/* Circular countdown dial */}
      <div className="relative h-full max-h-[128px] sm:max-h-[205px] aspect-square shrink-0 flex items-center justify-center select-none">
        <div
          className={`relative w-full h-full rounded-full p-[6px] sm:p-[8px] transition-colors duration-200 ${
            isFinished
              ? 'bg-gradient-to-b from-[#FEE2E2] via-[#FECACA] to-[#FCA5A5]'
              : 'bg-gradient-to-b from-[#FAFBF9] via-[#E4E7E2] to-[#CFD3CD]'
          } dial-bezel-shadow`}
        >
          <div className="relative w-full h-full rounded-full bg-[#FFFFFF] dial-face-shadow flex items-center justify-center">
            <svg
              viewBox="0 0 160 160"
              className="w-full h-full block"
              role="img"
              aria-label={`Countdown timer ${formatRemaining(remainingMs)}, ${statusText}`}
            >
              {/* Subtle 12-position dial ticks */}
              {ticks.map((angle) => {
                const start = polarToCartesian(80, 80, 71, angle);
                const end = polarToCartesian(80, 80, 75, angle);
                return (
                  <line
                    key={angle}
                    x1={start.x}
                    y1={start.y}
                    x2={end.x}
                    y2={end.y}
                    stroke={angle === 0 ? '#DC2626' : '#B8BEC5'}
                    strokeWidth={angle % 90 === 0 ? 1.8 : 1.1}
                    strokeLinecap="round"
                  />
                );
              })}

              {/* Background ring track */}
              <circle
                cx={80}
                cy={80}
                r={radius}
                fill="none"
                stroke={isFinished ? '#FECACA' : '#ECEFEA'}
                strokeWidth="6.5"
              />

              {/* Remaining time progress arc */}
              <circle
                cx={80}
                cy={80}
                r={radius}
                fill="none"
                stroke={isFinished || isFinalTen ? '#DC2626' : '#1A1D21'}
                strokeWidth="6.5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 80 80)"
                className={isFinished ? 'animate-timer-alert' : ''}
              />

              {/* Moving head marker */}
              {ratio > 0.01 && status !== 'idle' && (
                <circle
                  cx={headPos.x}
                  cy={headPos.y}
                  r={4.2}
                  fill="#DC2626"
                  stroke="#FFFFFF"
                  strokeWidth="1.4"
                />
              )}
            </svg>

            {/* Center tabular digital countdown */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-2">
              <span
                dir="ltr"
                className={`font-mono font-bold tracking-tight tabular-nums leading-none ${
                  formatRemaining(remainingMs).length > 5
                    ? 'text-[19px] sm:text-[25px]'
                    : 'text-[25px] sm:text-[34px]'
                } ${
                  isFinished || isFinalTen ? 'text-[#DC2626] animate-timer-alert' : 'text-[#16181B]'
                }`}
              >
                {formatRemaining(remainingMs)}
              </span>
              <span
                className={`mt-1.5 text-[11px] sm:text-[13.5px] font-semibold leading-none ${
                  isFinished ? 'text-[#B91C1C]' : 'text-[#555B62]'
                }`}
              >
                {statusText}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Timer Controls */}
      <div className="flex flex-col justify-center gap-2 sm:gap-2.5 min-w-0 flex-1 max-w-[360px]" dir="rtl">
        {isFinished ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 text-[#B91C1C]">
              <BellRing className="w-6 h-6 shrink-0 animate-timer-alert" />
              <span className="text-base sm:text-xl font-bold leading-tight">
                انتهى وقت المؤقت!
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 rounded-xl bg-[#DC2626] text-white text-sm sm:text-base font-bold hover:bg-[#B91C1C] active:scale-[0.98] transition-[background-color,transform] duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626] focus-visible:ring-offset-2"
              >
                إيقاف التنبيه
              </button>
              <button
                type="button"
                onClick={handleStartPause}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 rounded-xl bg-white border border-[#F5C2C2] text-[#16181B] text-sm sm:text-base font-semibold hover:bg-[#FFF5F5] active:scale-[0.98] transition-[background-color,transform] duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]"
              >
                <RotateCcw className="w-4 h-4" />
                <span>إعادة</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Quick presets */}
            <div
              role="group"
              aria-label="إعدادات المؤقت السريعة"
              className="grid grid-cols-4 gap-1 p-0.5 rounded-lg bg-[#E2E6E0]"
            >
              {PRESET_SECONDS.map((preset) => {
                const active = durationSec === preset.seconds && status === 'idle';
                return (
                  <button
                    key={preset.seconds}
                    type="button"
                    onClick={() => handlePreset(preset.seconds)}
                    className={`min-h-[38px] rounded-md text-sm sm:text-base font-mono font-bold tabular-nums transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626] ${
                      active
                        ? 'bg-white text-[#16181B] shadow-sm'
                        : 'text-[#4C5259] hover:text-[#16181B]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {/* Fine time adjustment steppers */}
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => handleAdjust(-60)}
                disabled={status === 'running' || durationSec <= 10}
                className="min-h-[38px] rounded-lg border border-[#D4D8D2] bg-white/80 text-sm sm:text-base font-mono font-bold tabular-nums text-[#2A2F35] hover:bg-white disabled:opacity-35 disabled:pointer-events-none active:scale-95 transition-[background-color,opacity,transform] duration-100 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]"
              >
                −1د
              </button>
              <button
                type="button"
                onClick={() => handleAdjust(60)}
                disabled={status === 'running'}
                className="min-h-[38px] rounded-lg border border-[#D4D8D2] bg-white/80 text-sm sm:text-base font-mono font-bold tabular-nums text-[#2A2F35] hover:bg-white disabled:opacity-35 disabled:pointer-events-none active:scale-95 transition-[background-color,opacity,transform] duration-100 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]"
              >
                +1د
              </button>
              <button
                type="button"
                onClick={() => handleAdjust(30)}
                disabled={status === 'running'}
                className="min-h-[38px] rounded-lg border border-[#D4D8D2] bg-white/80 text-sm sm:text-base font-mono font-bold tabular-nums text-[#2A2F35] hover:bg-white disabled:opacity-35 disabled:pointer-events-none active:scale-95 transition-[background-color,opacity,transform] duration-100 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]"
              >
                +30ث
              </button>
            </div>

            {/* Start / Pause & Reset */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={handleStartPause}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[46px] px-3 rounded-xl text-sm sm:text-base font-bold active:scale-[0.98] transition-[background-color,color,transform] duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626] focus-visible:ring-offset-1 ${
                  status === 'running'
                    ? 'bg-[#DC2626] text-white hover:bg-[#B91C1C]'
                    : 'bg-[#1A1D21] text-white hover:bg-[#2B3036]'
                }`}
              >
                {status === 'running' ? (
                  <>
                    <Pause className="w-4 h-4 shrink-0" />
                    <span>إيقاف مؤقت</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 shrink-0" />
                    <span>{status === 'paused' ? 'استئناف' : 'ابدأ'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleReset}
                disabled={status === 'idle' && remainingMs === durationSec * 1000}
                aria-label="إعادة ضبط المؤقت"
                className="inline-flex items-center justify-center min-h-[42px] sm:min-h-[44px] min-w-[44px] px-2.5 rounded-xl border border-[#CFD4CE] bg-white text-[#2A2F35] hover:bg-[#ECEEE9] disabled:opacity-35 disabled:pointer-events-none active:scale-95 transition-[background-color,opacity,transform] duration-150 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
