/**
 * Nagah On-Demand & Student Screenshot Service
 * Provides temporary TTL-based screenshot caching and student submission requests.
 * Screenshots do NOT enter permanent storage unless explicitly saved or attached to an incident.
 */

export interface TemporaryScreenshot {
  screenshotId: string;
  deviceId: string;
  capturedBy: string; // actorId or 'STUDENT'
  capturedRole: string;
  source: 'ON_DEMAND' | 'STUDENT_REQUEST' | 'STUDENT_SUBMISSION' | 'EXAM_INCIDENT';
  studentCode?: string;
  timestamp: string;
  capturedAtMs: number;
  expiresAtMs: number;
  base64Image: string;
  width: number;
  height: number;
  isSavedExplicitly: boolean;
  notes?: string;
}

class ScreenshotService {
  private screenshotCache: Map<string, TemporaryScreenshot> = new Map();
  private defaultTtlMs = 15 * 60 * 1000; // 15 minutes TTL

  /**
   * Save a temporary screenshot returned by Agent or submitted by student
   */
  public saveTemporaryScreenshot(params: {
    deviceId: string;
    capturedBy: string;
    capturedRole: string;
    source: 'ON_DEMAND' | 'STUDENT_REQUEST' | 'STUDENT_SUBMISSION' | 'EXAM_INCIDENT';
    studentCode?: string;
    base64Image: string;
    width?: number;
    height?: number;
    ttlMinutes?: number;
    notes?: string;
  }): TemporaryScreenshot {
    const nowMs = Date.now();
    const ttlMs = (params.ttlMinutes || 15) * 60 * 1000;
    const screenshotId = 'SHOT-' + Math.random().toString(36).substring(2, 9);

    const record: TemporaryScreenshot = {
      screenshotId,
      deviceId: params.deviceId,
      capturedBy: params.capturedBy,
      capturedRole: params.capturedRole,
      source: params.source,
      studentCode: params.studentCode,
      timestamp: new Date(nowMs).toISOString(),
      capturedAtMs: nowMs,
      expiresAtMs: nowMs + ttlMs,
      base64Image: params.base64Image,
      width: params.width || 1280,
      height: params.height || 720,
      isSavedExplicitly: false,
      notes: params.notes,
    };

    this.screenshotCache.set(screenshotId, record);
    return record;
  }

  /**
   * Get latest screenshot for a device
   */
  public getLatestDeviceScreenshot(deviceId: string): TemporaryScreenshot | null {
    const nowMs = Date.now();
    let latest: TemporaryScreenshot | null = null;

    for (const record of this.screenshotCache.values()) {
      if (record.deviceId === deviceId && (record.isSavedExplicitly || record.expiresAtMs > nowMs)) {
        if (!latest || record.capturedAtMs > latest.capturedAtMs) {
          latest = record;
        }
      }
    }

    return latest;
  }

  /**
   * Get screenshot by ID
   */
  public getScreenshotById(screenshotId: string): TemporaryScreenshot | null {
    const record = this.screenshotCache.get(screenshotId);
    if (!record) return null;
    const nowMs = Date.now();
    if (!record.isSavedExplicitly && record.expiresAtMs <= nowMs) {
      this.screenshotCache.delete(screenshotId);
      return null;
    }
    return record;
  }

  /**
   * Explicitly save a screenshot to prevent automatic TTL deletion
   */
  public saveScreenshotExplicitly(screenshotId: string, notes?: string): boolean {
    const record = this.screenshotCache.get(screenshotId);
    if (record) {
      record.isSavedExplicitly = true;
      if (notes) record.notes = notes;
      this.screenshotCache.set(screenshotId, record);
      return true;
    }
    return false;
  }

  /**
   * Clean expired temporary screenshots from memory
   */
  public cleanupExpiredScreenshots(): void {
    const nowMs = Date.now();
    for (const [id, record] of this.screenshotCache.entries()) {
      if (!record.isSavedExplicitly && record.expiresAtMs <= nowMs) {
        this.screenshotCache.delete(id);
      }
    }
  }
}

export const screenshotService = new ScreenshotService();
