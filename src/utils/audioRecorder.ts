/**
 * Universal WAV Audio Recorder
 * Encodes microphone audio directly into standard 16-bit PCM Mono WAV format (24kHz).
 * 100% compatible with Android MediaPlayer, iOS, and all web browsers with exact duration.
 */
export class WavAudioRecorder {
  private audioContext: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private scriptProcessor: ScriptProcessorNode | null = null;
  private mediaStreamSource: MediaStreamAudioSourceNode | null = null;
  private audioBuffers: Float32Array[] = [];
  private sampleRate = 24000;
  private recording = false;

  async start(): Promise<void> {
    this.audioBuffers = [];
    this.mediaStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });

    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    this.audioContext = new AudioContextClass({ sampleRate: this.sampleRate });
    this.sampleRate = this.audioContext.sampleRate;

    this.mediaStreamSource = this.audioContext.createMediaStreamSource(this.mediaStream);
    // Buffer size 4096 gives ~85ms buffer at 48kHz / ~170ms at 24kHz
    this.scriptProcessor = this.audioContext.createScriptProcessor(4096, 1, 1);

    this.scriptProcessor.onaudioprocess = (e) => {
      if (!this.recording) return;
      const input = e.inputBuffer.getChannelData(0);
      this.audioBuffers.push(new Float32Array(input));
    };

    this.mediaStreamSource.connect(this.scriptProcessor);
    this.scriptProcessor.connect(this.audioContext.destination);
    this.recording = true;
  }

  async stop(): Promise<{ blob: Blob; file: File; durationSeconds: number }> {
    this.recording = false;

    if (this.scriptProcessor && this.mediaStreamSource) {
      this.mediaStreamSource.disconnect();
      this.scriptProcessor.disconnect();
    }

    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => track.stop());
    }

    if (this.audioContext && this.audioContext.state !== 'closed') {
      await this.audioContext.close();
    }

    // Concatenate all Float32 audio sample chunks
    let totalLength = 0;
    for (const b of this.audioBuffers) {
      totalLength += b.length;
    }

    const mergedSamples = new Float32Array(totalLength);
    let offset = 0;
    for (const b of this.audioBuffers) {
      mergedSamples.set(b, offset);
      offset += b.length;
    }

    const durationSeconds = totalLength / this.sampleRate;
    const wavBlob = this.encodeWav(mergedSamples, this.sampleRate);
    const fileName = `vn-${Date.now()}.wav`;
    const wavFile = new File([wavBlob], fileName, { type: 'audio/wav' });

    return {
      blob: wavBlob,
      file: wavFile,
      durationSeconds,
    };
  }

  cancel(): void {
    this.recording = false;
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => track.stop());
    }
    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close().catch(() => {});
    }
    this.audioBuffers = [];
  }

  private encodeWav(samples: Float32Array, sampleRate: number): Blob {
    const numChannels = 1;
    const bytesPerSample = 2; // 16-bit PCM
    const blockAlign = numChannels * bytesPerSample;
    const byteRate = sampleRate * blockAlign;
    const dataSize = samples.length * bytesPerSample;
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);

    // 1. RIFF chunk descriptor
    this.writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true); // chunk size
    this.writeString(view, 8, 'WAVE');

    // 2. fmt sub-chunk
    this.writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true); // sub-chunk size (16 for PCM)
    view.setUint16(20, 1, true); // audio format (1 = PCM)
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, 16, true); // bits per sample

    // 3. data sub-chunk
    this.writeString(view, 36, 'data');
    view.setUint32(40, dataSize, true);

    // 4. Write 16-bit PCM samples
    let sampleOffset = 44;
    for (let i = 0; i < samples.length; i++, sampleOffset += 2) {
      // Clamp float between -1.0 and 1.0
      const s = Math.max(-1, Math.min(1, samples[i]));
      // Convert to 16-bit signed integer
      view.setInt16(sampleOffset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    }

    return new Blob([buffer], { type: 'audio/wav' });
  }

  private writeString(view: DataView, offset: number, string: string): void {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  }
}
