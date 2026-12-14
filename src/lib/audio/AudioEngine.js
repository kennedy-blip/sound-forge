export class AudioEngine {
  constructor() {
    this.context = null;
    this.source = null;
    this.buffer = null;
    this.startedAt = 0;
    this.offset = 0;
    this.gain = null;
    this.analyser = null;
  }

  async load(buffer) {
    this.stop();
    this.buffer = buffer;
    if (!this.context) this.context = new AudioContext();
    if (!this.gain) {
      this.gain = this.context.createGain();
      this.analyser = this.context.createAnalyser();
      this.analyser.fftSize = 2048;
      this.analyser.smoothingTimeConstant = 0.82;
      this.gain.connect(this.analyser);
      this.analyser.connect(this.context.destination);
    }
  }

  async play() {
    if (!this.buffer) throw new Error('Load audio before playback.');
    await this.context.resume();
    if (this.source) this.source.stop();
    const source = this.context.createBufferSource();
    source.buffer = this.buffer;
    source.connect(this.gain);
    this.offset = Math.min(this.offset, Math.max(0, this.buffer.duration - 0.01));
    this.startedAt = this.context.currentTime;
    source.start(0, this.offset);
    this.source = source;
    source.onended = () => {
      if (this.source === source) {
        this.source = null;
        this.offset = 0;
      }
    };
  }

  pause() {
    if (this.source) {
      this.offset = Math.min(this.buffer.duration, this.offset + this.context.currentTime - this.startedAt);
      this.source.stop();
      this.source = null;
    }
  }

  stop() {
    if (this.source) this.source.stop();
    this.source = null;
    this.offset = 0;
  }

  seek(seconds) {
    const wasPlaying = Boolean(this.source);
    this.pause();
    this.offset = Math.max(0, Math.min(this.buffer?.duration || 0, seconds));
    if (wasPlaying) return this.play();
  }

  setVolume(value) {
    if (this.gain) this.gain.gain.setTargetAtTime(value, this.context.currentTime, 0.015);
  }

  getSpectrum(bins = 64) {
    if (!this.analyser) return new Uint8Array(bins);
    const data = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(data);
    const result = new Uint8Array(bins);
    for (let i = 0; i < bins; i += 1) {
      const start = Math.floor((i / bins) ** 2 * data.length);
      const end = Math.max(start + 1, Math.floor(((i + 1) / bins) ** 2 * data.length));
      let peak = 0;
      for (let j = start; j < Math.min(end, data.length); j += 1) peak = Math.max(peak, data[j]);
      result[i] = peak;
    }
    return result;
  }

  get position() {
    return this.source ? Math.min(this.buffer.duration, this.offset + this.context.currentTime - this.startedAt) : this.offset;
  }
}
