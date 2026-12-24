/**
 * Shared smart active-group preference across views.
 * Lets the trainer pick a group once (e.g., in Interactive Sessions)
 * and automatically scopes Exams, Recaps, Points, Certificates, and Curriculum
 * to that group unless the user explicitly switches to "All".
 */

export const ACTIVE_GROUP_STORAGE_KEY = 'nagah_active_group_id_v1';
export const ACTIVE_GROUP_CHANGE_EVENT = 'nagah_active_group_changed';

export function getSavedActiveGroupId(): string | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = localStorage.getItem(ACTIVE_GROUP_STORAGE_KEY);
    const trimmed = raw ? raw.trim() : '';
    return trimmed || null;
  } catch {
    return null;
  }
}

export function saveActiveGroupId(groupId: string | null | undefined): void {
  try {
    if (typeof window === 'undefined') return;
    const normalized = String(groupId || '').trim();
    if (!normalized) {
      localStorage.removeItem(ACTIVE_GROUP_STORAGE_KEY);
    } else {
      localStorage.setItem(ACTIVE_GROUP_STORAGE_KEY, normalized);
    }
    window.dispatchEvent(
      new CustomEvent(ACTIVE_GROUP_CHANGE_EVENT, { detail: { groupId: normalized || null } })
    );
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

/**
 * Resolves a concrete group ID for cross-view filtering (excluding 'auto' / 'all_branch' / 'all').
 */
export function resolveConcreteGroupId(rawGroupId: string | null | undefined): string | null {
  const val = String(rawGroupId || '').trim();
  if (!val || val === 'auto' || val === 'all' || val === 'all_branch') return null;
  return val;
}
