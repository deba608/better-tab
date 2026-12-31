// Sounds to focus to, made on the spot: nothing is downloaded or streamed.
const LONG = 6; // seconds before it repeats
/** kind → fills a stretch of samples. Rain, waves and a fire are all noise, shaped. */
const MAKE = {
  rain(out, rate) {
    for (let i = 0; i < out.length; i++) out[i] = (Math.random() * 2 - 1) * 0.16;
    for (let n = 0; n < 420; n++) { // drops close by
      const at = Math.random() * out.length | 0, f = 900 + Math.random() * 2600, v = 0.05 + Math.random() * 0.13, len = rate * 0.018;
      for (let i = 0; i < len; i++) out[(at + i) % out.length] += Math.sin((i / rate) * f * 6.28) * v * (1 - i / len) ** 2;
    }
  },
  waves(out) { brown(out, 0.9); },
  deep(out) { brown(out, 1); },
  fire(out, rate) {
    brown(out, 0.55);
    for (let n = 0; n < 60; n++) { // crackles
      const at = Math.random() * out.length | 0, v = 0.12 + Math.random() * 0.5, len = rate * (0.002 + Math.random() * 0.007);
      for (let i = 0; i < len; i++) out[(at + i) % out.length] += (Math.random() * 2 - 1) * v * (1 - i / len) ** 3;
    }
  },
};
function brown(out, v) {
  let x = 0;
  const all = new Float32Array(out.length * 1.1 | 0), over = all.length - out.length;
  for (let i = 0; i < all.length; i++) { x = (x + 0.02 * (Math.random() * 2 - 1)) / 1.02; all[i] = x * 3.5 * v; }
  for (let i = 0; i < out.length; i++) out[i] = i < over ? all[i] * (i / over) + all[out.length + i] * (1 - i / over) : all[i]; // its end runs into its start
}
const PASS = { rain: ['highpass', 500], waves: ['lowpass', 520], deep: ['lowpass', 260], fire: ['lowpass', 5200] };

let ctx = null, now = null, playing = '';
function drop() {
  if (!now) return;
  const { gain, src, lfo } = now, t = ctx.currentTime;
  gain.gain.cancelScheduledValues(t); gain.gain.setTargetAtTime(0, t, 0.25);
  src.stop(t + 1.4); lfo?.stop(t + 1.4);
  now = null;
}
/** Plays a kind ('' for none) at a volume from 0 to 1. It fades from one to the next. */
export function sound(kind, vol = 0.6) {
  if (!MAKE[kind]) kind = '';
  if (!kind) { drop(); playing = ''; if (ctx) { const c = ctx; setTimeout(() => { if (!playing) c.suspend(); }, 1500); } return; }
  ctx ||= new AudioContext();
  ctx.resume();
  if (kind === playing && now) { now.gain.gain.setTargetAtTime(vol * vol * 0.9, ctx.currentTime, 0.08); return; }
  drop(); playing = kind;
  const buf = ctx.createBuffer(2, ctx.sampleRate * LONG, ctx.sampleRate), src = ctx.createBufferSource(), pass = ctx.createBiquadFilter(), gain = ctx.createGain();
  for (let c = 0; c < 2; c++) MAKE[kind](buf.getChannelData(c), ctx.sampleRate);
  src.buffer = buf; src.loop = true;
  [pass.type, pass.frequency.value] = PASS[kind];
  gain.gain.value = 0; gain.gain.setTargetAtTime(vol * vol * 0.9, ctx.currentTime, 0.5);
  let lfo = null, out = pass;
  if (kind === 'waves') { // in and out, about every nine seconds
    const swell = ctx.createGain(), depth = ctx.createGain();
    lfo = ctx.createOscillator(); lfo.frequency.value = 0.11; swell.gain.value = 0.62; depth.gain.value = 0.42;
    lfo.connect(depth); depth.connect(swell.gain); pass.connect(swell); out = swell; lfo.start();
  }
  src.connect(pass); out.connect(gain); gain.connect(ctx.destination); src.start();
  now = { gain, src, lfo };
}
