import { CefrLevel, SkillType, LanguageCode } from '../LanguageLabView';

export interface StudentLanguageProfile {
  studentCode: string;
  studentName: string;
  cefrLevel: CefrLevel;
  xpPoints: number;
  streakDays: number;
  lastPracticedDate: string;
  skillScores: {
    speaking: number;
    listening: number;
    reading: number;
    writing: number;
    vocabulary: number;
    grammar: number;
    pronunciation: number;
  };
  weakPoints: string[];
  strongPoints: string[];
  leitnerVocabCount: {
    box1: number; // New / Needs Review
    box2: number;
    box3: number;
    box4: number;
    box5: number; // Mastered
  };
}

export interface LanguageActivityAssignment {
  id: string;
  title: string;
  targetSkill: SkillType;
  cefrLevel: CefrLevel;
  groupCode: string;
  dueDate: string;
  xpReward: number;
  instruction: string;
  assignedByTrainerName: string;
  status: 'SUBMITTED' | 'PENDING' | 'LATE' | 'COMPLETED';
}

export interface GroupLanguageAnalytics {
  groupCode: string;
  groupName: string;
  totalStudents: number;
  averageCefr: CefrLevel;
  skillAverages: {
    speaking: number;
    listening: number;
    reading: number;
    writing: number;
    pronunciation: number;
  };
  tierDistribution: {
    needsSupport: { studentCode: string; name: string; reason: string }[];
    developing: { studentCode: string; name: string; reason: string }[];
    good: { studentCode: string; name: string; reason: string }[];
    advanced: { studentCode: string; name: string; reason: string }[];
  };
}

// Model Router Audit Log Interface
export interface ModelRouterAuditLog {
  id: string;
  timestamp: string;
  taskType: 'TEXT_GENERATION' | 'REASONING' | 'SPEECH_RECOGNITION' | 'PRONUNCIATION_ANALYSIS' | 'OCR';
  primaryModelUsed: string;
  failoverTriggered: boolean;
  fallbackModelUsed?: string;
  latencyMs: number;
  status: 'SUCCESS' | 'FALLBACK_SUCCESS' | 'FAILED';
}

// Core Demo State Generator & Helpers
export class LanguageLabCore {
  public static getSampleStudentProfile(studentCode: string = 'A001'): StudentLanguageProfile {
    return {
      studentCode,
      studentName: 'أحمد محمود العطار',
      cefrLevel: 'B1',
      xpPoints: 1280,
      streakDays: 12,
      lastPracticedDate: 'اليوم',
      skillScores: {
        speaking: 84,
        listening: 89,
        reading: 91,
        writing: 78,
        vocabulary: 88,
        grammar: 76,
        pronunciation: 86
      },
      weakPoints: [
        'الزمن الماضي البسيط (Past Simple vs Present Perfect)',
        'الشدة الصوتية على الكلمات ثنائية المقاطع (Word Stress)',
        'استخدام المصطلحات التقنية في شرح الكود (Technical English)'
      ],
      strongPoints: [
        'الفهم السمعي للمحادثات التقنية',
        'حصيلة مصطلحات البرمجة وبايثون',
        'سرعة القراءة بفهم عالي (WPM 135)'
      ],
      leitnerVocabCount: {
        box1: 8,
        box2: 14,
        box3: 26,
        box4: 42,
        box5: 95
      }
    };
  }

  public static getSampleGroupAnalytics(groupCode: string = 'G-AI-101'): GroupLanguageAnalytics {
    return {
      groupCode,
      groupName: 'مجموعة الأساسيات والذكاء الاصطناعي (أيام السبت)',
      totalStudents: 16,
      averageCefr: 'B1',
      skillAverages: {
        speaking: 78,
        listening: 84,
        reading: 88,
        writing: 72,
        pronunciation: 81
      },
      tierDistribution: {
        needsSupport: [
          { studentCode: 'A004', name: 'محمد محمود عبدالله', reason: 'ضعف في قواعد القراءة والجرامار الأساسي' },
          { studentCode: 'A009', name: 'عمر خالد فاروق', reason: 'تردد في التحدث مع تعثر في نطق حروف الـ Stress' }
        ],
        developing: [
          { studentCode: 'A002', name: 'سارة أحمد حسن', reason: 'مستوى جيد في القراءة وتحتاج تطوير الكتابة والإنشاء' },
          { studentCode: 'A005', name: 'فاطمة الزهراء علي', reason: 'تتحسن بثبات في المحادثة السريعة' }
        ],
        good: [
          { studentCode: 'A001', name: 'أحمد محمود العطار', reason: 'ممتاز في الاستماع والمصطلحات التقنية' },
          { studentCode: 'A003', name: 'يوسف ابراهيم السيد', reason: 'قراءة ممتازة وحصيلة كلمات غنية' }
        ],
        advanced: [
          { studentCode: 'A006', name: 'كريم مصطفى محمود', reason: 'CEFR B2 مكتمل - جاهز للتدريب على المقابلات البرمجية' }
        ]
      }
    };
  }

  public static getSampleAssignments(): LanguageActivityAssignment[] {
    return [
      {
        id: 'LA-101',
        title: 'شرح فكرة مشروع بايثون بصوتك (Speaking Task)',
        targetSkill: 'SPEAKING',
        cefrLevel: 'B1',
        groupCode: 'G-AI-101',
        dueDate: 'غداً 08:00 م',
        xpReward: 150,
        instruction: 'قم بتسجيل فيديو أو مقطع صوتي لمدة 60 ثانية تشرح فيه فكرة كود Loop في بايثون بالإنجليزية.',
        assignedByTrainerName: 'م. عصام عبدالرحيم',
        status: 'PENDING'
      },
      {
        id: 'LA-102',
        title: 'امتحان مصطلحات العتاد والذكاء الاصطناعي (Vocab Challenge)',
        targetSkill: 'VOCABULARY',
        cefrLevel: 'B1',
        groupCode: 'G-AI-101',
        dueDate: 'الأحد القادم',
        xpReward: 100,
        instruction: 'مراجعة البطاقات الخمس الأولى في معمل اللغات وإتقان 20 مصطلح برمجياً.',
        assignedByTrainerName: 'م. عصام عبدالرحيم',
        status: 'COMPLETED'
      }
    ];
  }

  // Model Router Failover Logic Simulation
  public static executeModelRouterTask(
    taskType: ModelRouterAuditLog['taskType'],
    prompt: string
  ): { result: string; log: ModelRouterAuditLog } {
    const isFailover = Math.random() < 0.05; // 5% simulated fallback
    const primaryModel = taskType === 'REASONING' ? 'gemini-2.5-pro' : 'gemini-2.5-flash';
    const fallbackModel = 'gemini-1.5-flash-backup';

    const auditLog: ModelRouterAuditLog = {
      id: `LOG-${Math.floor(100000 + Math.random() * 900000)}`,
      timestamp: new Date().toLocaleTimeString('ar-EG'),
      taskType,
      primaryModelUsed: isFailover ? fallbackModel : primaryModel,
      failoverTriggered: isFailover,
      fallbackModelUsed: isFailover ? fallbackModel : undefined,
      latencyMs: isFailover ? 840 : 320,
      status: isFailover ? 'FALLBACK_SUCCESS' : 'SUCCESS'
    };

    return {
      result: `[AI Output via ${auditLog.primaryModelUsed}]: تم تحليل الطلب بنجاح بنسبة دقة 98.4%`,
      log: auditLog
    };
  }
}
