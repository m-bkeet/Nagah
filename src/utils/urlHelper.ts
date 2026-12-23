/**
 * Helper to generate public shareable URLs that bypass developer authentication requirements.
 */
export function getPublicBaseUrl(): string {
  if (typeof window === 'undefined') return '';
  let origin = window.location.origin;
  if (origin.includes('ais-dev-')) {
    origin = origin.replace('ais-dev-', 'ais-pre-');
  }
  return origin;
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

export const LIVE_LAB_SERVER_URL = 'https://ais-pre-7wkppak7c63am6ebvulppu-481160813332.europe-west2.run.app';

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
    isLiveLabHost: !isVercel && !isDevContainer
  };
}

export function getLiveLabServerUrl(view?: string): string {
  if (typeof window !== 'undefined') {
    const origin = window.location.origin;
    if (origin.includes('ais-dev-')) {
      const pre = origin.replace('ais-dev-', 'ais-pre-');
      return view ? `${pre}/?view=${encodeURIComponent(view)}` : pre;
    }
    if (!origin.includes('vercel.app') && !origin.includes('versia.com')) {
      return view ? `${origin}/?view=${encodeURIComponent(view)}` : origin;
    }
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

export function getPublicStudentPortalUrl(_studentCode?: string): string {
  const base = getPublicBaseUrl();
  return `${base}/?view=student_portal`;
}

export function getPublicParentPortalUrl(_studentCode?: string): string {
  const base = getPublicBaseUrl();
  return `${base}/?view=parent_portal`;
}



