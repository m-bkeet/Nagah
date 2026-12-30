/**
 * Nagah Screen Monitoring API Client Service
 * Real-time HTTP communication client for Lab Devices Screen Wall & Focus Mode.
 */

export interface DeviceScreenFrame {
  frameId: string;
  deviceId: string;
  timestamp: string;
  width: number;
  height: number;
  encoding: string;
  quality: number;
  sequenceNumber: number;
  mode: 'SCREEN_WALL' | 'FOCUS' | 'REMOTE_CONTROL' | 'IDLE';
  base64Image: string;
  receivedAtMs: number;
}

export interface ScreenFrameResponse {
  frame: DeviceScreenFrame | null;
  isLive: boolean;
  ageSeconds: number;
}

export interface MonitoringProfileResponse {
  mode: 'IDLE' | 'SCREEN_WALL' | 'FOCUS' | 'EXAM_RECORDING';
  targetFps: number;
  targetWidth: number;
  quality: number;
  active: boolean;
  sessionId?: string;
}

export interface TemporaryScreenshotRecord {
  screenshotId: string;
  deviceId: string;
  capturedBy: string;
  capturedRole: string;
  source: 'ON_DEMAND' | 'STUDENT_REQUEST' | 'STUDENT_SUBMISSION' | 'EXAM_INCIDENT';
  studentCode?: string;
  timestamp: string;
  base64Image: string;
  width: number;
  height: number;
  isSavedExplicitly: boolean;
  notes?: string;
}

export interface ExamRecordingRecord {
  recordingId: string;
  examId: string;
  studentId: string;
  deviceId: string;
  status: 'RECORDING' | 'PAUSED' | 'STOPPED' | 'FINALIZED' | 'DELETED';
  storagePolicy: 'AUTO_DELETE_AFTER_UPLOAD' | 'DELETE_AFTER_7_DAYS' | 'MANUAL_REVIEW_REQUIRED';
  startedAt: string;
  pausedAt?: string;
  stoppedAt?: string;
  durationSeconds: number;
  storagePath: string;
  sizeMb: number;
  uploadStatus: 'PENDING' | 'UPLOADING' | 'COMPLETED' | 'LOCAL_ONLY';
}

export class ScreenApiService {
  private baseUrl = '/api/devices';

  /**
   * Fetch latest screen frame for a specific device
   */
  async fetchDeviceScreen(deviceId: string): Promise<ScreenFrameResponse> {
    try {
      const res = await fetch(`${this.baseUrl}/${deviceId}/screen`);
      const data = await res.json();

      if (data.success && data.data) {
        return data.data as ScreenFrameResponse;
      }
      return { frame: null, isLive: false, ageSeconds: 999 };
    } catch (err) {
      console.warn(`ScreenApiService.fetchDeviceScreen error for ${deviceId}:`, err);
      return { frame: null, isLive: false, ageSeconds: 999 };
    }
  }

  /**
   * Fetch all latest screen frames for the Screen Wall grid
   */
  async fetchAllDeviceScreens(): Promise<Record<string, ScreenFrameResponse>> {
    try {
      const res = await fetch(`${this.baseUrl}/screens`);
      const data = await res.json();

      if (data.success && data.data?.screens) {
        return data.data.screens as Record<string, ScreenFrameResponse>;
      }
      return {};
    } catch (err) {
      console.warn('ScreenApiService.fetchAllDeviceScreens error:', err);
      return {};
    }
  }

  /**
   * Push a screen frame (used by client-side simulators/agents)
   */
  async pushScreenFrame(payload: {
    deviceId: string;
    mode?: 'SCREEN_WALL' | 'FOCUS' | 'REMOTE_CONTROL';
    base64Image: string;
  }) {
    try {
      const res = await fetch(`${this.baseUrl}/${payload.deviceId}/screen-frame`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      return data.success;
    } catch (err) {
      console.warn('ScreenApiService.pushScreenFrame error:', err);
      return false;
    }
  }

  /**
   * Start Live Monitoring Session (Screen Wall / Focus)
   */
  async startMonitoringSession(params: {
    deviceId?: string;
    mode: 'SCREEN_WALL' | 'FOCUS' | 'EXAM_RECORDING';
    initiatedBy?: string;
  }) {
    try {
      const res = await fetch(`${this.baseUrl}/monitoring/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceId: params.deviceId || '*', ...params }),
      });
      const data = await res.json();
      return data.success ? data.data.session : null;
    } catch (err) {
      console.warn('ScreenApiService.startMonitoringSession error:', err);
      return null;
    }
  }

  /**
   * Stop Live Monitoring Session
   */
  async stopMonitoringSession(deviceId?: string) {
    try {
      const res = await fetch(`${this.baseUrl}/monitoring/stop`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceId: deviceId || '*' }),
      });
      const data = await res.json();
      return data.success;
    } catch (err) {
      console.warn('ScreenApiService.stopMonitoringSession error:', err);
      return false;
    }
  }

  /**
   * Get device active monitoring state
   */
  async getMonitoringState(deviceId: string): Promise<MonitoringProfileResponse | null> {
    try {
      const res = await fetch(`${this.baseUrl}/${deviceId}/monitoring-state`);
      const data = await res.json();
      return data.success ? (data.data.profile as MonitoringProfileResponse) : null;
    } catch (err) {
      console.warn(`ScreenApiService.getMonitoringState error for ${deviceId}:`, err);
      return null;
    }
  }

  /**
   * Request On-Demand Screenshot
   */
  async requestScreenshot(deviceId: string, capturedBy?: string): Promise<TemporaryScreenshotRecord | null> {
    try {
      const res = await fetch(`${this.baseUrl}/${deviceId}/screenshot/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ capturedBy: capturedBy || 'المدير العام' }),
      });
      const data = await res.json();
      return data.success ? (data.data.screenshot as TemporaryScreenshotRecord) : null;
    } catch (err) {
      console.warn(`ScreenApiService.requestScreenshot error for ${deviceId}:`, err);
      return null;
    }
  }

  /**
   * Request Student Screenshot Notification
   */
  async requestStudentScreenshot(deviceId: string, reason?: string) {
    try {
      const res = await fetch(`${this.baseUrl}/${deviceId}/screenshot/student-request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: reason || 'طلب التقاط الشاشة للحصص الدراسية' }),
      });
      const data = await res.json();
      return data.success;
    } catch (err) {
      console.warn('ScreenApiService.requestStudentScreenshot error:', err);
      return false;
    }
  }

  /**
   * Explicitly save a temporary screenshot
   */
  async saveScreenshotExplicitly(screenshotId: string, notes?: string) {
    try {
      const res = await fetch(`${this.baseUrl}/screenshots/${screenshotId}/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes }),
      });
      const data = await res.json();
      return data.success;
    } catch (err) {
      console.warn('ScreenApiService.saveScreenshotExplicitly error:', err);
      return false;
    }
  }

  /**
   * Start Practical Exam Screen Recording
   */
  async startExamRecording(deviceId: string, examId?: string, studentId?: string): Promise<ExamRecordingRecord | null> {
    try {
      const res = await fetch(`${this.baseUrl}/${deviceId}/exam-recording/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ examId, studentId }),
      });
      const data = await res.json();
      return data.success ? (data.data.session as ExamRecordingRecord) : null;
    } catch (err) {
      console.warn('ScreenApiService.startExamRecording error:', err);
      return null;
    }
  }

  /**
   * Pause Exam Recording
   */
  async pauseExamRecording(deviceId: string): Promise<ExamRecordingRecord | null> {
    try {
      const res = await fetch(`${this.baseUrl}/${deviceId}/exam-recording/pause`, {
        method: 'POST',
      });
      const data = await res.json();
      return data.success ? (data.data.session as ExamRecordingRecord) : null;
    } catch (err) {
      console.warn('ScreenApiService.pauseExamRecording error:', err);
      return null;
    }
  }

  /**
   * Resume Exam Recording
   */
  async resumeExamRecording(deviceId: string): Promise<ExamRecordingRecord | null> {
    try {
      const res = await fetch(`${this.baseUrl}/${deviceId}/exam-recording/resume`, {
        method: 'POST',
      });
      const data = await res.json();
      return data.success ? (data.data.session as ExamRecordingRecord) : null;
    } catch (err) {
      console.warn('ScreenApiService.resumeExamRecording error:', err);
      return null;
    }
  }

  /**
   * Stop Exam Recording
   */
  async stopExamRecording(deviceId: string): Promise<ExamRecordingRecord | null> {
    try {
      const res = await fetch(`${this.baseUrl}/${deviceId}/exam-recording/stop`, {
        method: 'POST',
      });
      const data = await res.json();
      return data.success ? (data.data.session as ExamRecordingRecord) : null;
    } catch (err) {
      console.warn('ScreenApiService.stopExamRecording error:', err);
      return null;
    }
  }

  /**
   * Get Exam Recording Status
   */
  async getExamRecordingStatus(deviceId: string): Promise<ExamRecordingRecord | null> {
    try {
      const res = await fetch(`${this.baseUrl}/${deviceId}/exam-recording/status`);
      const data = await res.json();
      return data.success ? (data.data.status as ExamRecordingRecord) : null;
    } catch (err) {
      console.warn('ScreenApiService.getExamRecordingStatus error:', err);
      return null;
    }
  }
}

export const screenApiService = new ScreenApiService();
