/**
 * Nagah Device Management API Client Service
 * Real HTTP & WebSocket communication client for Nagah Lab Devices.
 */

import { LabDevice, DeviceCommand, AuditLogEntry } from '../types/deviceTypes';
import { ProtocolCommandType } from '../contracts/agentProtocol';

export interface DeviceStatusSummaryResponse {
  total: number;
  online: number;
  offline: number;
  busy: number;
  locked: number;
  inSession: number;
  updating: number;
  error: number;
}

export class DeviceApiService {
  private baseUrl = '/api/devices';

  /**
   * Fetch list of registered devices from backend
   */
  async fetchDevices(filters?: { branchId?: string; labId?: string; status?: string }): Promise<LabDevice[]> {
    try {
      const queryParams = new URLSearchParams();
      if (filters?.branchId) queryParams.append('branchId', filters.branchId);
      if (filters?.labId) queryParams.append('labId', filters.labId);
      if (filters?.status) queryParams.append('status', filters.status);

      const url = `${this.baseUrl}${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
      const res = await fetch(url);
      const data = await res.json();

      if (data.success && data.data?.devices) {
        return data.data.devices as LabDevice[];
      }
      throw new Error(data.error || 'Failed to fetch devices');
    } catch (err) {
      console.warn('DeviceApiService.fetchDevices error:', err);
      throw err;
    }
  }

  /**
   * Fetch aggregated device status summary
   */
  async fetchDeviceStatusSummary(): Promise<DeviceStatusSummaryResponse> {
    try {
      const res = await fetch(`${this.baseUrl}/status`);
      const data = await res.json();
      if (data.success && data.data?.summary) {
        return data.data.summary;
      }
      throw new Error(data.error || 'Failed to fetch status summary');
    } catch (err) {
      console.warn('DeviceApiService.fetchDeviceStatusSummary error:', err);
      throw err;
    }
  }

  /**
   * Dispatch remote command to a device
   */
  async sendCommand(payload: {
    deviceId: string;
    command: ProtocolCommandType;
    params?: Record<string, any>;
    actorId?: string;
    actorRole?: string;
  }): Promise<DeviceCommand> {
    try {
      const res = await fetch(`${this.baseUrl}/command`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (data.success && data.data) {
        const cmd = data.data;
        return {
          id: cmd.commandId,
          deviceId: cmd.deviceId,
          deviceName: cmd.deviceName,
          commandType: cmd.command as any,
          params: cmd.params,
          status: cmd.status,
          requestedBy: cmd.actorId,
          requestedRole: cmd.actorRole,
          timestamp: cmd.requestedAt,
        };
      }
      throw new Error(data.error || 'Failed to send command');
    } catch (err) {
      console.warn('DeviceApiService.sendCommand error:', err);
      throw err;
    }
  }

  /**
   * Student Lab Check-in
   */
  async studentCheckIn(payload: {
    studentCode: string;
    deviceId: string;
    sessionId?: string;
  }) {
    try {
      const res = await fetch(`${this.baseUrl}/checkin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (data.success) {
        return data.data;
      }
      throw new Error(data.error || 'Student Lab Check-in failed');
    } catch (err) {
      console.warn('DeviceApiService.studentCheckIn error:', err);
      throw err;
    }
  }

  /**
   * Student Lab Check-out
   */
  async studentCheckOut(payload: {
    deviceId: string;
    studentCode?: string;
    reason?: string;
  }) {
    try {
      const res = await fetch(`${this.baseUrl}/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (data.success) {
        return data.data;
      }
      throw new Error(data.error || 'Student Lab Check-out failed');
    } catch (err) {
      console.warn('DeviceApiService.studentCheckOut error:', err);
      throw err;
    }
  }

  /**
   * Fetch device audit logs
   */
  async fetchAuditLogs(deviceId?: string): Promise<AuditLogEntry[]> {
    try {
      const url = deviceId ? `${this.baseUrl}/${deviceId}/audit` : `${this.baseUrl}/LAB-A-01/audit`;
      const res = await fetch(url);
      const data = await res.json();

      if (data.success && data.data?.logs) {
        return data.data.logs.map((log: any) => ({
          id: log.auditId,
          timestamp: log.timestamp,
          userId: log.actorId,
          userName: log.actorId,
          userRole: log.actorRole,
          deviceId: log.deviceId,
          deviceLab: log.labId,
          action: log.action,
          status: log.result,
          details: log.errorMessage || `Action ${log.action} executed.`,
          ipAddress: log.ipAddress || '127.0.0.1',
        }));
      }
      return [];
    } catch (err) {
      console.warn('DeviceApiService.fetchAuditLogs error:', err);
      return [];
    }
  }
}

export const deviceApiService = new DeviceApiService();
