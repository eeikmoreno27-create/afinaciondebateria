/**
 * Procesador de Audio de Alta Fidelidad para Calibración de Batería
 * Implementa detección de frecuencia por autocorrelación con filtrado de picos.
 */
export class AudioProcessor {
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private stream: MediaStream | null = null;
  private buffer: Float32Array = new Float32Array(4096);
  private osc: OscillatorNode | null = null;

  async init() {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: false,
          noiseSuppression: false, // Desactivado para captar el timbre natural del tambor
          autoGainControl: true,
          channelCount: 1
        } 
      });
      
      this.audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({
        latencyHint: 'interactive',
        sampleRate: 44100
      });
      
      if (this.audioCtx.state === 'suspended') {
        await this.audioCtx.resume();
      }

      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 4096;
      this.analyser.smoothingTimeConstant = 0.1;
      
      const source = this.audioCtx.createMediaStreamSource(this.stream);
      source.connect(this.analyser);
      return true;
    } catch (e) {
      console.error('Microphone access denied', e);
      return false;
    }
  }

  stop() {
    if (this.stream) this.stream.getTracks().forEach(track => track.stop());
    if (this.audioCtx) this.audioCtx.close();
  }

  getSignalLevel(): number {
    if (!this.analyser) return 0;
    const data = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(data);
    let values = 0;
    for (let i = 0; i < data.length; i++) values += data[i];
    return values / data.length;
  }

  playReferenceTone(freq: number) {
    if (!this.audioCtx) return;
    this.stopReferenceTone();
    this.osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();
    this.osc.type = 'sine';
    this.osc.frequency.setValueAtTime(freq, this.audioCtx.currentTime);
    gain.gain.setValueAtTime(0, this.audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0.15, this.audioCtx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + 1.2);
    this.osc.connect(gain);
    gain.connect(this.audioCtx.destination);
    this.osc.start();
    this.osc.stop(this.audioCtx.currentTime + 1.5);
  }

  stopReferenceTone() {
    if (this.osc) {
      try { this.osc.stop(); } catch(e) {}
      this.osc = null;
    }
  }

  getFrequency(): number {
    if (!this.analyser || !this.audioCtx) return 0;
    this.analyser.getFloatTimeDomainData(this.buffer);
    return this.autoCorrelate(this.buffer, this.audioCtx.sampleRate);
  }

  private autoCorrelate(buffer: Float32Array, sampleRate: number): number {
    let size = buffer.length;
    let rms = 0;
    for (let i = 0; i < size; i++) rms += buffer[i] * buffer[i];
    rms = Math.sqrt(rms / size);
    
    // Umbral estricto para ignorar ruido de fondo y solo captar el golpe seco
    if (rms < 0.012) return -1;

    let r1 = 0, r2 = size - 1, thres = 0.2;
    for (let i = 0; i < size / 2; i++) if (Math.abs(buffer[i]) < thres) { r1 = i; break; }
    for (let i = 1; i < size / 2; i++) if (Math.abs(buffer[size - i]) < thres) { r2 = size - i; break; }

    const trimmedBuffer = buffer.slice(r1, r2);
    size = trimmedBuffer.length;
    const c = new Float32Array(size).fill(0);
    for (let i = 0; i < size; i++) {
      for (let j = 0; j < size - i; j++) c[i] = c[i] + trimmedBuffer[j] * trimmedBuffer[j + i];
    }

    let d = 0;
    while (c[d] > c[d + 1]) d++;
    let maxval = -1, maxpos = -1;
    for (let i = d; i < size; i++) {
      if (c[i] > maxval) { maxval = c[i]; maxpos = i; }
    }
    
    let T0 = maxpos;
    if (T0 < 0) return -1;

    // Refinamiento parabólico para máxima precisión decimal (0.1 Hz)
    let x1 = c[T0 - 1] || 0, x2 = c[T0], x3 = c[T0 + 1] || 0;
    let a = (x1 + x3 - 2 * x2) / 2;
    let b = (x3 - x1) / 2;
    if (a) T0 = T0 - b / (2 * a);
    
    const freq = sampleRate / T0;
    // Rango acústico válido para batería (Bombo a Tarola Piccolo)
    return freq > 40 && freq < 600 ? freq : 0;
  }
}