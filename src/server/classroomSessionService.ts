/**
 * Nagah Central Classroom Session Engine
 * Orchestrates classroom sessions, connecting Trainer, Students, Devices, Labs, Courses, Groups,
 * Screen streams, Audio sessions, Quizzes, Teaching Tools, Help Requests, and Exam mode into a unified active context.
 */

import { classroomEventBus } from './classroomEventBus';
import { audioSessionService } from './audioSessionService';
import { voiceSessionService } from './voiceSessionService';
import { monitoringSessionService } from './monitoringSessionService';
import { examRecordingService } from './examRecordingService';

export type ActivityType = 
  | 'EXPLANATION' 
  | 'PRACTICE' 
  | 'CHALLENGE' 
  | 'QUIZ' 
  | 'KAHOOT' 
  | 'HOMEWORK' 
  | 'EXAM' 
  | 'BREAK';

export interface StudentDeviceAssociation {
  studentId: string;
  studentCode: string;
  studentName: string;
  deviceId: string;
  deviceName: string;
  status: 'ASSIGNED' | 'UNASSIGNED' | 'CONNECTED' | 'DISCONNECTED' | 'HELP_REQUESTED' | 'COMPLETED';
  score: number;
  attendanceStatus: 'PRESENT' | 'LATE' | 'ABSENT';
  handRaised: boolean;
  timeSpentSec: number;
  currentCodeSnippet?: string;
}

export interface ClassroomHelpRequest {
  id: string;
  studentId: string;
  studentName: string;
  studentCode: string;
  deviceId: string;
  requestedAt: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'RESOLVED';
  note?: string;
}

export interface KahootQuizState {
  quizId: string;
  title: string;
  question: string;
  options: string[];
  correctIndex: number;
  timeLimitSec: number;
  timerRemainingSec: number;
  active: boolean;
  startedAt: string;
  answers: Record<string, { studentId: string; studentName: string; optionIndex: number; timeTakenSec: number; isCorrect: boolean; pointsAwarded: number }>;
}

export interface ExamSessionState {
  examId: string;
  title: string;
  mode: 'PRACTICAL';
  active: boolean;
  recordingActive: boolean;
  startedAt: string;
  endedAt?: string;
  policy: {
    browserLockdown: boolean;
    recordingEnabled: boolean;
    aiHelpDisabled: boolean;
  };
}

export interface TimelineEvent {
  id: string;
  timestamp: string;
  type: string;
  title: string;
  details?: string;
}

export interface ActiveClassroomSession {
  sessionId: string;
  trainerId: string;
  trainerName: string;
  branchId: string;
  branchName: string;
  labId: string;
  labName: string;
  courseId: string;
  courseName: string;
  groupId: string;
  groupName: string;
  status: 'ACTIVE' | 'PAUSED' | 'ENDED';
  startedAt: string;
  endedAt?: string;
  currentActivity: ActivityType;
  connectedDevices: string[];
  studentDeviceMap: StudentDeviceAssociation[];
  helpRequests: ClassroomHelpRequest[];
  activeQuiz: KahootQuizState | null;
  activeExam: ExamSessionState | null;
  assignment: { id: string; title: string; prompt: string; publishedAt: string; submissionsCount: number } | null;
  activeScreenMonitoring: boolean;
  monitoringMode: 'IDLE' | 'SCREEN_WALL' | 'FOCUS' | 'EXAM_RECORDING';
  activeAudioSessionId?: string;
  activeVoiceStudentId?: string;
  activities: Array<{ id: string; type: ActivityType; title: string; startedAt: string }>;
  timeline: TimelineEvent[];
  smartToolsContext: {
    suggestedTools: string[];
    activeTool?: string;
  };
}

class ClassroomSessionService {
  private activeSessions: Map<string, ActiveClassroomSession> = new Map();

  constructor() {
    // Seed an initial authoritative classroom session for LAB-A/LAB-101 so live studio has real runtime context immediately
    this.seedDefaultSession();
  }

  private seedDefaultSession() {
    const nowIso = new Date().toISOString();
    const sessionId = 'CLASS-NAGAH-DEMO';
    const labId = 'LAB-A';

    const session: ActiveClassroomSession = {
      sessionId,
      trainerId: 'TR-01',
      trainerName: 'د. طارق العشري (كبير المدربين)',
      branchId: 'BRANCH_NAGAH',
      branchName: 'فرع النجاح الرئيسي',
      labId,
      labName: 'معمل الأكواد الرئيسي (A)',
      courseId: 'COURSE-PY-AI',
      courseName: 'دورة لغة البايثون وبناء تطبيقات الذكاء الاصطناعي',
      groupId: 'GRP-PY-01',
      groupName: 'المجموعة المتقدمة - بايثون',
      status: 'ACTIVE',
      startedAt: nowIso,
      currentActivity: 'PRACTICE',
      connectedDevices: ['LAB-A-01', 'LAB-A-02', 'LAB-A-03', 'LAB-A-04', 'LAB-A-05'],
      studentDeviceMap: [
        { studentId: 'std-1', studentCode: 'A001', studentName: 'أحمد محمود العطار', deviceId: 'LAB-A-01', deviceName: 'جهاز الطالب 01', status: 'COMPLETED', score: 120, attendanceStatus: 'PRESENT', handRaised: false, timeSpentSec: 45, currentCodeSnippet: 'def mean(arr):\n    filtered = [x for x in arr if x >= 0]\n    return sum(filtered)/len(filtered)' },
        { studentId: 'std-2', studentCode: 'A002', studentName: 'مريم إبراهيم خليل', deviceId: 'LAB-A-02', deviceName: 'جهاز الطالب 02', status: 'COMPLETED', score: 105, attendanceStatus: 'PRESENT', handRaised: false, timeSpentSec: 52, currentCodeSnippet: 'def mean(scores):\n    return sum(scores)/len(scores)' },
        { studentId: 'std-3', studentCode: 'A003', studentName: 'عمر طارق السعيد', deviceId: 'LAB-A-03', deviceName: 'جهاز الطالب 03', status: 'CONNECTED', score: 80, attendanceStatus: 'PRESENT', handRaised: true, timeSpentSec: 85, currentCodeSnippet: 'def mean(a):\n    s = 0\n    for x in a:\n        s += x\n    return s / len(a)' },
        { studentId: 'std-4', studentCode: 'A004', studentName: 'سارة خالد المنشاوي', deviceId: 'LAB-A-04', deviceName: 'جهاز الطالب 04', status: 'HELP_REQUESTED', score: 60, attendanceStatus: 'PRESENT', handRaised: true, timeSpentSec: 110, currentCodeSnippet: 'def mean(arr):\n    # Need help with zero division\n    return sum(arr)' },
        { studentId: 'std-5', studentCode: 'A005', studentName: 'يوسف حسام الدين', deviceId: 'LAB-A-05', deviceName: 'جهاز الطالب 05', status: 'CONNECTED', score: 75, attendanceStatus: 'LATE', handRaised: false, timeSpentSec: 90, currentCodeSnippet: 'total = 0\nfor i in list:\n    total += i' },
      ],
      helpRequests: [
        { id: 'HELP-1', studentId: 'std-4', studentName: 'سارة خالد المنشاوي', studentCode: 'A004', deviceId: 'LAB-A-04', requestedAt: '14:22', status: 'PENDING', note: 'مساعدة في معالجة ZeroDivisionError' }
      ],
      activeQuiz: null,
      activeExam: null,
      assignment: {
        id: 'HW-01',
        title: 'تطبيق حساب المتوسط الحسابي وقوانين الإحصاء',
        prompt: 'قم بإنشاء دالة لحساب المتوسط الحسابي لمصفوفة درجات الطلاب مع استبعاد القيم الشاذة.',
        publishedAt: nowIso,
        submissionsCount: 2
      },
      activeScreenMonitoring: true,
      monitoringMode: 'SCREEN_WALL',
      activities: [
        { id: 'ACT-1', type: 'EXPLANATION', title: 'شرح مفهوم الحلقات والدوال', startedAt: nowIso },
        { id: 'ACT-2', type: 'PRACTICE', title: 'التطبيق العملي بالمعمل', startedAt: nowIso }
      ],
      timeline: [
        { id: 'TL-1', timestamp: new Date(Date.now() - 25 * 60000).toLocaleTimeString('ar-EG'), type: 'CLASSROOM_STARTED', title: 'بدء الحصة الدراسية المباشرة' },
        { id: 'TL-2', timestamp: new Date(Date.now() - 20 * 60000).toLocaleTimeString('ar-EG'), type: 'STUDENT_CHECKIN', title: 'تسجيل دخول الطلاب لأجهزة المعمل' },
        { id: 'TL-3', timestamp: new Date(Date.now() - 15 * 60000).toLocaleTimeString('ar-EG'), type: 'ACTIVITY_STARTED', title: 'بدء نشاط الشرح والتطبيق العملي' },
        { id: 'TL-4', timestamp: new Date(Date.now() - 5 * 60000).toLocaleTimeString('ar-EG'), type: 'HELP_REQUESTED', title: 'طلب مساعدة من الطالبة سارة خالد (جهاز LAB-A-04)' }
      ],
      smartToolsContext: {
        suggestedTools: ['Timer', 'Pen', 'Spotlight', 'Whiteboard', 'Random Student Picker'],
      }
    };

    this.activeSessions.set(labId, session);
    this.activeSessions.set('LAB-101', session); // Alias for LAB-101
  }

  /**
   * Start a new active classroom session
   */
  public startClassroomSession(params: {
    trainerId: string;
    trainerName: string;
    branchId: string;
    branchName?: string;
    labId: string;
    labName?: string;
    courseId?: string;
    courseName?: string;
    groupId?: string;
    groupName?: string;
    studentScope?: StudentDeviceAssociation[];
  }): ActiveClassroomSession {
    const sessionId = 'CLASS-' + Math.random().toString(36).substring(2, 9);
    const nowIso = new Date().toISOString();

    const studentMap: StudentDeviceAssociation[] = params.studentScope || [
      { studentId: 'std-1', studentCode: 'A001', studentName: 'أحمد محمود العطار', deviceId: `${params.labId}-01`, deviceName: 'جهاز 01', status: 'CONNECTED', score: 100, attendanceStatus: 'PRESENT', handRaised: false, timeSpentSec: 0 },
      { studentId: 'std-2', studentCode: 'A002', studentName: 'مريم إبراهيم خليل', deviceId: `${params.labId}-02`, deviceName: 'جهاز 02', status: 'CONNECTED', score: 100, attendanceStatus: 'PRESENT', handRaised: false, timeSpentSec: 0 },
    ];

    const session: ActiveClassroomSession = {
      sessionId,
      trainerId: params.trainerId,
      trainerName: params.trainerName,
      branchId: params.branchId,
      branchName: params.branchName || 'فرع النجاح الرئيسي',
      labId: params.labId,
      labName: params.labName || `معمل (${params.labId})`,
      courseId: params.courseId || 'COURSE-DEFAULT',
      courseName: params.courseName || 'الدورة التدريبية الحالية',
      groupId: params.groupId || 'GRP-01',
      groupName: params.groupName || 'المجموعة الأولى',
      status: 'ACTIVE',
      startedAt: nowIso,
      currentActivity: 'EXPLANATION',
      connectedDevices: studentMap.map(s => s.deviceId),
      studentDeviceMap: studentMap,
      helpRequests: [],
      activeQuiz: null,
      activeExam: null,
      assignment: null,
      activeScreenMonitoring: true,
      monitoringMode: 'SCREEN_WALL',
      activities: [{ id: 'ACT-' + Date.now(), type: 'EXPLANATION', title: 'بدء الحصة والتوجيه العام', startedAt: nowIso }],
      timeline: [{ id: 'TL-INIT', timestamp: new Date().toLocaleTimeString('ar-EG'), type: 'CLASSROOM_STARTED', title: 'بدء الحصة الدراسية المباشرة' }],
      smartToolsContext: {
        suggestedTools: ['Timer', 'Spotlight', 'Pen', 'Whiteboard'],
      }
    };

    this.activeSessions.set(params.labId, session);

    classroomEventBus.publish('CLASSROOM_STARTED', {
      sessionId,
      labId: params.labId,
      trainerName: params.trainerName,
      courseName: session.courseName,
    }, {
      sessionId,
      branchId: params.branchId,
      labId: params.labId,
      actorId: params.trainerId,
      actorRole: 'TRAINER',
    });

    return session;
  }

  /**
   * Change current activity of active session
   */
  public changeActivity(labId: string, activityType: ActivityType, title?: string): ActiveClassroomSession | null {
    const session = this.activeSessions.get(labId);
    if (!session || session.status !== 'ACTIVE') return null;

    session.currentActivity = activityType;
    const nowIso = new Date().toISOString();
    const actTitle = title || `نشاط ${activityType}`;
    
    session.activities.push({
      id: 'ACT-' + Math.random().toString(36).substring(2, 7),
      type: activityType,
      title: actTitle,
      startedAt: nowIso,
    });

    session.timeline.unshift({
      id: 'TL-' + Date.now(),
      timestamp: new Date().toLocaleTimeString('ar-EG'),
      type: 'ACTIVITY_CHANGED',
      title: `تغيير النشاط إلى: ${actTitle}`,
    });

    // Update smart tools context based on activity
    switch (activityType) {
      case 'EXPLANATION':
        session.smartToolsContext.suggestedTools = ['Pen', 'Laser', 'Spotlight', 'Magnifier', 'Whiteboard'];
        break;
      case 'PRACTICE':
      case 'CHALLENGE':
        session.smartToolsContext.suggestedTools = ['Timer', 'Wheel', 'Random Student', 'Quick Quiz'];
        break;
      case 'EXAM':
        session.smartToolsContext.suggestedTools = ['Timer', 'Monitoring', 'Screenshot', 'Exam Controls'];
        break;
      default:
        session.smartToolsContext.suggestedTools = ['Timer', 'Wheel', 'Pen', 'Whiteboard'];
    }

    return session;
  }

  /**
   * Submit Help Request from student
   */
  public requestHelp(params: { labId: string; studentId: string; studentName: string; studentCode: string; deviceId: string; note?: string }): ClassroomHelpRequest | null {
    const session = this.activeSessions.get(params.labId);
    if (!session) return null;

    const req: ClassroomHelpRequest = {
      id: 'HELP-' + Math.random().toString(36).substring(2, 7),
      studentId: params.studentId,
      studentName: params.studentName,
      studentCode: params.studentCode,
      deviceId: params.deviceId,
      requestedAt: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
      status: 'PENDING',
      note: params.note,
    };

    session.helpRequests.unshift(req);

    // Update student device status
    const student = session.studentDeviceMap.find(s => s.studentId === params.studentId || s.deviceId === params.deviceId);
    if (student) {
      student.status = 'HELP_REQUESTED';
      student.handRaised = true;
    }

    session.timeline.unshift({
      id: 'TL-' + Date.now(),
      timestamp: req.requestedAt,
      type: 'HELP_REQUESTED',
      title: `طلب مساعدة من الطالب: ${params.studentName}`,
      details: params.note,
    });

    classroomEventBus.publish('HELP_REQUESTED', {
      helpRequestId: req.id,
      studentName: params.studentName,
      deviceId: params.deviceId,
      note: params.note,
    }, {
      sessionId: session.sessionId,
      labId: params.labId,
      deviceId: params.deviceId,
      studentId: params.studentId,
    });

    return req;
  }

  /**
   * Resolve Help Request
   */
  public resolveHelp(labId: string, helpRequestId: string): boolean {
    const session = this.activeSessions.get(labId);
    if (!session) return false;

    const req = session.helpRequests.find(h => h.id === helpRequestId);
    if (req) {
      req.status = 'RESOLVED';
      const student = session.studentDeviceMap.find(s => s.studentId === req.studentId || s.deviceId === req.deviceId);
      if (student) {
        student.status = 'CONNECTED';
        student.handRaised = false;
      }
      return true;
    }
    return false;
  }

  /**
   * Start Kahoot / Speed Quiz Arena
   */
  public startQuiz(params: {
    labId: string;
    title: string;
    question: string;
    options: string[];
    correctIndex: number;
    timeLimitSec?: number;
  }): KahootQuizState | null {
    const session = this.activeSessions.get(params.labId);
    if (!session) return null;

    const quiz: KahootQuizState = {
      quizId: 'QUIZ-' + Math.random().toString(36).substring(2, 7),
      title: params.title,
      question: params.question,
      options: params.options,
      correctIndex: params.correctIndex,
      timeLimitSec: params.timeLimitSec || 15,
      timerRemainingSec: params.timeLimitSec || 15,
      active: true,
      startedAt: new Date().toISOString(),
      answers: {},
    };

    session.activeQuiz = quiz;
    session.currentActivity = 'KAHOOT';

    session.timeline.unshift({
      id: 'TL-' + Date.now(),
      timestamp: new Date().toLocaleTimeString('ar-EG'),
      type: 'QUIZ_STARTED',
      title: `بدء تحدي Kahoot: ${params.title}`,
    });

    classroomEventBus.publish('QUIZ_STARTED', {
      quizId: quiz.quizId,
      title: quiz.title,
      question: quiz.question,
      optionsCount: quiz.options.length,
    }, {
      sessionId: session.sessionId,
      labId: params.labId,
    });

    return quiz;
  }

  /**
   * Process Student Quiz Answer
   */
  public submitQuizAnswer(params: {
    labId: string;
    studentId: string;
    studentName: string;
    optionIndex: number;
    timeTakenSec: number;
  }): { isCorrect: boolean; scoreAdded: number } | null {
    const session = this.activeSessions.get(params.labId);
    if (!session || !session.activeQuiz || !session.activeQuiz.active) return null;

    const quiz = session.activeQuiz;
    const isCorrect = params.optionIndex === quiz.correctIndex;
    const speedBonus = Math.max(0, quiz.timeLimitSec - params.timeTakenSec) * 2;
    const scoreAdded = isCorrect ? 50 + speedBonus : 0;

    quiz.answers[params.studentId] = {
      studentId: params.studentId,
      studentName: params.studentName,
      optionIndex: params.optionIndex,
      timeTakenSec: params.timeTakenSec,
      isCorrect,
      pointsAwarded: scoreAdded,
    };

    if (scoreAdded > 0) {
      const student = session.studentDeviceMap.find(s => s.studentId === params.studentId);
      if (student) {
        student.score += scoreAdded;
      }
    }

    return { isCorrect, scoreAdded };
  }

  /**
   * Award Points to Student
   */
  public awardPoints(labId: string, studentId: string, amount: number): number | null {
    const session = this.activeSessions.get(labId);
    if (!session) return null;

    const student = session.studentDeviceMap.find(s => s.studentId === studentId);
    if (student) {
      student.score += amount;
      session.timeline.unshift({
        id: 'TL-' + Date.now(),
        timestamp: new Date().toLocaleTimeString('ar-EG'),
        type: 'POINTS_AWARDED',
        title: `منح للطالب ${student.studentName} (+${amount} نقطة)`,
      });
      return student.score;
    }

    return null;
  }

  /**
   * Start Exam Mode
   */
  public startExamMode(params: {
    labId: string;
    examId: string;
    title: string;
    actorId: string;
  }): ExamSessionState | null {
    const session = this.activeSessions.get(params.labId);
    if (!session) return null;

    const examState: ExamSessionState = {
      examId: params.examId,
      title: params.title,
      mode: 'PRACTICAL',
      active: true,
      recordingActive: true,
      startedAt: new Date().toISOString(),
      policy: {
        browserLockdown: true,
        recordingEnabled: true,
        aiHelpDisabled: true,
      }
    };

    session.activeExam = examState;
    session.currentActivity = 'EXAM';
    session.monitoringMode = 'EXAM_RECORDING';

    // Start exam screen recording for all student devices
    for (const std of session.studentDeviceMap) {
      examRecordingService.startRecording({
        examId: params.examId,
        studentId: std.studentId,
        deviceId: std.deviceId,
        sessionId: session.sessionId,
        actorId: params.actorId,
        storagePolicy: 'DELETE_AFTER_7_DAYS',
      });
    }

    session.timeline.unshift({
      id: 'TL-' + Date.now(),
      timestamp: new Date().toLocaleTimeString('ar-EG'),
      type: 'EXAM_STARTED',
      title: `بدء وضع الاختبار العملي الرسمي: ${params.title}`,
    });

    classroomEventBus.publish('EXAM_STARTED', {
      examId: params.examId,
      title: params.title,
      devicesCount: session.studentDeviceMap.length,
    }, {
      sessionId: session.sessionId,
      labId: params.labId,
      actorId: params.actorId,
    });

    return examState;
  }

  /**
   * Stop Exam Mode
   */
  public async stopExamMode(labId: string): Promise<boolean> {
    const session = this.activeSessions.get(labId);
    if (!session || !session.activeExam) return false;

    session.activeExam.active = false;
    session.activeExam.recordingActive = false;
    session.activeExam.endedAt = new Date().toISOString();
    session.monitoringMode = 'SCREEN_WALL';

    // Finalize all student exam recordings
    for (const std of session.studentDeviceMap) {
      await examRecordingService.stopRecording(std.deviceId);
    }

    session.timeline.unshift({
      id: 'TL-' + Date.now(),
      timestamp: new Date().toLocaleTimeString('ar-EG'),
      type: 'EXAM_ENDED',
      title: `إنهاء الاختبار العملي وتأكيد التسجيلات`,
    });

    classroomEventBus.publish('EXAM_ENDED', {
      examId: session.activeExam.examId,
    }, {
      sessionId: session.sessionId,
      labId,
    });

    return true;
  }

  /**
   * End active classroom session safely & cleanup all child streams/audio (IDEMPOTENT)
   */
  public endClassroomSession(labId: string): ActiveClassroomSession | null {
    const session = this.activeSessions.get(labId);
    if (!session) return null;

    if (session.status === 'ENDED') {
      return session; // Idempotent check
    }

    session.status = 'ENDED';
    session.endedAt = new Date().toISOString();
    session.activeScreenMonitoring = false;
    session.monitoringMode = 'IDLE';
    session.activeAudioSessionId = undefined;
    session.activeVoiceStudentId = undefined;

    // Orchestrate cleanup of sub-services:
    try {
      monitoringSessionService.stopSession('*');
      for (const devId of session.connectedDevices) {
        monitoringSessionService.stopSession(devId);
        examRecordingService.stopRecording(devId).catch(() => {});
      }
    } catch (e) {}

    try {
      audioSessionService.stopAudioBroadcast(labId);
    } catch (e) {}

    try {
      voiceSessionService.endAllLabVoiceSessions(labId);
    } catch (e) {}

    session.timeline.unshift({
      id: 'TL-' + Date.now(),
      timestamp: new Date().toLocaleTimeString('ar-EG'),
      type: 'CLASSROOM_ENDED',
      title: 'إغلاق الحصة المباشرة وإيقاف جميع القنوات البصرية والصوتية',
    });

    this.activeSessions.delete(labId);

    classroomEventBus.publish('CLASSROOM_ENDED', {
      sessionId: session.sessionId,
      labId,
      durationMinutes: Math.floor((Date.now() - new Date(session.startedAt).getTime()) / 60000),
    }, {
      sessionId: session.sessionId,
      branchId: session.branchId,
      labId: session.labId,
      actorId: session.trainerId,
      actorRole: 'TRAINER',
    });

    return session;
  }

  /**
   * Get active session for a specific lab
   */
  public getActiveClassroomSession(labId: string): ActiveClassroomSession | null {
    return this.activeSessions.get(labId) || this.activeSessions.get('LAB-A') || null;
  }

  /**
   * Register device joining classroom session
   */
  public registerDeviceCheckin(labId: string, deviceId: string): void {
    const session = this.activeSessions.get(labId);
    if (session && !session.connectedDevices.includes(deviceId)) {
      session.connectedDevices.push(deviceId);
      classroomEventBus.publish('STUDENT_CHECKIN', { deviceId }, { sessionId: session.sessionId, labId, deviceId });
    }
  }

  /**
   * Register device checkout
   */
  public registerDeviceCheckout(labId: string, deviceId: string): void {
    const session = this.activeSessions.get(labId);
    if (session) {
      session.connectedDevices = session.connectedDevices.filter((id) => id !== deviceId);
      classroomEventBus.publish('STUDENT_CHECKOUT', { deviceId }, { sessionId: session.sessionId, labId, deviceId });
    }
  }
}

export const classroomSessionService = new ClassroomSessionService();

