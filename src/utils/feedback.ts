let audioCtx: AudioContext | null = null;
let wakeLockSentinel: WakeLockSentinel | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  return audioCtx;
}

/**
 * Unlocks Web Audio API on first user tap (required on iOS Safari).
 */
export function unlockAudio(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
  } catch {
    // ignore
  }
}

export function playSetCompleteTick(enabled: boolean): void {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.06);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  } catch {
    // ignore
  }
}

export function playRestFinishedChime(enabled: boolean): void {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const now = ctx.currentTime;
    const notes = [784, 1046.5, 1318.5];
    notes.forEach((freq, i) => {
      const start = now + i * 0.14;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.18, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.36);
    });
  } catch {
    // ignore
  }
}

export function triggerHaptic(pattern: number | number[], enabled: boolean): void {
  if (!enabled) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // ignore (iOS Safari may ignore vibrate)
  }
}

export async function requestWakeLock(enabled: boolean): Promise<void> {
  if (!enabled) {
    await releaseWakeLock();
    return;
  }
  try {
    if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;
    if (document.visibilityState !== 'visible') return;
    if (wakeLockSentinel && !wakeLockSentinel.released) return;
    wakeLockSentinel = await navigator.wakeLock.request('screen');
  } catch {
    // ignore (unsupported or low battery)
  }
}

export async function releaseWakeLock(): Promise<void> {
  try {
    if (wakeLockSentinel && !wakeLockSentinel.released) {
      await wakeLockSentinel.release();
    }
  } catch {
    // ignore
  } finally {
    wakeLockSentinel = null;
  }
}

const MEDIA_CACHE_NAME = 'forja-exercise-media-v1';

export async function cacheExerciseImages(
  urls: string[],
  onProgress?: (done: number, total: number) => void
): Promise<{ cached: number; failed: number }> {
  const unique = Array.from(new Set(urls.filter((u) => u.startsWith('http'))));
  if (unique.length === 0 || typeof caches === 'undefined') {
    onProgress?.(0, 0);
    return { cached: 0, failed: 0 };
  }

  const cache = await caches.open(MEDIA_CACHE_NAME);
  let cached = 0;
  let failed = 0;
  let done = 0;

  for (const url of unique) {
    try {
      const existing = await cache.match(url);
      if (!existing) {
        const res = await fetch(url, { mode: 'cors' });
        if (res.ok) {
          await cache.put(url, res);
          cached += 1;
        } else {
          failed += 1;
        }
      } else {
        cached += 1;
      }
    } catch {
      failed += 1;
    } finally {
      done += 1;
      onProgress?.(done, unique.length);
    }
  }

  return { cached, failed };
}

export async function getCachedMediaCount(): Promise<number> {
  try {
    if (typeof caches === 'undefined') return 0;
    const cache = await caches.open(MEDIA_CACHE_NAME);
    const keys = await cache.keys();
    return keys.length;
  } catch {
    return 0;
  }
}
