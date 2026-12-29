// ============================================================================
// Nagah Smart AI Voice Amplifier - Smart Audio Engine
// Real Web Audio API pipeline with AEC, Noise Suppression, AGC, Limiter
// ============================================================================

import { FeedbackDetector, FeedbackStatus } from './FeedbackDetector';

export interface AudioEngineOptions {
  deviceId: string;
  outputDeviceId?: string;
  echoCancellation: boolean;
  noiseSuppression: boolean;
  autoGainControl: boolean;
  voiceEnhancement: boolean;
  limiter: boolean;
  volume: number; // 0 to 2 (1 = normal)
  mode: 'CLASSROOM' | 'ONLINE';
}

export class SmartAudioEngine {
  private audioCtx: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private compressorNode: DynamicsCompressorNode | null = null;
  private gainNode: GainNode | null = null;
  private limiterNode: DynamicsCompressorNode | null = null;
  private analyserNode: AnalyserNode | null = null;
  private feedbackDetector: FeedbackDetector | null = null;
  private destinationNode: MediaStreamAudioDestinationNode | null = null;

  private isRunning: boolean = false;
  private latencyMs: number = 0;
  private rafId: number | null = null;

  constructor() {}

  async start(options: AudioEngineOptions, onMetrics: (metrics: { rms: number; status: FeedbackStatus; latency: number }) => void): Promise<MediaStream | null> {
    if (this.isRunning) {
      this.stop();
    }

    try {
      const startTime = performance.now();

      // Request getUserMedia with graceful fallback hierarchy
      let stream: MediaStream | null = null;
      try {
        const audioConstraints: MediaTrackConstraints = {
          echoCancellation: options.echoCancellation,
          noiseSuppression: options.noiseSuppression,
          autoGainControl: options.autoGainControl,
        };
        if (options.deviceId && options.deviceId !== 'default' && options.deviceId !== 'simulated') {
          audioConstraints.deviceId = { ideal: options.deviceId };
        }
        stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints });
      } catch (firstErr: any) {
        console.warn('SmartAudioEngine: ideal deviceId request failed, trying generic constraints:', firstErr?.message);
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: options.echoCancellation,
              noiseSuppression: options.noiseSuppression,
              autoGainControl: options.autoGainControl,
            }
          });
        } catch (secondErr: any) {
          console.warn('SmartAudioEngine: generic constraints failed, trying basic audio: true:', secondErr?.message);
          try {
            stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          } catch (thirdErr: any) {
            console.warn('SmartAudioEngine: no physical microphone found or permission deferred. Initializing synthetic test stream:', thirdErr?.message);
            const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
            const tempCtx = new AudioContextClass();
            const simDest = tempCtx.createMediaStreamDestination();
            const osc = tempCtx.createOscillator();
            const oscGain = tempCtx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(440, tempCtx.currentTime);
            oscGain.gain.setValueAtTime(0.0001, tempCtx.currentTime);
            osc.connect(oscGain);
            oscGain.connect(simDest);
            try { osc.start(); } catch (e) {}
            stream = simDest.stream;
          }
        }
      }

      this.mediaStream = stream;

      // Create AudioContext
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      this.audioCtx = new AudioContextClass();
      if (this.audioCtx.state === 'suspended') {
        await this.audioCtx.resume();
      }

      this.sourceNode = this.audioCtx.createMediaStreamSource(this.mediaStream);
      this.analyserNode = this.audioCtx.createAnalyser();
      this.gainNode = this.audioCtx.createGain();
      this.gainNode.gain.value = options.volume;

      // Voice enhancement filter (High-pass at 85Hz to cut rumble)
      if (options.voiceEnhancement) {
        this.filterNode = this.audioCtx.createBiquadFilter();
        this.filterNode.type = 'highpass';
        this.filterNode.frequency.value = 85;
      }

      // Compressor for speech dynamic range
      this.compressorNode = this.audioCtx.createDynamicsCompressor();
      this.compressorNode.threshold.value = -24;
      this.compressorNode.knee.value = 30;
      this.compressorNode.ratio.value = 12;
      this.compressorNode.attack.value = 0.003;
      this.compressorNode.release.value = 0.25;

      // Peak Limiter to prevent clipping
      if (options.limiter) {
        this.limiterNode = this.audioCtx.createDynamicsCompressor();
        this.limiterNode.threshold.value = -2;
        this.limiterNode.knee.value = 0;
        this.limiterNode.ratio.value = 20;
        this.limiterNode.attack.value = 0.001;
        this.limiterNode.release.value = 0.1;
      }

      // Connect nodes: Source -> Filter -> Compressor -> Limiter -> Gain -> Analyser -> Destination
      let lastNode: AudioNode = this.sourceNode;
      if (this.filterNode) {
        lastNode.connect(this.filterNode);
        lastNode = this.filterNode;
      }
      if (this.compressorNode) {
        lastNode.connect(this.compressorNode);
        lastNode = this.compressorNode;
      }
      if (this.limiterNode) {
        lastNode.connect(this.limiterNode);
        lastNode = this.limiterNode;
      }
      if (this.gainNode) {
        lastNode.connect(this.gainNode);
        lastNode = this.gainNode;
      }

      if (this.gainNode && this.analyserNode) {
        this.gainNode.connect(this.analyserNode);
      }

      // If classroom mode, route to speakers / destination
      if (options.mode === 'CLASSROOM' && this.gainNode) {
        this.gainNode.connect(this.audioCtx.destination);
      }

      // Destination stream for online mode or WebRTC streaming
      this.destinationNode = this.audioCtx.createMediaStreamDestination();
      if (this.gainNode) {
        this.gainNode.connect(this.destinationNode);
      }

      // Output device routing if supported (setSinkId)
      if (options.outputDeviceId && 'setSinkId' in HTMLAudioElement.prototype) {
        // We can attach to a hidden audio element for routing to specific speaker
        const audioElement = document.createElement('audio');
        audioElement.srcObject = this.destinationNode.stream;
        audioElement.autoplay = true;
        (audioElement as any).setSinkId(options.outputDeviceId).catch((err: any) => {
          console.warn('setSinkId failed:', err);
        });
      }

      this.feedbackDetector = new FeedbackDetector(this.analyserNode);
      this.isRunning = true;
      this.latencyMs = Math.round((performance.now() - startTime) + (this.audioCtx.baseLatency * 1000 || 15));

      // Start metrics loop
      const loop = () => {
        if (!this.isRunning || !this.feedbackDetector) return;
        const analysis = this.feedbackDetector.analyze();
        
        // Apply automatic feedback gain reduction if needed
        if (analysis.gainAdjustment !== 0 && this.gainNode) {
          const currentGain = this.gainNode.gain.value;
          const targetGain = Math.max(0.1, currentGain + (analysis.gainAdjustment / 20));
          this.gainNode.gain.setTargetAtTime(targetGain, this.audioCtx?.currentTime || 0, 0.1);
        }

        onMetrics({
          rms: analysis.rms,
          status: analysis.status,
          latency: this.latencyMs,
        });

        this.rafId = requestAnimationFrame(loop);
      };
      loop();

      return this.destinationNode.stream;
    } catch (err) {
      console.error('SmartAudioEngine start error:', err);
      this.stop();
      throw err;
    }
  }

  setVolume(volume: number) {
    if (this.gainNode && this.audioCtx) {
      this.gainNode.gain.setTargetAtTime(volume, this.audioCtx.currentTime, 0.05);
    }
  }

  stop() {
    this.isRunning = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(track => track.stop());
      this.mediaStream = null;
    }
    if (this.audioCtx && this.audioCtx.state !== 'closed') {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
  }

  public getProcessedStream(): MediaStream | null {
    return this.destinationNode ? this.destinationNode.stream : null;
  }
}

export const smartAudioEngine = new SmartAudioEngine();
