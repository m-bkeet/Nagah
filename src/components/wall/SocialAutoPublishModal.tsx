import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  X,
  Share2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Copy,
  Check,
  ExternalLink,
  Unlink,
  ShieldAlert,
  MessageCircle,
  RefreshCw,
  ArrowDownToLine,
  Activity
} from 'lucide-react';

interface SocialStatusDTO {
  meta: {
    connected: boolean;
    mode?: 'env_token' | 'oauth' | 'none';
    envTokenConfigured?: boolean;
    partialEnvHint?: 'missing_token' | 'missing_page_id';
    userName?: string;
    selectedPageId?: string;
    selectedPageName?: string;
    instagramAccountId?: string;
    instagramUsername?: string;
    availablePagesCount: number;
    webhookVerifyToken?: string;
    lastInboundSyncAt?: string;
    lastInboundImportedCount?: number;
    lastInboundError?: string;
    lastTestedAt?: string;
    lastTestOk?: boolean;
    lastTestMessage?: string;
  };
  linkedin: { connected: boolean; authorName?: string };
  youtube: { connected: boolean; channelTitle?: string };
  rules: Record<string, boolean>;
  envConfigured: {
    meta: boolean;
    metaToken?: boolean;
    metaWebhookToken?: boolean;
    linkedin: boolean;
    youtube: boolean;
  };
  history: Array<{
    id: string;
    title: string;
    caption: string;
    verifyUrl?: string;
    results: Array<{ platform: string; ok: boolean; externalUrl?: string; error?: string }>;
    createdAt: string;
  }>;
  examApprovalQueue: Array<{
    id: string;
    examTitle: string;
    caption: string;
    createdAt: string;
  }>;
}

interface MetaPageOption {
  id: string;
  name: string;
  category?: string;
  hasInstagram: boolean;
  instagramUsername?: string;
  selected: boolean;
}

interface SocialAutoPublishModalProps {
  isOpen: boolean;
  onClose: () => void;
  onToast?: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}

const RULE_LABELS: Array<{ key: string; label: string; hint?: string }> = [
  { key: 'posts', label: 'منشورات الحائط العامة والأخبار' },
  { key: 'certificates', label: 'شهادات التقدير والتميز (مع الصورة + رابط التحقق)' },
  { key: 'ceremonies', label: 'حفلات التتويج ومنصة الأوائل' },
  { key: 'projects', label: 'مشاريع الطلاب المميزة' },
  { key: 'booksAndSummaries', label: 'الكتب والمذكرات والملخصات' },
  { key: 'lectureWinners', label: 'صور نجوم المحاضرة والمنشن' },
  { key: 'videos', label: 'الفيديوهات والريلز (فيسبوك / إنستغرام / يوتيوب)' },
  { key: 'kahootPublic', label: 'مسابقات كاهوت العامة' },
  {
    key: 'inboundFacebookSync',
    label: 'السحب التلقائي من صفحة فيسبوك ← نجاح بوك',
    hint: 'يعمل عبر Webhook فوري بدون أي فحص دوري أو سحب كوتا'
  },
  {
    key: 'examResults',
    label: 'نتائج الاختبارات الفردية',
    hint: 'مقفول افتراضياً — يتطلب موافقتك اليدوية قبل النشر'
  }
];

function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  try {
    const tok = localStorage.getItem('nagah_auth_token') || '';
    if (tok) headers.Authorization = `Bearer ${tok}`;
  } catch {}
  return headers;
}

export const SocialAutoPublishModal: React.FC<SocialAutoPublishModalProps> = ({
  isOpen,
  onClose,
  onToast
}) => {
  const [status, setStatus] = useState<SocialStatusDTO | null>(null);
  const [pages, setPages] = useState<MetaPageOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyKey, setBusyKey] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string>('');
  const [tokenDiag, setTokenDiag] = useState<null | {
    ok: boolean;
    pageName?: string;
    pageId?: string;
    tokenType?: string;
    expiresAt?: string;
    isNeverExpiring?: boolean;
    instagramUsername?: string;
    missingPermissions?: string[];
    message: string;
  }>(null);
  const popupRef = useRef<Window | null>(null);

  const callbackUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : '/auth/callback';
  const webhookUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/social/webhooks/meta`
      : '/api/social/webhooks/meta';

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/social/status', { headers: getAuthHeaders() });
      const json: any = await res.json().catch(() => null);
      if (res.ok && json?.status) {
        setStatus(json.status);
        if (json.status.meta?.connected) {
          const pRes = await fetch('/api/social/meta/pages', { headers: getAuthHeaders() });
          const pJson: any = await pRes.json().catch(() => null);
          if (pRes.ok && Array.isArray(pJson?.pages)) setPages(pJson.pages);
        } else {
          setPages([]);
        }
      }
    } catch {} finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    loadStatus();
  }, [isOpen, loadStatus]);

  useEffect(() => {
    if (!isOpen) return;
    const onMessage = (ev: MessageEvent) => {
      if (ev.origin !== window.location.origin) return;
      const data = ev.data;
      if (!data || data.type !== 'NAGAH_SOCIAL_OAUTH_RESULT') return;
      if (data.ok) onToast?.(data.message || 'تم ربط المنصة بنجاح!', 'success');
      else onToast?.(data.message || 'تعذّر إتمام الربط', 'error');
      loadStatus();
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [isOpen, loadStatus, onToast]);

  if (!isOpen) return null;

  const copyText = (text: string, key: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    onToast?.('تم النسخ بنجاح', 'success');
    setTimeout(() => setCopiedKey(''), 1800);
  };

  const connectProvider = async (provider: 'meta' | 'linkedin' | 'youtube') => {
    setBusyKey(`connect-${provider}`);
    try {
      const res = await fetch(
        `/api/social/oauth/url/${provider}?origin=${encodeURIComponent(window.location.origin)}`,
        { headers: getAuthHeaders() }
      );
      const json: any = await res.json().catch(() => null);
      if (!res.ok || !json?.url) {
        onToast?.(json?.error || 'تعذّر تجهيز رابط الربط — تأكد من إضافة المفاتيح في Settings > Secrets', 'warning');
        return;
      }
      const w = 600;
      const h = 720;
      const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - w) / 2));
      const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - h) / 2));
      popupRef.current = window.open(
        json.url,
        `nagah_oauth_${provider}`,
        `width=${w},height=${h},left=${left},top=${top},scrollbars=yes,resizable=yes`
      );
    } catch (err: any) {
      onToast?.(err?.message || 'حدث خطأ أثناء فتح نافذة الربط', 'error');
    } finally {
      setBusyKey('');
    }
  };

  const disconnectProvider = async (provider: 'meta' | 'linkedin' | 'youtube') => {
    setBusyKey(`disc-${provider}`);
    try {
      const res = await fetch(`/api/social/disconnect/${provider}`, {
        method: 'POST',
        headers: getAuthHeaders()
      });
      if (res.ok) {
        onToast?.('تم فصل الحساب بنجاح', 'info');
        loadStatus();
      }
    } finally {
      setBusyKey('');
    }
  };

  const handleSelectPage = async (pageId: string) => {
    setBusyKey('select-page');
    try {
      const res = await fetch('/api/social/meta/select-page', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ pageId })
      });
      const json: any = await res.json().catch(() => null);
      if (res.ok && json?.status) {
        setStatus(json.status);
        setPages((prev) => prev.map((p) => ({ ...p, selected: p.id === pageId })));
        onToast?.('تم اعتماد الصفحة الرسمية للنشر التلقائي!', 'success');
      } else {
        onToast?.(json?.error || 'تعذّر حفظ الصفحة', 'error');
      }
    } finally {
      setBusyKey('');
    }
  };

  const toggleRule = async (key: string, currentVal: boolean) => {
    setBusyKey(`rule-${key}`);
    try {
      const res = await fetch('/api/social/rules', {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ rules: { [key]: !currentVal } })
      });
      const json: any = await res.json().catch(() => null);
      if (res.ok && json?.status) setStatus(json.status);
    } finally {
      setBusyKey('');
    }
  };

  const approveExamItem = async (id: string) => {
    setBusyKey(`ex-${id}`);
    try {
      const res = await fetch(`/api/social/exam-queue/${id}/approve`, {
        method: 'POST',
        headers: getAuthHeaders()
      });
      const json: any = await res.json().catch(() => null);
      if (res.ok && json?.status) {
        setStatus(json.status);
        onToast?.('تمت الموافقة ونشر نتيجة الاختبار!', 'success');
      }
    } finally {
      setBusyKey('');
    }
  };

  const dismissExamItem = async (id: string) => {
    setBusyKey(`ex-${id}`);
    try {
      const res = await fetch(`/api/social/exam-queue/${id}/dismiss`, {
        method: 'POST',
        headers: getAuthHeaders()
      });
      const json: any = await res.json().catch(() => null);
      if (res.ok && json?.status) setStatus(json.status);
    } finally {
      setBusyKey('');
    }
  };

  const testMetaTokenNow = async () => {
    setBusyKey('fb-test-token');
    try {
      const res = await fetch('/api/social/meta/test-token', {
        method: 'POST',
        headers: getAuthHeaders()
      });
      const json: any = await res.json().catch(() => null);
      if (json?.status) setStatus(json.status);
      if (json?.diagnostic) {
        setTokenDiag(json.diagnostic);
        onToast?.(json.diagnostic.message, json.diagnostic.ok ? 'success' : 'warning');
      } else {
        onToast?.('تعذّر إتمام فحص التوكن', 'error');
      }
    } catch {
      onToast?.('تعذّر الاتصال بالسيرفر أثناء فحص التوكن', 'error');
    } finally {
      setBusyKey('');
    }
  };

  const syncFacebookNow = async () => {
    setBusyKey('fb-sync-now');
    try {
      const res = await fetch('/api/social/meta/sync-now', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ limit: 10 })
      });
      const json: any = await res.json().catch(() => null);
      if (json?.status) setStatus(json.status);
      if (res.ok && json?.success) {
        onToast?.(
          json.imported > 0
            ? `تم سحب ${json.imported} منشور جديد من فيسبوك إلى نجاح بوك بدون تكرار!`
            : `تم فحص آخر ${json.checked || 0} منشور — لا توجد منشورات جديدة للسحب.`,
          'success'
        );
      } else {
        onToast?.(json?.error || 'تعذّر سحب المنشورات من فيسبوك', 'warning');
      }
    } catch {
      onToast?.('تعذّر الاتصال بالسيرفر أثناء المزامنة', 'error');
    } finally {
      setBusyKey('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      dir="rtl"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl w-full max-w-3xl max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-gradient-to-l from-indigo-500/15 via-sky-500/10 to-transparent border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-600 to-sky-500 text-white flex items-center justify-center shadow-sm shrink-0">
              <Share2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
                ربط السوشيال والنشر التلقائي
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                صفحة النجاح للتدريب والاستشارات (فيسبوك + إنستغرام بزنس) • لينكدإن • يوتيوب
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {loading && !status ? (
            <div className="py-12 flex items-center justify-center gap-2 text-xs font-bold text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>جاري تحميل حالة الربط...</span>
            </div>
          ) : (
            <>
              <div className="p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-black text-blue-950 dark:text-blue-100">
                      وضع التوكن المباشر لصفحة النجاح للتدريب والاستشارات (بدون OAuth)
                    </div>
                    <p className="text-[10.5px] text-blue-900/80 dark:text-blue-200/80">
                      {status?.meta.envTokenConfigured
                        ? 'مفعّل مباشرة من Secrets (META_PAGE_ID + META_PAGE_ACCESS_TOKEN) — تخزين محلي بدون استهلاك كوتا Firebase'
                        : status?.meta.partialEnvHint === 'missing_token'
                        ? 'تم العثور على META_PAGE_ID — أضف META_PAGE_ACCESS_TOKEN في Secrets لتفعيل الربط فوراً'
                        : status?.meta.partialEnvHint === 'missing_page_id'
                        ? 'تم العثور على META_PAGE_ACCESS_TOKEN — أضف META_PAGE_ID في Secrets لتفعيل الربط فوراً'
                        : 'أضف META_PAGE_ID و META_PAGE_ACCESS_TOKEN في Settings > Secrets ليعمل النشر والمزامنة فوراً دون انتظار OAuth'}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busyKey === 'fb-test-token'}
                    onClick={testMetaTokenNow}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-[11px] font-black cursor-pointer shrink-0"
                  >
                    <Activity className={`w-3.5 h-3.5 ${busyKey === 'fb-test-token' ? 'animate-pulse' : ''}`} />
                    <span>فحص التوكن الآن</span>
                  </button>
                </div>

                {(tokenDiag || status?.meta.lastTestMessage) && (() => {
                  const diagOk = tokenDiag ? tokenDiag.ok : Boolean(status?.meta.lastTestOk);
                  const diagMsg = tokenDiag ? tokenDiag.message : String(status?.meta.lastTestMessage || '');
                  return (
                    <div
                      className={`p-2.5 rounded-xl border text-[11px] space-y-1 ${
                        diagOk
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-900 dark:bg-emerald-500/15 dark:border-emerald-500/40 dark:text-emerald-200'
                          : 'bg-rose-50 border-rose-300 text-rose-900 dark:bg-rose-500/15 dark:border-rose-500/40 dark:text-rose-200'
                      }`}
                    >
                      <div className="font-black flex items-center gap-1.5">
                        {diagOk ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                        <span>{diagMsg}</span>
                      </div>
                      {tokenDiag && (tokenDiag.pageName || tokenDiag.tokenType || tokenDiag.instagramUsername) && (
                        <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10.5px] opacity-90 pr-5">
                          {tokenDiag.pageName && <span>الصفحة: <strong>{tokenDiag.pageName}</strong> ({tokenDiag.pageId})</span>}
                          {tokenDiag.tokenType && <span>النوع: <strong>{tokenDiag.tokenType}</strong></span>}
                          {tokenDiag.isNeverExpiring && <span>الصلاحية: <strong>دائم لا ينتهي</strong></span>}
                          {tokenDiag.instagramUsername && <span>إنستغرام: <strong>@{tokenDiag.instagramUsername}</strong></span>}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-black text-slate-700 dark:text-slate-200">
                    رابط العودة (اختياري فقط في حال استخدام OAuth بدل التوكن المباشر):
                  </span>
                  <button type="button" onClick={() => copyText(callbackUrl, 'cb')} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[10px] font-black cursor-pointer shrink-0">
                    {copiedKey === 'cb' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>نسخ</span>
                  </button>
                </div>
                <code className="block text-[11px] font-mono text-indigo-700 dark:text-indigo-300 break-all dir-ltr text-left">
                  {callbackUrl}
                </code>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-black text-slate-900 dark:text-white">فيسبوك + إنستغرام</span>
                      {status?.meta.connected ? <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" /> : <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />}
                    </div>
                    {status?.meta.connected ? (
                      <div className="text-[11px] text-slate-600 dark:text-slate-300 space-y-0.5">
                        <div>الوضع: <strong>{status.meta.mode === 'env_token' ? 'توكن مباشر (Secrets)' : 'OAuth'}</strong></div>
                        <div>الصفحة: <strong>{status.meta.selectedPageName || 'النجاح للتدريب والاستشارات'}</strong></div>
                        {status.meta.instagramUsername && <div>إنستغرام: <strong>@{status.meta.instagramUsername}</strong></div>}
                      </div>
                    ) : (
                      <p className="text-[10.5px] text-slate-500">أضف META_PAGE_ID و META_PAGE_ACCESS_TOKEN في Secrets</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button type="button" disabled={busyKey === 'connect-meta'} onClick={() => connectProvider('meta')} className="flex-1 py-1.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-[11px] font-black cursor-pointer disabled:opacity-60">
                      {status?.meta.mode === 'env_token' ? 'OAuth بديل (اختياري)' : status?.meta.connected ? 'تحديث الربط' : 'ربط بديل (OAuth)'}
                    </button>
                    {status?.meta.mode === 'oauth' && status?.meta.connected && (
                      <button type="button" onClick={() => disconnectProvider('meta')} title="فصل" className="p-1.5 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"><Unlink className="w-3.5 h-3.5" /></button>
                    )}
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-black text-slate-900 dark:text-white">لينكدإن</span>
                      {status?.linkedin.connected ? <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" /> : <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />}
                    </div>
                    {status?.linkedin.connected ? (
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">متصل: <strong>{status.linkedin.authorName}</strong></p>
                    ) : (
                      <p className="text-[10.5px] text-slate-500">{status?.envConfigured.linkedin ? 'جاهز للربط' : 'أضف LINKEDIN_CLIENT_ID و LINKEDIN_CLIENT_SECRET'}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button type="button" disabled={busyKey === 'connect-linkedin'} onClick={() => connectProvider('linkedin')} className="flex-1 py-1.5 rounded-xl bg-sky-700 hover:bg-sky-600 text-white text-[11px] font-black cursor-pointer disabled:opacity-60">
                      {status?.linkedin.connected ? 'تحديث الربط' : 'ربط لينكدإن'}
                    </button>
                    {status?.linkedin.connected && (
                      <button type="button" onClick={() => disconnectProvider('linkedin')} title="فصل" className="p-1.5 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"><Unlink className="w-3.5 h-3.5" /></button>
                    )}
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-black text-slate-900 dark:text-white">يوتيوب Shorts</span>
                      {status?.youtube.connected ? <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" /> : <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />}
                    </div>
                    {status?.youtube.connected ? (
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">القناة: <strong>{status.youtube.channelTitle}</strong></p>
                    ) : (
                      <p className="text-[10.5px] text-slate-500">{status?.envConfigured.youtube ? 'جاهز للربط' : 'أضف YOUTUBE_CLIENT_ID و YOUTUBE_CLIENT_SECRET'}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button type="button" disabled={busyKey === 'connect-youtube'} onClick={() => connectProvider('youtube')} className="flex-1 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-black cursor-pointer disabled:opacity-60">
                      {status?.youtube.connected ? 'تحديث الربط' : 'ربط يوتيوب'}
                    </button>
                    {status?.youtube.connected && (
                      <button type="button" onClick={() => disconnectProvider('youtube')} title="فصل" className="p-1.5 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"><Unlink className="w-3.5 h-3.5" /></button>
                    )}
                  </div>
                </div>
              </div>

              {status?.meta.connected && pages.length > 0 && (
                <div className="p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 space-y-2">
                  <label className="block text-[11px] font-black text-blue-950 dark:text-blue-200">
                    اختر صفحة فيسبوك الرسمية للنشر (وليس الحساب الشخصي):
                  </label>
                  <select disabled={busyKey === 'select-page'} value={status.meta.selectedPageId || ''} onChange={(e) => handleSelectPage(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-blue-300 dark:border-blue-500/40 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white">
                    {pages.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                        {p.hasInstagram ? ` (إنستغرام: @${p.instagramUsername || 'مربوط'})` : ' (بدون إنستغرام مربوط)'}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="p-3.5 rounded-2xl bg-emerald-50/60 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <ArrowDownToLine className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-xs font-black text-emerald-950 dark:text-emerald-200">
                        المزامنة العكسية: فيسبوك ← نجاح بوك (بدون سحب كوتا)
                      </h3>
                      <p className="text-[10.5px] text-emerald-800/80 dark:text-emerald-300/80">
                        تخزين محلي فقط (صفر استهلاك لكوتا Firebase / Cloud) — بدون فحص دوري، ويمنع التكرار عبر external_post_id
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busyKey === 'fb-sync-now' || !status?.meta.connected}
                    onClick={syncFacebookNow}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-[11px] font-black cursor-pointer shrink-0"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${busyKey === 'fb-sync-now' ? 'animate-spin' : ''}`} />
                    <span>سحب آخر المنشورات</span>
                  </button>
                </div>

                {status?.meta.webhookVerifyToken && (
                  <div className="grid grid-cols-1 gap-2">
                    <div className="p-2.5 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-emerald-200/80 dark:border-emerald-500/20 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] font-black text-slate-700 dark:text-slate-200">
                          Webhook Callback URL (داخل حالة استخدام Webhooks → Page → feed):
                        </span>
                        <button type="button" onClick={() => copyText(webhookUrl, 'wh')} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-700 text-white text-[10px] font-black cursor-pointer shrink-0">
                          {copiedKey === 'wh' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          <span>نسخ</span>
                        </button>
                      </div>
                      <code className="block text-[10.5px] font-mono text-emerald-800 dark:text-emerald-300 break-all dir-ltr text-left">
                        {webhookUrl}
                      </code>
                    </div>

                    <div className="p-2.5 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-emerald-200/80 dark:border-emerald-500/20 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] font-black text-slate-700 dark:text-slate-200">
                          Verify Token (رمز التحقق الخاص بتطبيقك):
                        </span>
                        <button type="button" onClick={() => copyText(status.meta.webhookVerifyToken!, 'vt')} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-700 text-white text-[10px] font-black cursor-pointer shrink-0">
                          {copiedKey === 'vt' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          <span>نسخ</span>
                        </button>
                      </div>
                      <code className="block text-[10.5px] font-mono text-emerald-800 dark:text-emerald-300 break-all dir-ltr text-left">
                        {status.meta.webhookVerifyToken}
                      </code>
                    </div>
                  </div>
                )}

                {(status?.meta.lastInboundSyncAt || status?.meta.lastInboundError) && (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] px-1">
                    {status.meta.lastInboundSyncAt && (
                      <span className="text-emerald-900 dark:text-emerald-200 font-bold">
                        آخر استقبال/سحب: {new Date(status.meta.lastInboundSyncAt).toLocaleString('ar-EG')} • إجمالي المستورد: {status.meta.lastInboundImportedCount || 0}
                      </span>
                    )}
                    {status.meta.lastInboundError && (
                      <span className="text-rose-700 dark:text-rose-300 font-bold">
                        تنبيه: {status.meta.lastInboundError}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-black text-slate-900 dark:text-white">قواعد النشر التلقائي</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {RULE_LABELS.map((item) => {
                    const enabled = Boolean(status?.rules?.[item.key]);
                    const isExam = item.key === 'examResults';
                    return (
                      <button
                        key={item.key}
                        type="button"
                        disabled={busyKey === `rule-${item.key}`}
                        onClick={() => toggleRule(item.key, enabled)}
                        className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border text-right cursor-pointer transition-colors ${
                          isExam
                            ? enabled
                              ? 'bg-rose-50 border-rose-300 dark:bg-rose-500/15 dark:border-rose-500/40'
                              : 'bg-amber-50/70 border-amber-200 dark:bg-amber-500/10 dark:border-amber-500/30'
                            : enabled
                            ? 'bg-emerald-50/70 border-emerald-200 dark:bg-emerald-500/10 dark:border-emerald-500/30'
                            : 'bg-slate-50 border-slate-200 dark:bg-slate-800/50 dark:border-slate-700'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-[11px] font-black text-slate-900 dark:text-white">{item.label}</div>
                          {item.hint && (
                            <div className="text-[10px] text-amber-700 dark:text-amber-300 flex items-center gap-1 mt-0.5">
                              <ShieldAlert className="w-3 h-3 shrink-0" />
                              <span>{item.hint}</span>
                            </div>
                          )}
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${enabled ? 'bg-emerald-600 text-white' : 'bg-slate-300 dark:bg-slate-700 text-slate-700 dark:text-slate-200'}`}>
                          {enabled ? 'تلقائي' : 'يدوي'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {status && status.examApprovalQueue.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-black text-amber-800 dark:text-amber-300">
                    نتائج اختبارات تنتظر موافقتك قبل النشر ({status.examApprovalQueue.length})
                  </h3>
                  <div className="space-y-2">
                    {status.examApprovalQueue.map((q) => (
                      <div key={q.id} className="p-3 rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/50 dark:bg-amber-500/10 flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-black text-slate-900 dark:text-white truncate">{q.examTitle}</div>
                          <div className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2">{q.caption}</div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button type="button" disabled={busyKey === `ex-${q.id}`} onClick={() => approveExamItem(q.id)} className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-black cursor-pointer">موافقة ونشر</button>
                          <button type="button" disabled={busyKey === `ex-${q.id}`} onClick={() => dismissExamItem(q.id)} className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 text-[11px] font-black cursor-pointer">تجاهل</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {status && status.history.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-black text-slate-900 dark:text-white">سجل النشر الأخير ومشاركة قناة واتساب (بنقرة واحدة)</h3>
                  <div className="space-y-2 max-h-56 overflow-y-auto">
                    {status.history.map((h) => (
                      <div key={h.id} className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] font-black text-slate-900 dark:text-white truncate">{h.title}</div>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {h.results.map((r, i) => (
                              <span key={i} className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold ${r.ok ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200' : 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200'}`} title={r.error}>
                                <span>{r.platform}</span>
                                {r.externalUrl && <a href={r.externalUrl} target="_blank" rel="noreferrer"><ExternalLink className="w-2.5 h-2.5" /></a>}
                              </span>
                            ))}
                          </div>
                        </div>
                        <button type="button" onClick={() => copyText(h.verifyUrl ? `${h.caption}\n\n🔗 ${h.verifyUrl}` : h.caption, `wa-${h.id}`)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black cursor-pointer shrink-0">
                          <MessageCircle className="w-3 h-3" />
                          <span>نسخ لواتساب</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
