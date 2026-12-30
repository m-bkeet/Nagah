// ============================================================================
// Nagah Smart AI Voice Amplifier - Feedback Detector & RMS Analyzer
// Real-time acoustic feedback & whistling prevention
// ============================================================================

export type FeedbackStatus = 'CLEAN' | 'RISK' | 'DETECTED';

export class FeedbackDetector {
  private analyser: AnalyserNode;
  private dataArray: Uint8Array;
  private floatDataArray: Float32Array;
  private lastRms: number = 0;
  private peakHold: number = 0;
  private riskCounter: number = 0;

  constructor(analyser: AnalyserNode) {
    this.analyser = analyser;
    this.analyser.fftSize = 1024;
    const bufferLength = this.analyser.frequencyBinCount;
    this.dataArray = new Uint8Array(bufferLength);
    this.floatDataArray = new Float32Array(bufferLength);
  }

  /**
   * Analyze audio frame for RMS, peak, and feedback whistling signature
   */
  public analyze(): {
    status: FeedbackStatus;
    rms: number;
    peak: number;
    gainAdjustment: number;
  } {
    this.analyser.getByteFrequencyData(this.dataArray);
    this.analyser.getFloatTimeDomainData(this.floatDataArray);

    // Calculate RMS
    let sumSquares = 0;
    for (let i = 0; i < this.floatDataArray.length; i++) {
      sumSquares += this.floatDataArray[i] * this.floatDataArray[i];
    }
    const rms = Math.sqrt(sumSquares / this.floatDataArray.length);
    this.lastRms = rms;

    // Calculate Peak
    let peak = 0;
    for (let i = 0; i < this.floatDataArray.length; i++) {
      const val = Math.abs(this.floatDataArray[i]);
      if (val > peak) peak = val;
    }
    if (peak > this.peakHold) this.peakHold = peak;
    else this.peakHold *= 0.95; // decay

    // Check for narrow spectral energy spikes (whistling / feedback sign)
    let maxBin = 0;
    let maxVal = 0;
    for (let i = 0; i < this.dataArray.length; i++) {
      if (this.dataArray[i] > maxVal) {
        maxVal = this.dataArray[i];
        maxBin = i;
      }
    }

    let status: FeedbackStatus = 'CLEAN';
    let gainAdjustment = 0; // dB reduction if feedback

    // Heuristic: high amplitude concentrated in narrow bin + high RMS = feedback risk or detected
    const isHighEnergy = maxVal > 220; // out of 255
    const isClipping = peak > 0.95;

    if (isHighEnergy || isClipping) {
      this.riskCounter++;
      if (this.riskCounter > 5) {
        status = 'DETECTED';
        gainAdjustment = -6; // reduce 6 dB
      } else {
        status = 'RISK';
        gainAdjustment = -2; // reduce 2 dB
      }
    } else {
      if (this.riskCounter > 0) this.riskCounter--;
      status = this.riskCounter > 2 ? 'RISK' : 'CLEAN';
      gainAdjustment = 0;
    }

    return {
      status,
      rms: Math.min(100, Math.round(rms * 250)),
      peak: Math.min(1, peak),
      gainAdjustment,
    };
  }
}
