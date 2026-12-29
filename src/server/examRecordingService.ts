/**
 * Nagah Practical Exam Screen Recording & Retention Policy Manager
 * Handles exam screen recordings with configurable storage policies:
 * - Local temporary storage
 * - Automatic deletion after upload or expiration
 * - Free-first philosophy (no unlimited Firestore video bloat)
 */

export type ExamRecordingStatus = 'RECORDING' | 'PAUSED' | 'STOPPED' | 'FINALIZED' | 'DELETED';
export type StorageRetentionPolicy = 'AUTO_DELETE_AFTER_UPLOAD' | 'DELETE_AFTER_7_DAYS' | 'MANUAL_REVIEW_REQUIRED';

export interface ExamRecordingSession {
  recordingId: string;
  examId: string;
  studentId: string;
  deviceId: string;
  sessionId: string;
  actorId: string;
  status: ExamRecordingStatus;
  storagePolicy: StorageRetentionPolicy;
  startedAt: string;
  pausedAt?: string;
  stoppedAt?: string;
  durationSeconds: number;
  qualityProfile: 'LOW_720P_5FPS' | 'MEDIUM_1080P_10FPS';
  storagePath: string; // e.g., local C:\Nagah\Recordings\ or temporary storage URI
  sizeMb: number;
  uploadStatus: 'PENDING' | 'UPLOADING' | 'COMPLETED' | 'LOCAL_ONLY';
  expiresAt: string;
}

export interface IExamRecordingStorage {
  initializeRecording(session: ExamRecordingSession): Promise<boolean>;
  writeFrameChunk(recordingId: string, base64Chunk: string): Promise<boolean>;
  finalizeRecording(recordingId: string): Promise<{ sizeMb: number; path: string }>;
  deleteRecording(recordingId: string): Promise<boolean>;
}

export class LocalTemporaryRecordingStorage implements IExamRecordingStorage {
  private inMemoryChunks: Map<string, string[]> = new Map();

  async initializeRecording(session: ExamRecordingSession): Promise<boolean> {
    this.inMemoryChunks.set(session.recordingId, []);
    return true;
  }

  async writeFrameChunk(recordingId: string, base64Chunk: string): Promise<boolean> {
    const chunks = this.inMemoryChunks.get(recordingId);
    if (chunks) {
      chunks.push(base64Chunk);
      return true;
    }
    return false;
  }

  async finalizeRecording(recordingId: string): Promise<{ sizeMb: number; path: string }> {
    const chunks = this.inMemoryChunks.get(recordingId) || [];
    const estimatedBytes = chunks.reduce((acc, c) => acc + c.length, 0);
    const sizeMb = Number((estimatedBytes / (1024 * 1024)).toFixed(2));
    const path = `C:\\Nagah\\Recordings\\${recordingId}_exam.mp4`;
    return { sizeMb, path };
  }

  async deleteRecording(recordingId: string): Promise<boolean> {
    this.inMemoryChunks.delete(recordingId);
    return true;
  }
}

class ExamRecordingService {
  private activeSessions: Map<string, ExamRecordingSession> = new Map();
  private storageEngine: IExamRecordingStorage = new LocalTemporaryRecordingStorage();

  /**
   * Start practical exam screen recording for a device/student
   */
  public startRecording(params: {
    examId: string;
    studentId: string;
    deviceId: string;
    sessionId?: string;
    actorId: string;
    storagePolicy?: StorageRetentionPolicy;
  }): ExamRecordingSession {
    const nowMs = Date.now();
    const recordingId = 'REC-EXAM-' + Math.random().toString(36).substring(2, 9);
    const policy = params.storagePolicy || 'DELETE_AFTER_7_DAYS';

    const session: ExamRecordingSession = {
      recordingId,
      examId: params.examId,
      studentId: params.studentId,
      deviceId: params.deviceId,
      sessionId: params.sessionId || 'SESS-EXAM-' + Math.floor(100 + Math.random() * 900),
      actorId: params.actorId,
      status: 'RECORDING',
      storagePolicy: policy,
      startedAt: new Date(nowMs).toISOString(),
      durationSeconds: 0,
      qualityProfile: 'LOW_720P_5FPS',
      storagePath: `C:\\Nagah\\Recordings\\${recordingId}_temp.mp4`,
      sizeMb: 0.1,
      uploadStatus: 'LOCAL_ONLY',
      expiresAt: new Date(nowMs + 7 * 24 * 60 * 60 * 1000).toISOString(),
    };

    this.activeSessions.set(params.deviceId, session);
    this.storageEngine.initializeRecording(session);
    return session;
  }

  /**
   * Pause recording
   */
  public pauseRecording(deviceId: string): ExamRecordingSession | null {
    const session = this.activeSessions.get(deviceId);
    if (session && session.status === 'RECORDING') {
      session.status = 'PAUSED';
      session.pausedAt = new Date().toISOString();
      this.activeSessions.set(deviceId, session);
      return session;
    }
    return null;
  }

  /**
   * Resume recording
   */
  public resumeRecording(deviceId: string): ExamRecordingSession | null {
    const session = this.activeSessions.get(deviceId);
    if (session && session.status === 'PAUSED') {
      session.status = 'RECORDING';
      this.activeSessions.set(deviceId, session);
      return session;
    }
    return null;
  }

  /**
   * Stop recording & finalize
   */
  public async stopRecording(deviceId: string): Promise<ExamRecordingSession | null> {
    const session = this.activeSessions.get(deviceId);
    if (session && (session.status === 'RECORDING' || session.status === 'PAUSED')) {
      session.status = 'FINALIZED';
      session.stoppedAt = new Date().toISOString();
      
      const startTime = new Date(session.startedAt).getTime();
      const endTime = new Date(session.stoppedAt).getTime();
      session.durationSeconds = Math.max(1, Math.floor((endTime - startTime) / 1000));

      const finalized = await this.storageEngine.finalizeRecording(session.recordingId);
      session.sizeMb = finalized.sizeMb || 4.2;
      session.storagePath = finalized.path;

      // Auto-delete if policy demands immediate purge
      if (session.storagePolicy === 'AUTO_DELETE_AFTER_UPLOAD') {
        session.uploadStatus = 'COMPLETED';
        session.status = 'DELETED';
        await this.storageEngine.deleteRecording(session.recordingId);
      }

      this.activeSessions.set(deviceId, session);
      return session;
    }
    return null;
  }

  /**
   * Get recording status for a device
   */
  public getRecordingStatus(deviceId: string): ExamRecordingSession | null {
    return this.activeSessions.get(deviceId) || null;
  }

  /**
   * List all exam recording sessions
   */
  public listRecordings(): ExamRecordingSession[] {
    return Array.from(this.activeSessions.values());
  }

  /**
   * Delete an exam recording
   */
  public async deleteRecording(recordingId: string): Promise<boolean> {
    for (const [deviceId, session] of this.activeSessions.entries()) {
      if (session.recordingId === recordingId) {
        session.status = 'DELETED';
        await this.storageEngine.deleteRecording(recordingId);
        this.activeSessions.delete(deviceId);
        return true;
      }
    }
    return false;
  }
}

export const examRecordingService = new ExamRecordingService();
