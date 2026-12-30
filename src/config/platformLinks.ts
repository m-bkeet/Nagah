export type PlatformLinkMode = 'local' | 'cloud';

export interface PlatformLinkSettings {
  mode: PlatformLinkMode;
  localBaseUrl: string; // مثال: http://127.0.0.1:3000 أو http://192.168.1.x:3000
  cloudBaseUrl: string; // الرابط العام الموحد (افتراضي: سحابة Cloudflare)
}

const STORAGE_KEY = 'nagah_platform_link_settings_v1';

export const DEFAULT_PLATFORM_LINKS: PlatformLinkSettings = {
  mode: 'cloud',
  localBaseUrl: 'http://127.0.0.1:3000',
  cloudBaseUrl: 'https://t.nagah.workers.dev',
};

function sanitizeBaseUrl(url: string): string {
  return (url || '').trim().replace(/\/+$/, '');
}

export function getPlatformLinkSettings(): PlatformLinkSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PLATFORM_LINKS };
    const parsed = JSON.parse(raw) as Partial<PlatformLinkSettings>;
    return {
      mode: parsed.mode === 'local' ? 'local' : 'cloud',
      localBaseUrl: sanitizeBaseUrl(parsed.localBaseUrl || DEFAULT_PLATFORM_LINKS.localBaseUrl),
      cloudBaseUrl: sanitizeBaseUrl(parsed.cloudBaseUrl || DEFAULT_PLATFORM_LINKS.cloudBaseUrl),
    };
  } catch {
    return { ...DEFAULT_PLATFORM_LINKS };
  }
}

export function savePlatformLinkSettings(next: Partial<PlatformLinkSettings>): PlatformLinkSettings {
  const current = getPlatformLinkSettings();
  const merged: PlatformLinkSettings = {
    mode: next.mode ?? current.mode,
    localBaseUrl: sanitizeBaseUrl(next.localBaseUrl ?? current.localBaseUrl),
    cloudBaseUrl: sanitizeBaseUrl(next.cloudBaseUrl ?? current.cloudBaseUrl),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
  window.dispatchEvent(new CustomEvent('nagah-links-updated', { detail: merged }));
  return merged;
}

export function getActivePlatformBaseUrl(): string {
  const s = getPlatformLinkSettings();
  return s.mode === 'local' ? s.localBaseUrl : s.cloudBaseUrl;
}

export function buildPlatformUrl(pathOrQuery: string): string {
  const base = sanitizeBaseUrl(getActivePlatformBaseUrl());
  if (!pathOrQuery) return base;
  if (pathOrQuery.startsWith('?')) return `${base}/${pathOrQuery}`;
  const cleanPath = pathOrQuery.replace(/^\/+/, '');
  return `${base}/${cleanPath}`;
}
