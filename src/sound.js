// ── Procedural sound engine — bass-heavy arcade style (Web Audio API) ────────
// All sounds are synthesized; no audio files required.
// Call resume() once on the first user gesture to unlock the AudioContext.

let _ctx = null;
let _unlocked = false; // true once the context has been confirmed running

function _getCtx() {
  if (!_ctx) _ctx = new (window.AudioContext || window.webkitAudioContext)();
  return _ctx;
}

/** Call on first keypress/click to unlock audio in the browser. */
export function resume() {
  const ctx = _getCtx();
  if (ctx.state !== 'running') {
    ctx.resume().then(() => {
      _unlocked = true;
    });
  } else {
    _unlocked = true;
  }
}

/**
 * Called every frame from the gamepad poller.
 * Uses navigator.userActivation.hasBeenActive — set by ANY prior user gesture,
 * including clicking the browser window to focus it — to decide whether it is
 * safe to create and resume the AudioContext without a direct keyboard/mouse
 * event in the call stack.  Falls back to resuming an already-existing context
 * when activation state is unavailable (older browsers).
 */
export function resumeFromGamepad() {
  const hasActivation = navigator.userActivation?.hasBeenActive ?? false;
  if (hasActivation) {
    // Safe to create + resume; works because the page has prior activation.
    resume();
  } else if (_ctx && _ctx.state === 'suspended') {
    // Context exists but suspended (tab background etc.) — try recovery.
    _ctx.resume().then(() => {
      _unlocked = true;
    });
  }
}

// Re-resume automatically if the browser suspends the context (e.g. tab backgrounded).
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && _ctx && _ctx.state === 'suspended') {
    _ctx.resume().then(() => {
      _unlocked = true;
    });
  }
});

// ── Helpers ───────────────────────────────────────────────────────────────────

function _running() {
  if (!_ctx) return false; // context not yet created — no gesture yet
  if (_unlocked && _ctx.state === 'suspended') {
    // Context was suspended mid-session (tab focus lost); attempt recovery.
    _ctx.resume().then(() => {
      _unlocked = true;
    });
  }
  return _unlocked && _ctx.state === 'running';
}

/** Fill a mono buffer with white noise. */
function _noiseBuffer(ctx, duration) {
  const size = Math.ceil(ctx.sampleRate * duration);
  const buf = ctx.createBuffer(1, size, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

// ── Sound effects ─────────────────────────────────────────────────────────────

/**
 * Player cannon fire — low bass thump with a fast sawtooth sweep.
 */
export function playerShoot() {
  if (!_running()) return;
  const ctx = _getCtx();
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(130, now);
  osc.frequency.exponentialRampToValueAtTime(18, now + 0.22);

  filter.type = 'lowpass';
  filter.frequency.value = 700;
  filter.Q.value = 2.5;

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.55, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.25);
}

/**
 * Enemy/turret cannon fire with per-class timbre.
 * @param {'standard'|'scout'|'heavy'|'boss'|'turret'} type
 */
export function enemyShoot(type = 'standard') {
  if (!_running()) return;
  const ctx = _getCtx();
  const now = ctx.currentTime;

  const profile =
    type === 'scout'
      ? { wave: 'triangle', startHz: 260, endHz: 90, dur: 0.11, peak: 0.14, cutHz: 1500, q: 1.1 }
      : type === 'heavy'
        ? { wave: 'square', startHz: 120, endHz: 22, dur: 0.22, peak: 0.32, cutHz: 650, q: 2.2 }
        : type === 'boss'
          ? {
              wave: 'sawtooth',
              startHz: 180,
              endHz: 26,
              dur: 0.28,
              peak: 0.38,
              cutHz: 800,
              q: 2.6,
            }
          : type === 'turret'
            ? {
                wave: 'square',
                startHz: 145,
                endHz: 34,
                dur: 0.19,
                peak: 0.24,
                cutHz: 1000,
                q: 1.8,
              }
            : {
                wave: 'square',
                startHz: 160,
                endHz: 28,
                dur: 0.16,
                peak: 0.22,
                cutHz: 900,
                q: 1.5,
              };

  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = profile.wave;
  osc.frequency.setValueAtTime(profile.startHz, now);
  osc.frequency.exponentialRampToValueAtTime(profile.endHz, now + profile.dur);

  filter.type = 'lowpass';
  filter.frequency.value = profile.cutHz;
  filter.Q.value = profile.q;

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(profile.peak, now + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + profile.dur);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + profile.dur + 0.02);
}

/**
 * Explosion — noise burst + deep sub-bass sine sweep.
 * @param {boolean} large  true for player death / boss kill (deeper, longer)
 */
export function explosion(large = false) {
  if (!_running()) return;
  const ctx = _getCtx();
  const now = ctx.currentTime;
  const dur = large ? 1.1 : 0.55;
  const vol = large ? 0.75 : 0.45;
  const subStart = large ? 44 : 70;
  const subEnd = large ? 14 : 22;

  // ── Noise burst ──────────────────────────────────────────────────────────
  const src = ctx.createBufferSource();
  src.buffer = _noiseBuffer(ctx, dur + 0.1);

  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = 'lowpass';
  noiseFilter.frequency.setValueAtTime(large ? 500 : 1000, now);
  noiseFilter.frequency.exponentialRampToValueAtTime(60, now + dur);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(vol, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  src.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(ctx.destination);
  src.start(now);
  src.stop(now + dur + 0.1);

  // ── Sub-bass thump ───────────────────────────────────────────────────────
  const sub = ctx.createOscillator();
  const subGain = ctx.createGain();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(subStart * 1.8, now);
  sub.frequency.exponentialRampToValueAtTime(subStart, now + 0.04);
  sub.frequency.exponentialRampToValueAtTime(subEnd, now + dur);

  subGain.gain.setValueAtTime(0.0001, now);
  subGain.gain.linearRampToValueAtTime(vol * 0.9, now + 0.012);
  subGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  sub.connect(subGain);
  subGain.connect(ctx.destination);
  sub.start(now);
  sub.stop(now + dur + 0.05);
}

/**
 * Short low crunch when a bullet hits an obstacle.
 */
export function obstacleHit() {
  if (!_running()) return;
  const ctx = _getCtx();
  const now = ctx.currentTime;

  const src = ctx.createBufferSource();
  src.buffer = _noiseBuffer(ctx, 0.14);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 220;
  filter.Q.value = 0.9;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.38, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
  src.stop(now + 0.16);
}

/**
 * Player hit (shield absorb or taking damage) — low thud + noise.
 */
export function playerHit() {
  if (!_running()) return;
  const ctx = _getCtx();
  const now = ctx.currentTime;

  // Low sine thud
  const osc = ctx.createOscillator();
  const oscGain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(65, now);
  osc.frequency.exponentialRampToValueAtTime(18, now + 0.35);
  oscGain.gain.setValueAtTime(0.0001, now);
  oscGain.gain.linearRampToValueAtTime(0.55, now + 0.008);
  oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
  osc.connect(oscGain);
  oscGain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.38);

  // Noise layer
  const src = ctx.createBufferSource();
  src.buffer = _noiseBuffer(ctx, 0.22);
  const nf = ctx.createBiquadFilter();
  nf.type = 'lowpass';
  nf.frequency.value = 400;
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(0.22, now);
  ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
  src.connect(nf);
  nf.connect(ng);
  ng.connect(ctx.destination);
  src.start(now);
  src.stop(now + 0.25);
}

/**
 * Power-up collected — bright ascending four-note arpeggio.
 */
export function powerup() {
  if (!_running()) return;
  const ctx = _getCtx();
  const now = ctx.currentTime;

  const freqs = [220, 330, 440, 660];
  for (let i = 0; i < freqs.length; i++) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freqs[i];
    const t = now + i * 0.09;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.28, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.18);
  }
}

/**
 * Mine proximity warning — sharp ping that sweeps 880→440 Hz.
 * Rate-limit calls in game code.
 */
export function mineWarning() {
  if (!_running()) return;
  const ctx = _getCtx();
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(880, now);
  osc.frequency.exponentialRampToValueAtTime(440, now + 0.07);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.55, now + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.12);
}

/**
 * Power-up proximity warning — sparkly glassy ping with a tiny upward shimmer.
 * Rate-limit calls in game code.
 */
export function powerupWarning() {
  if (!_running()) return;
  const ctx = _getCtx();
  const now = ctx.currentTime;

  const freqs = [780, 1120];
  for (let i = 0; i < freqs.length; i++) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = now + i * 0.014;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freqs[i], t);
    osc.frequency.exponentialRampToValueAtTime(freqs[i] * 1.18, t + 0.06);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.17, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.12);
  }
}

/**
 * Menu cursor moved — short sine blip.
 */
export function menuMove() {
  if (!_running()) return;
  const ctx = _getCtx();
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(660, now);
  osc.frequency.exponentialRampToValueAtTime(440, now + 0.07);
  gain.gain.setValueAtTime(0.12, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.07);
}

/**
 * Fuel being siphoned — burbling low gurgle. Rate-limit calls in game code.
 */
export function fuelSiphon() {
  if (!_running()) return;
  const ctx = _getCtx();
  const now = ctx.currentTime;

  // Two alternating low tones that wobble like liquid moving through a pipe
  const freqs = [55, 70];
  for (let i = 0; i < freqs.length; i++) {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const t = now + i * 0.04;
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freqs[i], t);
    osc.frequency.exponentialRampToValueAtTime(freqs[i] * 1.4, t + 0.07);
    osc.frequency.exponentialRampToValueAtTime(freqs[i], t + 0.14);
    filter.type = 'bandpass';
    filter.frequency.value = 200;
    filter.Q.value = 1.5;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.18, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.22);
  }
}

/**
 * Wave cleared — short ascending fanfare.
 */
export function waveClear() {
  if (!_running()) return;
  const ctx = _getCtx();
  const now = ctx.currentTime;

  const notes = [165, 220, 277, 370, 494];
  for (let i = 0; i < notes.length; i++) {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    filter.type = 'lowpass';
    filter.frequency.value = 1400;
    osc.type = 'sawtooth';
    osc.frequency.value = notes[i];
    const t = now + i * 0.1;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.22, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.28);
  }
}

/**
 * Sensor alarm — two rising/falling siren sweeps to signal enemy alert.
 */
export function sensorAlarm() {
  if (!_running()) return;
  const ctx = _getCtx();
  const now = ctx.currentTime;

  const sweepDuration = 0.35; // one up-down sweep
  const sweeps = 2;

  for (let s = 0; s < sweeps; s++) {
    const t = now + s * sweepDuration;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    // Rise from 440 Hz to 880 Hz then back down
    osc.frequency.setValueAtTime(440, t);
    osc.frequency.linearRampToValueAtTime(880, t + sweepDuration * 0.5);
    osc.frequency.linearRampToValueAtTime(440, t + sweepDuration);
    // Fade in quickly, hold, fade out at end
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.35, t + 0.02);
    gain.gain.setValueAtTime(0.35, t + sweepDuration - 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + sweepDuration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + sweepDuration + 0.01);
  }
}
