// Persistent IndexedDB device cache + offline/quota-resilient outbox for Nagah Book
// Guarantees posts, attachments, videos, PowerPoints, PDFs, likes, reactions, and comments
// survive browser refresh (F5) immediately and auto-sync to server/cloud when reachable.

const DB_NAME = 'nagah_wall_cache_v1';
const DB_VERSION = 1;
const STORE_KV = 'kv';
const STORE_MEDIA = 'media';

const KEY_FEED_SNAPSHOT = 'wall_feed_posts';
const KEY_OUTBOX_POSTS = 'wall_outbox_posts';
const KEY_PENDING_COMMENTS = 'wall_pending_comments';
const KEY_PENDING_REACTIONS = 'wall_pending_reactions';
const KEY_PENDING_EDITS = 'wall_pending_edits';
const KEY_PENDING_DELETES = 'wall_pending_deletes';
const KEY_SERVER_DELETED_IDS = 'wall_server_deleted_ids';
const KEY_SAVED_POST_IDS = 'wall_saved_post_ids';

const activeObjectUrlCache = new Map<string, string>();
let dbPromise: Promise<IDBDatabase> | null = null;

function openWallCacheDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB unavailable'));
  }
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_KV)) {
        db.createObjectStore(STORE_KV);
      }
      if (!db.objectStoreNames.contains(STORE_MEDIA)) {
        db.createObjectStore(STORE_MEDIA);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
  });
  return dbPromise;
}

async function idbGet<T = any>(storeName: string, key: string): Promise<T | null> {
  try {
    const db = await openWallCacheDb();
    return await new Promise<T | null>((resolve) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

async function idbSet(storeName: string, key: string, value: any): Promise<void> {
  try {
    const db = await openWallCacheDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {}
}

export async function saveWallMediaBlob(keyOrUrl: string, blobOrDataUrl: Blob | string): Promise<string> {
  if (!keyOrUrl || !blobOrDataUrl) return keyOrUrl;
  try {
    let blob: Blob;
    if (typeof blobOrDataUrl === 'string') {
      if (!blobOrDataUrl.startsWith('data:')) return keyOrUrl;
      const res = await fetch(blobOrDataUrl);
      blob = await res.blob();
    } else {
      blob = blobOrDataUrl;
    }
    if (!blob || blob.size === 0) return keyOrUrl;
    await idbSet(STORE_MEDIA, keyOrUrl, { blob, savedAt: Date.now() });
    const prevObj = activeObjectUrlCache.get(keyOrUrl);
    if (prevObj) {
      try { URL.revokeObjectURL(prevObj); } catch {}
    }
    const objUrl = URL.createObjectURL(blob);
    activeObjectUrlCache.set(keyOrUrl, objUrl);
    return keyOrUrl;
  } catch {
    return keyOrUrl;
  }
}

export async function getWallMediaObjectUrl(keyOrUrl: string): Promise<string | null> {
  if (!keyOrUrl) return null;
  const cached = activeObjectUrlCache.get(keyOrUrl);
  if (cached) return cached;
  const rec = await idbGet<{ blob?: Blob }>(STORE_MEDIA, keyOrUrl);
  if (rec?.blob instanceof Blob && rec.blob.size > 0) {
    const objUrl = URL.createObjectURL(rec.blob);
    activeObjectUrlCache.set(keyOrUrl, objUrl);
    return objUrl;
  }
  return null;
}

export async function getWallMediaBlob(keyOrUrl: string): Promise<Blob | null> {
  if (!keyOrUrl) return null;
  const rec = await idbGet<{ blob?: Blob }>(STORE_MEDIA, keyOrUrl);
  return rec?.blob instanceof Blob ? rec.blob : null;
}

// Snapshot of recent posts for instant boot & offline / cold-start resilience
export async function saveWallFeedSnapshot(posts: any[]): Promise<void> {
  if (!Array.isArray(posts)) return;
  const compact = posts
    .filter((p) => p && p.id && p.type !== 'certificate')
    .slice(0, 60)
    .map((p) => ({
      ...p,
      // Keep non-oversized previews in snapshot
      attachment: p.attachment
        ? {
            ...p.attachment,
            slideImages: Array.isArray(p.attachment.slideImages)
              ? p.attachment.slideImages.slice(0, 15)
              : undefined
          }
        : undefined
    }));
  await idbSet(STORE_KV, KEY_FEED_SNAPSHOT, compact);
}

export async function loadWallFeedSnapshot(): Promise<any[]> {
  const res = await idbGet<any[]>(STORE_KV, KEY_FEED_SNAPSHOT);
  return Array.isArray(res) ? res : [];
}

// Pending Outbox Posts (created while quota blocked or offline, or awaiting server confirmation)
export interface PendingOutboxPost {
  localId: string;
  serverId?: string;
  payload: any;
  postPreview: any;
  createdAt: string;
}

export async function getOutboxPosts(): Promise<PendingOutboxPost[]> {
  const list = await idbGet<PendingOutboxPost[]>(STORE_KV, KEY_OUTBOX_POSTS);
  return Array.isArray(list) ? list : [];
}

export async function enqueueOutboxPost(item: PendingOutboxPost): Promise<void> {
  const cur = await getOutboxPosts();
  const next = [item, ...cur.filter((x) => x.localId !== item.localId)].slice(0, 30);
  await idbSet(STORE_KV, KEY_OUTBOX_POSTS, next);
}

export async function removeOutboxPost(localOrServerId: string): Promise<void> {
  const cur = await getOutboxPosts();
  const next = cur.filter((x) => x.localId !== localOrServerId && x.serverId !== localOrServerId);
  await idbSet(STORE_KV, KEY_OUTBOX_POSTS, next);
}

// Pending Comments
export interface PendingWallComment {
  postId: string;
  comment: {
    id: string;
    authorName: string;
    authorPhoto?: string;
    text: string;
    createdAt: string;
  };
}

export async function getPendingComments(): Promise<PendingWallComment[]> {
  const list = await idbGet<PendingWallComment[]>(STORE_KV, KEY_PENDING_COMMENTS);
  return Array.isArray(list) ? list : [];
}

export async function enqueuePendingComment(item: PendingWallComment): Promise<void> {
  const cur = await getPendingComments();
  const exists = cur.some((c) => c.postId === item.postId && c.comment.id === item.comment.id);
  if (!exists) {
    await idbSet(STORE_KV, KEY_PENDING_COMMENTS, [...cur, item].slice(-60));
  }
}

export async function removePendingComment(postId: string, commentId: string): Promise<void> {
  const cur = await getPendingComments();
  await idbSet(
    STORE_KV,
    KEY_PENDING_COMMENTS,
    cur.filter((c) => !(c.postId === postId && c.comment.id === commentId))
  );
}

// Pending Likes / Reactions
export interface PendingWallReaction {
  postId: string;
  likesCount: number;
  delta: number;
  reaction?: string;
  reactions?: Record<string, number>;
  updatedAt: number;
}

export async function getPendingReactions(): Promise<Record<string, PendingWallReaction>> {
  const map = await idbGet<Record<string, PendingWallReaction>>(STORE_KV, KEY_PENDING_REACTIONS);
  return map && typeof map === 'object' ? map : {};
}

export async function setPendingReaction(entry: PendingWallReaction): Promise<void> {
  const cur = await getPendingReactions();
  cur[entry.postId] = entry;
  await idbSet(STORE_KV, KEY_PENDING_REACTIONS, cur);
}

export async function removePendingReaction(postId: string): Promise<void> {
  const cur = await getPendingReactions();
  if (cur[postId]) {
    delete cur[postId];
    await idbSet(STORE_KV, KEY_PENDING_REACTIONS, cur);
  }
}

// Pending Edits & Deletes
export async function getPendingEdits(): Promise<Record<string, any>> {
  const map = await idbGet<Record<string, any>>(STORE_KV, KEY_PENDING_EDITS);
  return map && typeof map === 'object' ? map : {};
}

export async function setPendingEdit(postId: string, patch: any): Promise<void> {
  const cur = await getPendingEdits();
  cur[postId] = { ...(cur[postId] || {}), ...patch, updatedAt: new Date().toISOString() };
  await idbSet(STORE_KV, KEY_PENDING_EDITS, cur);
}

export async function removePendingEdit(postId: string): Promise<void> {
  const cur = await getPendingEdits();
  if (cur[postId]) {
    delete cur[postId];
    await idbSet(STORE_KV, KEY_PENDING_EDITS, cur);
  }
}

export async function getPendingDeletes(): Promise<string[]> {
  const list = await idbGet<string[]>(STORE_KV, KEY_PENDING_DELETES);
  return Array.isArray(list) ? list : [];
}

export async function addPendingDelete(postId: string): Promise<void> {
  const cur = await getPendingDeletes();
  if (!cur.includes(postId)) {
    await idbSet(STORE_KV, KEY_PENDING_DELETES, [postId, ...cur].slice(0, 60));
  }
}

export async function removePendingDelete(postId: string): Promise<void> {
  const cur = await getPendingDeletes();
  await idbSet(
    STORE_KV,
    KEY_PENDING_DELETES,
    cur.filter((id) => id !== postId)
  );
}

export async function getServerDeletedWallPostIds(): Promise<string[]> {
  const list = await idbGet<string[]>(STORE_KV, KEY_SERVER_DELETED_IDS);
  return Array.isArray(list) ? list : [];
}

export async function recordServerDeletedWallPostIds(ids: string[]): Promise<void> {
  if (!Array.isArray(ids) || ids.length === 0) return;
  const cur = await getServerDeletedWallPostIds();
  const merged = Array.from(new Set([...ids, ...cur])).slice(0, 300);
  await idbSet(STORE_KV, KEY_SERVER_DELETED_IDS, merged);
}

// Saved / Bookmarked posts on device
export async function getSavedWallPostIds(): Promise<string[]> {
  const list = await idbGet<string[]>(STORE_KV, KEY_SAVED_POST_IDS);
  return Array.isArray(list) ? list : [];
}

export async function toggleSavedWallPostId(postId: string): Promise<string[]> {
  const cur = await getSavedWallPostIds();
  const next = cur.includes(postId) ? cur.filter((id) => id !== postId) : [postId, ...cur];
  await idbSet(STORE_KV, KEY_SAVED_POST_IDS, next);
  return next;
}

// Smart Feed Merger: blends live server posts with device-persisted snapshot, outbox posts,
// pending likes/reactions, pending comments, edits, and authoritative deletes so deleted posts NEVER resurrect on other devices.
export async function mergeWallFeedWithLocalCache(
  serverPosts: any[] | null,
  serverDeletedIds?: string[]
): Promise<any[]> {
  if (Array.isArray(serverDeletedIds) && serverDeletedIds.length > 0) {
    await recordServerDeletedWallPostIds(serverDeletedIds).catch(() => {});
  }

  const [snapshot, outbox, pendingComments, pendingReactions, pendingEdits, pendingDeletes, knownServerDeletes] = await Promise.all([
    loadWallFeedSnapshot(),
    getOutboxPosts(),
    getPendingComments(),
    getPendingReactions(),
    getPendingEdits(),
    getPendingDeletes(),
    getServerDeletedWallPostIds()
  ]);

  const deleteSet = new Set<string>([
    ...pendingDeletes,
    ...knownServerDeletes,
    ...(Array.isArray(serverDeletedIds) ? serverDeletedIds : [])
  ]);
  const snapshotById = new Map<string, any>();
  for (const sp of snapshot) {
    if (sp && sp.id && !deleteSet.has(sp.id)) {
      snapshotById.set(sp.id, sp);
    }
  }

  const byId = new Map<string, any>();

  if (Array.isArray(serverPosts)) {
    // Authoritative server feed received: ONLY render live server posts (+ unsynced local outbox posts),
    // never resurrecting user posts from old local IndexedDB snapshots that were deleted on the server.
    for (const p of serverPosts) {
      if (!p || !p.id || deleteSet.has(p.id)) continue;
      const prev = snapshotById.get(p.id);
      if (!prev || p.type === 'certificate') {
        byId.set(p.id, p);
      } else {
        const mergedCommentsMap = new Map<string, any>();
        for (const c of Array.isArray(prev.comments) ? prev.comments : []) {
          if (c?.id) mergedCommentsMap.set(c.id, c);
        }
        for (const c of Array.isArray(p.comments) ? p.comments : []) {
          if (c?.id) mergedCommentsMap.set(c.id, c);
        }
        const mergedComments = Array.from(mergedCommentsMap.values()).sort(
          (a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()
        );
        const pLikes = Math.max(Number(p.likesCount || 0), Number(prev.likesCount || 0));
        byId.set(p.id, {
          ...prev,
          ...p,
          likesCount: pLikes,
          comments: mergedComments,
          commentsCount: mergedComments.length
        });
      }
    }
  } else {
    // Offline / network unavailable fallback: hydrate from local IndexedDB snapshot (excluding deleted IDs)
    for (const [id, sp] of snapshotById.entries()) {
      byId.set(id, sp);
    }
  }

  // Inject unconfirmed/offline outbox posts at top (unless globally deleted)
  for (const item of outbox) {
    const p = item.postPreview;
    if (!p || !p.id || deleteSet.has(p.id) || (item.serverId && deleteSet.has(item.serverId))) continue;
    if (!byId.has(p.id) && (!item.serverId || !byId.has(item.serverId))) {
      byId.set(p.id, { ...p, localPendingSync: true });
    }
  }

  // Overlay pending edits, reactions, and comments
  for (const [postId, editPatch] of Object.entries(pendingEdits)) {
    if (deleteSet.has(postId)) continue;
    const cur = byId.get(postId);
    if (cur) {
      byId.set(postId, { ...cur, ...editPatch });
    }
  }

  for (const [postId, reactEntry] of Object.entries(pendingReactions)) {
    if (deleteSet.has(postId)) continue;
    const cur = byId.get(postId);
    if (cur) {
      byId.set(postId, {
        ...cur,
        likesCount: Math.max(Number(cur.likesCount || 0), reactEntry.likesCount),
        ...(reactEntry.reactions ? { reactions: { ...(cur.reactions || {}), ...reactEntry.reactions } } : {})
      });
    }
  }

  for (const pc of pendingComments) {
    if (deleteSet.has(pc.postId)) continue;
    const cur = byId.get(pc.postId);
    if (cur) {
      const existing = Array.isArray(cur.comments) ? [...cur.comments] : [];
      if (!existing.some((c: any) => c?.id === pc.comment.id)) {
        existing.push(pc.comment);
      }
      byId.set(pc.postId, {
        ...cur,
        comments: existing,
        commentsCount: existing.length
      });
    }
  }

  const result = Array.from(byId.values());
  result.sort((a, b) => {
    const pinDiff = (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0);
    if (pinDiff !== 0) return pinDiff;
    return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
  });

  if (Array.isArray(serverPosts)) {
    saveWallFeedSnapshot(result).catch(() => {});
  }

  return result;
}

