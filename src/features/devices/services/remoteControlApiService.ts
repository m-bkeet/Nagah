/**
 * Nagah Remote Control API Client Service
 * Manages remote control sessions and input event transport.
 */

import { RemoteInputEvent, RemoteControlSession } from '../../../server/remoteControlSessionRegistryService';

export class RemoteControlApiService {
  private baseUrl = '/api/devices';

  async startSession(deviceId: string, controllerUserId = 'ADMIN-01', controllerRole = 'SUPER_ADMIN'): Promise<RemoteControlSession | null> {
    try {
      const res = await fetch(`${this.baseUrl}/${deviceId}/remote-control/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ controllerUserId, controllerRole }),
      });
      const data = await res.json();
      if (data.success && data.data) {
        return data.data as RemoteControlSession;
      }
      return null;
    } catch (err) {
      console.error('RemoteControlApiService.startSession error:', err);
      return null;
    }
  }

  async endSession(deviceId: string): Promise<boolean> {
    try {
      const res = await fetch(`${this.baseUrl}/${deviceId}/remote-control/end`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      return data.success;
    } catch (err) {
      console.error('RemoteControlApiService.endSession error:', err);
      return false;
    }
  }

  async sendInputBatch(deviceId: string, events: RemoteInputEvent[]): Promise<boolean> {
    try {
      if (!events || events.length === 0) return true;
      const res = await fetch(`${this.baseUrl}/${deviceId}/remote-control/input`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ events }),
      });
      const data = await res.json();
      return data.success;
    } catch (err) {
      // Suppress network spam on throttled move events
      return false;
    }
  }

  async getSession(deviceId: string): Promise<RemoteControlSession | null> {
    try {
      const res = await fetch(`${this.baseUrl}/${deviceId}/remote-control/session`);
      const data = await res.json();
      if (data.success && data.data?.session) {
        return data.data.session as RemoteControlSession;
      }
      return null;
    } catch (err) {
      return null;
    }
  }
}

export const remoteControlApiService = new RemoteControlApiService();
