/**
 * Nagah AI Model Registry
 * Dynamic, configurable model catalog and health/quota management engine.
 * Prevents repeating calls to exhausted models and enables seamless model additions.
 */

import { ModelDefinition, TaskModality, QualityRequirement } from '../types/aiContext';

class AiModelRegistry {
  private catalog: Map<string, ModelDefinition> = new Map();

  constructor() {
    this.seedDefaultCatalog();
  }

  private seedDefaultCatalog() {
    const defaultModels: ModelDefinition[] = [
      {
        id: 'gemini-3.7-flash',
        name: 'Gemini 3.7 Flash',
        provider: 'GOOGLE_GENAI',
        capabilities: ['TEXT', 'EDUCATION', 'QUESTION_GENERATION', 'QUIZ_GENERATION', 'REPORT', 'ANALYSIS', 'INTERVENTION', 'NEXT_BEST_ACTION'],
        maxTokens: 8192,
        latencyTier: 'FAST',
        costTier: 'LOW',
        qualityTier: 'HIGH',
        supportedModalities: ['TEXT', 'EDUCATION', 'QUESTION_GENERATION', 'QUIZ_GENERATION', 'REPORT', 'ANALYSIS', 'INTERVENTION', 'NEXT_BEST_ACTION'],
        supportsThinking: true,
        status: 'HEALTHY',
        consecutiveFailures: 0,
      },
      {
        id: 'gemini-3.1-pro-preview',
        name: 'Gemini 3.1 Pro Preview',
        provider: 'GOOGLE_GENAI',
        capabilities: ['CODE_ANALYSIS', 'CODE_GRADING', 'ASSIGNMENT_GENERATION', 'TEXT', 'EDUCATION', 'ANALYSIS'],
        maxTokens: 16384,
        latencyTier: 'BALANCED',
        costTier: 'PAID_PREMIUM',
        qualityTier: 'REASONING_PREMIUM',
        supportedModalities: ['CODE_ANALYSIS', 'CODE_GRADING', 'ASSIGNMENT_GENERATION', 'TEXT', 'EDUCATION', 'ANALYSIS'],
        supportsThinking: true,
        status: 'HEALTHY',
        consecutiveFailures: 0,
      },
      {
        id: 'gemini-3.1-flash-lite',
        name: 'Gemini 3.1 Flash Lite',
        provider: 'GOOGLE_GENAI',
        capabilities: ['TEXT', 'EDUCATION', 'QUIZ_GENERATION', 'NEXT_BEST_ACTION'],
        maxTokens: 4096,
        latencyTier: 'REALTIME_ULTRA_FAST',
        costTier: 'LOW',
        qualityTier: 'MEDIUM',
        supportedModalities: ['TEXT', 'EDUCATION', 'QUIZ_GENERATION', 'NEXT_BEST_ACTION'],
        status: 'HEALTHY',
        consecutiveFailures: 0,
      },
      {
        id: 'gemini-3.1-flash-image',
        name: 'Gemini 3.1 Flash Image',
        provider: 'GOOGLE_GENAI',
        capabilities: ['VISION', 'OCR'],
        maxTokens: 4096,
        latencyTier: 'FAST',
        costTier: 'PAID_PREMIUM',
        qualityTier: 'HIGH',
        supportedModalities: ['VISION', 'OCR'],
        status: 'HEALTHY',
        consecutiveFailures: 0,
      },
      {
        id: 'gemini-3.5-transcribe',
        name: 'Gemini 3.5 Transcribe',
        provider: 'GOOGLE_GENAI',
        capabilities: ['AUDIO', 'SPEECH'],
        maxTokens: 4096,
        latencyTier: 'FAST',
        costTier: 'MEDIUM',
        qualityTier: 'HIGH',
        supportedModalities: ['AUDIO', 'SPEECH'],
        status: 'HEALTHY',
        consecutiveFailures: 0,
      },
      {
        id: 'gemini-2.5-flash',
        name: 'Gemini 2.5 Flash (Fallback)',
        provider: 'GOOGLE_GENAI',
        capabilities: ['TEXT', 'EDUCATION', 'QUESTION_GENERATION', 'QUIZ_GENERATION', 'CODE_ANALYSIS'],
        maxTokens: 4096,
        latencyTier: 'FAST',
        costTier: 'LOW',
        qualityTier: 'MEDIUM',
        supportedModalities: ['TEXT', 'EDUCATION', 'QUESTION_GENERATION', 'QUIZ_GENERATION', 'CODE_ANALYSIS'],
        status: 'HEALTHY',
        consecutiveFailures: 0,
      },
      {
        id: 'gemini-2.5-pro',
        name: 'Gemini 2.5 Pro (Fallback)',
        provider: 'GOOGLE_GENAI',
        capabilities: ['CODE_ANALYSIS', 'CODE_GRADING', 'ASSIGNMENT_GENERATION'],
        maxTokens: 8192,
        latencyTier: 'BALANCED',
        costTier: 'MEDIUM',
        qualityTier: 'HIGH',
        supportedModalities: ['CODE_ANALYSIS', 'CODE_GRADING', 'ASSIGNMENT_GENERATION'],
        status: 'HEALTHY',
        consecutiveFailures: 0,
      },
      {
        id: 'NAGAH_OFFLINE_COPILOT_ENGINE',
        name: 'Nagah Local Deterministic Engine',
        provider: 'LOCAL_OFFLINE',
        capabilities: [
          'TEXT', 'EDUCATION', 'QUESTION_GENERATION', 'QUIZ_GENERATION',
          'ASSIGNMENT_GENERATION', 'CODE_ANALYSIS', 'CODE_GRADING',
          'VISION', 'OCR', 'AUDIO', 'SPEECH', 'REPORT', 'ANALYSIS',
          'INTERVENTION', 'NEXT_BEST_ACTION'
        ],
        maxTokens: 2048,
        latencyTier: 'REALTIME_ULTRA_FAST',
        costTier: 'LOW',
        qualityTier: 'LOW',
        supportedModalities: [
          'TEXT', 'EDUCATION', 'QUESTION_GENERATION', 'QUIZ_GENERATION',
          'ASSIGNMENT_GENERATION', 'CODE_ANALYSIS', 'CODE_GRADING',
          'VISION', 'OCR', 'AUDIO', 'SPEECH', 'REPORT', 'ANALYSIS',
          'INTERVENTION', 'NEXT_BEST_ACTION'
        ],
        status: 'HEALTHY',
        consecutiveFailures: 0,
      },
    ];

    for (const m of defaultModels) {
      this.catalog.set(m.id, m);
    }
  }

  public registerModel(model: ModelDefinition) {
    this.catalog.set(model.id, model);
    console.log(`[Model Registry] Custom model registered: ${model.id} (${model.name})`);
  }

  public getModel(id: string): ModelDefinition | undefined {
    return this.catalog.get(id);
  }

  public getAllModels(): ModelDefinition[] {
    return Array.from(this.catalog.values());
  }

  /**
   * Selects candidate models ordered by suitability, capability, health and fallback priority.
   */
  public selectFallbackChain(task: TaskModality, qualityRequirement?: QualityRequirement): ModelDefinition[] {
    const now = Date.now();
    const candidates = Array.from(this.catalog.values()).filter(m => {
      // Un-exhaust models if cooldown period (3 minutes) passed
      if (m.status === 'EXHAUSTED' && m.exhaustedUntil && now > m.exhaustedUntil) {
        m.status = 'HEALTHY';
        m.consecutiveFailures = 0;
        m.exhaustedUntil = undefined;
      }

      if (m.status === 'DISABLED') return false;
      if (m.status === 'EXHAUSTED') return false;
      return m.capabilities.includes(task);
    });

    // Sort by quality match, latency, and provider
    candidates.sort((a, b) => {
      // Local offline engine is strictly last fallback
      if (a.provider === 'LOCAL_OFFLINE') return 1;
      if (b.provider === 'LOCAL_OFFLINE') return -1;

      // Quality preference
      if (qualityRequirement === 'REASONING_PREMIUM') {
        if (a.qualityTier === 'REASONING_PREMIUM' && b.qualityTier !== 'REASONING_PREMIUM') return -1;
        if (b.qualityTier === 'REASONING_PREMIUM' && a.qualityTier !== 'REASONING_PREMIUM') return 1;
      }

      // Health ranking (HEALTHY > DEGRADED)
      if (a.status === 'HEALTHY' && b.status !== 'HEALTHY') return -1;
      if (b.status === 'HEALTHY' && a.status !== 'HEALTHY') return 1;

      return 0;
    });

    // Ensure Local Offline engine is always included at the end of the chain as final safety net
    const offlineEngine = this.catalog.get('NAGAH_OFFLINE_COPILOT_ENGINE');
    if (offlineEngine && !candidates.some(c => c.id === offlineEngine.id)) {
      candidates.push(offlineEngine);
    }

    return candidates;
  }

  public recordSuccess(modelId: string) {
    const model = this.catalog.get(modelId);
    if (model) {
      model.consecutiveFailures = 0;
      model.status = 'HEALTHY';
    }
  }

  public recordFailure(modelId: string, isQuotaExhausted = false, errorMsg?: string) {
    const model = this.catalog.get(modelId);
    if (!model) return;

    model.consecutiveFailures += 1;
    model.lastErrorTime = Date.now();

    if (isQuotaExhausted || errorMsg?.includes('429') || errorMsg?.toLowerCase().includes('quota') || errorMsg?.toLowerCase().includes('resource_exhausted')) {
      model.status = 'EXHAUSTED';
      model.exhaustedUntil = Date.now() + 3 * 60 * 1000; // 3 minute cooldown
      console.warn(`[Model Registry] Model '${modelId}' QUOTA EXHAUSTED. Cooling down for 3 minutes.`);
    } else if (model.consecutiveFailures >= 3) {
      model.status = 'DEGRADED';
      console.warn(`[Model Registry] Model '${modelId}' marked DEGRADED after ${model.consecutiveFailures} consecutive failures.`);
    }
  }
}

export const aiModelRegistry = new AiModelRegistry();
