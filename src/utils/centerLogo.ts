/**
 * Unified Center Logo Utility
 * Ensures the center's authentic logo (configured in settings / main screen)
 * is consistently and flawlessly used everywhere:
 * - Header & Main Navigation
 * - Certificates (both visual & royal modal)
 * - Trainee Digital Cards (كارنيه المتدرب)
 * - Student Cards Broadcast Sheets
 * - Attendance Sheets & Printable Reports
 * - Student & Trainer Portals
 */

function isUsableLogoCandidate(raw?: string | null): raw is string {
  if (!raw || typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'null' || trimmed === 'undefined') return false;
  // Reject SVG wrapper logos that embed external <image href> (browsers render them as broken icons inside <img>)
  if (/\/logo\.svg(\?.*)?$/i.test(trimmed) || trimmed.toLowerCase().endsWith('.svg')) return false;
  if (trimmed.startsWith('data:image/svg')) return false;
  if (trimmed.startsWith('data:image/')) return trimmed.length > 64;
  if (trimmed.startsWith('/') || trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('blob:')) {
    return true;
  }
  return false;
}

export function getEffectiveCenterLogo(settingsLogo?: string | null): string {
  // 1. Settings logo from active database/context
  if (isUsableLogoCandidate(settingsLogo)) {
    return settingsLogo.trim();
  }

  // 2. LocalStorage cached custom logo
  if (typeof window !== 'undefined') {
    try {
      const customLogo = window.localStorage.getItem('nagah_custom_logo');
      if (isUsableLogoCandidate(customLogo)) {
        return customLogo.trim();
      } else if (customLogo && /logo\.svg/i.test(customLogo)) {
        window.localStorage.removeItem('nagah_custom_logo');
      }
      const centerLogo = window.localStorage.getItem('nagah_center_logo');
      if (isUsableLogoCandidate(centerLogo)) {
        return centerLogo.trim();
      } else if (centerLogo && /logo\.svg/i.test(centerLogo)) {
        window.localStorage.removeItem('nagah_center_logo');
      }
    } catch {}
  }

  // 3. Verified authentic official center logo
  return '/logo.png';
}

/**
 * Resilient multi-step fallback handler for center logo img elements:
 * custom URL -> /logo.png -> /icon-192.png -> hide broken icon cleanly
 */
export function handleLogoError(e: React.SyntheticEvent<HTMLImageElement, Event>) {
  const target = e.currentTarget;
  const step = Number(target.dataset.logoFallbackStep || '0');
  if (step === 0 && !target.src.endsWith('/logo.png')) {
    target.dataset.logoFallbackStep = '1';
    target.src = '/logo.png';
    return;
  }
  if (step <= 1 && !target.src.endsWith('/icon-192.png')) {
    target.dataset.logoFallbackStep = '2';
    target.src = '/icon-192.png';
    return;
  }
  target.dataset.logoFallbackStep = '3';
  target.style.display = 'none';
}

function normalizePhotoCandidate(raw: any): string {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'null' || trimmed === 'undefined' || trimmed === '!' || trimmed === '-') return '';
  if (trimmed.startsWith('data:image/') || trimmed.startsWith('blob:')) return trimmed;
  if (trimmed.startsWith('/api/drive/media/') || trimmed.startsWith('/assets/')) return trimmed;
  const driveMatch =
    trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i) ||
    trimmed.match(/drive\.google\.com\/.*[?&]id=([a-zA-Z0-9_-]+)/i) ||
    trimmed.match(/lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/i);
  if (driveMatch?.[1]) {
    return `/api/drive/media/${driveMatch[1]}`;
  }
  if (/^[a-zA-Z0-9_-]{24,60}$/.test(trimmed)) {
    return `/api/drive/media/${trimmed}`;
  }
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('/')) {
    return trimmed;
  }
  return '';
}

/**
 * Robustly resolves a trainee's photo URL from direct properties, Drive IDs, or localStorage caches
 */
export function getResolvedTraineePhoto(trainee: any): string {
  if (!trainee) return '';

  const directCandidates = [
    trainee.photoUrl,
    trainee.photo,
    trainee.traineePhoto,
    trainee.avatarUrl,
    trainee.currentTraineePhoto
  ];
  for (const cand of directCandidates) {
    const normalized = normalizePhotoCandidate(cand);
    if (normalized) return normalized;
  }

  if (trainee.photoDriveFileId && typeof trainee.photoDriveFileId === 'string' && trainee.photoDriveFileId.trim()) {
    return normalizePhotoCandidate(trainee.photoDriveFileId);
  }

  if (typeof window !== 'undefined') {
    try {
      const keyCandidates = [
        trainee.id,
        trainee.traineeId,
        trainee.code,
        trainee.studentCode,
        trainee.traineeCode,
        trainee.nationalId
      ].filter((k) => typeof k === 'string' && k.trim().length > 0);

      for (const key of keyCandidates) {
        const cached = window.localStorage.getItem('student_session_photo_' + key.trim());
        const normalized = normalizePhotoCandidate(cached);
        if (normalized) return normalized;
      }
    } catch {}
  }
  return '';
}

/**
 * Swaps to fallback photo if provided before hiding broken image cleanly so initials remain visible
 */
export function handleTraineePhotoError(e: React.SyntheticEvent<HTMLImageElement, Event>) {
  const target = e.currentTarget;
  const fallback = target.dataset.fallbackPhoto;
  if (fallback && target.dataset.fallbackTried !== '1') {
    target.dataset.fallbackTried = '1';
    target.src = fallback;
    return;
  }
  target.style.display = 'none';
}

/**
 * Scans browser localStorage for cached student photos (student_session_photo_*, vaults, trainees)
 * so previously uploaded client-side photos can be recovered and persisted to server + cloud.
 */
export function collectBrowserCachedTraineePhotos(): Array<{ traineeId?: string; code?: string; photoData: string }> {
  if (typeof window === 'undefined') return [];
  const collected = new Map<string, { traineeId?: string; code?: string; photoData: string }>();

  const isRecoverablePhoto = (val: any): val is string => {
    if (typeof val !== 'string') return false;
    const v = val.trim();
    return v.startsWith('data:image/') || v.includes('lh3.googleusercontent.com/d/') || v.includes('drive.google.com/');
  };

  try {
    // 1. Direct session keys: student_session_photo_<idOrCode>
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (!k || !k.startsWith('student_session_photo_')) continue;
      const suffix = k.replace('student_session_photo_', '').trim();
      const val = window.localStorage.getItem(k);
      if (!suffix || !isRecoverablePhoto(val)) continue;
      if (suffix.startsWith('trainee-')) {
        collected.set(`id:${suffix}`, { traineeId: suffix, photoData: val.trim() });
      } else {
        collected.set(`code:${suffix.toUpperCase()}`, { code: suffix.toUpperCase(), photoData: val.trim() });
      }
    }

    // 2. Active student session
    const activeRaw = window.localStorage.getItem('nagah_student_active_session');
    if (activeRaw) {
      try {
        const activeParsed = JSON.parse(activeRaw);
        const s = activeParsed?.student || activeParsed;
        const photo = s?.photoUrl || s?.photo;
        if (s && isRecoverablePhoto(photo)) {
          const key = s.id ? `id:${s.id}` : `code:${String(s.code || '').toUpperCase()}`;
          if (key.length > 4) {
            collected.set(key, {
              traineeId: s.id || undefined,
              code: s.code || undefined,
              photoData: photo.trim()
            });
          }
        }
      } catch {}
    }

    // 3. Local trainee caches / permanent vault
    for (const storageKey of ['nagah_permanent_trainees_vault', 'nagah_trainees']) {
      const rawList = window.localStorage.getItem(storageKey);
      if (!rawList) continue;
      try {
        const arr = JSON.parse(rawList);
        if (Array.isArray(arr)) {
          for (const t of arr) {
            const photo = t?.photoUrl || t?.photo;
            if (t && isRecoverablePhoto(photo) && (t.id || t.code)) {
              const key = t.id ? `id:${t.id}` : `code:${String(t.code).toUpperCase()}`;
              if (!collected.has(key)) {
                collected.set(key, {
                  traineeId: t.id || undefined,
                  code: t.code || undefined,
                  photoData: photo.trim()
                });
              }
            }
          }
        }
      } catch {}
    }
  } catch {}

  return Array.from(collected.values());
}
