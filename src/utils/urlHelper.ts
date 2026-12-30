import {
  DEFAULT_CLOUD_BASE_URL,
  getExternalCloudBaseUrl,
  getKnownCloudDomainHosts,
  isLocalOrPrivateUrl,
  isRetiredCloudHost
} from '../config/platformLinks';

/**
 * Helper to generate public shareable URLs that bypass local/private IPs and dev container hosts.
 * Guarantees 127.0.0.1, localhost, and 192.168.x.x NEVER appear in external share links.
 */
export function getPublicBaseUrl(): string {
  if (typeof window === 'undefined') return DEFAULT_CLOUD_BASE_URL;
  const configuredCloud = getExternalCloudBaseUrl();
  const origin = (window.location.origin || '').replace(/\/+$/, '');
  if (!origin || isLocalOrPrivateUrl(origin) || isRetiredCloudHost(origin)) {
    return configuredCloud;
  }
  return configuredCloud || origin;
}

export function sanitizePublicVerificationUrl(rawUrl?: string | null): string {
  const url = String(rawUrl || '').trim();
  if (!url) return '';
  const activeBase = getPublicBaseUrl();
  try {
    const parsed = new URL(url.startsWith('http') ? url : `https://${url}`);
    const knownHosts = getKnownCloudDomainHosts();
    const isKnownPlatformDomain = knownHosts.includes(parsed.hostname.toLowerCase());
    if (isLocalOrPrivateUrl(url) || isRetiredCloudHost(url) || isKnownPlatformDomain) {
      return `${activeBase}${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
  } catch {
    if (isLocalOrPrivateUrl(url) || isRetiredCloudHost(url)) {
      return url.replace(/https?:\/\/[^/]+/, activeBase);
    }
  }
  return url;
}

export const DEFAULT_CLOUD_URL = DEFAULT_CLOUD_BASE_URL;
export const DEFAULT_VERCEL_URL = DEFAULT_CLOUD_BASE_URL;

export function getCloudBaseUrl(): string {
  return getExternalCloudBaseUrl();
}

export function getVercelBaseUrl(): string {
  return getExternalCloudBaseUrl();
}

export function getPublicRegistrationUrl(): string {
  return `${getPublicBaseUrl()}/?view=register`;
}

export const LIVE_LAB_SERVER_URL = DEFAULT_CLOUD_BASE_URL;

export function isNonLiveLabHost(): { isVercel: boolean; isDevContainer: boolean; isLiveLabHost: boolean } {
  if (typeof window === 'undefined') {
    return { isVercel: false, isDevContainer: false, isLiveLabHost: true };
  }
  const host = (window.location.hostname || '').toLowerCase();
  const isVercel = host.includes('vercel.app');
  const isDevContainer = host.includes('ais-dev-') || host.includes('ais-pre-');
  return {
    isVercel,
    isDevContainer,
    isLiveLabHost: !isDevContainer
  };
}

export function getLiveLabServerUrl(view?: string): string {
  if (typeof window !== 'undefined') {
    const origin = window.location.origin;
    if (origin.includes('ais-dev-') || origin.includes('ais-pre-')) {
      const target = getCloudBaseUrl();
      return view ? `${target}/?view=${encodeURIComponent(view)}` : target;
    }
    return view ? `${origin}/?view=${encodeURIComponent(view)}` : origin;
  }
  return view ? `${LIVE_LAB_SERVER_URL}/?view=${encodeURIComponent(view)}` : LIVE_LAB_SERVER_URL;
}

export function getPublicKioskUrl(_secured: boolean = false): string {
  return getLiveLabServerUrl('kiosk');
}

export function getPublicTrainerRegistrationUrl(): string {
  return `${getPublicBaseUrl()}/?trainer_register=true`;
}

export function getPublicTrainerPortalUrl(trainerId?: string): string {
  const base = getPublicBaseUrl();
  return trainerId
    ? `${base}/?view=trainer_portal&trainerId=${trainerId}`
    : `${base}/?view=trainer_portal`;
}

export function getPublicStudentPortalUrl(studentCode?: string): string {
  const base = getPublicBaseUrl();
  const clean = String(studentCode || '').trim();
  return clean
    ? `${base}/?view=student_portal&code=${encodeURIComponent(clean)}`
    : `${base}/?view=student_portal`;
}

export function getPublicParentPortalUrl(studentCode?: string): string {
  const base = getPublicBaseUrl();
  const clean = String(studentCode || '').trim();
  return clean
    ? `${base}/?view=parent_portal&code=${encodeURIComponent(clean)}`
    : `${base}/?view=parent_portal`;
}

export function getPublicInteractiveExamUrl(examId?: string): string {
  const base = getPublicBaseUrl();
  const clean = String(examId || '').trim();
  return clean
    ? `${base}/?view=interactive-exam&examId=${encodeURIComponent(clean)}`
    : `${base}/?view=interactive-exam`;
}

export function getPublicSmartCardUrl(studentCode?: string): string {
  const base = getPublicBaseUrl();
  const clean = String(studentCode || '').trim();
  return clean
    ? `${base}/?view=smart_card&code=${encodeURIComponent(clean)}`
    : `${base}/?view=smart_card`;
}



