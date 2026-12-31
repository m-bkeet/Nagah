export type PlatformLinkMode = 'local' | 'cloud';

export interface CloudDomainEntry {
  id: string;
  label: string;
  url: string;
  enabled: boolean;
  provider?: 'cloudflare' | 'vercel' | 'custom';
}

export interface PlatformLinkSettings {
  mode: PlatformLinkMode;
  localBaseUrl: string; // رابط المعمل الداخلي (LAN) مثل: http://192.168.1.10:3000
  lanBaseUrl?: string; // مرادف متوافق لـ localBaseUrl
  cloudBaseUrl: string; // الرابط العام النشط لوضع السحابة
  apiBaseUrl?: string; // رابط سيرفر API الخلفي اختياري
  activeCloudDomainId?: string;
  cloudDomains?: CloudDomainEntry[];
}

const STORAGE_KEY = 'nagah_platform_link_settings_v1';

export const DEFAULT_CLOUD_BASE_URL = 'https://t.nagah.workers.dev';
export const DEFAULT_VERCEL_FALLBACK_URL = 'https://ngah.vercel.app';

export const DEFAULT_CLOUD_DOMAINS: CloudDomainEntry[] = [
  {
    id: 'cloudflare',
    label: 'Cloudflare (النشط)',
    url: DEFAULT_CLOUD_BASE_URL,
    enabled: true,
    provider: 'cloudflare',
  },
  {
    id: 'vercel',
    label: 'Vercel (مغلق مؤقتاً)',
    url: DEFAULT_VERCEL_FALLBACK_URL,
    enabled: false,
    provider: 'vercel',
  },
];

export const DEFAULT_PLATFORM_LINKS: PlatformLinkSettings = {
  mode: 'cloud',
  localBaseUrl: 'http://localhost:3000',
  lanBaseUrl: 'http://localhost:3000',
  cloudBaseUrl: DEFAULT_CLOUD_BASE_URL,
  apiBaseUrl: '',
  activeCloudDomainId: 'cloudflare',
  cloudDomains: DEFAULT_CLOUD_DOMAINS,
};

function sanitizeBaseUrl(url: string): string {
  return (url || '').trim().replace(/\/+$/, '');
}

export function isLocalOrPrivateUrl(rawUrl?: string | null): boolean {
  const value = String(rawUrl || '').trim().toLowerCase();
  if (!value) return true;
  try {
    const parsed = new URL(value.startsWith('http') ? value : `http://${value}`);
    const host = (parsed.hostname || '').toLowerCase();
    return (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host === '[::1]' ||
      host.endsWith('.local') ||
      /^192\.168\./.test(host) ||
      /^10\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      host.includes('ais-dev-') ||
      host.includes('ais-pre-')
    );
  } catch {
    return /(localhost|127\.0\.0\.1|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.|ais-dev-|ais-pre-)/i.test(value);
  }
}

function normalizeCloudDomains(rawDomains?: CloudDomainEntry[]): CloudDomainEntry[] {
  const baseList = Array.isArray(rawDomains) && rawDomains.length > 0 ? rawDomains : DEFAULT_CLOUD_DOMAINS;
  const cleaned: CloudDomainEntry[] = [];
  const seenIds = new Set<string>();

  for (const item of baseList) {
    if (!item || !item.id) continue;
    const id = String(item.id).trim();
    if (seenIds.has(id)) continue;
    const cleanUrl = sanitizeBaseUrl(item.url || '');
    if (!cleanUrl || isLocalOrPrivateUrl(cleanUrl)) continue;
    seenIds.add(id);
    cleaned.push({
      id,
      label: String(item.label || id).trim(),
      url: cleanUrl.startsWith('http') ? cleanUrl : `https://${cleanUrl}`,
      enabled: Boolean(item.enabled),
      provider: item.provider || (id === 'vercel' ? 'vercel' : id === 'cloudflare' ? 'cloudflare' : 'custom'),
    });
  }

  // Ensure Cloudflare & Vercel entries always exist so user can toggle Vercel ON/OFF or switch anytime
  if (!seenIds.has('cloudflare')) {
    cleaned.unshift({ ...DEFAULT_CLOUD_DOMAINS[0] });
  }
  if (!seenIds.has('vercel')) {
    cleaned.push({ ...DEFAULT_CLOUD_DOMAINS[1] });
  }

  // Guarantee at least one domain is enabled
  if (!cleaned.some((d) => d.enabled)) {
    const cf = cleaned.find((d) => d.id === 'cloudflare') || cleaned[0];
    if (cf) cf.enabled = true;
  }

  return cleaned;
}

export function isVercelDomainEnabled(): boolean {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
    if (!raw) return false;
    const parsed = JSON.parse(raw) as Partial<PlatformLinkSettings>;
    const domains = normalizeCloudDomains(parsed.cloudDomains);
    const vercelEntry = domains.find((d) => d.provider === 'vercel' || d.id === 'vercel' || d.url.toLowerCase().includes('vercel.app'));
    return Boolean(vercelEntry?.enabled);
  } catch {
    return false;
  }
}

export function isRetiredCloudHost(rawUrl?: string | null): boolean {
  const value = String(rawUrl || '').trim().toLowerCase();
  if (!value) return false;
  if (
    value.includes('nagah-ms.cloud.app') ||
    value.includes('ngah.cloud.app') ||
    value.includes('nagah-ms.vercel.app')
  ) {
    return true;
  }
  if (value.includes('vercel.app')) {
    return !isVercelDomainEnabled();
  }
  return false;
}

/**
 * Rewrites any legacy local, ephemeral, or retired platform URLs inside old or new text/posts
 * to the currently active public Cloud URL (Cloudflare Worker or custom domain).
 */
export function normalizeLegacyPlatformUrlsInText(rawText?: string | null): string {
  const text = String(rawText ?? '');
  if (!text) return '';
  const activeBase = getExternalCloudBaseUrl();
  const vercelAllowed = isVercelDomainEnabled();

  return text.replace(/https?:\/\/[^\s<>()"']+/gi, (matched) => {
    // Preserve trailing Arabic/English punctuation outside the URL
    const trailingMatch = matched.match(/[.,;:!?،؛)\]]+$/);
    const trailing = trailingMatch ? trailingMatch[0] : '';
    const cleanUrl = trailing ? matched.slice(0, -trailing.length) : matched;
    const lower = cleanUrl.toLowerCase();

    const isLegacyLocal =
      /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?(\/|$|\?)/i.test(cleanUrl);
    const isLegacyRetired =
      lower.includes('ais-dev-') ||
      lower.includes('ais-pre-') ||
      lower.includes('ngah.cloud.app') ||
      lower.includes('nagah-ms.cloud.app') ||
      lower.includes('nagah-ms.vercel.app') ||
      (!vercelAllowed && lower.includes('ngah.vercel.app'));

    if (!isLegacyLocal && !isLegacyRetired) {
      return matched;
    }

    try {
      const parsed = new URL(cleanUrl);
      const pathPart = parsed.pathname === '/' && !parsed.search && !parsed.hash ? '' : `${parsed.pathname}${parsed.search}${parsed.hash}`;
      return `${activeBase}${pathPart}${trailing}`;
    } catch {
      return `${activeBase}${trailing}`;
    }
  });
}

export function getKnownCloudDomainHosts(): string[] {
  const settings = getPlatformLinkSettings();
  const hosts = new Set<string>(['ngah.vercel.app', 't.nagah.workers.dev']);
  for (const d of settings.cloudDomains || []) {
    try {
      hosts.add(new URL(d.url).hostname.toLowerCase());
    } catch {}
  }
  return Array.from(hosts);
}

export function getPlatformLinkSettings(): PlatformLinkSettings {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
    if (!raw) return { ...DEFAULT_PLATFORM_LINKS, cloudDomains: DEFAULT_CLOUD_DOMAINS.map((d) => ({ ...d })) };
    const parsed = JSON.parse(raw) as Partial<PlatformLinkSettings>;
    const domains = normalizeCloudDomains(parsed.cloudDomains);
    const requestedActive = domains.find((d) => d.id === parsed.activeCloudDomainId && d.enabled);
    const firstEnabled = domains.find((d) => d.enabled) || domains[0];
    const activeEntry = requestedActive || firstEnabled;

    const rawCloud = sanitizeBaseUrl(parsed.cloudBaseUrl || activeEntry?.url || DEFAULT_CLOUD_BASE_URL);
    const vercelAllowed = Boolean(domains.find((d) => d.provider === 'vercel' || d.id === 'vercel')?.enabled);
    const isBlockedVercel = rawCloud.toLowerCase().includes('vercel.app') && !vercelAllowed;
    const safeCloud =
      !rawCloud || isLocalOrPrivateUrl(rawCloud) || rawCloud.toLowerCase().includes('nagah-ms.cloud.app') || isBlockedVercel
        ? (activeEntry?.url || DEFAULT_CLOUD_BASE_URL)
        : rawCloud;

    const resolvedLan = sanitizeBaseUrl(parsed.lanBaseUrl || parsed.localBaseUrl || DEFAULT_PLATFORM_LINKS.localBaseUrl);
    return {
      mode: parsed.mode === 'local' ? 'local' : 'cloud',
      localBaseUrl: resolvedLan,
      lanBaseUrl: resolvedLan,
      cloudBaseUrl: activeEntry?.url || safeCloud,
      apiBaseUrl: sanitizeBaseUrl(parsed.apiBaseUrl || ''),
      activeCloudDomainId: activeEntry?.id || 'cloudflare',
      cloudDomains: domains,
    };
  } catch {
    return { ...DEFAULT_PLATFORM_LINKS, cloudDomains: DEFAULT_CLOUD_DOMAINS.map((d) => ({ ...d })) };
  }
}

export function savePlatformLinkSettings(next: Partial<PlatformLinkSettings>): PlatformLinkSettings {
  const current = getPlatformLinkSettings();
  const nextDomains = normalizeCloudDomains(next.cloudDomains ?? current.cloudDomains);

  // If caller explicitly passed a new cloudBaseUrl without specifying activeCloudDomainId, sync active entry URL
  let activeId = next.activeCloudDomainId ?? current.activeCloudDomainId ?? 'cloudflare';
  let activeEntry = nextDomains.find((d) => d.id === activeId && d.enabled);

  if (next.cloudBaseUrl && !next.activeCloudDomainId) {
    const cleanPassed = sanitizeBaseUrl(next.cloudBaseUrl);
    const matched = nextDomains.find((d) => sanitizeBaseUrl(d.url).toLowerCase() === cleanPassed.toLowerCase() && d.enabled);
    if (matched) {
      activeEntry = matched;
      activeId = matched.id;
    } else if (activeEntry && !isLocalOrPrivateUrl(cleanPassed)) {
      activeEntry.url = cleanPassed.startsWith('http') ? cleanPassed : `https://${cleanPassed}`;
    }
  }

  if (!activeEntry) {
    activeEntry = nextDomains.find((d) => d.enabled) || nextDomains[0];
    activeId = activeEntry?.id || 'cloudflare';
  }

  const safeCloud = activeEntry?.url || DEFAULT_CLOUD_BASE_URL;
  const nextLan = sanitizeBaseUrl(next.lanBaseUrl ?? next.localBaseUrl ?? current.lanBaseUrl ?? current.localBaseUrl);
  const merged: PlatformLinkSettings = {
    mode: next.mode ?? current.mode,
    localBaseUrl: nextLan,
    lanBaseUrl: nextLan,
    cloudBaseUrl: safeCloud,
    apiBaseUrl: sanitizeBaseUrl(next.apiBaseUrl ?? current.apiBaseUrl ?? ''),
    activeCloudDomainId: activeId,
    cloudDomains: nextDomains,
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    localStorage.removeItem('nagah_custom_vercel_url');
    if (merged.apiBaseUrl) {
      localStorage.setItem('nagah_custom_api_url', merged.apiBaseUrl);
    } else if (next.apiBaseUrl === '') {
      localStorage.removeItem('nagah_custom_api_url');
    }
  } catch {}
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('nagah-links-updated', { detail: merged }));
  }
  return merged;
}

export function getExternalCloudBaseUrl(): string {
  const s = getPlatformLinkSettings();
  if (s.cloudBaseUrl && !isLocalOrPrivateUrl(s.cloudBaseUrl) && !isRetiredCloudHost(s.cloudBaseUrl)) {
    return sanitizeBaseUrl(s.cloudBaseUrl);
  }
  if (typeof window !== 'undefined') {
    const origin = sanitizeBaseUrl(window.location.origin || '');
    if (origin && !isLocalOrPrivateUrl(origin) && !isRetiredCloudHost(origin)) {
      return origin;
    }
  }
  return DEFAULT_CLOUD_BASE_URL;
}

export function getActivePlatformBaseUrl(): string {
  const s = getPlatformLinkSettings();
  return s.mode === 'local' ? (s.lanBaseUrl || s.localBaseUrl) : getExternalCloudBaseUrl();
}

export function buildPlatformUrl(pathOrQuery: string, forceExternalCloud = false): string {
  const base = sanitizeBaseUrl(forceExternalCloud ? getExternalCloudBaseUrl() : getActivePlatformBaseUrl());
  if (!pathOrQuery) return base;
  if (pathOrQuery.startsWith('?')) return `${base}/${pathOrQuery}`;
  const cleanPath = pathOrQuery.replace(/^\/+/, '');
  return `${base}/${cleanPath}`;
}

export function resolvePlatformApiUrl(endpoint: string): string {
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const normalizedApiPath = cleanEndpoint.startsWith('/api/') || cleanEndpoint === '/api'
    ? cleanEndpoint
    : `/api${cleanEndpoint}`;

  if (typeof window !== 'undefined') {
    const curOrigin = sanitizeBaseUrl(window.location.origin);
    const curHost = (window.location.hostname || '').toLowerCase();
    const isHttpsPage = window.location.protocol === 'https:';
    const isSelfHostedBackend =
      curHost === 'localhost' ||
      curHost === '127.0.0.1' ||
      curHost.includes('ais-dev-') ||
      curHost.includes('ais-pre-') ||
      /^192\.168\./.test(curHost) ||
      /^10\./.test(curHost) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(curHost);

    // Local / LAN / AI Studio preview already run the full Express /api on the same origin
    if (isSelfHostedBackend) {
      return normalizedApiPath;
    }

    const settings = getPlatformLinkSettings();
    const explicitApi = sanitizeBaseUrl(settings.apiBaseUrl || localStorage.getItem('nagah_custom_api_url') || '');
    const isMixedContentBlocked = isHttpsPage && explicitApi.startsWith('http://');
    if (
      explicitApi &&
      (explicitApi.startsWith('http://') || explicitApi.startsWith('https://')) &&
      !isMixedContentBlocked &&
      !isRetiredCloudHost(explicitApi)
    ) {
      return explicitApi.endsWith('/api')
        ? `${explicitApi}${normalizedApiPath.slice(4)}`
        : `${explicitApi}${normalizedApiPath}`;
    }
    const envUrl = typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL;
    if (typeof envUrl === 'string' && envUrl.trim() && !envUrl.trim().startsWith('/')) {
      const cleanEnv = sanitizeBaseUrl(envUrl);
      const fullEnv = cleanEnv.startsWith('http') ? cleanEnv : `https://${cleanEnv}`;
      const envMixedBlocked = isHttpsPage && fullEnv.startsWith('http://');
      if (fullEnv && !envMixedBlocked && !fullEnv.startsWith(curOrigin) && !isRetiredCloudHost(fullEnv)) {
        return fullEnv.endsWith('/api')
          ? `${fullEnv}${normalizedApiPath.slice(4)}`
          : `${fullEnv}${normalizedApiPath}`;
      }
    }
  }
  return normalizedApiPath;
}

export function getPlatformApiFallbackUrl(endpoint: string): string | null {
  if (typeof window === 'undefined') return null;
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const normalizedApiPath = cleanEndpoint.startsWith('/api/') || cleanEndpoint === '/api'
    ? cleanEndpoint
    : `/api${cleanEndpoint}`;
  const curOrigin = sanitizeBaseUrl(window.location.origin);
  const settings = getPlatformLinkSettings();
  const candidates = [
    sanitizeBaseUrl(settings.apiBaseUrl || ''),
    sanitizeBaseUrl(localStorage.getItem('nagah_custom_api_url') || ''),
    sanitizeBaseUrl(typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL ? String(import.meta.env.VITE_API_BASE_URL) : ''),
    settings.mode === 'local' ? sanitizeBaseUrl(settings.lanBaseUrl || settings.localBaseUrl) : ''
  ].filter(Boolean);

  for (const raw of candidates) {
    if (!raw.startsWith('http://') && !raw.startsWith('https://')) continue;
    if (isRetiredCloudHost(raw)) continue;
    if (raw.startsWith(curOrigin)) continue;
    return raw.endsWith('/api') ? `${raw}${normalizedApiPath.slice(4)}` : `${raw}${normalizedApiPath}`;
  }
  return null;
}
