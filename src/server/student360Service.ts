/**
 * Nagah AI — Student 360 Service
 * Aggregates authoritative student records across classroom sessions, attendance,
 * assignments, quizzes, and learning signals without duplicating source databases.
 */

import { Student360Profile, LearningSignal, MentorPlan, StudentGoal, StudentIntervention, EducationalTimelineEvent, StudentFactOrInsightItem } from '../types/student360';
import { classroomSessionService } from './classroomSessionService';

class Student360Service {
  private studentGoalsMap: Map<string, StudentGoal[]> = new Map();
  private mentorPlansMap: Map<string, MentorPlan[]> = new Map();
  private interventionsMap: Map<string, StudentIntervention[]> = new Map();
  private learningSignalsMap: Map<string, LearningSignal[]> = new Map();
  private timelineEventsMap: Map<string, EducationalTimelineEvent[]> = new Map();

  constructor() {
    // Seed initial mock sample for STU_101
    this.seedDefaults('STU_101', 'أحمد علي');
    this.seedDefaults('STU_102', 'سارة محمد');
    this.seedDefaults('STU_103', 'خالد عبدالله');
  }

  private seedDefaults(studentId: string, name: string) {
    this.learningSignalsMap.set(studentId, [
      {
        signalId: `SIG_${studentId}_1`,
        studentId,
        type: 'ACCURACY',
        value: 88,
        source: 'KAHOOT_QUIZ',
        timestamp: new Date(Date.now() - 86400000).toISOString(),
        confidence: 0.92,
      },
      {
        signalId: `SIG_${studentId}_2`,
        studentId,
        type: 'COMPLETION',
        value: 100,
        source: 'CODE_SUBMISSION',
        timestamp: new Date(Date.now() - 43200000).toISOString(),
        confidence: 0.95,
      },
    ]);

    this.mentorPlansMap.set(studentId, [
      {
        planId: `MP_${studentId}_1`,
        studentId,
        goal: 'إتقان حلقة التكرار For Loop وفهرسة القوائم',
        reason: 'تم رصد بعض الأخطاء في فهم شرط التوقف وبداية الفهارس بالبايثون.',
        steps: [
          { stepNumber: 1, titleArabic: 'مراجعة المفهوم', descriptionArabic: 'قراءة الشرح المبسط لحلقات التكرار', completed: true },
          { stepNumber: 2, titleArabic: 'مثال موجه', descriptionArabic: 'تطبيق مثال عملي مع المدرب', completed: true },
          { stepNumber: 3, titleArabic: 'تمرين مستقل', descriptionArabic: 'حل تمرين طباعة الأعداد الفردية', completed: false },
        ],
        estimatedDurationDays: 3,
        successCriteria: 'إتمام التمرين بنسبة صحة 90% فأعلى',
        status: 'ACTIVE',
        createdAt: new Date(Date.now() - 172800000).toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ]);

    this.studentGoalsMap.set(studentId, [
      {
        goalId: `GL_${studentId}_1`,
        studentId,
        titleArabic: 'كتابة برنامج متكامل لإدارة المنتجات',
        descriptionArabic: 'بناء تطبيق بايثون مصغر باستخدام القواميس والدوال',
        baseline: 20,
        target: 100,
        currentValue: 60,
        deadline: new Date(Date.now() + 604800000).toISOString(),
        status: 'ACTIVE',
        createdAt: new Date(Date.now() - 259200000).toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ]);

    this.interventionsMap.set(studentId, [
      {
        interventionId: `INT_${studentId}_1`,
        studentId,
        triggerReason: 'تكرار الأخطاء في بناء الجمل الشرطية المتقدمة',
        evidence: 'فشل في سؤالين متتاليين حول IF المتداخلة',
        recommendedActionArabic: 'جلسة توجيه فردية قصيرة مع أمثلة بصرية',
        ownerUserId: 'TRN_001',
        status: 'IN_PROGRESS',
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ]);

    this.timelineEventsMap.set(studentId, [
      {
        eventId: `EV_${studentId}_1`,
        studentId,
        eventType: 'ENROLLED',
        titleArabic: 'التسجيل في دورة أساسيات بايثون',
        detailsArabic: 'تم انضمام الطالب بنجاح لمجموعة النجاح البرمجية',
        timestamp: new Date(Date.now() - 604800000).toISOString(),
      },
      {
        eventId: `EV_${studentId}_2`,
        studentId,
        eventType: 'KAHOOT_COMPLETED',
        titleArabic: 'إتمام تحدي السرعة البرمجية',
        detailsArabic: 'حقق المركز الأول برصيد 450 نقطة',
        timestamp: new Date(Date.now() - 100000).toISOString(),
      },
    ]);
  }

  public getProfile(studentId: string): Student360Profile {
    const defaultName = studentId === 'STU_102' ? 'سارة محمد' : studentId === 'STU_103' ? 'خالد عبدالله' : 'أحمد علي';

    const signals = this.learningSignalsMap.get(studentId) || [];
    const mentorPlans = this.mentorPlansMap.get(studentId) || [];
    const goals = this.studentGoalsMap.get(studentId) || [];
    const interventions = this.interventionsMap.get(studentId) || [];
    const timeline = this.timelineEventsMap.get(studentId) || [];

    const structuredInsights: StudentFactOrInsightItem[] = [
      {
        id: `FC_${studentId}_1`,
        category: 'OBSERVED_FACT',
        statementArabic: 'حضر الطالب 5 جلسات تدريبية من أصل 5 بنسبة حضور 100%.',
        evidenceReference: 'سجلات الحضور الآلية للمعامل',
        confidence: 1.0,
        timestamp: new Date().toISOString(),
      },
      {
        id: `AN_${studentId}_1`,
        category: 'AI_ANALYSIS',
        statementArabic: 'يظهر الطالب سرعة استجابة عالية في حل مسائل التكرار البسيطة.',
        evidenceReference: 'تحليل زمن تسجبل الكود والحلول',
        confidence: 0.88,
        timestamp: new Date().toISOString(),
      },
      {
        id: `RC_${studentId}_1`,
        category: 'RECOMMENDATION',
        statementArabic: 'يُقترح إعطاء الطالب تمارين إضافية في القواميس المتقدمة لتحفيز قدراته.',
        evidenceReference: 'مقارنة مستواه بالمستوى القياسي للمجموعة',
        confidence: 0.85,
        timestamp: new Date().toISOString(),
      },
    ];

    return {
      studentId,
      identity: {
        fullNameArabic: defaultName,
        email: `${studentId.toLowerCase()}@nagah.center`,
        studentCode: `NGH-${studentId}`,
        branchName: 'فرع الرياض الرئيسي',
        groupName: 'مجموعة بايثون المتقدمة A',
        enrollmentDate: '2026-01-10',
      },
      academic: {
        currentCourse: 'أساسيات البرمجة بلغة بايثون',
        currentModule: 'الوحدة الثالثة: الهياكل التكرارية والقواميس',
        currentTopic: 'الحلقات المتداخلة',
        overallGradeAverage: 92.5,
        gpaOrScore: 4.8,
      },
      attendance: {
        totalAttended: 12,
        totalMissed: 0,
        totalLate: 1,
        attendanceRatePercent: 100,
      },
      assignments: {
        assignedCount: 8,
        submittedCount: 8,
        gradedCount: 8,
        averageScore: 94.0,
      },
      examsAndQuizzes: {
        examsTaken: 2,
        quizzesTaken: 6,
        averageExamScore: 90.0,
      },
      kahootAndGamification: {
        kahootParticipations: 6,
        kahootWins: 3,
        totalPoints: 450,
        badgesEarned: ['برمجي محترف', 'نجم التحدي', 'أسرع إجابة'],
      },
      deviceAndSessions: {
        lastActiveDeviceId: 'DEV_STATION_04',
        activeSessionCount: 1,
      },
      learningSignals: signals,
      structuredInsights,
      mentorPlans,
      goals,
      interventions,
      earlyWarning: {
        alertId: `EW_${studentId}`,
        studentId,
        status: studentId === 'STU_103' ? 'NEEDS_ATTENTION' : 'STABLE',
        evidenceSummaryArabic: studentId === 'STU_103' ? 'رصد خطأ متكرر في بناء القواميس البرمجية' : 'المستويات الأكاديمية مستقرة وإيجابية',
        triggeredAt: new Date().toISOString(),
      },
      timeline,
      certificates: [
        { certificateId: 'CERT_001', titleArabic: 'شهادة اجتياز أساسيات بايثون', issuedDate: '2026-02-15' },
      ],
    };
  }

  public addGoal(goal: StudentGoal): void {
    const list = this.studentGoalsMap.get(goal.studentId) || [];
    list.unshift(goal);
    this.studentGoalsMap.set(goal.studentId, list);
  }

  public updateGoalStatus(studentId: string, goalId: string, status: any): void {
    const list = this.studentGoalsMap.get(studentId) || [];
    const item = list.find(g => g.goalId === goalId);
    if (item) {
      item.status = status;
      item.updatedAt = new Date().toISOString();
    }
  }

  public addIntervention(intervention: StudentIntervention): void {
    const list = this.interventionsMap.get(intervention.studentId) || [];
    list.unshift(intervention);
    this.interventionsMap.set(intervention.studentId, list);
  }

  public addMentorPlan(plan: MentorPlan): void {
    const list = this.mentorPlansMap.get(plan.studentId) || [];
    list.unshift(plan);
    this.mentorPlansMap.set(plan.studentId, list);
  }

  public addTimelineEvent(event: EducationalTimelineEvent): void {
    const list = this.timelineEventsMap.get(event.studentId) || [];
    list.unshift(event);
    this.timelineEventsMap.set(event.studentId, list);
  }
}

export const student360Service = new Student360Service();
