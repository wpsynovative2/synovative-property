/** A soft paper sound for a page turn, made in the browser from filtered noise, so there is no sound file to load. */
let ctx: AudioContext | null = null;

export function rustle(volume = 0.5) {
  if (typeof window === "undefined") return;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  const t = ctx.currentTime, d = 0.62, rate = ctx.sampleRate, n = Math.floor(rate * d);
  // noise that crackles a little, the way a sheet of coated paper does
  const buf = ctx.createBuffer(1, n, rate), data = buf.getChannelData(0);
  let grain = 0;
  for (let i = 0; i < n; i++) {
    if (i % 90 === 0) grain = 0.55 + Math.random() * 0.45;
    data[i] = (Math.random() * 2 - 1) * grain;
  }
  const src = ctx.createBufferSource(); src.buffer = buf;
  const band = ctx.createBiquadFilter(); band.type = "bandpass"; band.Q.value = 0.7;
  band.frequency.setValueAtTime(900, t); band.frequency.exponentialRampToValueAtTime(3200, t + d * 0.45); band.frequency.exponentialRampToValueAtTime(1400, t + d);
  const low = ctx.createBiquadFilter(); low.type = "highpass"; low.frequency.value = 380;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume * 0.5, t + 0.07);
  gain.gain.exponentialRampToValueAtTime(volume, t + d * 0.45);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + d);
  src.connect(band).connect(low).connect(gain).connect(ctx.destination);
  src.start(t); src.stop(t + d);
}
