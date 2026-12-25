/**
 * Helper to generate public shareable URLs that bypass developer authentication requirements.
 */
export function getPublicBaseUrl(): string {
  if (typeof window === 'undefined') return DEFAULT_VERCEL_URL;
  const origin = (window.location.origin || '').replace(/\/+$/, '');
  // Never emit broken/ephemeral AI Studio container URLs (ais-dev- / ais-pre-) in verification QR codes or shared links.
  if (!origin || origin.includes('ais-dev-') || origin.includes('ais-pre-')) {
    return getVercelBaseUrl();
  }
  return origin;
}

export function sanitizePublicVerificationUrl(rawUrl?: string | null): string {
  const url = String(rawUrl || '').trim();
  if (!url) return '';
  if (url.includes('ais-dev-') || url.includes('ais-pre-') || url.includes('nagah-ms.vercel.app')) {
    try {
      const parsed = new URL(url);
      return `${getPublicBaseUrl()}${parsed.pathname}${parsed.search}${parsed.hash}`;
    } catch {
      return url.replace(/https?:\/\/[^/]+/, getPublicBaseUrl());
    }
  }
  return url;
}

export const DEFAULT_VERCEL_URL = 'https://ngah.vercel.app';

export function getVercelBaseUrl(): string {
  if (typeof window === 'undefined') return DEFAULT_VERCEL_URL;
  const custom = localStorage.getItem('nagah_custom_vercel_url')?.trim();
  if (custom && !custom.includes('nagah-ms.vercel.app')) {
    return custom.replace(/\/+$/, '');
  }
  if (window.location.origin.includes('vercel.app')) {
    return window.location.origin;
  }
  return DEFAULT_VERCEL_URL;
}

export function getPublicRegistrationUrl(): string {
  return `${getPublicBaseUrl()}/?view=register`;
}

export const LIVE_LAB_SERVER_URL = DEFAULT_VERCEL_URL;

export function isNonLiveLabHost(): { isVercel: boolean; isDevContainer: boolean; isLiveLabHost: boolean } {
  if (typeof window === 'undefined') {
    return { isVercel: false, isDevContainer: false, isLiveLabHost: true };
  }
  const host = window.location.hostname || '';
  const isVercel = host.includes('vercel.app') || host.includes('versia.com');
  const isDevContainer = host.includes('ais-dev-');
  return {
    isVercel,
    isDevContainer,
    isLiveLabHost: !isDevContainer
  };
}

export function getLiveLabServerUrl(view?: string): string {
  if (typeof window !== 'undefined') {
    const origin = window.location.origin;
    if (origin.includes('ais-dev-')) {
      const target = getVercelBaseUrl();
      return view ? `${target}/?view=${encodeURIComponent(view)}` : target;
    }
    if (origin.includes('ais-pre-')) {
      const target = getVercelBaseUrl();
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

export function getPublicSmartCardUrl(studentCode?: string): string {
  const base = getPublicBaseUrl();
  const clean = String(studentCode || '').trim();
  return clean
    ? `${base}/?view=smart_card&code=${encodeURIComponent(clean)}`
    : `${base}/?view=smart_card`;
}



