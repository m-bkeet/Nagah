// Offline Sync Queue Manager for Nagah M-S Training & Consulting
// Pure local storage manager without background timers to prevent any Rate Exceeded or quota polling.

const QUEUE_KEY = 'nagah_offline_sync_queue';

export const offlineSyncQueue = {
  getQueue(): any[] {
    if (typeof localStorage === 'undefined') return [];
    try {
      return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
    } catch {
      return [];
    }
  },

  enqueue(endpoint: string, method: string, body: any) {
    if (typeof localStorage === 'undefined') return;
    try {
      const queue = this.getQueue();
      queue.push({
        id: 'op-' + Date.now(),
        endpoint,
        method,
        body,
        createdAt: new Date().toISOString()
      });
      localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
    } catch {}
  },

  clearQueue() {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.removeItem(QUEUE_KEY);
    } catch {}
  }
};
