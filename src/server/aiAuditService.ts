/**
 * Nagah AI Audit Logging Service
 * Tracks model execution, task latency, fallbacks, quota exhaustion, and governance events.
 */

import { AIAuditEntry, TaskModality } from '../types/aiContext';

class AiAuditService {
  private logs: AIAuditEntry[] = [];
  private maxLogs = 500; // Circular buffer

  public logEvent(entry: Omit<AIAuditEntry, 'auditId' | 'timestamp'>): AIAuditEntry {
    const fullEntry: AIAuditEntry = {
      auditId: 'audit_' + Math.random().toString(36).substring(2, 11) + '_' + Date.now(),
      timestamp: new Date().toISOString(),
      ...entry,
    };

    this.logs.unshift(fullEntry);
    if (this.logs.length > this.maxLogs) {
      this.logs.pop();
    }

    console.log(`[AI AUDIT] [${fullEntry.eventType}] task=${fullEntry.task} model=${fullEntry.modelUsed} latency=${fullEntry.latencyMs}ms success=${fullEntry.success}`);
    return fullEntry;
  }

  public getRecentLogs(limit = 50, taskFilter?: TaskModality): AIAuditEntry[] {
    let filtered = this.logs;
    if (taskFilter) {
      filtered = filtered.filter(l => l.task === taskFilter);
    }
    return filtered.slice(0, limit);
  }

  public getStats() {
    const total = this.logs.length;
    if (total === 0) {
      return { total: 0, successRate: 100, avgLatencyMs: 0, fallbacksCount: 0 };
    }

    const successful = this.logs.filter(l => l.success).length;
    const fallbacks = this.logs.filter(l => l.eventType === 'AI_FALLBACK_USED').length;
    const sumLatency = this.logs.reduce((acc, curr) => acc + curr.latencyMs, 0);

    return {
      total,
      successRate: Math.round((successful / total) * 100),
      avgLatencyMs: Math.round(sumLatency / total),
      fallbacksCount: fallbacks,
    };
  }
}

export const aiAuditService = new AiAuditService();
