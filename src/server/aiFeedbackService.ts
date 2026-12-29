/**
 * Nagah AI — AI Feedback Loop Service
 * Records AI recommendation outcomes to improve future recommendations.
 */

import { AiFeedbackLoopRecord, AiRecommendationOutcome } from '../types/aiMemory';

class AiFeedbackService {
  private feedbackRecords: AiFeedbackLoopRecord[] = [
    {
      feedbackId: 'FB_001',
      studentId: 'STU_101',
      recommendationSummary: 'تقديم تمرين تفاعلي إضافي في القواميس',
      actionExecuted: 'إرسال تمرين مستوى متقدم للطالب',
      outcome: 'POSITIVE',
      timestamp: new Date(Date.now() - 43200000).toISOString(),
    },
  ];

  public recordFeedback(data: {
    studentId: string;
    recommendationSummary: string;
    actionExecuted: string;
    outcome: AiRecommendationOutcome;
  }): AiFeedbackLoopRecord {
    const record: AiFeedbackLoopRecord = {
      feedbackId: `FB_${Date.now()}`,
      studentId: data.studentId,
      recommendationSummary: data.recommendationSummary,
      actionExecuted: data.actionExecuted,
      outcome: data.outcome,
      timestamp: new Date().toISOString(),
    };
    this.feedbackRecords.unshift(record);
    return record;
  }

  public getFeedbackLogs(): AiFeedbackLoopRecord[] {
    return this.feedbackRecords;
  }
}

export const aiFeedbackService = new AiFeedbackService();
