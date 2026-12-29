// Hardware & Cryptographically Bound Trusted Owner Device Registry
// - Never trusts IP addresses alone.
// - Never trusts legacy blanket `nagah_admin_trusted_device` flags on lab/trainer/external PCs.
// - Binds specifically to:
//   1. Electron Desktop Hardware Fingerprint (`window.nagahDesktop.getDeviceTrustInfo()`) stored in local gitignored config
//   2. Cryptographic Device Seal (`nagah_owner_device_seal_v2`) + browser hardware traits enrolled explicitly by `super_admin` (`POST /api/auth/enroll-owner-device`)

const SEAL_STORAGE_KEY = 'nagah_owner_device_seal_v2';
const VERIFIED_CACHE_KEY = 'nagah_owner_device_verified_v2';
const OWNER_USERNAME_KEY = 'nagah_owner_saved_username_v2';
const EXPLICIT_LOGOUT_KEY = 'nagah_explicit_logged_out';

export interface OwnerDeviceTrustState {
  isTrustedOwnerDevice: boolean;
  savedOwnerUsername: string;
  explicitLoggedOut: boolean;
  machineFingerprint?: string;
}

function isRestrictedNonOwnerSurface(): boolean {
  if (typeof window === 'undefined') return true;
  const search = new URLSearchParams(window.location.search || '');
  const path = (window.location.pathname || '').toLowerCase();
  const appRole = (
    search.get('appRole') ||
    sessionStorage.getItem('nagah_desktop_app_role') ||
    ''
  ).toLowerCase();
  const view = (search.get('view') || '').toLowerCase();
  const role = (search.get('role') || '').toLowerCase();

  if (
    appRole === 'lab' ||
    appRole === 'student' ||
    appRole === 'tr' ||
    appRole === 'teacher' ||
    appRole === 'accountant' ||
    path.startsWith('/lab') ||
    path.startsWith('/student') ||
    path.startsWith('/trainer') ||
    path.startsWith('/parent') ||
    ['kiosk', 'lab', 'lab_kiosk', 'student_kiosk', 'trainer_portal', 'student_portal', 'parent_portal'].includes(view) ||
    ['trainee_device', 'student', 'trainer', 'teacher', 'parent'].includes(role) ||
    search.get('kiosk') === 'true' ||
    search.get('lab') === 'true'
  ) {
    return true;
  }
  return false;
}

export function purgeLegacyUntrustedOwnerFlags(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem('nagah_admin_trusted_device');
    if (!isTrustedOwnerDeviceSync()) {
      localStorage.removeItem('nagah_saved_username');
      localStorage.removeItem(OWNER_USERNAME_KEY);
      sessionStorage.removeItem('nagah_admin_passcode_unlocked');
    }
  } catch {}
}

export function buildBrowserHardwareTraitSignature(): string {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return 'server';
  const parts = [
    navigator.platform || '',
    String(navigator.hardwareConcurrency || ''),
    String((navigator as any).deviceMemory || ''),
    `${window.screen?.width || 0}x${window.screen?.height || 0}x${window.screen?.colorDepth || 0}`,
    Intl.DateTimeFormat().resolvedOptions().timeZone || '',
    navigator.language || ''
  ];
  return parts.join('|');
}

export function getOrCreateOwnerDeviceSeal(): string {
  if (typeof window === 'undefined') return '';
  try {
    let existing = localStorage.getItem(SEAL_STORAGE_KEY);
    if (existing && existing.length >= 32) return existing;
    const bytes = new Uint8Array(32);
    if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    existing = Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    localStorage.setItem(SEAL_STORAGE_KEY, existing);
    return existing;
  } catch {
    return '';
  }
}

export function hasActiveOwnerDeviceSeal(): string {
  if (typeof window === 'undefined') return '';
  try {
    return localStorage.getItem(SEAL_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

/**
 * Synchronous check used during initial route boot (`App.tsx` / `LoginView.tsx`).
 * Only returns `true` when this device has already been verified against hardware fingerprint or server cryptographic seal.
 */
export function isTrustedOwnerDeviceSync(): boolean {
  if (typeof window === 'undefined') return false;
  if (isRestrictedNonOwnerSurface()) return false;
  try {
    return localStorage.getItem(VERIFIED_CACHE_KEY) === '1';
  } catch {
    return false;
  }
}

export function getSavedOwnerUsername(): string {
  if (!isTrustedOwnerDeviceSync()) return '';
  try {
    return (
      localStorage.getItem(OWNER_USERNAME_KEY) ||
      localStorage.getItem('nagah_saved_username') ||
      'admin'
    ).trim();
  } catch {
    return 'admin';
  }
}

export function saveTrustedOwnerUsername(username: string): void {
  if (typeof window === 'undefined') return;
  const clean = String(username || '').trim();
  if (!clean) return;
  try {
    if (isTrustedOwnerDeviceSync()) {
      localStorage.setItem(OWNER_USERNAME_KEY, clean);
    }
  } catch {}
}

export function markExplicitOwnerSignOut(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(EXPLICIT_LOGOUT_KEY, '1');
    sessionStorage.removeItem('nagah_admin_passcode_unlocked');
  } catch {}
}

export function clearExplicitOwnerSignOut(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(EXPLICIT_LOGOUT_KEY);
  } catch {}
}

export function isExplicitlySignedOut(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return sessionStorage.getItem(EXPLICIT_LOGOUT_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Live hardware + cryptographic verification against Electron desktop bridge and backend device registry.
 */
export async function verifyTrustedOwnerDeviceLive(): Promise<OwnerDeviceTrustState> {
  if (typeof window === 'undefined' || isRestrictedNonOwnerSurface()) {
    purgeLegacyUntrustedOwnerFlags();
    return {
      isTrustedOwnerDevice: false,
      savedOwnerUsername: '',
      explicitLoggedOut: isExplicitlySignedOut()
    };
  }

  let electronFp = '';
  let electronTrusted = false;

  try {
    const desk = (window as any).nagahDesktop;
    if (desk && typeof desk.getDeviceTrustInfo === 'function') {
      const info = await desk.getDeviceTrustInfo();
      if (info && typeof info === 'object') {
        electronFp = String(info.machineFingerprint || '');
        electronTrusted = Boolean(info.isTrustedOwnerDevice);
      }
    }
  } catch {}

  let serverTrusted = false;
  let serverSavedUsername = '';
  const existingSeal = hasActiveOwnerDeviceSeal();
  const traits = buildBrowserHardwareTraitSignature();

  if (existingSeal || electronFp) {
    try {
      const resp = await fetch('/api/auth/verify-owner-device', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deviceSeal: existingSeal || undefined,
          machineFingerprint: electronFp || undefined,
          hardwareTraits: traits
        })
      });
      if (resp.ok) {
        const data = await resp.json();
        serverTrusted = Boolean(data?.trusted);
        if (data?.ownerUsername) {
          serverSavedUsername = String(data.ownerUsername).trim();
        }
      }
    } catch {}
  }

  const verified = Boolean(electronTrusted || serverTrusted);
  try {
    localStorage.removeItem('nagah_admin_trusted_device');
    if (verified) {
      localStorage.setItem(VERIFIED_CACHE_KEY, '1');
      if (serverSavedUsername && !localStorage.getItem(OWNER_USERNAME_KEY)) {
        localStorage.setItem(OWNER_USERNAME_KEY, serverSavedUsername);
      }
    } else {
      localStorage.removeItem(VERIFIED_CACHE_KEY);
      localStorage.removeItem(OWNER_USERNAME_KEY);
      localStorage.removeItem('nagah_saved_username');
      sessionStorage.removeItem('nagah_admin_passcode_unlocked');
    }
  } catch {}

  const savedOwnerUsername = verified
    ? (localStorage.getItem(OWNER_USERNAME_KEY) || serverSavedUsername || 'admin').trim()
    : '';

  return {
    isTrustedOwnerDevice: verified,
    savedOwnerUsername,
    explicitLoggedOut: isExplicitlySignedOut(),
    machineFingerprint: electronFp || undefined
  };
}

/**
 * Enrolls the current owner laptop or primary design PC (requires active `super_admin` bearer token).
 */
export async function enrollCurrentOwnerDevice(
  authToken: string,
  ownerUsername: string,
  deviceLabel?: string
): Promise<boolean> {
  if (typeof window === 'undefined' || !authToken || isRestrictedNonOwnerSurface()) return false;
  try {
    const seal = getOrCreateOwnerDeviceSeal();
    const traits = buildBrowserHardwareTraitSignature();
    let machineFingerprint = '';
    const desk = (window as any).nagahDesktop;
    if (desk && typeof desk.enrollTrustedOwnerDevice === 'function') {
      const enrollDesk = await desk.enrollTrustedOwnerDevice({ ownerUsername, deviceLabel });
      if (enrollDesk?.machineFingerprint) {
        machineFingerprint = String(enrollDesk.machineFingerprint);
      }
    } else if (desk && typeof desk.getDeviceTrustInfo === 'function') {
      const info = await desk.getDeviceTrustInfo();
      if (info?.machineFingerprint) machineFingerprint = String(info.machineFingerprint);
    }

    const resp = await fetch('/api/auth/enroll-owner-device', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`
      },
      body: JSON.stringify({
        deviceSeal: seal,
        machineFingerprint: machineFingerprint || undefined,
        hardwareTraits: traits,
        ownerUsername: String(ownerUsername || 'admin').trim(),
        deviceLabel:
          deviceLabel ||
          (desk ? 'جهاز المالك الرئيسي (Desktop)' : 'جهاز المالك المعتمد (Primary PC)')
      })
    });
    const ok = resp.ok;
    if (ok || machineFingerprint) {
      localStorage.setItem(VERIFIED_CACHE_KEY, '1');
      localStorage.setItem(OWNER_USERNAME_KEY, String(ownerUsername || 'admin').trim());
      window.dispatchEvent(new Event('nagah-owner-device-trust-changed'));
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function revokeCurrentOwnerDevice(authToken?: string): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const seal = hasActiveOwnerDeviceSeal();
    const desk = (window as any).nagahDesktop;
    if (desk && typeof desk.revokeTrustedOwnerDevice === 'function') {
      await desk.revokeTrustedOwnerDevice().catch(() => {});
    }
    if (seal && authToken) {
      await fetch('/api/auth/revoke-owner-device', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ deviceSeal: seal })
      }).catch(() => {});
    }
  } finally {
    try {
      localStorage.removeItem(VERIFIED_CACHE_KEY);
      localStorage.removeItem(SEAL_STORAGE_KEY);
      localStorage.removeItem(OWNER_USERNAME_KEY);
      localStorage.removeItem('nagah_saved_username');
      localStorage.removeItem('nagah_admin_trusted_device');
      sessionStorage.removeItem('nagah_admin_passcode_unlocked');
      window.dispatchEvent(new Event('nagah-owner-device-trust-changed'));
    } catch {}
  }
}
