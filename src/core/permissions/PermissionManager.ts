// ============================================================================
// Nagah Smart Contextual Permission System
// Rules:
// 1. NEVER request camera/mic/notifications on application startup.
// 2. Only request permission when a specific feature is activated by the user.
// 3. Explain WHY the permission is needed before triggering the browser prompt.
// 4. Persist state in localStorage (unknown, granted, denied, blocked, unavailable).
// 5. Provide clear settings instructions when blocked/denied.
// ============================================================================

export type PermissionType = 'camera' | 'microphone' | 'notifications';
export type PermissionStatus = 'unknown' | 'prompt' | 'granted' | 'denied' | 'blocked' | 'unavailable';

const STORAGE_KEY = 'nagah_permissions_state_v1';

interface StoredPermissions {
  camera: PermissionStatus;
  microphone: PermissionStatus;
  notifications: PermissionStatus;
}

const getStoredPermissions = (): StoredPermissions => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    console.warn('Could not read permissions from localStorage:', e);
  }
  return {
    camera: 'unknown',
    microphone: 'unknown',
    notifications: 'unknown',
  };
};

const saveStoredPermissions = (perms: StoredPermissions) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(perms));
  } catch (e) {
    console.warn('Could not save permissions to localStorage:', e);
  }
};

export class PermissionManager {
  private static instance: PermissionManager;
  private state: StoredPermissions;
  private listeners: Array<(perms: StoredPermissions) => void> = [];

  private constructor() {
    this.state = getStoredPermissions();
  }

  public static getInstance(): PermissionManager {
    if (!PermissionManager.instance) {
      PermissionManager.instance = new PermissionManager();
    }
    return PermissionManager.instance;
  }

  public getStatus(type: PermissionType): PermissionStatus {
    return this.state[type];
  }

  public getAllStatuses(): StoredPermissions {
    return { ...this.state };
  }

  public setStatus(type: PermissionType, status: PermissionStatus) {
    this.state[type] = status;
    saveStoredPermissions(this.state);
    this.notifyListeners();
  }

  public subscribe(listener: (perms: StoredPermissions) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  private notifyListeners() {
    this.listeners.forEach(l => l({ ...this.state }));
  }

  /**
   * Contextually request a permission with real browser APIs
   */
  public async requestPermission(type: PermissionType): Promise<PermissionStatus> {
    try {
      if (type === 'notifications') {
        if (!('Notification' in window)) {
          this.setStatus(type, 'unavailable');
          return 'unavailable';
        }
        const result = await Notification.requestPermission();
        const mappedStatus: PermissionStatus = 
          result === 'granted' ? 'granted' : result === 'denied' ? 'denied' : 'prompt';
        this.setStatus(type, mappedStatus);
        return mappedStatus;
      }

      if (type === 'camera' || type === 'microphone') {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          this.setStatus(type, 'unavailable');
          return 'unavailable';
        }

        const constraints: MediaStreamConstraints = {
          video: type === 'camera',
          audio: type === 'microphone' || type === 'camera',
        };

        try {
          const stream = await navigator.mediaDevices.getUserMedia(constraints);
          // Stop stream immediately after permission acquisition
          stream.getTracks().forEach(track => track.stop());
          this.setStatus(type, 'granted');
          return 'granted';
        } catch (err: any) {
          if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
            this.setStatus(type, 'denied');
            return 'denied';
          }
          if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
            this.setStatus(type, 'unavailable');
            return 'unavailable';
          }
          this.setStatus(type, 'denied');
          return 'denied';
        }
      }

      return 'unknown';
    } catch (e) {
      console.warn(`Permission request for ${type} failed:`, e);
      this.setStatus(type, 'denied');
      return 'denied';
    }
  }

  public resetPermission(type: PermissionType) {
    this.setStatus(type, 'unknown');
  }
}

export const permissionManager = PermissionManager.getInstance();
