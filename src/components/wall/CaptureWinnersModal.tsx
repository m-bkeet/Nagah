import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Video,
  X,
  Trophy,
  Search,
  Check,
  Loader2,
  Send,
  Upload,
  Sparkles,
  Share2,
  UserPlus,
  Users
} from 'lucide-react';

export interface WinnerCandidate {
  id: string;
  name: string;
  code?: string;
  groupId?: string;
  groupName?: string;
}

interface CaptureWinnersModalProps {
  isOpen: boolean;
  onClose: () => void;
  candidates: WinnerCandidate[];
  groups?: Array<{ id: string; name: string }>;
  defaultGroupId?: string;
  defaultSessionName?: string;
  preselectedCodes?: string[];
  onPublished?: (post: any) => void;
  onToast?: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}

function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  try {
    const tok =
      localStorage.getItem('nagah_auth_token') ||
      localStorage.getItem('auth_token') ||
      localStorage.getItem('nagah_trainer_portal_token') ||
      sessionStorage.getItem('nagah_trainer_portal_token') ||
      '';
    if (tok) headers.Authorization = `Bearer ${tok}`;
  } catch {}
  return headers;
}

function normalizeArabicSearch(val: string): string {
  return String(val || '')
    .toLowerCase()
    .trim()
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/\s+/g, ' ');
}

export const CaptureWinnersModal: React.FC<CaptureWinnersModalProps> = ({
  isOpen,
  onClose,
  candidates,
  groups = [],
  defaultGroupId = '',
  defaultSessionName = '',
  preselectedCodes = [],
  onPublished,
  onToast
}) => {
  const photoCamRef = useRef<HTMLInputElement>(null);
  const videoCamRef = useRef<HTMLInputElement>(null);
  const filePickRef = useRef<HTMLInputElement>(null);

  const [fetchedCandidates, setFetchedCandidates] = useState<WinnerCandidate[]>([]);
  const [fetchedGroups, setFetchedGroups] = useState<Array<{ id: string; name: string }>>([]);
  const [isLoadingDirectory, setIsLoadingDirectory] = useState(false);

  const [selectedGroupId, setSelectedGroupId] = useState(defaultGroupId);
  const [searchQuery, setSearchQuery] = useState('');
  const [showManualAdd, setShowManualAdd] = useState(false);
  const [manualName, setManualName] = useState('');
  const [manualCode, setManualCode] = useState('');

  const [selectedStudents, setSelectedStudents] = useState<WinnerCandidate[]>(() => {
    if (!preselectedCodes.length) return [];
    const upper = new Set(preselectedCodes.map((c) => c.trim().toUpperCase()));
    return candidates.filter((c) => c.code && upper.has(c.code.trim().toUpperCase()));
  });
  const [mediaDataUrl, setMediaDataUrl] = useState('');
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [mediaFileName, setMediaFileName] = useState('');
  const [customTitle, setCustomTitle] = useState(defaultSessionName || 'نجوم المحاضرة اليوم');
  const [autoSocialPublish, setAutoSocialPublish] = useState(true);
  const [customCaption, setCustomCaption] = useState('');
  const [captionTouched, setCaptionTouched] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (defaultGroupId && !selectedGroupId) {
      setSelectedGroupId(defaultGroupId);
    }
  }, [isOpen, defaultGroupId]);

  // Auto-load groups & students whenever modal opens so search/group picker is NEVER empty
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    const needsCandidates = candidates.length === 0 || candidates.every((c) => !c.groupId && !c.groupName);
    const needsGroups = groups.length === 0;
    if (!needsCandidates && !needsGroups) return;

    const loadDirectory = async () => {
      setIsLoadingDirectory(true);
      try {
        const res = await fetch('/api/wall/mention-candidates', {
          headers: getAuthHeaders()
        });
        const data: any = await res.json().catch(() => null);
        if (!cancelled && data?.success) {
          if (Array.isArray(data.candidates) && data.candidates.length > 0) {
            const studentRows = data.candidates
              .filter((c: any) => !c.role || c.role === 'student')
              .map((c: any) => ({
                id: String(c.id || c.code || c.name),
                name: String(c.name || '').trim(),
                code: String(c.code || '').trim() || undefined,
                groupId: c.groupId ? String(c.groupId) : undefined,
                groupName: c.groupName ? String(c.groupName) : (c.subtitle && c.subtitle !== 'متدرب' ? String(c.subtitle) : undefined)
              }))
              .filter((c: WinnerCandidate) => c.name);
            if (studentRows.length > 0) setFetchedCandidates(studentRows);
          }
          if (Array.isArray(data.groups) && data.groups.length > 0) {
            setFetchedGroups(
              data.groups
                .map((g: any) => ({ id: String(g.id || '').trim(), name: String(g.name || '').trim() }))
                .filter((g: { id: string; name: string }) => g.id && g.name)
            );
          }
        }

        // Staff fallback if public directory lacked groups
        if (!cancelled && needsGroups) {
          const authHeaders = getAuthHeaders();
          if (authHeaders.Authorization) {
            const [gRes, tRes] = await Promise.all([
              fetch('/api/groups', { headers: authHeaders }).catch(() => null),
              fetch('/api/trainees', { headers: authHeaders }).catch(() => null)
            ]);
            if (gRes?.ok) {
              const gJson: any = await gRes.json().catch(() => null);
              const rawGroups = Array.isArray(gJson) ? gJson : (gJson?.data?.groups || gJson?.groups || gJson?.data || []);
              if (!cancelled && Array.isArray(rawGroups) && rawGroups.length > 0) {
                setFetchedGroups((prev) =>
                  prev.length > 0
                    ? prev
                    : rawGroups
                        .map((g: any) => ({ id: String(g.id || ''), name: String(g.name || '').trim() }))
                        .filter((g: { id: string; name: string }) => g.id && g.name)
                );
              }
            }
            if (tRes?.ok) {
              const tJson: any = await tRes.json().catch(() => null);
              const rawTrainees = Array.isArray(tJson) ? tJson : (tJson?.data?.trainees || tJson?.trainees || tJson?.data || []);
              if (!cancelled && Array.isArray(rawTrainees) && rawTrainees.length > 0) {
                setFetchedCandidates((prev) =>
                  prev.length > 0
                    ? prev
                    : rawTrainees
                        .filter((t: any) => t?.fullName && t.status !== 'withdrawn' && t.status !== 'stopped' && !t.isSuspended)
                        .map((t: any) => ({
                          id: String(t.id || t.code || t.fullName),
                          name: String(t.fullName).trim(),
                          code: String(t.code || t.studentCode || '').trim() || undefined,
                          groupId: t.groupId ? String(t.groupId) : undefined,
                          groupName: t.groupName ? String(t.groupName) : undefined
                        }))
                );
              }
            }
          }
        }
      } finally {
        if (!cancelled) setIsLoadingDirectory(false);
      }
    };

    loadDirectory();
    return () => {
      cancelled = true;
    };
  }, [isOpen, candidates.length, groups.length]);

  const effectiveCandidates = useMemo(() => {
    const merged = new Map<string, WinnerCandidate>();
    const addRow = (c: WinnerCandidate) => {
      const name = String(c?.name || '').trim();
      if (!name) return;
      const key = (c.code ? `code:${c.code.trim().toUpperCase()}` : '') || `id:${c.id || normalizeArabicSearch(name)}`;
      const existing = merged.get(key);
      if (!existing) {
        merged.set(key, { ...c, name });
      } else {
        merged.set(key, {
          ...existing,
          groupId: existing.groupId || c.groupId,
          groupName: existing.groupName || c.groupName,
          code: existing.code || c.code
        });
      }
    };
    candidates.forEach(addRow);
    fetchedCandidates.forEach(addRow);
    return Array.from(merged.values());
  }, [candidates, fetchedCandidates]);

  const effectiveGroups = useMemo(() => {
    const byId = new Map<string, { id: string; name: string }>();
    [...groups, ...fetchedGroups].forEach((g) => {
      if (g?.id && g?.name && !byId.has(g.id)) {
        byId.set(g.id, { id: g.id, name: g.name });
      }
    });
    // Also synthesize groups from candidate metadata if server didn't return groups list
    if (byId.size === 0) {
      effectiveCandidates.forEach((c) => {
        if (c.groupId && c.groupName && !byId.has(c.groupId)) {
          byId.set(c.groupId, { id: c.groupId, name: c.groupName });
        } else if (!c.groupId && c.groupName && !byId.has(`name:${c.groupName}`)) {
          byId.set(`name:${c.groupName}`, { id: `name:${c.groupName}`, name: c.groupName });
        }
      });
    }
    return Array.from(byId.values()).sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  }, [groups, fetchedGroups, effectiveCandidates]);

  const generatedCaption = useMemo(() => {
    const activeGroup = effectiveGroups.find((g) => g.id === selectedGroupId)?.name || defaultSessionName;
    const mentionList = selectedStudents
      .map((s) => `⭐ ${s.name}${s.code ? ` (${s.code})` : ''}`)
      .join('\n');
    return [
      `🏆 ألف مبروك لنجوم المحاضرة الفائزين! 🎉`,
      customTitle && customTitle !== 'نجوم المحاضرة اليوم' ? `📌 ${customTitle}` : '',
      activeGroup ? `👥 المجموعة: ${activeGroup}` : '',
      mentionList ? `\n${mentionList}\n` : '',
      `فخورون بتفوقكم وتميزكم دائماً في مركز النجاح للتدريب والاستشارات! 💪✨`,
      `#النجاح_للتدريب_والاستشارات #نجوم_المحاضرة #تتويج_الأبطال`
    ]
      .filter(Boolean)
      .join('\n');
  }, [selectedStudents, selectedGroupId, effectiveGroups, defaultSessionName, customTitle]);

  const effectiveCaption = captionTouched ? customCaption : generatedCaption;

  const groupFilteredCandidates = useMemo(() => {
    if (!selectedGroupId) return effectiveCandidates;
    const activeGroupObj = effectiveGroups.find((g) => g.id === selectedGroupId);
    const activeGroupNameNorm = normalizeArabicSearch(activeGroupObj?.name || '');
    return effectiveCandidates.filter((c) => {
      if (c.groupId && c.groupId === selectedGroupId) return true;
      if (selectedGroupId.startsWith('name:') && c.groupName === selectedGroupId.slice(5)) return true;
      if (activeGroupNameNorm && c.groupName && normalizeArabicSearch(c.groupName) === activeGroupNameNorm) return true;
      return false;
    });
  }, [effectiveCandidates, selectedGroupId, effectiveGroups]);

  const filteredCandidates = useMemo(() => {
    const q = normalizeArabicSearch(searchQuery);
    const list = groupFilteredCandidates.filter((c) => {
      if (!q) return true;
      const nName = normalizeArabicSearch(c.name);
      const nCode = normalizeArabicSearch(c.code || '');
      const nGroup = normalizeArabicSearch(c.groupName || '');
      return nName.includes(q) || nCode.includes(q) || nGroup.includes(q);
    });
    return selectedGroupId && !q ? list : list.slice(0, 60);
  }, [groupFilteredCandidates, selectedGroupId, searchQuery]);

  if (!isOpen) return null;

  const toggleStudent = (candidate: WinnerCandidate) => {
    setSelectedStudents((prev) => {
      const exists = prev.some((s) => s.id === candidate.id);
      if (exists) return prev.filter((s) => s.id !== candidate.id);
      return [...prev, candidate];
    });
  };

  const handleSelectAllFiltered = () => {
    if (filteredCandidates.length === 0) return;
    setSelectedStudents((prev) => {
      const existingIds = new Set(prev.map((s) => s.id));
      const allPicked = filteredCandidates.every((c) => existingIds.has(c.id));
      if (allPicked) {
        const dropIds = new Set(filteredCandidates.map((c) => c.id));
        return prev.filter((s) => !dropIds.has(s.id));
      }
      const next = [...prev];
      filteredCandidates.forEach((c) => {
        if (!existingIds.has(c.id)) next.push(c);
      });
      return next;
    });
  };

  const handleAddManualStudent = () => {
    const cleanName = manualName.trim();
    if (!cleanName) {
      onToast?.('اكتب اسم الطالب أولاً', 'warning');
      return;
    }
    const cleanCode = manualCode.trim().toUpperCase();
    const activeGroup = effectiveGroups.find((g) => g.id === selectedGroupId);
    const customCandidate: WinnerCandidate = {
      id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      ...(cleanCode ? { code: cleanCode } : {}),
      ...(activeGroup ? { groupId: activeGroup.id, groupName: activeGroup.name } : {})
    };
    setSelectedStudents((prev) => {
      if (prev.some((s) => normalizeArabicSearch(s.name) === normalizeArabicSearch(cleanName) && (!cleanCode || s.code === cleanCode))) {
        return prev;
      }
      return [...prev, customCandidate];
    });
    setManualName('');
    setManualCode('');
    setShowManualAdd(false);
    onToast?.(`تمت إضافة «${cleanName}» لقائمة الفائزين`, 'success');
  };

  const handleFileSelected = (file: File | null | undefined, kind: 'image' | 'video') => {
    if (!file) return;
    if (file.size > 45 * 1024 * 1024) {
      onToast?.('حجم الملف كبير جداً — يفضّل أن يكون أقل من 45 ميجابايت', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setMediaDataUrl(reader.result);
        setMediaType(kind);
        setMediaFileName(file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePublish = async () => {
    if (!mediaDataUrl && selectedStudents.length === 0) {
      onToast?.('التقط صورة/فيديو أو اختر طالب واحد على الأقل للتتويج', 'warning');
      return;
    }
    setIsPublishing(true);
    try {
      const headers = getAuthHeaders();
      const postRes = await fetch('/api/wall/posts', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: customTitle.trim() || 'نجوم المحاضرة اليوم',
          content: effectiveCaption,
          category: 'achievement',
          tag: 'نجوم المحاضرة',
          mentionedCodes: selectedStudents.map((s) => s.code).filter(Boolean),
          mentionedNames: selectedStudents.map((s) => s.name),
          imageUrl: mediaType === 'image' ? mediaDataUrl || undefined : undefined,
          videoUrl: mediaType === 'video' ? mediaDataUrl || undefined : undefined,
          skipSocialAutoPublish: !autoSocialPublish
        })
      });
      const postJson: any = await postRes.json().catch(() => null);
      if (!postRes.ok) {
        if (autoSocialPublish) {
          const socRes = await fetch('/api/social/publish-now', {
            method: 'POST',
            headers,
            body: JSON.stringify({
              category: mediaType === 'video' ? 'videos' : 'lectureWinners',
              title: customTitle.trim() || 'نجوم المحاضرة اليوم',
              caption: effectiveCaption,
              imageUrl: mediaType === 'image' ? mediaDataUrl || undefined : undefined,
              videoUrl: mediaType === 'video' ? mediaDataUrl || undefined : undefined
            })
          });
          if (socRes.ok) {
            onToast?.('تم النشر على منصات التواصل بنجاح!', 'success');
            onPublished?.(null);
            onClose();
            return;
          }
        }
        throw new Error(postJson?.error || 'تعذّر نشر المنشور');
      }
      onToast?.(
        autoSocialPublish
          ? 'تم نشر نجوم المحاضرة على النجاح بوك وجاري المشاركة التلقائية!'
          : 'تم نشر نجوم المحاضرة على النجاح بوك بنجاح!',
        'success'
      );
      onPublished?.(postJson?.post || postJson?.data || postJson);
      onClose();
    } catch (err: any) {
      onToast?.(err?.message || 'حدث خطأ أثناء النشر', 'error');
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      dir="rtl"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isPublishing) onClose();
      }}
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl w-full max-w-2xl max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 bg-gradient-to-l from-amber-500/15 via-orange-500/10 to-transparent border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 flex items-center justify-center shadow-sm shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
                تصوير ونشر نجوم المحاضرة
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                اختر المجموعة وحدد الفائزين أو أضف طالباً يدوياً، وانشر فوراً
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isPublishing}
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          <input ref={photoCamRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => handleFileSelected(e.target.files?.[0], 'image')} />
          <input ref={videoCamRef} type="file" accept="video/*" capture="environment" className="hidden" onChange={(e) => handleFileSelected(e.target.files?.[0], 'video')} />
          <input
            ref={filePickRef}
            type="file"
            accept="image/*,video/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              handleFileSelected(f, f.type.startsWith('video/') ? 'video' : 'image');
            }}
          />

          <div className="grid grid-cols-3 gap-2">
            <button type="button" onClick={() => photoCamRef.current?.click()} className="flex flex-col items-center justify-center gap-1 py-3 px-2 rounded-2xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/15 dark:hover:bg-amber-500/25 border border-amber-300 dark:border-amber-500/40 text-amber-900 dark:text-amber-200 font-black text-[11px] cursor-pointer transition-colors">
              <Camera className="w-5 h-5" />
              <span>تصوير صورة</span>
            </button>
            <button type="button" onClick={() => videoCamRef.current?.click()} className="flex flex-col items-center justify-center gap-1 py-3 px-2 rounded-2xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/15 dark:hover:bg-rose-500/25 border border-rose-300 dark:border-rose-500/40 text-rose-900 dark:text-rose-200 font-black text-[11px] cursor-pointer transition-colors">
              <Video className="w-5 h-5" />
              <span>تصوير فيديو</span>
            </button>
            <button type="button" onClick={() => filePickRef.current?.click()} className="flex flex-col items-center justify-center gap-1 py-3 px-2 rounded-2xl bg-sky-50 hover:bg-sky-100 dark:bg-sky-500/15 dark:hover:bg-sky-500/25 border border-sky-300 dark:border-sky-500/40 text-sky-900 dark:text-sky-200 font-black text-[11px] cursor-pointer transition-colors">
              <Upload className="w-5 h-5" />
              <span>رفع من الجهاز</span>
            </button>
          </div>

          {mediaDataUrl && (
            <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-950">
              {mediaType === 'video' ? (
                <video src={mediaDataUrl} controls className="w-full max-h-60 object-contain" />
              ) : (
                <img src={mediaDataUrl} alt="معاينة نجوم المحاضرة" className="w-full max-h-60 object-contain" />
              )}
              <div className="absolute top-2 left-2 flex items-center gap-1.5">
                {mediaFileName && (
                  <span className="px-2 py-0.5 rounded-lg bg-slate-900/75 text-white text-[10px] font-bold max-w-[160px] truncate">{mediaFileName}</span>
                )}
                <button type="button" onClick={() => { setMediaDataUrl(''); setMediaFileName(''); }} className="w-7 h-7 rounded-full bg-rose-600 text-white flex items-center justify-center shadow cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-black text-slate-700 dark:text-slate-300 mb-1">عنوان التكريم</label>
            <input type="text" value={customTitle} onChange={(e) => setCustomTitle(e.target.value)} placeholder="مثال: أبطال مسابقة اليوم — مجموعة ICT4" className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-400" />
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-[11px] font-black text-slate-700 dark:text-slate-300 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>منشن الطلاب الفائزين ({selectedStudents.length})</span>
              </label>

              <div className="flex flex-wrap items-center gap-1.5">
                {effectiveGroups.length > 0 && (
                  <div className="flex items-center gap-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2 py-1">
                    <Users className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <select
                      value={selectedGroupId}
                      onChange={(e) => {
                        setSelectedGroupId(e.target.value);
                        setSearchQuery('');
                      }}
                      className="bg-transparent text-[11px] font-bold text-slate-800 dark:text-slate-100 focus:outline-none max-w-[180px]"
                    >
                      <option value="">كل المجموعات ({effectiveCandidates.length})</option>
                      {effectiveGroups.map((g) => (
                        <option key={g.id} value={g.id}>{g.name}</option>
                      ))}
                    </select>
                  </div>
                )}

                {selectedGroupId && filteredCandidates.length > 0 && (
                  <button
                    type="button"
                    onClick={handleSelectAllFiltered}
                    className="px-2.5 py-1 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/15 text-amber-800 dark:text-amber-200 border border-amber-300/70 dark:border-amber-500/30 text-[11px] font-black cursor-pointer"
                  >
                    {filteredCandidates.every((c) => selectedStudents.some((s) => s.id === c.id))
                      ? 'إلغاء تحديد المجموعة'
                      : `تحديد الكل (${filteredCandidates.length})`}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setShowManualAdd((prev) => !prev);
                    if (!manualName && searchQuery.trim()) setManualName(searchQuery.trim());
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-500/40 text-[11px] font-black cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>إضافة طالب يدوياً</span>
                </button>
              </div>
            </div>

            {showManualAdd && (
              <div className="p-2.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                <input
                  type="text"
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddManualStudent();
                    }
                  }}
                  placeholder="اسم الطالب (إجباري)..."
                  className="flex-1 px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
                />
                <input
                  type="text"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddManualStudent();
                    }
                  }}
                  placeholder="الكود (اختياري)"
                  className="sm:w-32 px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
                />
                <button
                  type="button"
                  onClick={handleAddManualStudent}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer shrink-0"
                >
                  إضافة
                </button>
              </div>
            )}

            {selectedStudents.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selectedStudents.map((s) => (
                  <button key={s.id} type="button" onClick={() => toggleStudent(s)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-500/40 text-[11px] font-black cursor-pointer">
                    <span>@{s.name}</span>
                    {s.code && <span className="font-mono text-[10px] opacity-80">({s.code})</span>}
                    <X className="w-3 h-3" />
                  </button>
                ))}
              </div>
            )}

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="ابحث بالاسم أو الكود أو اسم المجموعة..." className="w-full pr-8 pl-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-400" />
            </div>

            <div className="max-h-44 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-1.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40">
              {isLoadingDirectory && effectiveCandidates.length === 0 ? (
                <div className="col-span-full py-4 flex items-center justify-center gap-2 text-[11px] font-bold text-slate-500">
                  <Loader2 className="w-4 h-4 animate-spin text-amber-500" />
                  <span>جاري تحميل المجموعات والطلاب تلقائياً...</span>
                </div>
              ) : filteredCandidates.length === 0 ? (
                <div className="col-span-full py-3.5 text-center space-y-1.5">
                  <p className="text-[11px] font-bold text-slate-500">
                    {searchQuery.trim()
                      ? `لا يوجد طالب مطابق لـ «${searchQuery.trim()}»`
                      : selectedGroupId
                      ? 'لا يوجد طلاب مسجلون داخل هذه المجموعة بعد'
                      : 'لا توجد بيانات طلاب محمّلة حالياً'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      if (searchQuery.trim()) setManualName(searchQuery.trim());
                      setShowManualAdd(true);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>إضافة «{searchQuery.trim() || 'طالب جديد'}» يدوياً</span>
                  </button>
                </div>
              ) : (
                filteredCandidates.map((c) => {
                  const picked = selectedStudents.some((s) => s.id === c.id);
                  return (
                    <button key={c.id} type="button" onClick={() => toggleStudent(c)} className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-right text-[11px] font-bold border cursor-pointer transition-colors ${picked ? 'bg-amber-500/15 border-amber-400 text-amber-900 dark:text-amber-200' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'}`}>
                      <div className="min-w-0 flex flex-col">
                        <span className="truncate">{c.name} {c.code ? <span className="font-mono text-[10px] opacity-70">· {c.code}</span> : null}</span>
                        {c.groupName && !selectedGroupId && (
                          <span className="text-[10px] text-slate-400 truncate">{c.groupName}</span>
                        )}
                      </div>
                      {picked && <Check className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-black text-slate-700 dark:text-slate-300">نص التهنئة التلقائي</label>
              {captionTouched && (
                <button type="button" onClick={() => { setCaptionTouched(false); setCustomCaption(''); }} className="text-[10px] font-black text-amber-600 hover:underline cursor-pointer">
                  إعادة التوليد التلقائي
                </button>
              )}
            </div>
            <textarea rows={4} value={effectiveCaption} onChange={(e) => { setCaptionTouched(true); setCustomCaption(e.target.value); }} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold leading-relaxed text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-400" />
          </div>

          <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 cursor-pointer">
            <input type="checkbox" checked={autoSocialPublish} onChange={(e) => setAutoSocialPublish(e.target.checked)} className="w-4 h-4 accent-emerald-600" />
            <span className="flex items-center gap-1.5 text-[11px] font-black text-emerald-900 dark:text-emerald-200">
              <Share2 className="w-3.5 h-3.5" />
              نشر تلقائي على منصات التواصل المربوطة (فيسبوك / إنستغرام / لينكدإن / يوتيوب)
            </span>
          </label>
        </div>

        <div className="px-4 sm:px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 flex items-center justify-end gap-2">
          <button type="button" disabled={isPublishing} onClick={onClose} className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-black text-xs cursor-pointer">إلغاء</button>
          <button type="button" disabled={isPublishing} onClick={handlePublish} className="px-5 py-2 rounded-xl bg-gradient-to-l from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-60">
            {isPublishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span>{isPublishing ? 'جاري النشر...' : 'نشر وتكريم الأبطال'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
