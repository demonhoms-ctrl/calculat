import { useEffect, useMemo, useRef, useState } from 'react';

interface AnalogDialProps {
  now: Date;
  count: number;
  tapSequence: number;
}

const CX = 180;
const CY = 180;

function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

export function AnalogDial({ now, count, tapSequence }: AnalogDialProps) {
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();
  const amPm = hours >= 12 ? 'PM' : 'AM';
  const dayLabel = now.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
  const dateNum = now.getDate();

  // Keep the second hand advancing cleanly forward through 12 o'clock (59 -> 0)
  // while snapping straight to the new time if the tab wakes up after sleeping.
  const prevSecRef = useRef(seconds);
  const [secondAngle, setSecondAngle] = useState(() => seconds * 6);

  useEffect(() => {
    const prevSec = prevSecRef.current;
    prevSecRef.current = seconds;
    if (prevSec === seconds) return;

    const rawDelta = (seconds - prevSec + 60) % 60;
    if (rawDelta > 0 && rawDelta <= 10) {
      setSecondAngle((current) => current + rawDelta * 6);
    } else {
      setSecondAngle(seconds * 6);
    }
  }, [seconds]);

  const minuteAngle = minutes * 6 + seconds * 0.1;
  const hourAngle = (hours % 12) * 30 + minutes * 0.5 + seconds * (0.5 / 60);

  const ticks = useMemo(() => {
    return Array.from({ length: 60 }, (_, i) => {
      const isHour = i % 5 === 0;
      const hourNum = i === 0 ? 12 : i / 5;
      return {
        index: i,
        angle: i * 6,
        isHour,
        label: isHour ? String(hourNum) : undefined,
      };
    });
  }, []);

  const formattedClockAria = now.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <div className="relative flex items-center justify-center h-full max-h-full aspect-square max-w-full mx-auto select-none">
      {/* Outer dark anodized charcoal bezel housing */}
      <div className="relative w-full h-full rounded-full p-[6px] sm:p-[9px] bg-gradient-to-b from-[#3E444D] via-[#1E2228] to-[#111317] ring-1 ring-black/40 dial-bezel-shadow">
        {/* Inner crisp porcelain clock face */}
        <div className="relative w-full h-full rounded-full bg-[#FFFFFF] dial-face-shadow overflow-hidden">
          <svg
            viewBox="0 0 360 360"
            className="w-full h-full block"
            role="img"
            aria-label={`Analog clock showing ${formattedClockAria}. Press count is ${count}.`}
          >
            <defs>
              <radialGradient id="clockFaceSheen" cx="50%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="72%" stopColor="#FAFBFA" />
                <stop offset="100%" stopColor="#F0F2EF" />
              </radialGradient>
              <filter id="handShadow" filterUnits="userSpaceOnUse" x="0" y="0" width="360" height="360">
                <feDropShadow dx="0" dy="2.5" stdDeviation="2.2" floodColor="#16181B" floodOpacity="0.22" />
              </filter>
              <radialGradient id="pivotCapGrad" cx="38%" cy="32%" r="65%">
                <stop offset="0%" stopColor="#464B52" />
                <stop offset="65%" stopColor="#1D2024" />
                <stop offset="100%" stopColor="#0E1012" />
              </radialGradient>
            </defs>

            {/* Porcelain dial face */}
            <circle cx={CX} cy={CY} r={178} fill="url(#clockFaceSheen)" />

            {/* Subtle railway minute ring expanded to outer edge */}
            <circle cx={CX} cy={CY} r={171} fill="none" stroke="#E2E5E0" strokeWidth="1" />
            <circle cx={CX} cy={CY} r={154} fill="none" stroke="#ECEFEA" strokeWidth="1" />

            {/* 60 minute / second ticks and bold, high-contrast 1–12 numerals */}
            <g>
              {ticks.map((tick) => {
                const outerR = 167;
                const innerR = tick.isHour ? 154 : 160;
                const start = polarToCartesian(CX, CY, innerR, tick.angle);
                const end = polarToCartesian(CX, CY, outerR, tick.angle);
                const isTwelve = tick.index === 0;
                const isCardinal = tick.index % 15 === 0;
                const labelPos = tick.label
                  ? polarToCartesian(CX, CY, 122, tick.angle)
                  : null;

                return (
                  <g key={tick.index}>
                    <line
                      x1={start.x}
                      y1={start.y}
                      x2={end.x}
                      y2={end.y}
                      stroke={
                        isTwelve
                          ? '#DC2626'
                          : tick.isHour
                            ? '#121417'
                            : '#9CA3AB'
                      }
                      strokeWidth={tick.isHour ? 3.5 : 1.3}
                      strokeLinecap="round"
                    />
                    {labelPos && (
                      <text
                        x={labelPos.x}
                        y={labelPos.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="#0B0D10"
                        fontSize={isCardinal ? '40' : '35'}
                        fontWeight="700"
                        fontFamily="DM Sans, ui-sans-serif, sans-serif"
                        style={{ fontVariantNumeric: 'tabular-nums' }}
                      >
                        {tick.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>

            {/* Compact recessed date + AM/PM window centered in lower half */}
            <g>
              <rect
                x={CX - 51}
                y={222}
                width={102}
                height={25}
                rx={5}
                fill="#F3F5F2"
                stroke="#D4D8D2"
                strokeWidth="1.1"
              />
              <text
                x={CX}
                y={235}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#20242A"
                fontSize="12.5"
                fontWeight="700"
                fontFamily="JetBrains Mono, ui-monospace, monospace"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {dayLabel} {dateNum} · {amPm}
              </text>
            </g>

            {/* Hour hand */}
            <g
              filter="url(#handShadow)"
              style={{
                transform: `rotate(${hourAngle}deg)`,
                transformOrigin: `${CX}px ${CY}px`,
              }}
            >
              <path
                d={`M ${CX - 4.4} ${CY + 18} L ${CX - 3.3} ${CY - 76} L ${CX} ${CY - 82} L ${CX + 3.3} ${CY - 76} L ${CX + 4.4} ${CY + 18} Z`}
                fill="#1B1E23"
              />
              {/* Subtle lume stripe */}
              <line
                x1={CX}
                y1={CY - 16}
                x2={CX}
                y2={CY - 70}
                stroke="#F7F8F6"
                strokeWidth="1.6"
                strokeLinecap="round"
                opacity="0.88"
              />
            </g>

            {/* Minute hand */}
            <g
              filter="url(#handShadow)"
              style={{
                transform: `rotate(${minuteAngle}deg)`,
                transformOrigin: `${CX}px ${CY}px`,
              }}
            >
              <path
                d={`M ${CX - 3.6} ${CY + 22} L ${CX - 2.4} ${CY - 120} L ${CX} ${CY - 128} L ${CX + 2.4} ${CY - 120} L ${CX + 3.6} ${CY + 22} Z`}
                fill="#16181B"
              />
              <line
                x1={CX}
                y1={CY - 20}
                x2={CX}
                y2={CY - 114}
                stroke="#F7F8F6"
                strokeWidth="1.3"
                strokeLinecap="round"
                opacity="0.88"
              />
            </g>

            {/* Second hand (solid red tapered hand matching minute hand length) */}
            <g
              className="clock-second-transition"
              filter="url(#handShadow)"
              style={{
                transform: `rotate(${secondAngle}deg)`,
                transformOrigin: `${CX}px ${CY}px`,
              }}
            >
              <path
                d={`M ${CX - 1.9} ${CY + 22} L ${CX - 0.9} ${CY - 128} L ${CX} ${CY - 128} L ${CX + 0.9} ${CY - 128} L ${CX + 1.9} ${CY + 22} Z`}
                fill="#DC2626"
              />
              <circle cx={CX} cy={CY + 16} r="4.2" fill="#DC2626" />
              <circle cx={CX} cy={CY + 16} r="1.6" fill="#FFFFFF" opacity="0.82" />
            </g>

            {/* Subtle concentric pulse halo around pivot cap when the bottom pad is tapped */}
            {tapSequence > 0 && (
              <circle
                key={`cap-pulse-${tapSequence}`}
                cx={CX}
                cy={CY}
                r={12}
                fill="none"
                stroke="#DC2626"
                strokeWidth="2"
                className="animate-cap-pulse"
                style={{ transformOrigin: `${CX}px ${CY}px` }}
              />
            )}

            {/* Machined pivot cap */}
            <circle cx={CX} cy={CY} r="10.5" fill="url(#pivotCapGrad)" />
            <circle cx={CX} cy={CY} r="7.4" fill="none" stroke="#5A6068" strokeWidth="0.7" opacity="0.55" />
            <circle cx={CX} cy={CY} r="3.1" fill="#DC2626" />
          </svg>
        </div>
      </div>
    </div>
  );
}
