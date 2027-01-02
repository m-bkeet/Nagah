import crypto from 'node:crypto';
import { db } from './db.ts';
import type { SocialOAuthProvider } from './oauthHelpers.ts';
import { broadcastLabEvent } from './labWs.ts';

export type SocialPublishCategory =
  | 'posts'
  | 'certificates'
  | 'ceremonies'
  | 'projects'
  | 'booksAndSummaries'
  | 'lectureWinners'
  | 'videos'
  | 'kahootPublic'
  | 'examResults';

export type SocialPlatform = 'facebook' | 'instagram' | 'linkedin' | 'youtube';

export interface SocialAutoPublishRules {
  posts: boolean;
  certificates: boolean;
  ceremonies: boolean;
  projects: boolean;
  booksAndSummaries: boolean;
  lectureWinners: boolean;
  videos: boolean;
  kahootPublic: boolean;
  examResults: boolean;
  inboundFacebookSync: boolean;
}

export const DEFAULT_SOCIAL_RULES: SocialAutoPublishRules = {
  posts: true,
  certificates: true,
  ceremonies: true,
  projects: true,
  booksAndSummaries: true,
  lectureWinners: true,
  videos: true,
  kahootPublic: true,
  examResults: false,
  inboundFacebookSync: true
};

interface StoredMetaPage {
  id: string;
  name: string;
  category?: string;
  accessToken: string;
  instagramBusinessAccountId?: string;
  instagramUsername?: string;
}

interface StoredSocialSecrets {
  meta?: {
    userAccessToken: string;
    userName?: string;
    pages: StoredMetaPage[];
    selectedPageId?: string;
    connectedAt: string;
    webhookVerifyToken?: string;
    knownOutboundFbPostIds?: string[];
    lastInboundSyncAt?: string;
    lastInboundImportedCount?: number;
    lastInboundError?: string;
    envPageMeta?: {
      pageId: string;
      name?: string;
      category?: string;
      instagramBusinessAccountId?: string;
      instagramUsername?: string;
      lastTestedAt?: string;
      lastTestOk?: boolean;
      lastTestMessage?: string;
    };
  };
  linkedin?: {
    accessToken: string;
    authorUrn: string;
    authorName?: string;
    expiresAt?: number;
    connectedAt: string;
  };
  youtube?: {
    accessToken: string;
    refreshToken?: string;
    channelTitle?: string;
    expiresAt?: number;
    connectedAt: string;
  };
}

export interface SocialPublishResultItem {
  platform: SocialPlatform;
  ok: boolean;
  externalId?: string;
  externalUrl?: string;
  error?: string;
}

export interface SocialPublishHistoryEntry {
  id: string;
  category: SocialPublishCategory;
  title: string;
  caption: string;
  verifyUrl?: string;
  results: SocialPublishResultItem[];
  createdAt: string;
}

export interface PendingExamApprovalItem {
  id: string;
  examTitle: string;
  caption: string;
  imageUrl?: string;
  verifyUrl?: string;
  createdAt: string;
}

function ensureSettingsBuckets(): {
  secrets: StoredSocialSecrets;
  rules: SocialAutoPublishRules;
  history: SocialPublishHistoryEntry[];
  queue: PendingExamApprovalItem[];
} {
  const data = db.getData() as any;
  if (!data.settings) data.settings = {};
  if (!data.settings._socialAutoPublishSecrets) {
    data.settings._socialAutoPublishSecrets = {} as StoredSocialSecrets;
  }
  if (!data.settings._socialAutoPublishRules) {
    data.settings._socialAutoPublishRules = { ...DEFAULT_SOCIAL_RULES };
  } else {
    data.settings._socialAutoPublishRules = {
      ...DEFAULT_SOCIAL_RULES,
      ...data.settings._socialAutoPublishRules
    };
  }
  if (!Array.isArray(data.settings._socialPublishHistory)) {
    data.settings._socialPublishHistory = [];
  }
  if (!Array.isArray(data.settings._socialExamQueue)) {
    data.settings._socialExamQueue = [];
  }
  return {
    secrets: data.settings._socialAutoPublishSecrets as StoredSocialSecrets,
    rules: data.settings._socialAutoPublishRules as SocialAutoPublishRules,
    history: data.settings._socialPublishHistory as SocialPublishHistoryEntry[],
    queue: data.settings._socialExamQueue as PendingExamApprovalItem[]
  };
}

function sanitizeTokenFromText(text: string, token?: string): string {
  let clean = String(text || '');
  if (token && token.length >= 6) {
    clean = clean.split(token).join('[REDACTED]');
  }
  return clean.replace(/EAA[A-Za-z0-9_-]{12,}/g, '[REDACTED]').slice(0, 400);
}

export function getDirectEnvMetaPage(): StoredMetaPage | undefined {
  const pageId = (process.env['META_PAGE_ID'] || '').trim();
  const accessToken = (process.env['META_PAGE_ACCESS_TOKEN'] || '').trim();
  if (!pageId || !accessToken) return undefined;
  const { secrets } = ensureSettingsBuckets();
  const cached = secrets.meta?.envPageMeta?.pageId === pageId ? secrets.meta.envPageMeta : undefined;
  return {
    id: pageId,
    name: cached?.name || 'النجاح للتدريب والاستشارات',
    category: cached?.category,
    accessToken,
    instagramBusinessAccountId: cached?.instagramBusinessAccountId,
    instagramUsername: cached?.instagramUsername
  };
}

export function getMetaConnectionMode(): 'env_token' | 'oauth' | 'none' {
  if (getDirectEnvMetaPage()) return 'env_token';
  const { secrets } = ensureSettingsBuckets();
  if (secrets.meta?.userAccessToken && Array.isArray(secrets.meta.pages) && secrets.meta.pages.length > 0) {
    return 'oauth';
  }
  return 'none';
}

export function getSelectedMetaPage(): StoredMetaPage | undefined {
  // Priority 1: Direct Secrets mode (META_PAGE_ID + META_PAGE_ACCESS_TOKEN) — no OAuth Redirect URL required
  const envPage = getDirectEnvMetaPage();
  if (envPage) return envPage;
  // Priority 2: Optional OAuth fallback
  const { secrets } = ensureSettingsBuckets();
  const meta = secrets.meta;
  if (!meta || !Array.isArray(meta.pages) || !meta.pages.length) return undefined;
  return meta.pages.find((p) => p.id === meta.selectedPageId) || meta.pages[0];
}

export function getOrCreateMetaWebhookVerifyToken(): string {
  const envTok = (process.env['META_WEBHOOK_VERIFY_TOKEN'] || '').trim();
  if (envTok) return envTok;
  const { secrets } = ensureSettingsBuckets();
  if (!secrets.meta) {
    secrets.meta = {
      userAccessToken: '',
      pages: [],
      connectedAt: '',
      webhookVerifyToken: crypto.randomBytes(24).toString('hex')
    };
    void db.saveLocalOnly().catch(() => {});
  } else if (!secrets.meta.webhookVerifyToken) {
    secrets.meta.webhookVerifyToken = crypto.randomBytes(24).toString('hex');
    void db.saveLocalOnly().catch(() => {});
  }
  return secrets.meta.webhookVerifyToken!;
}

export function getSocialPublicStatus(includeAdminSecrets = false) {
  const { secrets, rules, history, queue } = ensureSettingsBuckets();
  const mode = getMetaConnectionMode();
  const selectedPage = getSelectedMetaPage();
  const webhookVerifyToken = includeAdminSecrets ? getOrCreateMetaWebhookVerifyToken() : undefined;
  const envTokenConfigured = Boolean(
    (process.env['META_PAGE_ID'] || '').trim() &&
      (process.env['META_PAGE_ACCESS_TOKEN'] || '').trim()
  );
  const partialEnvHint =
    !envTokenConfigured &&
    Boolean(
      (process.env['META_PAGE_ID'] || '').trim() ||
        (process.env['META_PAGE_ACCESS_TOKEN'] || '').trim()
    )
      ? (process.env['META_PAGE_ID'] || '').trim()
        ? 'missing_token'
        : 'missing_page_id'
      : undefined;

  return {
    meta: {
      connected: Boolean(selectedPage?.accessToken),
      mode,
      envTokenConfigured,
      partialEnvHint,
      userName: mode === 'env_token' ? 'توكن مباشر من Secrets' : secrets.meta?.userName,
      selectedPageId: selectedPage?.id,
      selectedPageName: selectedPage?.name,
      instagramAccountId: selectedPage?.instagramBusinessAccountId,
      instagramUsername: selectedPage?.instagramUsername,
      availablePagesCount:
        mode === 'env_token'
          ? 1
          : Array.isArray(secrets.meta?.pages)
          ? secrets.meta!.pages.length
          : 0,
      lastInboundSyncAt: secrets.meta?.lastInboundSyncAt,
      lastInboundImportedCount: secrets.meta?.lastInboundImportedCount ?? 0,
      lastInboundError: secrets.meta?.lastInboundError,
      lastTestedAt: secrets.meta?.envPageMeta?.lastTestedAt,
      lastTestOk: secrets.meta?.envPageMeta?.lastTestOk,
      lastTestMessage: secrets.meta?.envPageMeta?.lastTestMessage,
      ...(includeAdminSecrets ? { webhookVerifyToken } : {})
    },
    linkedin: {
      connected: Boolean(secrets.linkedin?.accessToken && secrets.linkedin?.authorUrn),
      authorName: secrets.linkedin?.authorName
    },
    youtube: {
      connected: Boolean(secrets.youtube?.accessToken),
      channelTitle: secrets.youtube?.channelTitle
    },
    rules: { ...rules },
    envConfigured: {
      meta: Boolean(process.env['META_APP_ID'] && process.env['META_APP_SECRET']),
      metaToken: envTokenConfigured,
      metaWebhookToken: Boolean((process.env['META_WEBHOOK_VERIFY_TOKEN'] || '').trim()),
      linkedin: Boolean(process.env['LINKEDIN_CLIENT_ID'] && process.env['LINKEDIN_CLIENT_SECRET']),
      youtube: Boolean(process.env['YOUTUBE_CLIENT_ID'] && process.env['YOUTUBE_CLIENT_SECRET'])
    },
    history: history.slice(0, 30),
    examApprovalQueue: queue.slice(0, 30)
  };
}

export function listMetaPagesForSelection() {
  const { secrets } = ensureSettingsBuckets();
  const meta = secrets.meta;
  if (!meta || !Array.isArray(meta.pages)) return [];
  return meta.pages.map((p) => ({
    id: p.id,
    name: p.name,
    category: p.category,
    hasInstagram: Boolean(p.instagramBusinessAccountId),
    instagramUsername: p.instagramUsername,
    selected: p.id === meta.selectedPageId
  }));
}

export async function selectMetaPage(pageId: string): Promise<{ ok: boolean; error?: string }> {
  const { secrets } = ensureSettingsBuckets();
  if (!secrets.meta || !Array.isArray(secrets.meta.pages)) {
    return { ok: false, error: 'لم يتم ربط حساب فيسبوك بعد' };
  }
  const found = secrets.meta.pages.find((p) => p.id === pageId);
  if (!found) {
    return { ok: false, error: 'الصفحة غير موجودة ضمن الصفحات التي تديرها' };
  }
  secrets.meta.selectedPageId = found.id;
  await db.saveLocalOnly().catch(() => {});
  return { ok: true };
}

export async function updateSocialRules(patch: Partial<SocialAutoPublishRules>): Promise<SocialAutoPublishRules> {
  const { rules } = ensureSettingsBuckets();
  const allowedKeys: Array<keyof SocialAutoPublishRules> = [
    'posts',
    'certificates',
    'ceremonies',
    'projects',
    'booksAndSummaries',
    'lectureWinners',
    'videos',
    'kahootPublic',
    'examResults',
    'inboundFacebookSync'
  ];
  for (const key of allowedKeys) {
    if (typeof patch[key] === 'boolean') {
      rules[key] = Boolean(patch[key]);
    }
  }
  await db.saveLocalOnly().catch(() => {});
  return { ...rules };
}

export async function saveMetaOAuthConnection(
  userAccessToken: string
): Promise<{ ok: boolean; pagesCount: number; autoSelected?: string }> {
  let finalToken = userAccessToken;
  const appId = process.env['META_APP_ID'] || '';
  const appSecret = process.env['META_APP_SECRET'] || '';

  if (appId && appSecret) {
    try {
      const llUrl = new URL('https://graph.facebook.com/v21.0/oauth/access_token');
      llUrl.searchParams.set('grant_type', 'fb_exchange_token');
      llUrl.searchParams.set('client_id', appId);
      llUrl.searchParams.set('client_secret', appSecret);
      llUrl.searchParams.set('fb_exchange_token', userAccessToken);
      const llRes = await fetch(llUrl.toString());
      const llJson: any = await llRes.json().catch(() => null);
      if (llRes.ok && llJson?.access_token) finalToken = llJson.access_token;
    } catch {}
  }

  let userName = '';
  try {
    const meRes = await fetch(
      `https://graph.facebook.com/v21.0/me?fields=id,name&access_token=${encodeURIComponent(finalToken)}`
    );
    const meJson: any = await meRes.json().catch(() => null);
    if (meRes.ok && meJson?.name) userName = String(meJson.name);
  } catch {}

  const pages: StoredMetaPage[] = [];
  try {
    const accRes = await fetch(
      `https://graph.facebook.com/v21.0/me/accounts?fields=id,name,category,access_token,instagram_business_account{id,username}&access_token=${encodeURIComponent(finalToken)}`
    );
    const accJson: any = await accRes.json().catch(() => null);
    if (accRes.ok && Array.isArray(accJson?.data)) {
      for (const p of accJson.data) {
        if (!p?.id || !p?.access_token) continue;
        pages.push({
          id: String(p.id),
          name: String(p.name || 'صفحة فيسبوك'),
          category: p.category ? String(p.category) : undefined,
          accessToken: String(p.access_token),
          instagramBusinessAccountId: p.instagram_business_account?.id
            ? String(p.instagram_business_account.id)
            : undefined,
          instagramUsername: p.instagram_business_account?.username
            ? String(p.instagram_business_account.username)
            : undefined
        });
      }
    }
  } catch {}

  const preferred =
    pages.find((p) => /النجاح|nagah|ngah/i.test(p.name)) ||
    (pages.length === 1 ? pages[0] : undefined);

  const { secrets } = ensureSettingsBuckets();
  const prevMeta = secrets.meta;
  secrets.meta = {
    userAccessToken: finalToken,
    userName,
    pages,
    selectedPageId: preferred?.id,
    connectedAt: new Date().toISOString(),
    webhookVerifyToken: prevMeta?.webhookVerifyToken || crypto.randomBytes(24).toString('hex'),
    knownOutboundFbPostIds: prevMeta?.knownOutboundFbPostIds || [],
    lastInboundSyncAt: prevMeta?.lastInboundSyncAt,
    lastInboundImportedCount: prevMeta?.lastInboundImportedCount
  };
  await db.saveLocalOnly().catch(() => {});
  return { ok: true, pagesCount: pages.length, autoSelected: preferred?.name };
}

export async function saveLinkedInOAuthConnection(
  accessToken: string,
  expiresInSec?: number
): Promise<{ ok: boolean; authorName?: string }> {
  let authorUrn = '';
  let authorName = 'حساب لينكدإن';
  try {
    const meRes = await fetch('https://api.linkedin.com/v2/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    const meJson: any = await meRes.json().catch(() => null);
    if (meRes.ok && meJson?.sub) {
      authorUrn = `urn:li:person:${meJson.sub}`;
      authorName = String(meJson.name || meJson.given_name || authorName);
    }
  } catch {}
  if (!authorUrn) return { ok: false };

  const { secrets } = ensureSettingsBuckets();
  secrets.linkedin = {
    accessToken,
    authorUrn,
    authorName,
    expiresAt: expiresInSec ? Date.now() + expiresInSec * 1000 : undefined,
    connectedAt: new Date().toISOString()
  };
  await db.saveLocalOnly().catch(() => {});
  return { ok: true, authorName };
}

export async function saveYouTubeOAuthConnection(
  accessToken: string,
  refreshToken?: string,
  expiresInSec?: number
): Promise<{ ok: boolean; channelTitle?: string }> {
  let channelTitle = 'قناة يوتيوب';
  try {
    const chRes = await fetch('https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true', {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    const chJson: any = await chRes.json().catch(() => null);
    const first = Array.isArray(chJson?.items) ? chJson.items[0] : null;
    if (first?.snippet?.title) channelTitle = String(first.snippet.title);
  } catch {}

  const { secrets } = ensureSettingsBuckets();
  secrets.youtube = {
    accessToken,
    refreshToken: refreshToken || secrets.youtube?.refreshToken,
    channelTitle,
    expiresAt: expiresInSec ? Date.now() + expiresInSec * 1000 : undefined,
    connectedAt: new Date().toISOString()
  };
  await db.saveLocalOnly().catch(() => {});
  return { ok: true, channelTitle };
}

export async function disconnectSocialProvider(provider: SocialOAuthProvider): Promise<void> {
  const { secrets } = ensureSettingsBuckets();
  delete secrets[provider];
  await db.saveLocalOnly().catch(() => {});
}

export interface SocialPublishPayload {
  category: SocialPublishCategory;
  title: string;
  caption: string;
  imageUrl?: string;
  videoUrl?: string;
  verifyUrl?: string;
  force?: boolean;
  targets?: SocialPlatform[];
  sourceWallPostId?: string;
}

function isPublicHttpsUrl(u?: string): boolean {
  if (!u) return false;
  return /^https:\/\/[^\s]+$/i.test(u.trim()) && !/localhost|127\.0\.0\.1|192\.168\.|10\./i.test(u);
}

function parseDataUrl(dataUrl: string): { mime: string; buffer: Buffer } | null {
  const m = String(dataUrl || '').match(/^data:([^;]+);base64,(.+)$/);
  if (!m) return null;
  try {
    return { mime: m[1], buffer: Buffer.from(m[2], 'base64') };
  } catch {
    return null;
  }
}

async function publishToFacebookPage(page: StoredMetaPage, payload: SocialPublishPayload) {
  const fullMessage =
    payload.verifyUrl && !payload.caption.includes(payload.verifyUrl)
      ? `${payload.caption}\n\n🔗 رابط التحقق الرسمي:\n${payload.verifyUrl}`
      : payload.caption;

  if (payload.videoUrl) {
    const parsedVideo = parseDataUrl(payload.videoUrl);
    if (parsedVideo) {
      const form = new FormData();
      form.append('description', fullMessage);
      form.append('title', payload.title.slice(0, 120));
      form.append('access_token', page.accessToken);
      form.append(
        'source',
        new Blob([new Uint8Array(parsedVideo.buffer)], { type: parsedVideo.mime }),
        'nagah-video.mp4'
      );
      const res = await fetch(`https://graph-video.facebook.com/v21.0/${page.id}/videos`, {
        method: 'POST',
        body: form
      });
      const json: any = await res.json().catch(() => null);
      if (!res.ok || json?.error) throw new Error(json?.error?.message || `FB Video HTTP ${res.status}`);
      return { externalId: json.id, externalUrl: `https://www.facebook.com/${page.id}/videos/${json.id}` };
    }
    if (isPublicHttpsUrl(payload.videoUrl)) {
      const body = new URLSearchParams({
        file_url: payload.videoUrl,
        description: fullMessage,
        title: payload.title.slice(0, 120),
        access_token: page.accessToken
      });
      const res = await fetch(`https://graph-video.facebook.com/v21.0/${page.id}/videos`, {
        method: 'POST',
        body
      });
      const json: any = await res.json().catch(() => null);
      if (!res.ok || json?.error) throw new Error(json?.error?.message || `FB Video HTTP ${res.status}`);
      return { externalId: json.id, externalUrl: `https://www.facebook.com/${page.id}/videos/${json.id}` };
    }
  }

  if (payload.imageUrl) {
    const parsedImg = parseDataUrl(payload.imageUrl);
    if (parsedImg) {
      const form = new FormData();
      form.append('caption', fullMessage);
      form.append('access_token', page.accessToken);
      form.append(
        'source',
        new Blob([new Uint8Array(parsedImg.buffer)], { type: parsedImg.mime }),
        'nagah-post.jpg'
      );
      const res = await fetch(`https://graph.facebook.com/v21.0/${page.id}/photos`, {
        method: 'POST',
        body: form
      });
      const json: any = await res.json().catch(() => null);
      if (!res.ok || json?.error) throw new Error(json?.error?.message || `FB Photo HTTP ${res.status}`);
      const postId = json.post_id || json.id;
      return { externalId: postId, externalUrl: `https://www.facebook.com/${postId}` };
    }
    if (isPublicHttpsUrl(payload.imageUrl)) {
      const body = new URLSearchParams({
        url: payload.imageUrl,
        caption: fullMessage,
        access_token: page.accessToken
      });
      const res = await fetch(`https://graph.facebook.com/v21.0/${page.id}/photos`, {
        method: 'POST',
        body
      });
      const json: any = await res.json().catch(() => null);
      if (!res.ok || json?.error) throw new Error(json?.error?.message || `FB Photo HTTP ${res.status}`);
      const postId = json.post_id || json.id;
      return { externalId: postId, externalUrl: `https://www.facebook.com/${postId}` };
    }
  }

  const body = new URLSearchParams({
    message: fullMessage,
    access_token: page.accessToken
  });
  if (isPublicHttpsUrl(payload.verifyUrl)) {
    body.set('link', payload.verifyUrl!);
  }
  const res = await fetch(`https://graph.facebook.com/v21.0/${page.id}/feed`, {
    method: 'POST',
    body
  });
  const json: any = await res.json().catch(() => null);
  if (!res.ok || json?.error) throw new Error(json?.error?.message || `FB Feed HTTP ${res.status}`);
  return { externalId: json.id, externalUrl: `https://www.facebook.com/${json.id}` };
}

async function publishToInstagramBusiness(page: StoredMetaPage, payload: SocialPublishPayload) {
  if (!page.instagramBusinessAccountId) {
    throw new Error('لا يوجد حساب إنستغرام بزنس مربوط بهذه الصفحة');
  }
  const hasPublicVideo = isPublicHttpsUrl(payload.videoUrl);
  const hasPublicImage = isPublicHttpsUrl(payload.imageUrl);
  if (!hasPublicVideo && !hasPublicImage) {
    throw new Error('إنستغرام يتطلب رابط صورة أو فيديو عام متاح للإنترنت (HTTPS)');
  }

  const caption =
    payload.verifyUrl && !payload.caption.includes(payload.verifyUrl)
      ? `${payload.caption}\n\n🔗 ${payload.verifyUrl}`
      : payload.caption;

  const createParams = new URLSearchParams({
    caption,
    access_token: page.accessToken
  });
  if (hasPublicVideo) {
    createParams.set('media_type', 'REELS');
    createParams.set('video_url', payload.videoUrl!);
  } else {
    createParams.set('image_url', payload.imageUrl!);
  }

  const createRes = await fetch(`https://graph.facebook.com/v21.0/${page.instagramBusinessAccountId}/media`, {
    method: 'POST',
    body: createParams
  });
  const createJson: any = await createRes.json().catch(() => null);
  if (!createRes.ok || !createJson?.id) {
    throw new Error(createJson?.error?.message || `IG Media HTTP ${createRes.status}`);
  }

  const publishParams = new URLSearchParams({
    creation_id: String(createJson.id),
    access_token: page.accessToken
  });
  const pubRes = await fetch(
    `https://graph.facebook.com/v21.0/${page.instagramBusinessAccountId}/media_publish`,
    { method: 'POST', body: publishParams }
  );
  const pubJson: any = await pubRes.json().catch(() => null);
  if (!pubRes.ok || !pubJson?.id) {
    throw new Error(pubJson?.error?.message || `IG Publish HTTP ${pubRes.status}`);
  }
  return {
    externalId: String(pubJson.id),
    externalUrl: page.instagramUsername ? `https://www.instagram.com/${page.instagramUsername}/` : undefined
  };
}

async function publishToLinkedIn(
  li: NonNullable<StoredSocialSecrets['linkedin']>,
  payload: SocialPublishPayload
) {
  const commentary =
    payload.verifyUrl && !payload.caption.includes(payload.verifyUrl)
      ? `${payload.caption}\n\n${payload.verifyUrl}`
      : payload.caption;

  const body: any = {
    author: li.authorUrn,
    lifecycleState: 'PUBLISHED',
    specificContent: {
      'com.linkedin.ugc.ShareContent': {
        shareCommentary: { text: commentary },
        shareMediaCategory: isPublicHttpsUrl(payload.verifyUrl) ? 'ARTICLE' : 'NONE',
        ...(isPublicHttpsUrl(payload.verifyUrl)
          ? {
              media: [
                {
                  status: 'READY',
                  originalUrl: payload.verifyUrl,
                  title: { text: payload.title.slice(0, 120) }
                }
              ]
            }
          : {})
      }
    },
    visibility: { 'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC' }
  };

  const res = await fetch('https://api.linkedin.com/v2/ugcPosts', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${li.accessToken}`,
      'Content-Type': 'application/json',
      'X-Restli-Protocol-Version': '2.0.0'
    },
    body: JSON.stringify(body)
  });
  const json: any = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.message || `LinkedIn HTTP ${res.status}`);
  return { externalId: json?.id || res.headers.get('x-restli-id') || undefined };
}

async function publishVideoToYouTube(
  yt: NonNullable<StoredSocialSecrets['youtube']>,
  payload: SocialPublishPayload
) {
  if (!payload.videoUrl) throw new Error('يوتيوب يدعم الفيديو/Shorts فقط');
  const parsedVideo = parseDataUrl(payload.videoUrl);
  if (!parsedVideo) throw new Error('رفع يوتيوب يتطلب ملف فيديو محلي/مباشر (MP4/WebM)');

  let accessToken = yt.accessToken;
  if (yt.refreshToken && yt.expiresAt && yt.expiresAt < Date.now() + 60_000) {
    const clientId = process.env['YOUTUBE_CLIENT_ID'] || '';
    const clientSecret = process.env['YOUTUBE_CLIENT_SECRET'] || '';
    if (clientId && clientSecret) {
      try {
        const refRes = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            client_id: clientId,
            client_secret: clientSecret,
            refresh_token: yt.refreshToken,
            grant_type: 'refresh_token'
          })
        });
        const refJson: any = await refRes.json().catch(() => null);
        if (refRes.ok && refJson?.access_token) {
          accessToken = refJson.access_token;
          yt.accessToken = accessToken;
          yt.expiresAt = Date.now() + Number(refJson.expires_in || 3600) * 1000;
        }
      } catch {}
    }
  }

  const initRes = await fetch(
    'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Length': String(parsedVideo.buffer.byteLength),
        'X-Upload-Content-Type': parsedVideo.mime
      },
      body: JSON.stringify({
        snippet: {
          title: payload.title.slice(0, 95),
          description: `${payload.caption}\n\n#النجاح_للتدريب_والاستشارات #Shorts`,
          categoryId: '27'
        },
        status: { privacyStatus: 'public' }
      })
    }
  );
  const uploadUrl = initRes.headers.get('location');
  if (!initRes.ok || !uploadUrl) {
    const errText = await initRes.text().catch(() => '');
    throw new Error(`YouTube Init HTTP ${initRes.status}: ${errText.slice(0, 120)}`);
  }

  const upRes = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': parsedVideo.mime },
    body: new Uint8Array(parsedVideo.buffer)
  });
  const upJson: any = await upRes.json().catch(() => null);
  if (!upRes.ok || !upJson?.id) {
    throw new Error(upJson?.error?.message || `YouTube Upload HTTP ${upRes.status}`);
  }
  return {
    externalId: String(upJson.id),
    externalUrl: `https://www.youtube.com/watch?v=${upJson.id}`
  };
}

export async function queueExamResultForApproval(
  item: Omit<PendingExamApprovalItem, 'id' | 'createdAt'>
): Promise<PendingExamApprovalItem> {
  const { queue } = ensureSettingsBuckets();
  const entry: PendingExamApprovalItem = {
    id: `exq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    ...item,
    createdAt: new Date().toISOString()
  };
  queue.unshift(entry);
  if (queue.length > 60) queue.length = 60;
  await db.saveLocalOnly().catch(() => {});
  return entry;
}

export async function triggerSocialAutoPublish(
  payload: SocialPublishPayload
): Promise<SocialPublishHistoryEntry | null> {
  const { secrets, rules, history } = ensureSettingsBuckets();

  if (!payload.force && !rules[payload.category]) {
    if (payload.category === 'examResults') {
      await queueExamResultForApproval({
        examTitle: payload.title,
        caption: payload.caption,
        imageUrl: payload.imageUrl,
        verifyUrl: payload.verifyUrl
      });
    }
    return null;
  }

  const selectedPage = getSelectedMetaPage();
  const requestedTargets = new Set<SocialPlatform>(
    Array.isArray(payload.targets) && payload.targets.length
      ? payload.targets
      : ['facebook', 'instagram', 'linkedin', 'youtube']
  );

  const results: SocialPublishResultItem[] = [];

  if (requestedTargets.has('facebook') && selectedPage) {
    try {
      const r = await publishToFacebookPage(selectedPage, payload);
      results.push({ platform: 'facebook', ok: true, ...r });
      if (r.externalId) {
        recordKnownFacebookPostId(String(r.externalId), payload.sourceWallPostId);
      }
    } catch (e: any) {
      results.push({
        platform: 'facebook',
        ok: false,
        error: sanitizeTokenFromText(e?.message || 'فشل النشر على فيسبوك', selectedPage.accessToken)
      });
    }
  }

  if (
    requestedTargets.has('instagram') &&
    selectedPage?.instagramBusinessAccountId &&
    (isPublicHttpsUrl(payload.imageUrl) || isPublicHttpsUrl(payload.videoUrl))
  ) {
    try {
      const r = await publishToInstagramBusiness(selectedPage, payload);
      results.push({ platform: 'instagram', ok: true, ...r });
    } catch (e: any) {
      results.push({ platform: 'instagram', ok: false, error: e?.message || 'فشل النشر على إنستغرام' });
    }
  }

  if (requestedTargets.has('linkedin') && secrets.linkedin?.accessToken) {
    try {
      const r = await publishToLinkedIn(secrets.linkedin, payload);
      results.push({ platform: 'linkedin', ok: true, ...r });
    } catch (e: any) {
      results.push({ platform: 'linkedin', ok: false, error: e?.message || 'فشل النشر على لينكدإن' });
    }
  }

  if (requestedTargets.has('youtube') && secrets.youtube?.accessToken && payload.videoUrl) {
    try {
      const r = await publishVideoToYouTube(secrets.youtube, payload);
      results.push({ platform: 'youtube', ok: true, ...r });
    } catch (e: any) {
      results.push({ platform: 'youtube', ok: false, error: e?.message || 'فشل الرفع على يوتيوب' });
    }
  }

  const entry: SocialPublishHistoryEntry = {
    id: `sp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    category: payload.category,
    title: payload.title,
    caption: payload.caption,
    verifyUrl: payload.verifyUrl,
    results,
    createdAt: new Date().toISOString()
  };

  if (results.length > 0 || payload.force) {
    history.unshift(entry);
    if (history.length > 80) history.length = 80;
    await db.saveLocalOnly().catch(() => {});
  }

  return entry;
}

// =========================================================================
// Zero-Polling Inbound Facebook Page -> NagahBook Sync (Webhook + Manual)
// =========================================================================

function normalizeFacebookPostIds(rawId: string): string[] {
  const clean = String(rawId || '').trim();
  if (!clean) return [];
  const ids = new Set<string>([clean]);
  const parts = clean.split('_');
  if (parts.length === 2 && parts[1]) ids.add(parts[1]);
  return Array.from(ids);
}

function recordKnownFacebookPostId(externalId: string, sourceWallPostId?: string): void {
  const { secrets } = ensureSettingsBuckets();
  if (!secrets.meta) {
    secrets.meta = {
      userAccessToken: '',
      pages: [],
      connectedAt: '',
      knownOutboundFbPostIds: []
    };
  }
  const list = Array.isArray(secrets.meta.knownOutboundFbPostIds)
    ? secrets.meta.knownOutboundFbPostIds
    : [];
  for (const id of normalizeFacebookPostIds(externalId)) {
    if (!list.includes(id)) list.unshift(id);
  }
  if (list.length > 400) list.length = 400;
  secrets.meta.knownOutboundFbPostIds = list;

  if (sourceWallPostId) {
    const data = db.getData() as any;
    if (Array.isArray(data.wallPosts)) {
      const wp = data.wallPosts.find((p: any) => p && p.id === sourceWallPostId);
      if (wp) {
        wp.external_post_id = externalId;
        wp.externalFacebookPostId = externalId;
        wp.externalFacebookUrl = `https://www.facebook.com/${externalId}`;
      }
    }
  }
}

function isDuplicateFacebookPost(externalId: string): boolean {
  const candidates = new Set(normalizeFacebookPostIds(externalId));
  if (!candidates.size) return true;

  const { secrets } = ensureSettingsBuckets();
  const known = Array.isArray(secrets.meta?.knownOutboundFbPostIds)
    ? secrets.meta!.knownOutboundFbPostIds
    : [];
  for (const k of known) {
    if (candidates.has(String(k))) return true;
  }

  const data = db.getData() as any;
  const posts = Array.isArray(data.wallPosts) ? data.wallPosts : [];
  for (const p of posts) {
    const storedExtId = p?.external_post_id || p?.externalFacebookPostId;
    if (!storedExtId) continue;
    for (const norm of normalizeFacebookPostIds(String(storedExtId))) {
      if (candidates.has(norm)) return true;
    }
  }
  return false;
}

function sanitizePublicHttpsUrl(raw?: string): string | undefined {
  if (!raw || typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    const u = new URL(trimmed);
    if (u.protocol !== 'https:') return undefined;
    const host = u.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host === '169.254.169.254'
    ) {
      return undefined;
    }
    return u.toString();
  } catch {
    return undefined;
  }
}

export function verifyMetaWebhookChallenge(
  mode?: string,
  verifyToken?: string
): boolean {
  if (mode !== 'subscribe' || !verifyToken) return false;
  const expected = getOrCreateMetaWebhookVerifyToken();
  if (!expected) return false;
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(String(verifyToken), 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function verifyMetaWebhookSignature(
  rawBody: Buffer | undefined,
  signatureHeader: string | undefined
): boolean {
  const appSecret = (process.env['META_APP_SECRET'] || '').trim();
  if (!appSecret || !rawBody || !Buffer.isBuffer(rawBody) || !signatureHeader) {
    return false;
  }
  const expectedSig =
    'sha256=' + crypto.createHmac('sha256', appSecret).update(rawBody).digest('hex');
  const a = Buffer.from(expectedSig, 'utf8');
  const b = Buffer.from(String(signatureHeader).trim(), 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export interface InboundFacebookPostInput {
  postId: string;
  pageId: string;
  pageName?: string;
  message?: string;
  imageUrl?: string;
  permalinkUrl?: string;
  createdTime?: string;
  mediaType?: 'image' | 'video';
}

export async function ingestInboundFacebookPost(
  input: InboundFacebookPostInput
): Promise<{ imported: boolean; post?: any; reason?: string }> {
  const { rules, secrets } = ensureSettingsBuckets();
  if (!rules.inboundFacebookSync) {
    return { imported: false, reason: 'disabled' };
  }
  if (!input.postId || !input.pageId) {
    return { imported: false, reason: 'missing_id' };
  }
  if (isDuplicateFacebookPost(input.postId)) {
    return { imported: false, reason: 'duplicate' };
  }

  const safeText = String(input.message || '').trim().slice(0, 2000);
  const safeImageUrl = sanitizePublicHttpsUrl(input.imageUrl);
  const safePermalink =
    sanitizePublicHttpsUrl(input.permalinkUrl) ||
    `https://www.facebook.com/${encodeURIComponent(input.postId)}`;

  if (!safeText && !safeImageUrl) {
    return { imported: false, reason: 'empty_content' };
  }

  const createdAt = (() => {
    if (!input.createdTime) return new Date().toISOString();
    const d = new Date(input.createdTime);
    return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
  })();

  const data = db.getData() as any;
  if (!Array.isArray(data.wallPosts)) data.wallPosts = [];

  const displayName = String(input.pageName || 'النجاح للتدريب والاستشارات').slice(0, 120);
  const newPost: any = {
    id: `fb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    authorId: `fb-page-${input.pageId}`,
    authorName: displayName,
    authorRole: 'admin',
    type: 'user_post',
    tag: 'فيسبوك',
    content: safeText || 'منشور جديد من صفحة فيسبوك الرسمية',
    imageUrl: safeImageUrl,
    externalSource: 'facebook',
    external_post_id: input.postId,
    externalFacebookPostId: input.postId,
    externalFacebookUrl: safePermalink,
    likesCount: 0,
    reactions: {},
    commentsCount: 0,
    comments: [],
    createdAt
  };

  if (input.mediaType === 'video' && safePermalink) {
    newPost.attachment = {
      url: safeImageUrl || safePermalink,
      mediaType: 'video',
      fileName: 'فيديو من صفحة فيسبوك'
    };
  }

  data.wallPosts.unshift(newPost);
  recordKnownFacebookPostId(input.postId);

  if (secrets.meta) {
    secrets.meta.lastInboundSyncAt = new Date().toISOString();
    secrets.meta.lastInboundImportedCount = (secrets.meta.lastInboundImportedCount || 0) + 1;
    secrets.meta.lastInboundError = undefined;
  }

  // Local-only persistence: ZERO Firebase / Firestore / Vercel quota consumption!
  await db.saveLocalOnly().catch(() => {});
  broadcastLabEvent('wall:updated', { reason: 'facebook_inbound', postId: newPost.id });
  return { imported: true, post: newPost };
}

async function fetchFacebookPostDetails(
  page: StoredMetaPage,
  postId: string
): Promise<{ message?: string; fullPicture?: string; permalinkUrl?: string; createdTime?: string } | null> {
  try {
    const url = new URL(`https://graph.facebook.com/v21.0/${encodeURIComponent(postId)}`);
    url.searchParams.set('fields', 'id,message,full_picture,permalink_url,created_time,status_type');
    const res = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${page.accessToken}` }
    });
    const json: any = await res.json().catch(() => null);
    if (!res.ok || !json || json.error) return null;
    return {
      message: typeof json.message === 'string' ? json.message : undefined,
      fullPicture: typeof json.full_picture === 'string' ? json.full_picture : undefined,
      permalinkUrl: typeof json.permalink_url === 'string' ? json.permalink_url : undefined,
      createdTime: typeof json.created_time === 'string' ? json.created_time : undefined
    };
  } catch {
    return null;
  }
}

export async function handleMetaWebhookPayload(payload: any): Promise<{ processed: number; imported: number }> {
  const { rules } = ensureSettingsBuckets();
  if (!rules.inboundFacebookSync || payload?.object !== 'page') {
    return { processed: 0, imported: 0 };
  }
  const selectedPage = getSelectedMetaPage();
  if (!selectedPage) {
    return { processed: 0, imported: 0 };
  }

  const entries = Array.isArray(payload.entry) ? payload.entry : [];
  let processed = 0;
  let imported = 0;

  for (const entry of entries) {
    const entryPageId = String(entry?.id || '').trim();
    if (!entryPageId || entryPageId !== selectedPage.id) continue;
    const changes = Array.isArray(entry?.changes) ? entry.changes : [];

    for (const ch of changes) {
      if (ch?.field !== 'feed') continue;
      const val = ch?.value || {};
      const item = String(val.item || '').toLowerCase();
      const verb = String(val.verb || '').toLowerCase();
      if (verb !== 'add') continue;
      if (!['status', 'photo', 'video', 'share', 'post'].includes(item)) continue;

      // Only ingest posts authored by the official Page itself (ignore visitor posts)
      const fromId = val.from?.id ? String(val.from.id).trim() : '';
      if (fromId && fromId !== selectedPage.id) continue;

      const postId = String(val.post_id || val.photo_id || val.video_id || '').trim();
      if (!postId) continue;
      processed += 1;

      if (isDuplicateFacebookPost(postId)) continue;

      let message = typeof val.message === 'string' ? val.message : '';
      let imageUrl =
        typeof val.link === 'string' && item === 'photo'
          ? val.link
          : Array.isArray(val.photos) && typeof val.photos[0] === 'string'
          ? val.photos[0]
          : undefined;
      let permalinkUrl: string | undefined = undefined;
      let createdTime =
        typeof val.created_time === 'number'
          ? new Date(val.created_time * 1000).toISOString()
          : typeof val.created_time === 'string'
          ? val.created_time
          : undefined;

      // Fetch richer details once ONLY when the new post is missing photo/caption/permalink
      if (!imageUrl || !message || !permalinkUrl) {
        const details = await fetchFacebookPostDetails(selectedPage, postId);
        if (details) {
          if (!message && details.message) message = details.message;
          if (!imageUrl && details.fullPicture) imageUrl = details.fullPicture;
          if (details.permalinkUrl) permalinkUrl = details.permalinkUrl;
          if (!createdTime && details.createdTime) createdTime = details.createdTime;
        }
      }

      const r = await ingestInboundFacebookPost({
        postId,
        pageId: selectedPage.id,
        pageName: selectedPage.name,
        message,
        imageUrl,
        permalinkUrl,
        createdTime,
        mediaType: item === 'video' ? 'video' : undefined
      });
      if (r.imported) imported += 1;
    }
  }

  return { processed, imported };
}

export async function syncRecentFacebookPagePosts(
  limit = 10
): Promise<{ ok: boolean; imported: number; checked: number; error?: string }> {
  const { secrets } = ensureSettingsBuckets();
  const selectedPage = getSelectedMetaPage();
  if (!selectedPage?.accessToken) {
    return {
      ok: false,
      imported: 0,
      checked: 0,
      error: 'أضف META_PAGE_ID و META_PAGE_ACCESS_TOKEN داخل Secrets أولاً'
    };
  }

  const safeLimit = Math.max(1, Math.min(25, Math.floor(Number(limit) || 10)));
  try {
    const url = new URL(`https://graph.facebook.com/v21.0/${encodeURIComponent(selectedPage.id)}/published_posts`);
    url.searchParams.set('limit', String(safeLimit));
    url.searchParams.set('fields', 'id,message,full_picture,permalink_url,created_time,status_type');
    const res = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${selectedPage.accessToken}` }
    });
    const json: any = await res.json().catch(() => null);
    if (!res.ok || json?.error) {
      const errMsg = sanitizeTokenFromText(
        json?.error?.message || `Facebook API HTTP ${res.status}`,
        selectedPage.accessToken
      );
      if (secrets.meta) secrets.meta.lastInboundError = errMsg;
      await db.saveLocalOnly().catch(() => {});
      return { ok: false, imported: 0, checked: 0, error: errMsg };
    }

    const items = Array.isArray(json?.data) ? json.data : [];
    let imported = 0;
    for (const item of [...items].reverse()) {
      const postId = String(item?.id || '').trim();
      if (!postId) continue;
      const isVideo = typeof item?.status_type === 'string' && /video/i.test(item.status_type);
      const r = await ingestInboundFacebookPost({
        postId,
        pageId: selectedPage.id,
        pageName: selectedPage.name,
        message: typeof item?.message === 'string' ? item.message : undefined,
        imageUrl: typeof item?.full_picture === 'string' ? item.full_picture : undefined,
        permalinkUrl: typeof item?.permalink_url === 'string' ? item.permalink_url : undefined,
        createdTime: typeof item?.created_time === 'string' ? item.created_time : undefined,
        mediaType: isVideo ? 'video' : undefined
      });
      if (r.imported) imported += 1;
    }

    if (secrets.meta) {
      secrets.meta.lastInboundSyncAt = new Date().toISOString();
      secrets.meta.lastInboundError = undefined;
    }
    await db.saveLocalOnly().catch(() => {});
    return { ok: true, imported, checked: items.length };
  } catch (err: any) {
    const errMsg = sanitizeTokenFromText(err?.message || 'تعذّر الاتصال بفيسبوك', selectedPage.accessToken);
    if (secrets.meta) secrets.meta.lastInboundError = errMsg;
    return { ok: false, imported: 0, checked: 0, error: errMsg };
  }
}

export interface MetaTokenDiagnosticResult {
  ok: boolean;
  mode: 'env_token' | 'oauth' | 'none';
  pageId?: string;
  pageName?: string;
  category?: string;
  instagramLinked?: boolean;
  instagramUsername?: string;
  tokenType?: string;
  isValid?: boolean;
  expiresAt?: string;
  isNeverExpiring?: boolean;
  missingPermissions?: string[];
  grantedPermissions?: string[];
  errorCode?: number;
  message: string;
}

export async function testMetaPageToken(): Promise<MetaTokenDiagnosticResult> {
  const mode = getMetaConnectionMode();
  const page = getSelectedMetaPage();

  if (!page || !page.accessToken || !page.id) {
    const hasId = Boolean((process.env['META_PAGE_ID'] || '').trim());
    const hasTok = Boolean((process.env['META_PAGE_ACCESS_TOKEN'] || '').trim());
    if (hasId && !hasTok) {
      return { ok: false, mode: 'none', message: 'أنت أضفت META_PAGE_ID لكن ينقص META_PAGE_ACCESS_TOKEN في Secrets.' };
    }
    if (!hasId && hasTok) {
      return { ok: false, mode: 'none', message: 'أنت أضفت META_PAGE_ACCESS_TOKEN لكن ينقص META_PAGE_ID في Secrets.' };
    }
    return {
      ok: false,
      mode: 'none',
      message: 'لم يتم إضافة META_PAGE_ID و META_PAGE_ACCESS_TOKEN في Settings > Secrets بعد.'
    };
  }

  const { secrets } = ensureSettingsBuckets();
  const saveTestResult = async (res: MetaTokenDiagnosticResult, pageInfo?: any) => {
    if (!secrets.meta) {
      secrets.meta = { userAccessToken: '', pages: [], connectedAt: '' };
    }
    secrets.meta.envPageMeta = {
      pageId: page.id,
      name: pageInfo?.name ? String(pageInfo.name) : secrets.meta.envPageMeta?.name,
      category: pageInfo?.category ? String(pageInfo.category) : secrets.meta.envPageMeta?.category,
      instagramBusinessAccountId: pageInfo?.instagram_business_account?.id
        ? String(pageInfo.instagram_business_account.id)
        : secrets.meta.envPageMeta?.instagramBusinessAccountId,
      instagramUsername: pageInfo?.instagram_business_account?.username
        ? String(pageInfo.instagram_business_account.username)
        : secrets.meta.envPageMeta?.instagramUsername,
      lastTestedAt: new Date().toISOString(),
      lastTestOk: res.ok,
      lastTestMessage: res.message
    };
    await db.saveLocalOnly().catch(() => {});
  };

  try {
    const pageUrl = new URL(`https://graph.facebook.com/v21.0/${encodeURIComponent(page.id)}`);
    pageUrl.searchParams.set('fields', 'id,name,category,instagram_business_account{id,username}');
    const pageRes = await fetch(pageUrl.toString(), {
      headers: { Authorization: `Bearer ${page.accessToken}` }
    });
    const pageJson: any = await pageRes.json().catch(() => null);

    if (!pageRes.ok || pageJson?.error) {
      const code = Number(pageJson?.error?.code || 0) || undefined;
      const rawMsg = sanitizeTokenFromText(
        pageJson?.error?.message || `HTTP ${pageRes.status}`,
        page.accessToken
      );
      let arabicHint = `فشل التحقق من التوكن: ${rawMsg}`;
      if (code === 190) {
        arabicHint = 'التوكن منتهي الصلاحية أو غير صالح (Error 190). استخرج Page Access Token جديداً من Graph API Explorer.';
      } else if (code === 100) {
        arabicHint = `رقم الصفحة META_PAGE_ID (${page.id}) غير صحيح أو لا يطابق الصفحة. تأكد من الرقم من Graph API Explorer.`;
      } else if (code === 10 || code === 200) {
        arabicHint = 'التوكن ينقصه صلاحية النشر أو القراءة (pages_manage_posts / pages_read_engagement).';
      }
      const failResult: MetaTokenDiagnosticResult = {
        ok: false,
        mode,
        pageId: page.id,
        isValid: false,
        errorCode: code,
        message: arabicHint
      };
      await saveTestResult(failResult);
      return failResult;
    }

    // Optional token inspection via debug_token (works automatically if META_APP_ID + META_APP_SECRET exist)
    let tokenType: string | undefined;
    let isValid = true;
    let expiresAt: string | undefined;
    let isNeverExpiring: boolean | undefined;
    let grantedPermissions: string[] | undefined;
    let missingPermissions: string[] | undefined;

    const appId = (process.env['META_APP_ID'] || '').trim();
    const appSecret = (process.env['META_APP_SECRET'] || '').trim();
    if (appId && appSecret) {
      try {
        const dbgUrl = new URL('https://graph.facebook.com/v21.0/debug_token');
        dbgUrl.searchParams.set('input_token', page.accessToken);
        const dbgRes = await fetch(dbgUrl.toString(), {
          headers: { Authorization: `Bearer ${appId}|${appSecret}` }
        });
        const dbgJson: any = await dbgRes.json().catch(() => null);
        const d = dbgJson?.data;
        if (dbgRes.ok && d) {
          isValid = Boolean(d.is_valid);
          tokenType = d.type ? String(d.type) : undefined;
          if (typeof d.expires_at === 'number') {
            if (d.expires_at === 0) {
              isNeverExpiring = true;
            } else {
              isNeverExpiring = false;
              expiresAt = new Date(d.expires_at * 1000).toISOString();
            }
          }
          if (Array.isArray(d.scopes)) {
            grantedPermissions = d.scopes.map(String);
            const required = ['pages_manage_posts', 'pages_read_engagement'];
            missingPermissions = required.filter((r) => !grantedPermissions!.includes(r));
          }
        }
      } catch {}
    }

    const pageName = String(pageJson.name || page.name);
    const hasMissing = Boolean(missingPermissions && missingPermissions.length > 0);
    const ok = isValid && !hasMissing;
    let message = '';
    if (!isValid) {
      message = 'التوكن غير صالح حالياً. يرجى توليد توكن صفحة جديد.';
    } else if (hasMissing) {
      message = `التوكن متصل بالصفحة "${pageName}" لكن تنقصه صلاحيات: ${missingPermissions!.join('، ')}.`;
    } else if (tokenType && tokenType.toUpperCase() === 'USER') {
      message = `تحذير: التوكن من نوع User وليس Page Access Token! استخرج توكن الصفحة "${pageName}" من قائمة User or Page حتى يعمل النشر التلقائي بثبات.`;
    } else {
      const expiryNote = isNeverExpiring
        ? ' (توكن دائم لا ينتهي)'
        : expiresAt
        ? ` (صالح حتى ${new Date(expiresAt).toLocaleDateString('ar-EG')})`
        : '';
      message = `التوكن سليم وجاهز للنشر والمزامنة المباشرة مع صفحة "${pageName}"${expiryNote}!`;
    }

    const result: MetaTokenDiagnosticResult = {
      ok,
      mode,
      pageId: String(pageJson.id || page.id),
      pageName,
      category: pageJson.category ? String(pageJson.category) : undefined,
      instagramLinked: Boolean(pageJson.instagram_business_account?.id),
      instagramUsername: pageJson.instagram_business_account?.username
        ? String(pageJson.instagram_business_account.username)
        : undefined,
      tokenType,
      isValid,
      expiresAt,
      isNeverExpiring,
      grantedPermissions,
      missingPermissions,
      message
    };
    await saveTestResult(result, pageJson);
    return result;
  } catch (err: any) {
    const failResult: MetaTokenDiagnosticResult = {
      ok: false,
      mode,
      pageId: page.id,
      message: `تعذّر الوصول إلى خوادم فيسبوك: ${sanitizeTokenFromText(err?.message || 'خطأ شبكة', page.accessToken)}`
    };
    await saveTestResult(failResult);
    return failResult;
  }
}


