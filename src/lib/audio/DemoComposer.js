export async function createDemo() {
  const rate = 44100;
  const duration = 8;
  const frames = rate * duration;
  const left = new Float32Array(frames);
  const right = new Float32Array(frames);
  let seed = 6701;
  const noise = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return (seed / 2147483648) - 1; };
  const beat = 60 / 100;
  for (let i = 0; i < frames; i += 1) {
    const t = i / rate;
    const beatPhase = t % beat;
    const kick = Math.sin(2 * Math.PI * (48 + 90 * Math.exp(-beatPhase * 28)) * beatPhase) * Math.exp(-beatPhase * 15);
    const bass = 0.18 * Math.sin(2 * Math.PI * 55 * t) + 0.08 * Math.sin(2 * Math.PI * 82.4 * t);
    const lead = 0.11 * Math.sin(2 * Math.PI * (t % 1.6 < 0.8 ? 440 : 523.25) * t);
    const hatPhase = t % (beat / 2);
    const hat = noise() * Math.exp(-hatPhase * 65) * 0.055;
    const pad = 0.045 * (Math.sin(2 * Math.PI * 220 * t) + Math.sin(2 * Math.PI * 277.18 * t));
    const sample = (kick * 0.55 + bass + lead + hat + pad) * Math.min(1, t * 20, (duration - t) * 20);
    left[i] = sample;
    right[i] = sample * 0.92 + 0.025 * Math.sin(2 * Math.PI * 330 * t);
  }
  const context = new OfflineAudioContext(2, frames, rate);
  const buffer = context.createBuffer(2, frames, rate);
  buffer.copyToChannel(left, 0);
  buffer.copyToChannel(right, 1);
  return { audioBuffer: buffer, assetId: 'demo-original-synth-v1', name: 'Forge Signal — Original Synth Demo', license: 'CC0-1.0', origin: 'GENERATED_LOCALLY', sourceDurationSeconds: duration };
}