/**
 * Synthesized mechanical tally clicker and timer alarm audio using Web Audio API.
 * Avoids external audio assets while delivering crisp, low-latency feedback.
 */

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume();
  }
  return sharedCtx;
}

/** Ensures the Web Audio context is unlocked on a user gesture (e.g., pressing Start). */
export function unlockAudio(): void {
  getAudioContext();
}

export function playMechanicalClick(kind: 'tap' | 'milestone' | 'undo' | 'reset'): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  if (kind === 'tap') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1450, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.028);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.035);

    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    body.type = 'sine';
    body.frequency.setValueAtTime(320, now);
    body.frequency.exponentialRampToValueAtTime(110, now + 0.022);

    bodyGain.gain.setValueAtTime(0.09, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);

    body.connect(bodyGain);
    bodyGain.connect(ctx.destination);
    body.start(now);
    body.stop(now + 0.03);
    return;
  }

  if (kind === 'milestone') {
    [0, 0.065].forEach((offset, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const baseFreq = index === 0 ? 780 : 1046.5;
      osc.frequency.setValueAtTime(baseFreq, now + offset);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.96, now + offset + 0.12);

      gain.gain.setValueAtTime(0.12, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.18);
    });
    return;
  }

  if (kind === 'undo') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.035);

    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);
    return;
  }

  if (kind === 'reset') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.09);

    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }
}

/** Crisp resonant 3-chime alarm burst played when the countdown finishes. */
export function playTimerAlarm(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const pulses = [
    { offset: 0, freq: 880 },
    { offset: 0.18, freq: 880 },
    { offset: 0.36, freq: 1174.66 },
  ];

  pulses.forEach(({ offset, freq }) => {
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + offset);

    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 2, now + offset);

    const harmonicGain = ctx.createGain();
    harmonicGain.gain.setValueAtTime(0.06, now + offset);

    gain.gain.setValueAtTime(0.001, now + offset);
    gain.gain.linearRampToValueAtTime(0.22, now + offset + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.24);

    osc.connect(gain);
    harmonic.connect(harmonicGain);
    harmonicGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now + offset);
    harmonic.start(now + offset);
    osc.stop(now + offset + 0.26);
    harmonic.stop(now + offset + 0.26);
  });
}

export function triggerHaptic(kind: 'tap' | 'milestone' | 'undo' | 'reset'): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return;
  }
  try {
    if (kind === 'milestone') {
      navigator.vibrate([16, 40, 22]);
    } else if (kind === 'reset') {
      navigator.vibrate([10, 30, 10]);
    } else if (kind === 'undo') {
      navigator.vibrate(8);
    } else {
      navigator.vibrate(12);
    }
  } catch {
    // Ignore vibration permission or unsupported errors
  }
}

export function triggerAlarmHaptic(): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return;
  }
  try {
    navigator.vibrate([220, 100, 220, 100, 320]);
  } catch {
    // Ignore vibration permission or unsupported errors
  }
}
