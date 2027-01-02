import { Router, type Request, type Response } from 'express';
import { requireRole, STAFF_ROLES } from '../securityMiddleware.ts';
import { db } from '../db.ts';
import {
  SOCIAL_STATE_COOKIE_NAME,
  clearStateNonceCookie,
  consumeSocialOAuthState,
  createSocialOAuthState,
  getSocialRedirectUri,
  isTrustedRequestOrigin,
  parseCookiesHeader,
  renderSocialOAuthCallbackHtml,
  setStateNonceCookie,
  type SocialOAuthProvider
} from '../oauthHelpers.ts';
import {
  disconnectSocialProvider,
  getSocialPublicStatus,
  handleMetaWebhookPayload,
  listMetaPagesForSelection,
  saveLinkedInOAuthConnection,
  saveMetaOAuthConnection,
  saveYouTubeOAuthConnection,
  selectMetaPage,
  syncRecentFacebookPagePosts,
  testMetaPageToken,
  triggerSocialAutoPublish,
  updateSocialRules,
  verifyMetaWebhookChallenge,
  verifyMetaWebhookSignature,
  type SocialPublishCategory
} from '../socialAutoPublishService.ts';

export const socialRouter = Router();

const ADMIN_ROLES = ['super_admin', 'admin'];

function isProvider(v: string): v is SocialOAuthProvider {
  return v === 'meta' || v === 'linkedin' || v === 'youtube';
}

socialRouter.get('/status', requireRole(STAFF_ROLES), (req: Request, res: Response) => {
  const isAdmin = ADMIN_ROLES.includes(String((req as any).user?.role || ''));
  res.json({ success: true, status: getSocialPublicStatus(isAdmin) });
});

socialRouter.get('/meta/pages', requireRole(ADMIN_ROLES), (_req: Request, res: Response) => {
  res.json({ success: true, pages: listMetaPagesForSelection() });
});

socialRouter.post('/meta/select-page', requireRole(ADMIN_ROLES), async (req: Request, res: Response) => {
  const pageId = String(req.body?.pageId || '').trim();
  if (!pageId) return res.status(400).json({ success: false, error: 'يرجى اختيار الصفحة' });
  const result = await selectMetaPage(pageId);
  if (!result.ok) return res.status(400).json({ success: false, error: result.error });
  res.json({ success: true, status: getSocialPublicStatus(true) });
});

socialRouter.post('/meta/test-token', requireRole(ADMIN_ROLES), async (_req: Request, res: Response) => {
  const result = await testMetaPageToken();
  res.status(result.ok ? 200 : 400).json({
    success: result.ok,
    diagnostic: result,
    status: getSocialPublicStatus(true)
  });
});

socialRouter.post('/meta/sync-now', requireRole(ADMIN_ROLES), async (req: Request, res: Response) => {
  const limit = Number(req.body?.limit || 10);
  const result = await syncRecentFacebookPagePosts(limit);
  if (!result.ok) {
    return res.status(400).json({
      success: false,
      error: result.error || 'تعذّر سحب المنشورات من فيسبوك',
      status: getSocialPublicStatus(true)
    });
  }
  res.json({
    success: true,
    imported: result.imported,
    checked: result.checked,
    status: getSocialPublicStatus(true)
  });
});

socialRouter.patch('/rules', requireRole(ADMIN_ROLES), async (req: Request, res: Response) => {
  const updated = await updateSocialRules(req.body?.rules || req.body || {});
  res.json({ success: true, rules: updated, status: getSocialPublicStatus(true) });
});

socialRouter.post('/disconnect/:provider', requireRole(ADMIN_ROLES), async (req: Request, res: Response) => {
  const prov = String(req.params.provider || '');
  if (!isProvider(prov)) return res.status(400).json({ success: false, error: 'منصة غير مدعومة' });
  await disconnectSocialProvider(prov);
  res.json({ success: true, status: getSocialPublicStatus(true) });
});

socialRouter.post('/publish-now', requireRole(['super_admin', 'admin', 'trainer']), async (req: Request, res: Response) => {
  try {
    const body = req.body || {};
    const allowedCategories: SocialPublishCategory[] = [
      'posts',
      'certificates',
      'ceremonies',
      'projects',
      'booksAndSummaries',
      'lectureWinners',
      'videos',
      'kahootPublic',
      'examResults'
    ];
    const category: SocialPublishCategory = allowedCategories.includes(body.category)
      ? body.category
      : 'posts';
    const caption = String(body.caption || '').trim().slice(0, 2200);
    const title = String(body.title || 'منشور جديد من مركز النجاح').trim().slice(0, 140);
    if (!caption) return res.status(400).json({ success: false, error: 'محتوى المنشور مطلوب' });

    const entry = await triggerSocialAutoPublish({
      category,
      title,
      caption,
      imageUrl: typeof body.imageUrl === 'string' ? body.imageUrl : undefined,
      videoUrl: typeof body.videoUrl === 'string' ? body.videoUrl : undefined,
      verifyUrl: typeof body.verifyUrl === 'string' ? body.verifyUrl : undefined,
      targets: Array.isArray(body.targets) ? body.targets : undefined,
      force: true
    });
    res.json({ success: true, entry });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'فشل النشر' });
  }
});

socialRouter.post('/exam-queue/:id/approve', requireRole(ADMIN_ROLES), async (req: Request, res: Response) => {
  const data = db.getData() as any;
  const queue = Array.isArray(data.settings?._socialExamQueue) ? data.settings._socialExamQueue : [];
  const idx = queue.findIndex((q: any) => q && q.id === req.params.id);
  if (idx < 0) return res.status(404).json({ success: false, error: 'العنصر غير موجود' });
  const item = queue[idx];
  const entry = await triggerSocialAutoPublish({
    category: 'examResults',
    title: item.examTitle || 'نتيجة اختبار',
    caption: item.caption,
    imageUrl: item.imageUrl,
    verifyUrl: item.verifyUrl,
    force: true
  });
  queue.splice(idx, 1);
  await db.saveLocalOnly().catch(() => {});
  res.json({ success: true, entry, status: getSocialPublicStatus(true) });
});

socialRouter.post('/exam-queue/:id/dismiss', requireRole(ADMIN_ROLES), async (req: Request, res: Response) => {
  const data = db.getData() as any;
  const queue = Array.isArray(data.settings?._socialExamQueue) ? data.settings._socialExamQueue : [];
  const idx = queue.findIndex((q: any) => q && q.id === req.params.id);
  if (idx >= 0) {
    queue.splice(idx, 1);
    await db.saveLocalOnly().catch(() => {});
  }
  res.json({ success: true, status: getSocialPublicStatus(true) });
});

socialRouter.get('/oauth/url/:provider', requireRole(ADMIN_ROLES), (req: Request, res: Response) => {
  const prov = String(req.params.provider || '');
  if (!isProvider(prov)) return res.status(400).json({ success: false, error: 'منصة غير مدعومة' });
  const clientOrigin = String(req.headers.origin || req.query.origin || '').trim();
  const redirectUri = getSocialRedirectUri(req);
  const trustedOrigin = isTrustedRequestOrigin(clientOrigin, req)
    ? new URL(clientOrigin).origin
    : new URL(redirectUri).origin;

  const { state, nonce } = createSocialOAuthState(prov, trustedOrigin, (req as any).user?.id);
  let authUrl = '';

  if (prov === 'meta') {
    const appId = process.env['META_APP_ID'] || '';
    const appSecret = process.env['META_APP_SECRET'] || '';
    if (!appId || !appSecret) {
      return res.status(400).json({
        success: false,
        error: 'أضف META_APP_ID و META_APP_SECRET داخل Settings > Secrets أولاً',
        redirectUri
      });
    }
    const url = new URL('https://www.facebook.com/v21.0/dialog/oauth');
    url.searchParams.set('client_id', appId);
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('state', state);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set(
      'scope',
      'pages_show_list,pages_read_engagement,pages_manage_posts,instagram_basic,instagram_content_publish'
    );
    authUrl = url.toString();
  } else if (prov === 'linkedin') {
    const clientId = process.env['LINKEDIN_CLIENT_ID'] || '';
    const clientSecret = process.env['LINKEDIN_CLIENT_SECRET'] || '';
    if (!clientId || !clientSecret) {
      return res.status(400).json({
        success: false,
        error: 'أضف LINKEDIN_CLIENT_ID و LINKEDIN_CLIENT_SECRET داخل Settings > Secrets أولاً',
        redirectUri
      });
    }
    const url = new URL('https://www.linkedin.com/oauth/v2/authorization');
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('client_id', clientId);
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('state', state);
    url.searchParams.set('scope', 'openid profile w_member_social');
    authUrl = url.toString();
  } else if (prov === 'youtube') {
    const clientId = process.env['YOUTUBE_CLIENT_ID'] || '';
    const clientSecret = process.env['YOUTUBE_CLIENT_SECRET'] || '';
    if (!clientId || !clientSecret) {
      return res.status(400).json({
        success: false,
        error: 'أضف YOUTUBE_CLIENT_ID و YOUTUBE_CLIENT_SECRET داخل Settings > Secrets أولاً',
        redirectUri
      });
    }
    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    url.searchParams.set('client_id', clientId);
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('state', state);
    url.searchParams.set('access_type', 'offline');
    url.searchParams.set('prompt', 'consent');
    url.searchParams.set(
      'scope',
      'https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly'
    );
    authUrl = url.toString();
  }

  setStateNonceCookie(res, nonce);
  res.json({ success: true, url: authUrl, redirectUri });
});

export async function handleSocialOAuthCallback(req: Request, res: Response): Promise<void> {
  const code = String(req.query.code || '');
  const state = String(req.query.state || '');
  const errorParam = String(req.query.error_description || req.query.error || '');
  const cookies = parseCookiesHeader(req.headers.cookie);
  const nonce = cookies[SOCIAL_STATE_COOKIE_NAME];
  clearStateNonceCookie(res);

  const pending = state ? consumeSocialOAuthState(state, nonce) : null;
  const fallbackOrigin = getSocialRedirectUri(req).replace(/\/auth\/callback$/, '');

  if (!pending) {
    res
      .status(400)
      .type('html')
      .send(
        renderSocialOAuthCallbackHtml({
          ok: false,
          targetOrigin: fallbackOrigin,
          message: 'انتهت صلاحية جلسة الربط أو لم تطابق رمز الأمان. يرجى إعادة المحاولة.'
        })
      );
    return;
  }

  if (errorParam || !code) {
    res
      .status(400)
      .type('html')
      .send(
        renderSocialOAuthCallbackHtml({
          ok: false,
          provider: pending.provider,
          targetOrigin: pending.origin,
          message: errorParam || 'لم يتم استلام رمز التفويض من المنصة.'
        })
      );
    return;
  }

  const redirectUri = getSocialRedirectUri(req);

  try {
    if (pending.provider === 'meta') {
      const appId = process.env['META_APP_ID'] || '';
      const appSecret = process.env['META_APP_SECRET'] || '';
      const tokenUrl = new URL('https://graph.facebook.com/v21.0/oauth/access_token');
      tokenUrl.searchParams.set('client_id', appId);
      tokenUrl.searchParams.set('redirect_uri', redirectUri);
      tokenUrl.searchParams.set('client_secret', appSecret);
      tokenUrl.searchParams.set('code', code);

      const tRes = await fetch(tokenUrl.toString());
      const tJson: any = await tRes.json().catch(() => null);
      if (!tRes.ok || !tJson?.access_token) {
        throw new Error(tJson?.error?.message || `Meta Token HTTP ${tRes.status}`);
      }
      const saved = await saveMetaOAuthConnection(String(tJson.access_token));
      res
        .status(200)
        .type('html')
        .send(
          renderSocialOAuthCallbackHtml({
            ok: true,
            provider: 'meta',
            targetOrigin: pending.origin,
            metaPagesCount: saved.pagesCount,
            selectedName: saved.autoSelected,
            message: saved.autoSelected
              ? `تم ربط صفحة "${saved.autoSelected}" بنجاح! يمكنك تأكيد الصفحة أو تغييرها من الإعدادات.`
              : `تم ربط حساب فيسبوك (${saved.pagesCount} صفحة متاحة). يرجى اختيار صفحة النجاح للتدريب والاستشارات من القائمة.`
          })
        );
      return;
    }

    if (pending.provider === 'linkedin') {
      const clientId = process.env['LINKEDIN_CLIENT_ID'] || '';
      const clientSecret = process.env['LINKEDIN_CLIENT_SECRET'] || '';
      const tRes = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          redirect_uri: redirectUri,
          client_id: clientId,
          client_secret: clientSecret
        })
      });
      const tJson: any = await tRes.json().catch(() => null);
      if (!tRes.ok || !tJson?.access_token) {
        throw new Error(tJson?.error_description || `LinkedIn Token HTTP ${tRes.status}`);
      }
      const saved = await saveLinkedInOAuthConnection(String(tJson.access_token), Number(tJson.expires_in || 0));
      if (!saved.ok) throw new Error('تعذّر قراءة بيانات حساب لينكدإن');
      res
        .status(200)
        .type('html')
        .send(
          renderSocialOAuthCallbackHtml({
            ok: true,
            provider: 'linkedin',
            targetOrigin: pending.origin,
            selectedName: saved.authorName,
            message: `تم ربط حساب لينكدإن "${saved.authorName}" بنجاح!`
          })
        );
      return;
    }

    if (pending.provider === 'youtube') {
      const clientId = process.env['YOUTUBE_CLIENT_ID'] || '';
      const clientSecret = process.env['YOUTUBE_CLIENT_SECRET'] || '';
      const tRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code'
        })
      });
      const tJson: any = await tRes.json().catch(() => null);
      if (!tRes.ok || !tJson?.access_token) {
        throw new Error(tJson?.error_description || `YouTube Token HTTP ${tRes.status}`);
      }
      const saved = await saveYouTubeOAuthConnection(
        String(tJson.access_token),
        tJson.refresh_token ? String(tJson.refresh_token) : undefined,
        Number(tJson.expires_in || 3600)
      );
      res
        .status(200)
        .type('html')
        .send(
          renderSocialOAuthCallbackHtml({
            ok: true,
            provider: 'youtube',
            targetOrigin: pending.origin,
            selectedName: saved.channelTitle,
            message: `تم ربط قناة يوتيوب "${saved.channelTitle}" بنجاح!`
          })
        );
      return;
    }
  } catch (err: any) {
    res
      .status(500)
      .type('html')
      .send(
        renderSocialOAuthCallbackHtml({
          ok: false,
          provider: pending.provider,
          targetOrigin: pending.origin,
          message: err?.message || 'حدث خطأ أثناء إتمام الربط.'
        })
      );
  }
}

export async function handleMetaWebhookVerify(req: Request, res: Response): Promise<void> {
  if (!process.env['META_WEBHOOK_VERIFY_TOKEN'] && !db.isHydrated()) {
    await Promise.race([
      db.ensureHydrated(false).catch(() => {}),
      new Promise<void>((resolve) => setTimeout(resolve, 2500))
    ]);
  }
  const mode = typeof req.query['hub.mode'] === 'string' ? req.query['hub.mode'] : undefined;
  const token =
    typeof req.query['hub.verify_token'] === 'string' ? req.query['hub.verify_token'] : undefined;
  const challenge =
    typeof req.query['hub.challenge'] === 'string' ? req.query['hub.challenge'] : '';

  if (verifyMetaWebhookChallenge(mode, token) && challenge) {
    res.status(200).type('text/plain').send(challenge);
    return;
  }
  res.sendStatus(403);
}

export async function handleMetaWebhookReceive(req: Request, res: Response): Promise<void> {
  const rawBody = (req as any).rawBody as Buffer | undefined;
  const sigHeader =
    typeof req.headers['x-hub-signature-256'] === 'string'
      ? req.headers['x-hub-signature-256']
      : undefined;

  if (!verifyMetaWebhookSignature(rawBody, sigHeader)) {
    res.status(403).json({ success: false, error: 'Invalid webhook signature' });
    return;
  }

  // Acknowledge immediately per Meta Webhook requirements; process incoming post asynchronously
  res.status(200).type('text/plain').send('EVENT_RECEIVED');
  void handleMetaWebhookPayload(req.body).catch((err) => {
    console.warn('[MetaWebhook] Failed to process event:', err?.message || err);
  });
}

