// The installed macOS Manager runs its packaged game in a loopback WKWebView frame.
export const macManagerAudio = !!window.PureTVPC && parent !== window &&
  location.hostname === '127.0.0.1' && /^Mac/.test(navigator.platform) &&
  navigator.vendor === 'Apple Computer, Inc.';

export class BufferedCockpitRadio {
  constructor(url, getAudio) {
    this.url = url;
    this.getAudio = getAudio;
    this.source = null;
    this.bufferPromise = null;
    this.offset = 0;
    this.startedAt = 0;
    this.request = 0;
  }

  get paused() { return !this.source; }

  get currentTime() {
    if (!this.source) return this.offset;
    const elapsed = this.source.context.currentTime - this.startedAt;
    return (this.offset + elapsed) % this.source.buffer.duration;
  }

  async readBuffer(context) {
    const response = await fetch(this.url);
    if (!response.ok) throw new Error('Unable to load cockpit music: ' + response.status);
    return context.decodeAudioData(await response.arrayBuffer());
  }

  async play() {
    if (this.source) return;
    const request = ++this.request;
    const audio = this.getAudio();
    // Buffer only after the cockpit is active and its existing audio context is running.
    if (!this.bufferPromise) {
      this.bufferPromise = this.readBuffer(audio.ac).catch(error => {
        this.bufferPromise = null;
        throw error;
      });
    }
    const buffer = await this.bufferPromise;
    if (request !== this.request) return;
    const source = audio.ac.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    // Reuse the game's volume and fade, bypassing engine compression and spatial filters.
    source.connect(audio.mixer.volume);
    this.startedAt = audio.ac.currentTime;
    try {
      source.start(this.startedAt, this.offset);
      this.source = source;
    } catch (error) {
      source.disconnect();
      throw error;
    }
  }

  pause() {
    this.request++;
    if (!this.source) return;
    this.offset = this.currentTime;
    this.source.stop();
    this.source.disconnect();
    this.source = null;
  }
}
