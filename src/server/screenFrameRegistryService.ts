/**
 * Nagah Real-Time Screen Frame Cache & Registry Service
 * Holds transient latest frames in memory for connected lab devices.
 */

export interface ScreenFrameRecord {
  frameId: string;
  deviceId: string;
  timestamp: string;
  width: number;
  height: number;
  encoding: string;
  quality: number;
  sequenceNumber: number;
  mode: 'SCREEN_WALL' | 'FOCUS' | 'REMOTE_CONTROL';
  base64Image: string;
  receivedAtMs: number;
}

class ScreenFrameRegistryService {
  private frameCache: Map<string, ScreenFrameRecord> = new Map();
  private maxFrameAgeMs = 15000; // 15s expiration for live frame status

  constructor() {
    this.seedSampleFrames();
  }

  private seedSampleFrames() {
    // Generate clear, realistic SVG canvas snapshots as fallback baseline for lab devices
    const createPlaceholderFrame = (deviceId: string, title: string, bg1: string, bg2: string): ScreenFrameRecord => {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
        <defs>
          <linearGradient id="g_${deviceId}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${bg1}"/>
            <stop offset="100%" stop-color="${bg2}"/>
          </linearGradient>
        </defs>
        <rect width="640" height="360" fill="url(#g_${deviceId})"/>
        <!-- Windows Taskbar -->
        <rect y="325" width="640" height="35" fill="#18181b" opacity="0.95"/>
        <circle cx="25" cy="342" r="8" fill="#3b82f6"/>
        <rect x="45" y="337" width="10" height="10" fill="#38bdf8"/>
        <rect x="62" y="337" width="10" height="10" fill="#a855f7"/>
        <text x="580" y="347" font-family="Arial, sans-serif" font-size="11" fill="#e4e4e7">17:05</text>

        <!-- Main Workspace App -->
        <rect x="30" y="30" width="580" height="275" rx="8" fill="#0f172a" stroke="#334155" stroke-width="1.5"/>
        <!-- App Titlebar -->
        <path d="M 30 38 Q 30 30 38 30 L 602 30 Q 610 30 610 38 L 610 60 L 30 60 Z" fill="#1e293b"/>
        <circle cx="48" cy="45" r="4" fill="#ef4444"/>
        <circle cx="62" cy="45" r="4" fill="#eab308"/>
        <circle cx="76" cy="45" r="4" fill="#22c55e"/>
        <text x="300" y="49" font-family="Arial, sans-serif" font-size="12" fill="#94a3b8" text-anchor="middle">${title}</text>

        <!-- Code / Workspace Lines -->
        <text x="50" y="90" font-family="monospace" font-size="12" fill="#38bdf8"># Nagah Windows Agent v3.2.0 - Live Lab Session</text>
        <text x="50" y="115" font-family="monospace" font-size="13" fill="#f87171">import</text>
        <text x="105" y="115" font-family="monospace" font-size="13" fill="#f1f5f9">sys, os, time</text>
        <text x="50" y="140" font-family="monospace" font-size="13" fill="#818cf8">def</text>
        <text x="80" y="140" font-family="monospace" font-size="13" fill="#4ade80">execute_lab_task</text>
        <text x="210" y="140" font-family="monospace" font-size="13" fill="#f1f5f9">(student_id):</text>
        <text x="70" y="165" font-family="monospace" font-size="13" fill="#f1f5f9">print(f"Device ${deviceId} Active - Student: {student_id}")</text>
        <text x="70" y="190" font-family="monospace" font-size="13" fill="#eab308">return</text>
        <text x="125" y="190" font-family="monospace" font-size="13" fill="#38bdf8">"COMPLETED"</text>

        <!-- Student Watermark Badge -->
        <rect x="420" y="240" font-size="12" width="170" height="48" rx="6" fill="#1e1b4b" stroke="#6366f1" stroke-width="1"/>
        <text x="505" y="260" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#a5b4fc" text-anchor="middle">${deviceId}</text>
        <text x="505" y="278" font-family="Arial, sans-serif" font-size="10" fill="#c7d2fe" text-anchor="middle">شاشة معمل حية</text>
      </svg>`;

      const encodedSvg = 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');

      return {
        frameId: 'FRM-' + Math.random().toString(36).substring(2, 9),
        deviceId,
        timestamp: new Date().toISOString(),
        width: 640,
        height: 360,
        encoding: 'SVG',
        quality: 80,
        sequenceNumber: 1,
        mode: 'SCREEN_WALL',
        base64Image: encodedSvg,
        receivedAtMs: Date.now(),
      };
    };

    this.frameCache.set('LAB-A-01', createPlaceholderFrame('LAB-A-01', 'VS Code - python_lab1.py (محمد أحمد فتحي)', '#0f172a', '#1e1b4b'));
    this.frameCache.set('LAB-A-02', createPlaceholderFrame('LAB-A-02', 'Google Chrome - Python Documentation (سارة محمود)', '#111827', '#064e3b'));
    this.frameCache.set('LAB-A-TRAINER', createPlaceholderFrame('LAB-A-TRAINER', 'Nagah Master Trainer Studio (د. طارق العشري)', '#18181b', '#312e81'));
    this.frameCache.set('LAB-BADR-01', createPlaceholderFrame('LAB-BADR-01', 'Microsoft Word - تقرير المعمل (فرع بدر)', '#172554', '#1e293b'));
  }

  /**
   * Save or update the latest screen frame received from an Agent
   */
  public saveFrame(frame: {
    frameId?: string;
    deviceId: string;
    timestamp?: string;
    width?: number;
    height?: number;
    encoding?: string;
    quality?: number;
    sequenceNumber?: number;
    mode?: 'SCREEN_WALL' | 'FOCUS' | 'REMOTE_CONTROL';
    base64Image: string;
  }): ScreenFrameRecord {
    const nowMs = Date.now();
    const record: ScreenFrameRecord = {
      frameId: frame.frameId || 'FRM-' + Math.random().toString(36).substring(2, 9),
      deviceId: frame.deviceId,
      timestamp: frame.timestamp || new Date(nowMs).toISOString(),
      width: frame.width || 640,
      height: frame.height || 360,
      encoding: frame.encoding || 'JPEG',
      quality: frame.quality || 65,
      sequenceNumber: frame.sequenceNumber || 1,
      mode: frame.mode || 'SCREEN_WALL',
      base64Image: frame.base64Image,
      receivedAtMs: nowMs,
    };

    this.frameCache.set(frame.deviceId, record);
    return record;
  }

  /**
   * Retrieve latest screen frame for a specific device
   */
  public getLatestFrame(deviceId: string): { frame: ScreenFrameRecord | null; isLive: boolean; ageSeconds: number } {
    const frame = this.frameCache.get(deviceId) || null;
    if (!frame) {
      return { frame: null, isLive: false, ageSeconds: 9999 };
    }

    const nowMs = Date.now();
    const ageMs = nowMs - frame.receivedAtMs;
    const isLive = ageMs <= this.maxFrameAgeMs;

    return {
      frame,
      isLive,
      ageSeconds: Math.floor(ageMs / 1000),
    };
  }

  /**
   * Retrieve map of all latest frames
   */
  public getAllLatestFrames(): Record<string, { frame: ScreenFrameRecord; isLive: boolean; ageSeconds: number }> {
    const result: Record<string, { frame: ScreenFrameRecord; isLive: boolean; ageSeconds: number }> = {};
    const nowMs = Date.now();

    for (const [deviceId, frame] of this.frameCache.entries()) {
      const ageMs = nowMs - frame.receivedAtMs;
      result[deviceId] = {
        frame,
        isLive: ageMs <= this.maxFrameAgeMs,
        ageSeconds: Math.floor(ageMs / 1000),
      };
    }

    return result;
  }
}

export const screenFrameRegistryService = new ScreenFrameRegistryService();
