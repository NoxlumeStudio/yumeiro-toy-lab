/* ==========================================================================
   YUMEIRO TOY LAB — Web Audio Soundtrack & Sound Effects Engine
   Antique Music Box, Celesta, Fairy Harp, Wooden Flute & Warm Atelier Pad
   ========================================================================== */

export const defaults = { music: 36, sfx: 60, reduce: false, mute: false };

let ctx = null;
let masterGain = null;
let bgmBus = null;
let sfxBus = null;
let reverbSend = null;
let noiseBuffer = null;

let currentTrack = '';
let currentSettings = { ...defaults };
let activeTrackGain = null;
let schedulerTimer = null;
let stepIndex = 0;
let nextStepTime = 0;
let isPlaying = false;
let visibilityBound = false;

const LOOKAHEAD_MS = 40;
const SCHEDULE_AHEAD_S = 0.16;

const midiToFreq = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const gainCurve = (pct, maxGain) => {
  const n = clamp(Number(pct) || 0, 0, 100) / 100;
  return n <= 0 ? 0.0001 : Math.max(0.0001, Math.pow(n, 1.15) * maxGain);
};

/* ==========================================================================
   1. AUDIO GRAPH & PROCEDURAL VELVET-HALL REVERB
   ========================================================================== */

function createNoiseBuffer(audioCtx) {
  const len = Math.floor(audioCtx.sampleRate * 1.2);
  const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    // Slightly warm pink-tilted noise for soft woodwind breath & parchment rustle
    last = (last + 0.08 * white) / 1.08;
    data[i] = white * 0.55 + last * 1.35;
  }
  return buf;
}

function createReverbImpulse(audioCtx, duration = 2.15, decay = 2.9) {
  const rate = audioCtx.sampleRate;
  const length = Math.floor(rate * duration);
  const impulse = audioCtx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      // Gentle pre-delay swell + exponential velvet tail with progressive high-damping
      const env = Math.min(1, i / (rate * 0.018)) * Math.pow(1 - t, decay);
      const raw = (Math.random() * 2 - 1) * env;
      const damp = 0.24 - t * 0.14;
      lp += (raw - lp) * Math.max(0.06, damp);
      data[i] = lp * (ch === 0 ? 1 : 0.96);
    }
  }
  return impulse;
}

function initGraph() {
  if (ctx) return true;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return false;
  try {
    ctx = new AudioCtx();
  } catch {
    ctx = null;
    return false;
  }

  // Gentle master tone shaping & soft glue compression
  const masterFilter = ctx.createBiquadFilter();
  masterFilter.type = 'lowpass';
  masterFilter.frequency.value = 11500;
  masterFilter.Q.value = 0.5;

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -14;
  compressor.knee.value = 18;
  compressor.ratio.value = 3.2;
  compressor.attack.value = 0.012;
  compressor.release.value = 0.18;

  masterGain = ctx.createGain();
  masterGain.gain.value = 0.92;

  bgmBus = ctx.createGain();
  bgmBus.gain.value = gainCurve(currentSettings.music, 0.72);

  sfxBus = ctx.createGain();
  sfxBus.gain.value = gainCurve(currentSettings.sfx, 0.82);

  // Warm conservatory reverb send
  const convolver = ctx.createConvolver();
  convolver.buffer = createReverbImpulse(ctx);
  const reverbReturn = ctx.createGain();
  reverbReturn.gain.value = 0.34;
  const reverbHp = ctx.createBiquadFilter();
  reverbHp.type = 'highpass';
  reverbHp.frequency.value = 210;

  reverbSend = ctx.createGain();
  reverbSend.gain.value = 1.0;

  bgmBus.connect(masterFilter);
  sfxBus.connect(masterFilter);
  reverbSend.connect(reverbHp);
  reverbHp.connect(convolver);
  convolver.connect(reverbReturn);
  reverbReturn.connect(masterFilter);

  masterFilter.connect(compressor);
  compressor.connect(masterGain);
  masterGain.connect(ctx.destination);

  noiseBuffer = createNoiseBuffer(ctx);

  if (!visibilityBound && typeof document !== 'undefined') {
    visibilityBound = true;
    const handleBackground = () => {
      if (!ctx || !masterGain) return;
      const now = ctx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setTargetAtTime(0.0001, now, 0.04);
      setTimeout(() => {
        if (ctx && (document.hidden || document.visibilityState === 'hidden') && ctx.state === 'running') {
          ctx.suspend().catch(() => {});
        }
      }, 95);
    };
    const handleForeground = () => {
      if (!ctx || !masterGain || document.hidden) return;
      const restore = () => {
        if (!ctx || !masterGain || document.hidden) return;
        const now = ctx.currentTime;
        nextStepTime = now + 0.09;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setTargetAtTime(0.92, now, 0.08);
        if (isPlaying) scheduleTick();
      };
      if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
        ctx.resume().then(restore).catch(() => {});
      } else {
        restore();
      }
    };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) handleBackground();
      else handleForeground();
    });
    if (typeof window !== 'undefined') {
      window.addEventListener('pagehide', handleBackground, { passive: true });
      window.addEventListener('pageshow', handleForeground, { passive: true });
    }
  }
  return true;
}

function routeVoice(node, dest, pan = 0, wet = 0.28) {
  let out = node;
  if (typeof ctx.createStereoPanner === 'function' && pan !== 0) {
    const panner = ctx.createStereoPanner();
    panner.pan.value = clamp(pan, -0.85, 0.85);
    node.connect(panner);
    out = panner;
  }
  out.connect(dest);
  if (wet > 0 && reverbSend) {
    const send = ctx.createGain();
    send.gain.value = wet;
    out.connect(send);
    send.connect(reverbSend);
  }
}

/* ==========================================================================
   2. BOUTIQUE STORYBOOK INSTRUMENT VOICES
   ========================================================================== */

// Sparkling Antique Celesta / Toy Piano
function playCelesta(dest, midi, time, dur, vel = 0.2, pan = 0, wet = 0.36) {
  const freq = midiToFreq(midi);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(vel, time + 0.009);
  env.gain.exponentialRampToValueAtTime(vel * 0.42, time + Math.min(0.18, dur * 0.35));
  env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

  const osc1 = ctx.createOscillator();
  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(freq, time);

  const osc2 = ctx.createOscillator();
  const g2 = ctx.createGain();
  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(freq * 2, time);
  g2.gain.setValueAtTime(0.16, time);
  g2.gain.exponentialRampToValueAtTime(0.001, time + Math.min(0.32, dur * 0.6));

  // Delicate bell tine shimmer
  const tine = ctx.createOscillator();
  const gTine = ctx.createGain();
  tine.type = 'sine';
  tine.frequency.setValueAtTime(freq * 4, time);
  gTine.gain.setValueAtTime(0.06, time);
  gTine.gain.exponentialRampToValueAtTime(0.0005, time + 0.09);

  osc1.connect(env);
  osc2.connect(g2); g2.connect(env);
  tine.connect(gTine); gTine.connect(env);
  routeVoice(env, dest, pan, wet);

  const end = time + dur + 0.04;
  osc1.start(time); osc1.stop(end);
  osc2.start(time); osc2.stop(end);
  tine.start(time); tine.stop(time + 0.12);
}

// Delicate Wind-up Antique Music Box
function playMusicBox(dest, midi, time, dur, vel = 0.18, pan = 0, wet = 0.44) {
  const freq = midiToFreq(midi);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(vel, time + 0.005);
  env.gain.exponentialRampToValueAtTime(vel * 0.36, time + 0.16);
  env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

  const oscA = ctx.createOscillator();
  oscA.type = 'sine';
  oscA.frequency.setValueAtTime(freq, time);

  // Subtle detuned twin for crystalline box resonance
  const oscB = ctx.createOscillator();
  const gB = ctx.createGain();
  oscB.type = 'sine';
  oscB.frequency.setValueAtTime(freq * 1.0018, time);
  gB.gain.value = 0.32;

  // Metallic pluck ping (short 5.2x overtone)
  const ping = ctx.createOscillator();
  const gPing = ctx.createGain();
  ping.type = 'sine';
  ping.frequency.setValueAtTime(freq * 5.18, time);
  gPing.gain.setValueAtTime(0.075, time);
  gPing.gain.exponentialRampToValueAtTime(0.0005, time + 0.055);

  oscA.connect(env);
  oscB.connect(gB); gB.connect(env);
  ping.connect(gPing); gPing.connect(env);
  routeVoice(env, dest, pan, wet);

  const end = time + dur + 0.04;
  oscA.start(time); oscA.stop(end);
  oscB.start(time); oscB.stop(end);
  ping.start(time); ping.stop(time + 0.07);
}

// Plucked Fairy Harp / Lute
function playHarp(dest, midi, time, dur, vel = 0.16, pan = -0.25, wet = 0.36) {
  const freq = midiToFreq(midi);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(Math.min(7200, freq * 6.5), time);
  filter.frequency.exponentialRampToValueAtTime(Math.max(480, freq * 1.75), time + Math.min(0.45, dur * 0.7));
  filter.Q.value = 1.2;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(vel, time + 0.008);
  env.gain.exponentialRampToValueAtTime(vel * 0.32, time + Math.min(0.28, dur * 0.45));
  env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

  const osc1 = ctx.createOscillator();
  osc1.type = 'triangle';
  osc1.frequency.setValueAtTime(freq, time);

  const osc2 = ctx.createOscillator();
  const g2 = ctx.createGain();
  osc2.type = 'sawtooth';
  osc2.frequency.setValueAtTime(freq, time);
  g2.gain.value = 0.22;

  osc1.connect(filter);
  osc2.connect(g2); g2.connect(filter);
  filter.connect(env);
  routeVoice(env, dest, pan, wet);

  const end = time + dur + 0.04;
  osc1.start(time); osc1.stop(end);
  osc2.start(time); osc2.stop(end);
}

// Warm Storybook Wooden Flute with Gentle Delayed Vibrato & Soft Breath
function playFlute(dest, midi, time, dur, vel = 0.14, pan = 0.06, wet = 0.35) {
  const freq = midiToFreq(midi);
  const atk = Math.min(0.095, dur * 0.26);
  const rel = Math.min(0.18, dur * 0.32);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(vel, time + atk);
  env.gain.setValueAtTime(vel * 0.9, time + Math.max(atk, dur - rel));
  env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(Math.min(5400, freq * 3.4), time);

  const osc1 = ctx.createOscillator();
  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(freq * 0.996, time);
  osc1.frequency.exponentialRampToValueAtTime(freq, time + 0.045);

  const osc2 = ctx.createOscillator();
  const g2 = ctx.createGain();
  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(freq * 2, time);
  g2.gain.value = 0.075;

  // Soft delayed vibrato on longer notes
  let lfo = null;
  if (dur >= 0.34) {
    lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 5.1;
    lfoGain.gain.setValueAtTime(0.001, time);
    lfoGain.gain.linearRampToValueAtTime(freq * 0.007, time + Math.min(0.24, dur * 0.55));
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);
  }

  // Tiny soft breath puff at attack
  let breath = null;
  if (noiseBuffer) {
    breath = ctx.createBufferSource();
    breath.buffer = noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = clamp(freq * 2.2, 900, 3600);
    bp.Q.value = 2.4;
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.0001, time);
    bg.gain.linearRampToValueAtTime(vel * 0.09, time + 0.025);
    bg.gain.exponentialRampToValueAtTime(0.0001, time + 0.09);
    breath.connect(bp); bp.connect(bg); bg.connect(lp);
  }

  osc1.connect(lp);
  osc2.connect(g2); g2.connect(lp);
  lp.connect(env);
  routeVoice(env, dest, pan, wet);

  const end = time + dur + 0.05;
  osc1.start(time); osc1.stop(end);
  osc2.start(time); osc2.stop(end);
  if (lfo) { lfo.start(time); lfo.stop(end); }
  if (breath) { breath.start(time); breath.stop(time + 0.11); }
}

// Bouncy Wooden Pizzicato Bass
function playPizz(dest, midi, time, dur = 0.28, vel = 0.22, pan = -0.06, wet = 0.14) {
  const freq = midiToFreq(midi);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(Math.min(1800, freq * 5.2), time);
  filter.frequency.exponentialRampToValueAtTime(Math.max(220, freq * 1.5), time + 0.14);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(vel, time + 0.008);
  env.gain.exponentialRampToValueAtTime(vel * 0.25, time + 0.12);
  env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

  const osc1 = ctx.createOscillator();
  osc1.type = 'triangle';
  osc1.frequency.setValueAtTime(freq, time);

  const osc2 = ctx.createOscillator();
  const g2 = ctx.createGain();
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(freq, time);
  g2.gain.value = 0.65;

  osc1.connect(filter);
  osc2.connect(g2); g2.connect(filter);
  filter.connect(env);
  routeVoice(env, dest, pan, wet);

  const end = time + dur + 0.03;
  osc1.start(time); osc1.stop(end);
  osc2.start(time); osc2.stop(end);
}

// Soft Wooden Marimba / Toy Xylophone
function playMarimba(dest, midi, time, dur = 0.24, vel = 0.16, pan = 0.22, wet = 0.2) {
  const freq = midiToFreq(midi);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(vel, time + 0.005);
  env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

  const osc1 = ctx.createOscillator();
  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(freq, time);

  const osc2 = ctx.createOscillator();
  const g2 = ctx.createGain();
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(freq * 4, time);
  g2.gain.setValueAtTime(0.18, time);
  g2.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

  osc1.connect(env);
  osc2.connect(g2); g2.connect(env);
  routeVoice(env, dest, pan, wet);

  const end = time + dur + 0.03;
  osc1.start(time); osc1.stop(end);
  osc2.start(time); osc2.stop(time + 0.06);
}

// Velvet Warm Atelier Pad (Chord Swell)
function playPadChord(dest, midis, time, dur, vel = 0.055, pan = 0, wet = 0.42) {
  const atk = Math.min(0.45, dur * 0.28);
  const rel = Math.min(0.65, dur * 0.35);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(860, time);
  filter.frequency.linearRampToValueAtTime(1180, time + dur * 0.5);
  filter.frequency.linearRampToValueAtTime(760, time + dur);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(vel, time + atk);
  env.gain.setValueAtTime(vel * 0.88, time + Math.max(atk, dur - rel));
  env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

  filter.connect(env);
  routeVoice(env, dest, pan, wet);

  const end = time + dur + 0.06;
  const perNote = 1 / Math.sqrt(midis.length);
  for (let i = 0; i < midis.length; i++) {
    const f = midiToFreq(midis[i]);
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const g = ctx.createGain();
    o1.type = 'triangle';
    o2.type = 'sine';
    o1.frequency.setValueAtTime(f * (i % 2 === 0 ? 0.9985 : 1.0015), time);
    o2.frequency.setValueAtTime(f * (i % 2 === 0 ? 1.0018 : 0.9982), time);
    g.gain.value = 0.5 * perNote;
    o1.connect(g); o2.connect(g); g.connect(filter);
    o1.start(time); o1.stop(end);
    o2.start(time); o2.stop(end);
  }
}

// Subtle Acoustic Percussion & Clockwork Accents
function playPerc(dest, kind, time, vel = 0.08, pan = 0) {
  if (kind === 'tick') {
    // Antique brass clockwork tick
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1750, time);
    osc.frequency.exponentialRampToValueAtTime(620, time + 0.022);
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(vel, time + 0.002);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.032);
    osc.connect(env);
    routeVoice(env, dest, pan, 0.14);
    osc.start(time); osc.stop(time + 0.04);
    return;
  }
  if (kind === 'softDrum') {
    // Warm storybook bodhrán / soft kettle thump
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(142, time);
    osc.frequency.exponentialRampToValueAtTime(66, time + 0.11);
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(vel, time + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.17);
    osc.connect(env);
    routeVoice(env, dest, pan, 0.12);
    osc.start(time); osc.stop(time + 0.19);
    return;
  }
  if (kind === 'brush' && noiseBuffer) {
    // Soft fairy shaker / brush
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 5400;
    hp.Q.value = 1.4;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(vel, time + 0.007);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);
    src.connect(hp); hp.connect(env);
    routeVoice(env, dest, pan, 0.15);
    src.start(time); src.stop(time + 0.07);
    return;
  }
  if (kind === 'chime') {
    // Whisper-soft high starlight triangle chime
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(3136, time);
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(vel, time + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.42);
    osc.connect(env);
    routeVoice(env, dest, pan, 0.55);
    osc.start(time); osc.stop(time + 0.45);
  }
}

/* ==========================================================================
   3. SIX FULL MULTI-BAR STORYBOOK SOUNDTRACK ARRANGEMENTS
   ========================================================================== */

const _ = null; // Rest shorthand

// Helper to parse compact melody arrays: [midi, durSteps] or midi (1 step) or null
function unpack(seq) {
  const out = [];
  for (const item of seq) {
    if (item === null || item === undefined) {
      out.push(null);
    } else if (Array.isArray(item)) {
      out.push({ m: item[0], d: item[1] });
      for (let i = 1; i < item[1]; i++) out.push(null);
    } else {
      out.push({ m: item, d: 1 });
    }
  }
  return out;
}

// 1) TITLE — 「星屑のオルゴール」 (F Major Waltz, 3/4, 16 bars x 6 eighths = 96 steps)
const titleTrack = {
  bpm: 108,
  stepsPerBar: 6,
  bars: 16,
  swing: 0.02,
  chords: [
    [53, 60, 64, 69], // Fmaj7
    [52, 59, 64, 67], // Em7
    [50, 57, 60, 65], // Dm7
    [48, 55, 60, 64], // C6
    [46, 53, 58, 62], // Bbmaj7
    [45, 52, 57, 60], // Am7
    [43, 50, 55, 58], // Gm7
    [48, 55, 58, 62], // C9sus4
    [50, 57, 60, 64], // Dm9
    [45, 52, 57, 60], // Am7
    [46, 53, 58, 62], // Bbmaj7
    [53, 60, 64, 69], // Fmaj7
    [43, 50, 55, 58], // Gm7
    [45, 52, 57, 60], // Am7
    [46, 53, 58, 62], // Bbmaj7
    [48, 55, 58, 64], // C9
  ],
  melody: unpack([
    // A1 (bars 1-4)
    [72,2],[77,2],[76,1],[77,1],  [79,3],[76,1],[74,2],
    [72,2],[74,2],[77,2],         [76,4],[72,2],
    // A2 (bars 5-8)
    [74,2],[77,2],[81,1],[79,1],  [77,2],[76,2],[72,2],
    [74,2],[72,2],[69,2],         [72,4],_,74,
    // B1 (bars 9-12)
    [76,2],[77,2],[81,2],         [79,3],[76,1],[72,2],
    [74,2],[77,2],[82,1],[81,1],  [81,4],[77,2],
    // B2 (bars 13-16)
    [79,2],[77,2],[74,2],         [76,2],[72,2],[69,2],
    [70,2],[74,2],[77,2],         [79,3],[76,2],_,
  ]),
  counter: unpack([
    // Soft flute enters warmly on bars 9-16
    [_,6],[_,6],[_,6],[_,6], [_,6],[_,6],[_,6],[_,6],
    [69,4],[72,2], [72,4],[69,2], [70,4],[74,2], [72,4],[69,2],
    [70,4],[74,2], [72,4],[69,2], [70,4],[74,2], [72,4],[_,2],
  ]),
  step(dest, s, bar, sub, time, stepDur) {
    const chord = this.chords[bar];
    const m = this.melody[s];
    const c = this.counter[s];

    // Velvet pad on bar downbeats
    if (sub === 0) {
      playPadChord(dest, chord, time, stepDur * 6.2, bar >= 8 ? 0.056 : 0.042, 0, 0.45);
    }
    // Waltz harp accompaniment (1 - 2 - 3 rolling)
    if (sub === 0) playHarp(dest, chord[0], time, stepDur * 3.4, 0.145, -0.32, 0.36);
    if (sub === 2) {
      playHarp(dest, chord[1], time, stepDur * 2.4, 0.105, -0.18, 0.36);
      playHarp(dest, chord[2], time + 0.022, stepDur * 2.4, 0.095, -0.06, 0.38);
    }
    if (sub === 4) {
      playHarp(dest, chord[3], time, stepDur * 2.2, 0.095, 0.14, 0.4);
    }
    // Main melody: Music Box in A, warm Celesta + Music Box shimmer in B
    if (m) {
      const dur = stepDur * Math.max(1.8, m.d * 1.15);
      if (bar < 8) {
        playMusicBox(dest, m.m, time, dur, 0.19, 0.12, 0.46);
      } else {
        playCelesta(dest, m.m, time, dur, 0.18, 0.14, 0.42);
        if (sub === 0) playMusicBox(dest, m.m + 12, time + 0.015, stepDur * 2.2, 0.055, 0.35, 0.52);
      }
    }
    // Warm flute counter-voice in B section
    if (c && c.m) {
      playFlute(dest, c.m, time, stepDur * c.d * 0.96, 0.095, -0.15, 0.38);
    }
    // Occasional fairy sparkle chime at section hinges
    if ((bar === 0 || bar === 8 || bar === 12) && sub === 0) {
      playPerc(dest, 'chime', time + 0.03, 0.032, 0.42);
    }
  }
};

// 2) LAB — 「ゆめいろトイラボの午後」 (G Major Cozy Workshop, 4/4, 114 BPM, 16 bars x 8 eighths = 128 steps)
const labTrack = {
  bpm: 114,
  stepsPerBar: 8,
  bars: 16,
  swing: 0.025,
  chords: [
    [55, 59, 62, 66], // Gmaj7
    [54, 57, 62, 66], // D/F#
    [52, 55, 59, 62], // Em7
    [47, 54, 57, 62], // Bm7
    [48, 55, 59, 64], // Cmaj7
    [47, 55, 59, 62], // G/B
    [45, 52, 55, 60], // Am7
    [50, 57, 60, 66], // D7
    [48, 55, 59, 64], // Cmaj7
    [47, 54, 57, 62], // Bm7
    [45, 52, 55, 60], // Am7
    [55, 59, 62, 66], // Gmaj7
    [48, 55, 59, 64], // Cmaj7
    [47, 54, 57, 62], // Bm7
    [45, 52, 55, 60], // Am7
    [50, 57, 60, 64], // D9sus4
  ],
  melody: unpack([
    // A1 (bars 1-4): cheerful singing workshop theme
    [71,2],74,[79,2],78,76,74,   [74,3],71,[69,2],_,71,
    [71,2],74,[76,2],74,71,69,   [71,4],[_,2],71,74,
    // A2 (bars 5-8)
    [76,2],79,[78,2],74,76,79,   [74,3],71,[67,2],_,69,
    [71,2],72,[74,2],72,71,69,   [74,4],[_,2],71,74,
    // B1 (bars 9-12): curious, playful celesta-led bridge
    [76,2],74,[72,2],74,76,79,   [78,3],74,[71,2],_,74,
    [72,2],74,[76,2],74,72,71,   [74,4],[_,2],71,74,
    // B2 (bars 13-16): warm lift and gentle turnaround
    [76,2],79,[81,2],79,76,74,   [78,2],74,[71,2],_,74,71,
    [72,2],71,[69,2],71,72,76,   [74,5],[_,3],
  ]),
  step(dest, s, bar, sub, time, stepDur) {
    const chord = this.chords[bar];
    const m = this.melody[s];

    // Warm pad every 2 bars (or every bar in B)
    if (sub === 0) {
      playPadChord(dest, chord, time, stepDur * 8.1, bar >= 8 ? 0.044 : 0.032, 0, 0.36);
    }
    // Bouncy pizzicato walking bass
    if (sub === 0) playPizz(dest, chord[0] - 12, time, stepDur * 2.2, 0.21, -0.08, 0.14);
    if (sub === 4) playPizz(dest, chord[1] - 12, time, stepDur * 1.9, 0.16, -0.04, 0.14);
    if (sub === 7 && bar % 2 === 1) playPizz(dest, chord[0] - 10, time, stepDur * 1.2, 0.11, -0.06, 0.12);

    // Gentle harp offbeats (2 & 4) + rolling chord shimmer
    if (sub === 2 || sub === 6) {
      playHarp(dest, chord[1], time, stepDur * 2.1, 0.095, -0.26, 0.32);
      playHarp(dest, chord[2], time + 0.018, stepDur * 2.1, 0.085, -0.14, 0.34);
    }
    if (sub === 5 && bar % 2 === 0) {
      playHarp(dest, chord[3], time, stepDur * 1.8, 0.075, 0.24, 0.34);
    }

    // Playful wooden marimba motif in B section
    if (bar >= 8 && (sub === 1 || sub === 5)) {
      playMarimba(dest, chord[sub === 1 ? 2 : 3] + 12, time, stepDur * 1.3, 0.075, 0.28, 0.2);
    }

    // Main melody: warm wooden flute in A, sparkling celesta + soft flute in B
    if (m) {
      const dur = stepDur * Math.max(1.25, m.d * 0.94);
      if (bar < 8) {
        playFlute(dest, m.m, time, dur, 0.135, 0.04, 0.34);
        if (sub === 0 || sub === 4) {
          playCelesta(dest, m.m, time, stepDur * 2.2, 0.085, 0.22, 0.38);
        }
      } else {
        playCelesta(dest, m.m, time, stepDur * Math.max(1.6, m.d * 1.05), 0.165, 0.12, 0.38);
        if (m.d >= 2) playFlute(dest, m.m - 12, time, dur, 0.065, -0.12, 0.32);
      }
    }

    // Delicate antique clockwork tick-tock & whisper shaker
    if (sub === 2 || sub === 6) playPerc(dest, 'tick', time, 0.032, 0.34);
    if (sub === 4 && bar % 2 === 1) playPerc(dest, 'brush', time, 0.022, -0.3);
  }
};

// 3) RITUAL — 「夢紡ぎの儀式」 (Eb Major / C Minor 6/8 Luminous Cradle, 16 bars x 6 eighths = 96 steps)
const ritualTrack = {
  bpm: 96,
  stepsPerBar: 6,
  bars: 16,
  swing: 0,
  chords: [
    [48, 55, 58, 62, 63], // Cm9
    [44, 51, 55, 58, 63], // Abmaj9
    [51, 55, 58, 62, 67], // Ebmaj7
    [46, 53, 58, 60, 65], // Bbadd9
    [41, 48, 53, 56, 60], // Fm7
    [48, 55, 58, 63, 67], // Cm7
    [44, 51, 56, 60, 63], // Abmaj7
    [46, 53, 56, 60, 65], // Bb9sus4
    [44, 51, 55, 60, 63], // Abmaj7
    [46, 53, 58, 62, 67], // Bb6
    [43, 50, 55, 58, 62], // Gm7
    [48, 55, 58, 62, 67], // Cm9
    [41, 48, 53, 56, 62], // Fm6/9
    [43, 50, 55, 58, 62], // Gm7
    [44, 51, 55, 60, 63], // Abmaj7
    [46, 53, 56, 60, 65], // Bb9sus4
  ],
  melody: unpack([
    // A1 (bars 1-4): luminous starlight bell theme
    [79,3],[77,1],[75,2],  [74,3],[72,1],[70,2],
    [74,3],[75,1],[79,2],  [77,5],_,
    // A2 (bars 5-8)
    [80,3],[79,1],[77,2],  [75,3],[74,1],[72,2],
    [75,3],[74,1],[72,2],  [74,5],_,
    // B1 (bars 9-12): soaring mystical lift
    [80,2],[79,2],[75,2],  [77,3],[79,1],[82,2],
    [82,3],[79,1],[77,2],  [75,4],[74,2],
    // B2 (bars 13-16)
    [77,2],[79,2],[80,2],  [79,2],[77,2],[74,2],
    [75,3],[74,1],[72,2],  [74,5],_,
  ]),
  step(dest, s, bar, sub, time, stepDur) {
    const chord = this.chords[bar];
    const m = this.melody[s];

    // Deep luminous velvet pad
    if (sub === 0) {
      playPadChord(dest, chord.slice(0, 4), time, stepDur * 6.4, 0.062, 0, 0.5);
    }
    // Continuous 6/8 flowing fairy harp ripple (0-1-2-3-4-2)
    const arpIdx = [0, 1, 2, 3, 4, 2][sub];
    const pan = -0.34 + sub * 0.13;
    playHarp(dest, chord[arpIdx], time, stepDur * 3.1, sub === 0 ? 0.135 : 0.095, pan, 0.44);

    // Ethereal celesta + flute melody
    if (m) {
      const dur = stepDur * Math.max(2.1, m.d * 1.15);
      playCelesta(dest, m.m, time, dur, 0.165, 0.14, 0.48);
      if (m.d >= 3 || bar >= 8) {
        playFlute(dest, m.m - 12, time + 0.015, stepDur * m.d * 0.96, 0.09, -0.14, 0.45);
      }
    }
    // Starlight music-box dust on high beats
    if (sub === 3 && bar % 2 === 1) {
      playMusicBox(dest, chord[4] + 12, time, stepDur * 2.8, 0.07, 0.36, 0.56);
    }
    if (sub === 0 && bar % 4 === 0) {
      playPerc(dest, 'chime', time + 0.02, 0.036, -0.38);
    }
  }
};

// 4) MAP — 「こんぺいとうの旅路」 (D Major Storybook Adventure, 4/4, 126 BPM, 16 bars x 8 eighths = 128 steps)
const mapTrack = {
  bpm: 126,
  stepsPerBar: 8,
  bars: 16,
  swing: 0.02,
  chords: [
    [50, 57, 61, 66], // Dmaj7
    [49, 57, 61, 64], // A/C#
    [47, 54, 57, 62], // Bm7
    [42, 49, 54, 57], // F#m7
    [43, 50, 54, 59], // Gmaj7
    [42, 50, 54, 57], // D/F#
    [40, 47, 50, 55], // Em7
    [45, 52, 55, 61], // A7
    [43, 50, 54, 59], // Gmaj7
    [45, 52, 57, 61], // A6
    [42, 49, 54, 57], // F#m7
    [47, 54, 57, 62], // Bm7
    [40, 47, 50, 55], // Em7
    [42, 49, 54, 57], // F#m7
    [43, 50, 54, 59], // Gmaj7
    [45, 52, 55, 59], // A9sus4
  ],
  melody: unpack([
    // A1 (bars 1-4): breezy adventure motif
    [74,2],76,[78,2],76,74,73,   [76,3],73,[69,2],_,73,
    [74,2],73,[71,2],74,78,76,   [73,4],[_,2],69,71,
    // A2 (bars 5-8)
    [71,2],74,[79,2],78,76,74,   [78,3],74,[69,2],_,71,
    [71,2],73,[74,2],76,78,76,   [76,4],[_,2],73,74,
    // B1 (bars 9-12): sparkling discovery soar
    [79,2],78,[76,2],74,76,79,   [81,3],76,[73,2],_,76,
    [78,2],76,[73,2],74,76,78,   [74,4],[_,2],71,73,
    // B2 (bars 13-16)
    [74,2],76,[79,2],76,74,71,   [73,2],76,[78,2],_,76,74,
    [79,2],78,[76,2],74,73,71,   [73,4],[76,2],[_,2],
  ]),
  step(dest, s, bar, sub, time, stepDur) {
    const chord = this.chords[bar];
    const m = this.melody[s];

    if (sub === 0) {
      playPadChord(dest, chord, time, stepDur * 8, 0.036, 0, 0.3);
    }
    // Jaunty travelling bass (pizzicato)
    if (sub === 0) playPizz(dest, chord[0], time, stepDur * 1.8, 0.22, -0.1, 0.12);
    if (sub === 3) playPizz(dest, chord[1], time, stepDur * 1.4, 0.14, -0.06, 0.12);
    if (sub === 4) playPizz(dest, chord[0], time, stepDur * 1.8, 0.18, -0.08, 0.12);
    if (sub === 6) playPizz(dest, chord[1], time, stepDur * 1.4, 0.15, -0.04, 0.12);

    // Crisp harp chords on offbeats
    if (sub === 2 || sub === 6) {
      playHarp(dest, chord[1], time, stepDur * 1.9, 0.1, -0.24, 0.28);
      playHarp(dest, chord[2], time + 0.015, stepDur * 1.9, 0.09, -0.1, 0.28);
    }
    // Playful marimba rhythmic sprinkles
    if (sub === 1 || sub === 5) {
      playMarimba(dest, chord[sub === 1 ? 2 : 3] + 12, time, stepDur * 1.2, 0.085, 0.26, 0.2);
    }

    // Spirited flute melody + celesta sparkle highlights
    if (m) {
      const dur = stepDur * Math.max(1.2, m.d * 0.92);
      playFlute(dest, m.m, time, dur, 0.145, 0.05, 0.32);
      if (bar >= 8 || sub === 0) {
        playCelesta(dest, m.m, time, stepDur * 2.0, 0.095, 0.22, 0.35);
      }
    }

    // Light storybook marching/walking pulse
    if (sub === 0 || sub === 4) playPerc(dest, 'softDrum', time, sub === 0 ? 0.11 : 0.075, -0.18);
    if (sub === 2 || sub === 6) playPerc(dest, 'brush', time, 0.036, 0.28);
  }
};

// 5) SALON — 「ベルベットのお手入れ時間」 (C Major Chamber Waltz, 3/4, 94 BPM, 16 bars x 6 eighths = 96 steps)
const salonTrack = {
  bpm: 94,
  stepsPerBar: 6,
  bars: 16,
  swing: 0.015,
  chords: [
    [48, 55, 59, 64], // Cmaj7
    [45, 52, 55, 59], // Am9
    [41, 48, 52, 57], // Fmaj7
    [43, 50, 55, 59], // G6
    [40, 47, 52, 55], // Em7
    [45, 52, 55, 60], // Am7
    [50, 57, 60, 64], // Dm9
    [43, 50, 53, 57], // G9sus4
    [41, 48, 52, 57], // Fmaj7
    [43, 50, 53, 59], // G7
    [40, 47, 50, 55], // Em7
    [45, 52, 55, 60], // Am7
    [50, 57, 60, 64], // Dm9
    [40, 47, 52, 55], // Em7
    [41, 48, 52, 57], // Fmaj7
    [43, 50, 55, 59], // G6
  ],
  melody: unpack([
    // A1 (bars 1-4)
    [76,3],[74,1],[72,2],  [71,3],[69,1],[67,2],
    [69,2],[72,2],[76,2],  [74,5],_,
    // A2 (bars 5-8)
    [71,2],[74,2],[76,2],  [72,3],[71,1],[69,2],
    [72,2],[74,2],[76,2],  [74,5],_,
    // B1 (bars 9-12)
    [77,2],[76,2],[72,2],  [74,3],[71,1],[67,2],
    [76,2],[74,2],[71,2],  [72,4],[69,2],
    // B2 (bars 13-16)
    [74,2],[72,2],[69,2],  [71,2],[74,2],[76,2],
    [77,2],[76,2],[72,2],  [74,5],_,
  ]),
  step(dest, s, bar, sub, time, stepDur) {
    const chord = this.chords[bar];
    const m = this.melody[s];

    if (sub === 0) {
      playPadChord(dest, chord, time, stepDur * 6.3, 0.048, 0, 0.45);
    }
    // Tender chamber harp arpeggio
    if (sub === 0) playHarp(dest, chord[0], time, stepDur * 3.6, 0.13, -0.28, 0.4);
    if (sub === 2) playHarp(dest, chord[1], time, stepDur * 2.6, 0.095, -0.12, 0.4);
    if (sub === 3) playHarp(dest, chord[2], time, stepDur * 2.4, 0.09, 0.05, 0.42);
    if (sub === 4) playHarp(dest, chord[3], time, stepDur * 2.4, 0.085, 0.2, 0.42);

    if (m) {
      const dur = stepDur * Math.max(2.0, m.d * 1.15);
      if (bar < 8) {
        playMusicBox(dest, m.m, time, dur, 0.165, 0.14, 0.46);
      } else {
        playCelesta(dest, m.m, time, dur, 0.16, 0.1, 0.42);
        playFlute(dest, m.m - 12, time + 0.02, stepDur * m.d * 0.92, 0.075, -0.15, 0.4);
      }
    }
  }
};

// 6) CONTEST — 「星灯りのパレード」 (Bb Major Royal Showcase, 4/4, 128 BPM, 16 bars x 8 eighths = 128 steps)
const contestTrack = {
  bpm: 128,
  stepsPerBar: 8,
  bars: 16,
  swing: 0.02,
  chords: [
    [46, 53, 58, 62], // Bbmaj7
    [45, 53, 57, 60], // F/A
    [43, 50, 55, 58], // Gm7
    [50, 57, 60, 65], // Dm7
    [51, 55, 58, 62], // Ebmaj7
    [50, 53, 58, 62], // Bb/D
    [48, 55, 58, 63], // Cm7
    [45, 53, 57, 63], // F7
    [51, 55, 58, 62], // Ebmaj7
    [45, 53, 57, 62], // F6
    [50, 57, 60, 65], // Dm7
    [43, 50, 55, 58], // Gm7
    [48, 55, 58, 63], // Cm7
    [50, 57, 60, 65], // Dm7
    [51, 55, 58, 62], // Ebmaj7
    [45, 53, 58, 60], // F9sus4
  ],
  melody: unpack([
    // A1 (bars 1-4): sparkling royal showcase
    [70,2],74,[77,2],79,77,74,   [77,3],72,[69,2],_,72,
    [74,2],72,[70,2],74,77,79,   [77,4],[_,2],70,74,
    // A2 (bars 5-8)
    [75,2],79,[82,2],79,77,75,   [77,3],74,[70,2],_,74,
    [75,2],74,[72,2],74,75,77,   [77,4],[_,2],74,77,
    // B1 (bars 9-12)
    [79,2],77,[75,2],74,75,79,   [81,3],77,[72,2],_,77,
    [77,2],74,[72,2],74,77,79,   [74,4],[_,2],70,72,
    // B2 (bars 13-16)
    [75,2],77,[79,2],77,75,72,   [74,2],77,[81,2],_,79,77,
    [79,2],77,[75,2],74,72,70,   [72,3],[77,3],[_,2],
  ]),
  step(dest, s, bar, sub, time, stepDur) {
    const chord = this.chords[bar];
    const m = this.melody[s];

    if (sub === 0) {
      playPadChord(dest, chord, time, stepDur * 7.8, 0.04, 0, 0.3);
    }
    if (sub === 0) playPizz(dest, chord[0], time, stepDur * 1.8, 0.22, -0.08, 0.12);
    if (sub === 4) playPizz(dest, chord[1], time, stepDur * 1.8, 0.18, -0.04, 0.12);
    if (sub === 2 || sub === 6) {
      playHarp(dest, chord[1], time, stepDur * 1.7, 0.1, -0.22, 0.28);
      playHarp(dest, chord[3], time + 0.015, stepDur * 1.7, 0.095, 0.2, 0.28);
    }
    if (sub === 1 || sub === 5) {
      playMarimba(dest, chord[2] + 12, time, stepDur * 1.1, 0.095, 0.24, 0.18);
    }
    if (m) {
      const dur = stepDur * Math.max(1.25, m.d * 0.92);
      playCelesta(dest, m.m, time, stepDur * Math.max(1.5, m.d), 0.165, 0.12, 0.36);
      playFlute(dest, m.m, time, dur, 0.115, -0.08, 0.3);
    }
    if (sub === 0 || sub === 4) playPerc(dest, 'softDrum', time, sub === 0 ? 0.12 : 0.085, -0.14);
    if (sub === 2 || sub === 6) playPerc(dest, 'brush', time, 0.042, 0.26);
    if ((bar === 0 || bar === 8) && sub === 0) playPerc(dest, 'chime', time + 0.02, 0.042, 0.35);
  }
};

const tracks = {
  title: titleTrack,
  lab: labTrack,
  ritual: ritualTrack,
  map: mapTrack,
  salon: salonTrack,
  contest: contestTrack,
};

/* ==========================================================================
   4. LOOKAHEAD SCHEDULER & CROSSFADE CONTROLLER
   ========================================================================== */

function stopActiveTrack(fadeOut = 0.35) {
  if (schedulerTimer) {
    clearInterval(schedulerTimer);
    schedulerTimer = null;
  }
  isPlaying = false;
  if (activeTrackGain && ctx) {
    const old = activeTrackGain;
    activeTrackGain = null;
    const now = ctx.currentTime;
    try {
      old.gain.cancelScheduledValues(now);
      old.gain.setValueAtTime(Math.max(0.0001, old.gain.value), now);
      old.gain.exponentialRampToValueAtTime(0.0001, now + fadeOut);
      setTimeout(() => { try { old.disconnect(); } catch {} }, Math.ceil((fadeOut + 0.12) * 1000));
    } catch {}
  }
}

function scheduleTick() {
  if (!ctx || !isPlaying || !activeTrackGain || document.hidden || ctx.state !== 'running') return;
  const track = tracks[currentTrack] ?? tracks.lab;
  const totalSteps = track.bars * track.stepsPerBar;
  const baseStepDur = 60 / track.bpm / 2; // eighth-note duration

  // Guard against clock jump after pause/sleep
  if (nextStepTime < ctx.currentTime - 0.25) {
    nextStepTime = ctx.currentTime + 0.06;
  }

  while (nextStepTime < ctx.currentTime + SCHEDULE_AHEAD_S) {
    const s = stepIndex % totalSteps;
    const bar = Math.floor(s / track.stepsPerBar);
    const sub = s % track.stepsPerBar;
    const swingOffset = (sub % 2 === 1 ? (track.swing || 0) * baseStepDur : 0);
    track.step(activeTrackGain, s, bar, sub, nextStepTime + swingOffset, baseStepDur);
    nextStepTime += baseStepDur;
    stepIndex = (stepIndex + 1) % totalSteps;
  }
}

function startTrack(trackId) {
  stopActiveTrack(0.38);
  if (!ctx || !bgmBus) return;
  currentTrack = tracks[trackId] ? trackId : 'lab';
  stepIndex = 0;
  nextStepTime = ctx.currentTime + 0.07;

  const trackGain = ctx.createGain();
  trackGain.gain.setValueAtTime(0.0001, ctx.currentTime);
  trackGain.gain.linearRampToValueAtTime(1.0, ctx.currentTime + 0.28);
  trackGain.connect(bgmBus);
  activeTrackGain = trackGain;
  isPlaying = true;

  scheduleTick();
  schedulerTimer = setInterval(scheduleTick, LOOKAHEAD_MS);
}

/* ==========================================================================
   5. PUBLIC API: wake / music / sound
   ========================================================================== */

export function wake() {
  if (!initGraph()) return;
  if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
    ctx.resume().then(() => {
      if (isPlaying) {
        nextStepTime = ctx.currentTime + 0.06;
        scheduleTick();
      }
    }).catch(() => {});
  }
}

export function music(screen, settings = currentSettings) {
  currentSettings = { ...currentSettings, ...settings };
  const targetTrack = tracks[screen] ? screen : 'lab';
  if (!ctx) {
    currentTrack = targetTrack;
    return;
  }

  const now = ctx.currentTime;
  const muted = currentSettings.mute || !currentSettings.music;

  if (muted) {
    bgmBus.gain.cancelScheduledValues(now);
    bgmBus.gain.setTargetAtTime(0.0001, now, 0.06);
    currentTrack = targetTrack;
    stopActiveTrack(0.24);
    return;
  }

  const targetGain = gainCurve(currentSettings.music, 0.72);
  bgmBus.gain.cancelScheduledValues(now);
  bgmBus.gain.setTargetAtTime(targetGain, now, 0.08);

  // If already playing this exact track, keep phrase seamless (no restart on volume drag!)
  if (isPlaying && currentTrack === targetTrack) return;

  startTrack(targetTrack);
}

/* ==========================================================================
   6. TAILORED STORYBOOK SOUND EFFECTS
   ========================================================================== */

function playParchmentNoise(dest, time, dur = 0.11, vel = 0.14) {
  if (!noiseBuffer) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(1500, time);
  bp.frequency.exponentialRampToValueAtTime(3400, time + dur);
  bp.Q.value = 1.1;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(vel, time + 0.022);
  env.gain.exponentialRampToValueAtTime(0.0001, time + dur);
  src.connect(bp); bp.connect(env);
  routeVoice(env, dest, 0.05, 0.16);
  src.start(time); src.stop(time + dur + 0.02);
}

export function sound(type, settings = currentSettings) {
  currentSettings = { ...currentSettings, ...settings };
  if (!ctx || !sfxBus || currentSettings.mute || !currentSettings.sfx || ctx.state !== 'running') return;

  const now = ctx.currentTime;
  sfxBus.gain.cancelScheduledValues(now);
  sfxBus.gain.setTargetAtTime(gainCurve(currentSettings.sfx, 0.85), now, 0.02);

  const t = now + 0.005;

  switch (type) {
    case 'tap': {
      // Soft antique wooden/brass click + delicate warm bell overtone
      playMarimba(sfxBus, 79, t, 0.09, 0.24, 0, 0.12);
      playMusicBox(sfxBus, 86, t + 0.008, 0.14, 0.11, 0.12, 0.22);
      break;
    }
    case 'cancel': {
      // Gentle descending velvet tap
      playMarimba(sfxBus, 71, t, 0.1, 0.2, -0.06, 0.12);
      playMarimba(sfxBus, 67, t + 0.045, 0.12, 0.16, -0.1, 0.14);
      break;
    }
    case 'notice': {
      // Soft muted wood double-knock
      playMarimba(sfxBus, 62, t, 0.09, 0.22, 0, 0.08);
      playMarimba(sfxBus, 60, t + 0.07, 0.11, 0.18, 0, 0.08);
      break;
    }
    case 'page': {
      // Grimoire parchment turn + whisper bell
      playParchmentNoise(sfxBus, t, 0.13, 0.18);
      playHarp(sfxBus, 76, t + 0.03, 0.22, 0.12, 0.14, 0.28);
      break;
    }
    case 'slot': {
      // Sparkling crystal placement chime
      playCelesta(sfxBus, 79, t, 0.24, 0.22, -0.12, 0.34);
      playMusicBox(sfxBus, 86, t + 0.05, 0.34, 0.2, 0.16, 0.42);
      break;
    }
    case 'step': {
      // Light whimsical compass click + buoyant footstep
      playPerc(sfxBus, 'tick', t, 0.12, -0.15);
      playPizz(sfxBus, 62, t + 0.015, 0.14, 0.2, 0.05, 0.15);
      playMarimba(sfxBus, 74, t + 0.055, 0.16, 0.18, 0.15, 0.2);
      break;
    }
    case 'gather': {
      // Crisp sparkling discovery chime
      playMarimba(sfxBus, 74, t, 0.18, 0.22, -0.14, 0.22);
      playCelesta(sfxBus, 81, t + 0.065, 0.36, 0.24, 0.14, 0.38);
      playMusicBox(sfxBus, 86, t + 0.125, 0.42, 0.16, 0.28, 0.44);
      break;
    }
    case 'repair': {
      // Antique clockwork clicks followed by golden restorative chord
      playPerc(sfxBus, 'tick', t, 0.15, -0.2);
      playPerc(sfxBus, 'tick', t + 0.085, 0.15, 0.2);
      [67, 71, 74, 79, 83].forEach((m, i) => {
        playHarp(sfxBus, m, t + 0.17 + i * 0.055, 0.58, 0.2, -0.25 + i * 0.12, 0.38);
      });
      playCelesta(sfxBus, 86, t + 0.44, 0.72, 0.22, 0.18, 0.46);
      break;
    }
    case 'craft': {
      // Crystalline vial shimmer + bright completion ping
      [72, 76, 79, 84].forEach((m, i) => {
        playMusicBox(sfxBus, m, t + i * 0.055, 0.4, 0.19, -0.22 + i * 0.15, 0.42);
      });
      playCelesta(sfxBus, 88, t + 0.24, 0.65, 0.22, 0.1, 0.48);
      break;
    }
    case 'care': {
      // Heartwarming rising harp & celesta affection motif
      [69, 72, 76, 81].forEach((m, i) => {
        playHarp(sfxBus, m, t + i * 0.06, 0.52, 0.2, -0.2 + i * 0.14, 0.4);
      });
      playCelesta(sfxBus, 84, t + 0.26, 0.7, 0.24, 0.12, 0.48);
      break;
    }
    case 'rest': {
      // Peaceful twilight music-box lullaby resolve
      [76, 74, 71, 72].forEach((m, i) => {
        playMusicBox(sfxBus, m, t + i * 0.13, 0.65, 0.2, -0.18 + i * 0.12, 0.48);
      });
      playPadChord(sfxBus, [60, 64, 67, 71], t + 0.14, 0.95, 0.09, 0, 0.5);
      break;
    }
    case 'toy': {
      // Nostalgic antique wind-up toybox discovery phrase!
      [74, 78, 81, 86, 85, 86].forEach((m, i) => {
        const dt = [0, 0.09, 0.18, 0.29, 0.41, 0.5][i];
        playMusicBox(sfxBus, m, t + dt, i === 5 ? 0.9 : 0.42, 0.24, -0.24 + i * 0.1, 0.5);
      });
      playHarp(sfxBus, 62, t + 0.29, 0.85, 0.18, -0.2, 0.4);
      playPerc(sfxBus, 'chime', t + 0.51, 0.09, 0.3);
      break;
    }
    case 'awaken': {
      // Swirling 1.8s magical harp glissando + rising bell crescendo for awakening cinematic
      const sweep = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88, 91];
      sweep.forEach((m, i) => {
        const dt = i * 0.095;
        playHarp(sfxBus, m, t + dt, 0.72, 0.15 + i * 0.008, -0.4 + (i / sweep.length) * 0.8, 0.48);
        if (i % 2 === 1) {
          playMusicBox(sfxBus, m + 12, t + dt + 0.03, 0.55, 0.11, 0.35 - (i / sweep.length) * 0.7, 0.54);
        }
      });
      playPadChord(sfxBus, [60, 67, 71, 76], t + 0.15, 1.8, 0.11, 0, 0.55);
      playCelesta(sfxBus, 84, t + 1.38, 0.95, 0.28, 0, 0.52);
      playCelesta(sfxBus, 91, t + 1.44, 1.0, 0.22, 0.25, 0.56);
      playPerc(sfxBus, 'chime', t + 1.4, 0.11, -0.2);
      break;
    }
    case 'magic': {
      // Luminous starlight chord flourish
      [67, 72, 76, 79, 84].forEach((m, i) => {
        playHarp(sfxBus, m, t + i * 0.055, 0.65, 0.2, -0.28 + i * 0.14, 0.42);
      });
      playCelesta(sfxBus, 84, t + 0.24, 0.82, 0.26, 0.08, 0.48);
      playMusicBox(sfxBus, 88, t + 0.32, 0.85, 0.2, 0.24, 0.52);
      playPerc(sfxBus, 'chime', t + 0.26, 0.075, -0.22);
      break;
    }
    case 'rare': {
      // Grand radiant celestial fanfare (4★+ / Evolution / Dream Fusion / Ending)
      playPadChord(sfxBus, [60, 64, 67, 71, 74], t, 1.75, 0.12, 0, 0.55);
      [60, 64, 67, 71, 72, 76, 79, 83, 84].forEach((m, i) => {
        playHarp(sfxBus, m, t + i * 0.055, 0.82, 0.19, -0.38 + i * 0.095, 0.46);
      });
      playCelesta(sfxBus, 79, t + 0.36, 0.9, 0.25, -0.15, 0.5);
      playCelesta(sfxBus, 84, t + 0.48, 1.15, 0.28, 0.12, 0.52);
      playCelesta(sfxBus, 88, t + 0.56, 1.15, 0.24, -0.22, 0.54);
      playMusicBox(sfxBus, 91, t + 0.64, 1.25, 0.22, 0.3, 0.58);
      playFlute(sfxBus, 84, t + 0.48, 1.1, 0.16, 0, 0.46);
      playPerc(sfxBus, 'chime', t + 0.5, 0.1, 0.25);
      playPerc(sfxBus, 'chime', t + 0.68, 0.085, -0.3);
      break;
    }
    case 'goal': {
      // Triumphant, heartwarming storybook resolution fanfare
      playPadChord(sfxBus, [65, 69, 72, 76], t + 0.28, 1.35, 0.11, 0, 0.5);
      const notes = [
        [69, 0.0, 0.28],
        [72, 0.1, 0.28],
        [76, 0.2, 0.32],
        [77, 0.32, 0.85],
        [81, 0.42, 0.95],
        [84, 0.52, 1.15],
      ];
      notes.forEach(([m, dt, dur], i) => {
        playCelesta(sfxBus, m, t + dt, dur, 0.24, -0.22 + i * 0.09, 0.46);
        if (i >= 3) playHarp(sfxBus, m - 12, t + dt, dur, 0.18, 0.22 - i * 0.08, 0.4);
      });
      playFlute(sfxBus, 81, t + 0.34, 0.92, 0.15, 0, 0.42);
      playPerc(sfxBus, 'chime', t + 0.54, 0.095, 0.3);
      break;
    }
    case 'reward': {
      // Crisp wax-seal thump + joyful golden reward chimes
      playPerc(sfxBus, 'softDrum', t, 0.18, 0);
      [74, 78, 81, 86].forEach((m, i) => {
        playCelesta(sfxBus, m, t + 0.06 + i * 0.065, 0.52, 0.22, -0.2 + i * 0.14, 0.44);
      });
      playPerc(sfxBus, 'chime', t + 0.28, 0.08, 0.24);
      break;
    }
    default: {
      playMarimba(sfxBus, 76, t, 0.12, 0.2, 0, 0.15);
    }
  }
}
