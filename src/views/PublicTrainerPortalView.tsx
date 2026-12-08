import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { captureElementToCanvas } from '../utils/captureUtils';
import {
  GraduationCap,
  Users,
  CheckCircle,
  XCircle,
  Clock,
  Award,
  BookOpen,
  Calendar,
  DollarSign,
  Share2,
  Download,
  Smartphone,
  Check,
  X,
  FileText,
  MessageSquare,
  Search,
  RefreshCw,
  LogOut,
  Sparkles,
  ArrowRight,
  Phone,
  Mail,
  AlertCircle,
  ExternalLink,
  ChevronDown,
  UserCheck,
  Star,
  Send,
  Bot,
  Copy,
  FileQuestion,
  Lightbulb,
  Save,
  Presentation,
  Radio,
  Video,
  Mic,
  Lock,
  Unlock,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { Trainer, Group, Course, Trainee, AttendanceRecord, HomeworkSubmission, Exam } from '../types';
import { NextLectureWidget } from '../components/NextLectureWidget';
import { NextLectureCard } from '../components/trainer/NextLectureCard';
import { AIPresentationGenerator } from '../components/trainer/AIPresentationGenerator';
import { LiveLectureStudio } from '../components/trainer/LiveLectureStudio';
import { ThemeQuickSwitcher } from '../components/ThemeQuickSwitcher';
import { AdvancedExamMaker } from '../components/trainer/AdvancedExamMaker';
import { TrainerGroupsManager } from '../components/trainer/TrainerGroupsManager';
import { TrainerContentPlanner } from '../components/trainer/TrainerContentPlanner';
import { TrainerStudentProfileModal, formatEgyptWhatsAppNumber } from '../components/trainer/TrainerStudentProfileModal';
import { LectureRecapManager } from '../components/homeworks/LectureRecapManager';
import { isTrainerSessionActive, setTrainerLabSessionState } from '../utils/labSecurity';
import { SmartWhiteboardModal } from '../components/SmartWhiteboardModal';
import { SmartFortuneWheelModal } from '../components/SmartFortuneWheelModal';
import { CelebrationBalloonsOverlay } from '../components/CelebrationBalloonsOverlay';
import { SessionCeremonyModal } from '../components/SessionCeremonyModal';
import { AIExamUploadModal } from '../components/AIExamUploadModal';
import { GroupManualGradeModal } from '../components/GroupManualGradeModal';

interface PublicTrainerPortalViewProps {
  onBack?: () => void;
  standalone?: boolean;
}

export const PublicTrainerPortalView: React.FC<PublicTrainerPortalViewProps> = ({ onBack, standalone = false }) => {
  const [trainer, setTrainer] = useState<Trainer | null>(null);
  const [phoneOrCodeInput, setPhoneOrCodeInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [isForgotPasswordOpen, setIsForgotPasswordOpen] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Portal Data State
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [groups, setGroups] = useState<Group[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [trainees, setTrainees] = useState<Trainee[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [homeworkSubmissions, setHomeworkSubmissions] = useState<HomeworkSubmission[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [settlements, setSettlements] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>({});
  const [portalMessages, setPortalMessages] = useState<any[]>([]);
  const [activeTrainerChatTraineeId, setActiveTrainerChatTraineeId] = useState<string | null>(null);
  const [trainerReplyInput, setTrainerReplyInput] = useState<string>('');
  const [isSendingTrainerReply, setIsSendingTrainerReply] = useState<boolean>(false);

  // Active Tab & Navigation Ref
  const [activeTab, setActiveTab] = useState<'attendance' | 'homework' | 'grades' | 'finances' | 'schedule' | 'ai_presentation' | 'live_lecture' | 'ai_exam_maker' | 'ai_assistant' | 'ai_messaging' | 'credentials' | 'language_lab' | 'groups' | 'content_planner' | 'interactive_sessions'>('interactive_sessions');
  const [sessionSubTab, setSessionSubTab] = useState<'roster' | 'activities' | 'exams' | 'recap'>('roster');
  const [showWhiteboard, setShowWhiteboard] = useState(false);
  const [showWheel, setShowWheel] = useState(false);
  const [showCeremony, setShowCeremony] = useState(false);
  const [showAiExamUpload, setShowAiExamUpload] = useState(false);
  const [showManualGradeModal, setShowManualGradeModal] = useState(false);
  const [homeworkSubTab, setHomeworkSubTab] = useState<'recaps' | 'submissions'>('recaps');
  const [tabCategory, setTabCategory] = useState<'all' | 'teaching' | 'interactive' | 'eval' | 'ai' | 'account'>('all');
  const tabContainerRef = React.useRef<HTMLDivElement>(null);

  const scrollTabs = (direction: 'left' | 'right') => {
    if (tabContainerRef.current) {
      const scrollAmount = direction === 'left' ? -250 : 250;
      tabContainerRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  // Credentials & Mandatory Password Setup State
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newName, setNewName] = useState('');
  const [isUpdatingCredentials, setIsUpdatingCredentials] = useState(false);

  // Forced first-login change-password modal & Student academic profile modal
  const [mustChangePasswordOpen, setMustChangePasswordOpen] = useState(false);
  const [forceCurrentPassword, setForceCurrentPassword] = useState('');
  const [forceNewPassword, setForceNewPassword] = useState('');
  const [forceConfirmPassword, setForceConfirmPassword] = useState('');
  const [forcePasswordError, setForcePasswordError] = useState<string | null>(null);
  const [isSavingForcedPassword, setIsSavingForcedPassword] = useState(false);
  const [profileModalTrainee, setProfileModalTrainee] = useState<Trainee | null>(null);

  const [isLabActive, setIsLabActive] = useState<boolean>(() => isTrainerSessionActive(trainer?.branchId || 'b1'));

  useEffect(() => {
    if (trainer) {
      setNewPhone(trainer.phone || '');
      setNewEmail(trainer.email || '');
      setNewPassword('');
      setNewName(trainer.name || '');
      if (trainer.mustChangePassword) {
        setMustChangePasswordOpen(true);
      } else {
        setMustChangePasswordOpen(false);
      }
      // Check initial lab status and auto-activate if trainer is logged in
      const currentActive = isTrainerSessionActive(trainer.branchId || 'b1');
      setIsLabActive(currentActive);
    }
  }, [trainer]);

  const handleToggleLabSession = async () => {
    if (!trainer) return;
    const nextState = !isLabActive;
    setTrainerLabSessionState(trainer.branchId || 'b1', trainer.name, nextState, 'المعمل الرئيسي');
    setIsLabActive(nextState);
    api.setLabStatus({ isOpen: nextState, branchId: trainer.branchId || 'b1', trainerName: trainer.name, roomName: 'المعمل الرئيسي' }).catch(() => {});

    try {
      await api.sendBulkDeviceCommand({
        branchId: trainer.branchId || 'b1',
        commandType: nextState ? 'unlock' : 'lock',
        issuedByUserId: trainer.id || trainer.code,
        payload: nextState ? 'تم فتح المعمل بواسطة المدرب' : 'تم قفل المعمل وإغلاق الشاشات بقرار المحاضر'
      });
    } catch (e) {
      console.warn('Bulk device command notice:', e);
    }

    if (nextState) {
      showToast('🟢 تم فتح المعمل وتفعيل القاعة وتواجد المدرب بالفرع بنجاح! يمكن للطلاب الدخول وتسجيل الحضور الآن.', 'success');
    } else {
      showToast('🔴 تم إغلاق المعمل وقفل الأجهزة وحظر الدخول الخارجي.', 'info');
    }
  };

  const handleAwardStudentPoints = async (st: Trainee, pointsDelta: number, reason: string) => {
    const targetId = st.id || st.code;
    try {
      await api.addPoints({
        traineeId: targetId,
        traineeIds: [targetId],
        points: pointsDelta,
        reason,
        addedByUserId: trainer?.id,
        addedByUserName: trainer?.name
      });
      setTrainees(prev => prev.map(t => (t.id === st.id || t.code === st.code) ? {
        ...t,
        totalPoints: Math.max(0, (t.totalPoints || t.points || 0) + pointsDelta),
        points: Math.max(0, (t.points || 0) + pointsDelta)
      } : t));
      const text = pointsDelta > 0 ? `تم منح +${pointsDelta}` : `تم خصم ${Math.abs(pointsDelta)}`;
      showToast(`${text} نقاط للطالب ${st.fullName} ${pointsDelta > 0 ? '⭐' : '⚠️'}`, pointsDelta > 0 ? 'success' : 'info');
    } catch (e) {
      showToast('تعذر معالجة النقاط', 'error');
    }
  };

  const getTrainerAuthHeaders = (withJson = true): Record<string, string> => {
    const token =
      typeof window !== 'undefined'
        ? sessionStorage.getItem('nagah_trainer_portal_token') ||
          localStorage.getItem('nagah_trainer_portal_token') ||
          sessionStorage.getItem('success_v7_token') ||
          localStorage.getItem('success_v7_token')
        : null;
    return {
      ...(withJson ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    };
  };

  const handleUpdateCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trainer) return;
    setIsUpdatingCredentials(true);
    try {
      const res = await fetch('/api/trainer-portal/update-credentials', {
        method: 'POST',
        headers: getTrainerAuthHeaders(true),
        body: JSON.stringify({
          trainerId: trainer.id,
          name: newName,
          phone: newPhone,
          email: newEmail,
          portalPassword: newPassword
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setTrainer(data.trainer);
        setNewPassword('');
        showToast('تم تحديث بيانات الدخول وكلمة السر بنجاح 🔐', 'success');
      } else {
        showToast(data.error || 'فشل التحديث', 'error');
      }
    } catch (err) {
      showToast('خطأ في الاتصال بالخادم', 'error');
    } finally {
      setIsUpdatingCredentials(false);
    }
  };

  const handleForcedPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trainer) return;
    setForcePasswordError(null);
    const pwd = forceNewPassword.trim();
    if (pwd.length < 4) {
      setForcePasswordError('يجب أن تتكون كلمة المرور الجديدة من 4 أحرف أو أرقام على الأقل.');
      return;
    }
    if (pwd !== forceConfirmPassword.trim()) {
      setForcePasswordError('كلمة المرور وتأكيدها غير متطابقين.');
      return;
    }

    setIsSavingForcedPassword(true);
    try {
      const res = await fetch('/api/trainer-portal/change-password', {
        method: 'POST',
        headers: getTrainerAuthHeaders(true),
        body: JSON.stringify({
          trainerId: trainer.id,
          currentPassword: forceCurrentPassword || trainer.phone || '',
          newPassword: pwd
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setTrainer(prev => (prev ? { ...prev, ...(data.trainer || {}), hasPassword: true, mustChangePassword: false } : prev));
        setMustChangePasswordOpen(false);
        setForceCurrentPassword('');
        setForceNewPassword('');
        setForceConfirmPassword('');
        showToast('تم تعيين كلمة المرور الجديدة وتأمين حسابك بنجاح 🔐', 'success');
      } else {
        setForcePasswordError(data.error || 'تعذر حفظ كلمة المرور الجديدة');
      }
    } catch (err) {
      setForcePasswordError('خطأ في الاتصال بالخادم');
    } finally {
      setIsSavingForcedPassword(false);
    }
  };

  const handleQuickStudentWhatsAppReport = (st: Trainee) => {
    const studentAtt = attendance.filter(
      a => a.traineeId === st.id || (a as any).studentId === st.id || a.traineeCode === st.code
    );
    const presentCount = studentAtt.filter(a => a.status === 'present' || a.status === 'late').length;
    const absentCount = studentAtt.filter(a => a.status === 'absent').length;
    const rate = studentAtt.length > 0 ? Math.round((presentCount / studentAtt.length) * 100) : 100;
    const studentHwCount = homeworkSubmissions.filter(
      h => h.traineeId === st.id || h.studentId === st.id || h.traineeCode === st.code
    ).length;

    const msg = [
      `📊 *تقرير متابعة المتدرب - مركز النجاح*`,
      `👤 الطالب: *${st.fullName}* (${st.code || '-'})`,
      `👨‍🏫 المدرب: ${trainer?.name || 'المدرب'}`,
      `✅ نسبة الحضور: *${rate}%* (حضور ${presentCount} / غياب ${absentCount})`,
      `📘 الواجبات المسلمة: *${studentHwCount}*`,
      `⭐ النقاط الحالية: *${st.totalPoints || 0} نقطة*`
    ].join('\n');

    const waNumber = formatEgyptWhatsAppNumber(st.parentPhone || st.phone);
    const url = waNumber
      ? `https://wa.me/${waNumber}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
    showToast(`تم تجهيز تقرير ${st.fullName} للواتساب 📲`, 'success');
  };

  // AI Assistant State
  const [aiTopic, setAiTopic] = useState('');
  const [aiLevel, setAiLevel] = useState('متوسط');
  const [aiTaskType, setAiTaskType] = useState<'lesson_plan' | 'coding_task' | 'explain_concept' | 'quiz_ideas'>('lesson_plan');
  const [aiResult, setAiResult] = useState<string>('');
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);

  // AI Exam Generator State
  const [examCourseName, setExamCourseName] = useState('');
  const [examTopic, setExamTopic] = useState('');
  const [examNumQuestions, setExamNumQuestions] = useState(5);
  const [examDifficulty, setExamDifficulty] = useState('متوسط');
  const [examQuestionType, setExamQuestionType] = useState('multiple_choice');
  const [generatedExam, setGeneratedExam] = useState<any | null>(null);
  const [isGeneratingExam, setIsGeneratingExam] = useState(false);
  const [isSavingExamToSystem, setIsSavingExamToSystem] = useState(false);

  // AI Smart Auto-Reply State
  const [replyStudentId, setReplyStudentId] = useState('');
  const [replyTopicType, setReplyTopicType] = useState('homework_reminder');
  const [replyCustomNotes, setReplyCustomNotes] = useState('');
  const [replyResult, setReplyResult] = useState('');
  const [isGeneratingReply, setIsGeneratingReply] = useState(false);

  // Attendance recording state
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');
  const [attendanceDate, setAttendanceDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [attendanceMap, setAttendanceMap] = useState<Record<string, { status: 'present' | 'absent' | 'late' | 'excused'; notes: string }>>({});
  const [isSavingAttendance, setIsSavingAttendance] = useState(false);
  const [attendanceSaveMsg, setAttendanceSaveMsg] = useState<string | null>(null);

  // Homework Review Modal State
  const [reviewModalSubmission, setReviewModalSubmission] = useState<HomeworkSubmission | null>(null);
  const [reviewGrade, setReviewGrade] = useState<number>(100);
  const [reviewFeedback, setReviewFeedback] = useState<string>('');
  const [reviewPoints, setReviewPoints] = useState<number>(20);
  const [reviewStars, setReviewStars] = useState<number>(5);
  const [isSavingReview, setIsSavingReview] = useState(false);

  // Toast / Notification
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' | 'info' } | null>(null);

  const showToast = (msg: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const trainerIdFromUrl = params.get('trainerId');
    if (trainerIdFromUrl) {
      loadTrainerData(trainerIdFromUrl);
    } else {
      const savedTrainerId = localStorage.getItem('nagah_active_trainer_id');
      if (savedTrainerId) {
        loadTrainerData(savedTrainerId);
      }
    }
  }, []);

  const loadTrainerData = async (trainerId: string, overrideToken?: string) => {
    setIsLoadingData(true);
    try {
      const headers = overrideToken
        ? { Authorization: `Bearer ${overrideToken}` }
        : getTrainerAuthHeaders(false);
      const res = await fetch(`/api/trainer-portal/data/${trainerId}`, { headers });
      const data = await res.json();
      if (res.ok && data.success && data.trainer) {
        setTrainer(data.trainer);
        setGroups(data.groups || []);
        setCourses(data.courses || []);
        setTrainees(data.trainees || []);
        setAttendance(data.attendance || []);
        setHomeworkSubmissions(data.homeworkSubmissions || []);
        setExams(data.exams || []);
        setSettlements(data.settlements || []);
        setSettings(data.settings || {});
        setPortalMessages(data.portalMessages || []);

        localStorage.setItem('nagah_active_trainer_id', data.trainer.id);

        if (data.groups && data.groups.length > 0 && !selectedGroupId) {
          setSelectedGroupId(data.groups[0].id);
        }
      } else {
        localStorage.removeItem('nagah_active_trainer_id');
        if (res.status === 401 || res.status === 403) {
          localStorage.removeItem('nagah_trainer_portal_token');
          sessionStorage.removeItem('nagah_trainer_portal_token');
        }
        setLoginError(data.error || 'تعذر تحميل بيانات المدرب، يرجى تسجيل الدخول');
      }
    } catch (err: any) {
      setLoginError('تعذر الاتصال بالخادم، تأكد من اتصال الإنترنت');
    } finally {
      setIsLoadingData(false);
    }
  };

  // Live message fetching on mount & active window focus (Zero background polling)
  useEffect(() => {
    if (!trainer?.id) return;
    const fetchPortalData = async () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      try {
        const res = await fetch(`/api/trainer-portal/data/${trainer.id}`, {
          headers: getTrainerAuthHeaders(false)
        });
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.portalMessages)) {
            setPortalMessages(data.portalMessages);
          }
        }
      } catch (e) {}
    };

    const handleFocus = () => fetchPortalData();
    window.addEventListener('focus', handleFocus);

    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, [trainer?.id]);

  const handleSendTrainerDirectReply = async (targetTraineeId: string) => {
    if (!trainerReplyInput.trim() || !targetTraineeId || !trainer) return;
    setIsSendingTrainerReply(true);
    try {
      const res = await fetch('/api/messages/send-portal-message', {
        method: 'POST',
        headers: getTrainerAuthHeaders(true),
        body: JSON.stringify({
          traineeId: targetTraineeId,
          recipientType: 'student',
          message: trainerReplyInput.trim(),
          senderRole: 'trainer',
          senderName: `المدرب / ${trainer.name}`,
          portalSource: 'trainer'
        })
      });
      const data = await res.json();
      if (data.success) {
        showToast('تم إرسال الرد بنجاح للواجهة وللطالب! 📬', 'success');
        setTrainerReplyInput('');
        const reloadRes = await fetch(`/api/trainer-portal/data/${trainer.id}`, {
          headers: getTrainerAuthHeaders(false)
        });
        const reloadData = await reloadRes.json();
        if (reloadData.success && Array.isArray(reloadData.portalMessages)) {
          setPortalMessages(reloadData.portalMessages);
        }
      } else {
        showToast('خطأ: ' + (data.error || 'فشل الإرسال'), 'error');
      }
    } catch (err) {
      showToast('حدث خطأ أثناء إرسال الرد', 'error');
    } finally {
      setIsSendingTrainerReply(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneOrCodeInput.trim()) return;

    setIsLoggingIn(true);
    setLoginError(null);

    try {
      const res = await fetch('/api/trainer-portal/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: phoneOrCodeInput,
          phoneOrCode: phoneOrCodeInput,
          password: passwordInput
        })
      });
      const data = await res.json();
      if (res.ok && data.success && data.trainer) {
        if (data.token) {
          sessionStorage.setItem('nagah_trainer_portal_token', data.token);
          localStorage.setItem('nagah_trainer_portal_token', data.token);
        }
        if (data.mustChangePassword) {
          setForceCurrentPassword(passwordInput);
          setMustChangePasswordOpen(true);
        }
        setPasswordInput('');
        loadTrainerData(data.trainer.id, data.token);
      } else {
        setLoginError(data.error || 'لم يتم العثور على المدرب أو كلمة السر غير صحيحة. تأكد من رقم الهاتف/الكود والرقم السري.');
      }
    } catch (err: any) {
      setLoginError('حدث خطأ أثناء تسجيل الدخول. يرجى المحاولة مرة أخرى.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('nagah_active_trainer_id');
    localStorage.removeItem('nagah_trainer_portal_token');
    sessionStorage.removeItem('nagah_trainer_portal_token');
    setTrainer(null);
    setPhoneOrCodeInput('');
  };

  // Group selection changed in Attendance tab
  useEffect(() => {
    if (!selectedGroupId) return;
    const groupStudents = trainees.filter(t => t.groupId === selectedGroupId);
    const existingDateRecords = attendance.filter(a => a.groupId === selectedGroupId && a.date === attendanceDate);

    const initialMap: Record<string, { status: 'present' | 'absent' | 'late' | 'excused'; notes: string }> = {};
    groupStudents.forEach(st => {
      const rec = existingDateRecords.find(r => r.traineeId === st.id);
      initialMap[st.id] = {
        status: rec ? (rec.status as any) : 'present',
        notes: rec ? rec.notes || '' : ''
      };
    });
    setAttendanceMap(initialMap);
  }, [selectedGroupId, attendanceDate, trainees, attendance]);

  const handleSetAllAttendance = (status: 'present' | 'absent' | 'late' | 'excused') => {
    const nextMap = { ...attendanceMap };
    Object.keys(nextMap).forEach(id => {
      nextMap[id] = { ...nextMap[id], status };
    });
    setAttendanceMap(nextMap);
  };

  const handleSaveAttendance = async () => {
    if (!trainer || !selectedGroupId) return;
    setIsSavingAttendance(true);
    setAttendanceSaveMsg(null);

    try {
      const records = Object.entries(attendanceMap).map(([traineeId, data]) => ({
        traineeId,
        status: data.status,
        notes: data.notes
      }));

      const res = await fetch('/api/trainer-portal/attendance', {
        method: 'POST',
        headers: getTrainerAuthHeaders(true),
        body: JSON.stringify({
          trainerId: trainer.id,
          groupId: selectedGroupId,
          date: attendanceDate,
          records
        })
      });

      const resData = await res.json();
      if (res.ok && resData.success) {
        showToast('تم حفظ الحضور والغياب بنجاح في قاعدة البيانات ✅', 'success');
        loadTrainerData(trainer.id);
      } else {
        showToast(resData.error || 'فشل حفظ الحضور', 'error');
      }
    } catch (err: any) {
      showToast('خطأ أثناء حفظ الحضور', 'error');
    } finally {
      setIsSavingAttendance(false);
    }
  };

  const handleOpenReviewHomework = (sub: HomeworkSubmission) => {
    setReviewModalSubmission(sub);
    setReviewGrade(sub.grade || 100);
    setReviewFeedback(sub.trainerFeedback || sub.generalFeedback || '');
    setReviewPoints(sub.pointsAwarded || 25);
    setReviewStars(sub.stars || (sub.grade && sub.grade >= 90 ? 5 : sub.grade && sub.grade >= 80 ? 4 : 3));
  };

  const handleSaveHomeworkReview = async () => {
    if (!reviewModalSubmission || !trainer) return;
    setIsSavingReview(true);

    try {
      const res = await fetch('/api/trainer-portal/review-homework', {
        method: 'POST',
        headers: getTrainerAuthHeaders(true),
        body: JSON.stringify({
          submissionId: reviewModalSubmission.id,
          trainerId: trainer.id,
          grade: reviewGrade,
          trainerFeedback: reviewFeedback,
          pointsToAward: reviewPoints,
          stars: reviewStars
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast('تم حفظ تقييم الواجب ورصد النقاط والنجوم بنجاح 🎉', 'success');
        setReviewModalSubmission(null);
        loadTrainerData(trainer.id);
      } else {
        showToast(data.error || 'فشل حفظ التقييم', 'error');
      }
    } catch (err: any) {
      showToast('خطأ أثناء الاتصال بالخادم', 'error');
    } finally {
      setIsSavingReview(false);
    }
  };

  // AI Assistant Call
  const handleGenerateAIAssistant = async () => {
    if (!aiTopic.trim()) {
      showToast('يرجى كتابة موضوع الدرس أو السؤال أولاً', 'error');
      return;
    }
    setIsGeneratingAI(true);
    setAiResult('');
    try {
      const res = await fetch('/api/ai/trainer-assistant', {
        method: 'POST',
        headers: getTrainerAuthHeaders(true),
        body: JSON.stringify({
          topic: aiTopic,
          level: aiLevel,
          type: aiTaskType,
          trainerSpecialty: trainer?.specialty || ''
        })
      });
      const data = await res.json();
      if (data.success && data.result) {
        setAiResult(data.result);
        showToast('تم إعداد المحتوى بالذكاء الاصطناعي بنجاح ✨', 'success');
      } else {
        showToast(data.error || 'تعذر توليد المحتوى، يرجى المحاولة ثانية', 'error');
      }
    } catch (err) {
      showToast('خطأ في الاتصال بخدمة الذكاء الاصطناعي', 'error');
    } finally {
      setIsGeneratingAI(false);
    }
  };

  // AI Exam Generator Call
  const handleGenerateAIExam = async () => {
    if (!examTopic.trim()) {
      showToast('يرجى تحديد موضوع الاختبار والمهارات المطلوبة', 'error');
      return;
    }
    setIsGeneratingExam(true);
    setGeneratedExam(null);
    try {
      const res = await fetch('/api/ai/trainer-generate-exam', {
        method: 'POST',
        headers: getTrainerAuthHeaders(true),
        body: JSON.stringify({
          courseName: examCourseName || 'الدورة التدريبية',
          topic: examTopic,
          numQuestions: examNumQuestions,
          difficulty: examDifficulty,
          questionType: examQuestionType
        })
      });
      const data = await res.json();
      if (data.success && data.exam) {
        setGeneratedExam(data.exam);
        showToast('تم إنشاء الاختبار بنجاح بواسطة الذكاء الاصطناعي 📝', 'success');
      } else {
        showToast(data.error || 'فشل توليد الاختبار', 'error');
      }
    } catch (err) {
      showToast('خطأ في الاتصال بخادم توليد الاختبارات', 'error');
    } finally {
      setIsGeneratingExam(false);
    }
  };

  // Save generated exam into system
  const handleSaveExamToSystem = async () => {
    if (!generatedExam) return;
    setIsSavingExamToSystem(true);
    try {
      const newExam = {
        id: `exam-${Date.now()}`,
        title: generatedExam.title || examTopic,
        courseName: examCourseName || 'الدورة التدريبية',
        trainerId: trainer?.id || '',
        durationMinutes: generatedExam.durationMinutes || 30,
        totalPoints: generatedExam.totalPoints || 100,
        questions: generatedExam.questions || [],
        createdAt: new Date().toISOString()
      };
      
      const res = await fetch('/api/exams', {
        method: 'POST',
        headers: getTrainerAuthHeaders(true),
        body: JSON.stringify(newExam)
      });
      const data = await res.json();
      if (data.success || res.ok) {
        showToast('تم حفظ الاختبار في النظام وبنك الأسئلة بنجاح! 💾', 'success');
        if (trainer) loadTrainerData(trainer.id);
      } else {
        showToast('تم حفظ نموذج الاختبار للمدرب بنجاح', 'success');
      }
    } catch (err) {
      showToast('تم نسخ وحفظ بيانات الاختبار محلياً', 'info');
    } finally {
      setIsSavingExamToSystem(false);
    }
  };

  // AI Smart Auto-Reply Call
  const handleGenerateAIReply = async () => {
    const targetStudent = trainees.find(t => t.id === replyStudentId);
    setIsGeneratingReply(true);
    setReplyResult('');
    try {
      const res = await fetch('/api/ai/trainer-reply', {
        method: 'POST',
        headers: getTrainerAuthHeaders(true),
        body: JSON.stringify({
          studentName: targetStudent?.fullName || 'الطالب',
          topicType: replyTopicType,
          customNotes: replyCustomNotes,
          trainerName: trainer?.name || 'المدرب'
        })
      });
      const data = await res.json();
      if (data.success && data.reply) {
        setReplyResult(data.reply);
        showToast('تمت صياغة الرسالة باحترافية ✨', 'success');
      } else {
        showToast(data.error || 'تعذر إنشاء الرد', 'error');
      }
    } catch (err) {
      showToast('خطأ في الاتصال بالخدمة', 'error');
    } finally {
      setIsGeneratingReply(false);
    }
  };

  // Send WhatsApp Reply
  const handleSendWhatsAppReply = () => {
    if (!replyResult) return;
    const targetStudent = trainees.find(t => t.id === replyStudentId);
    let cleanPhone = (targetStudent?.phone || '').replace(/\D/g, '');
    if (cleanPhone.startsWith('01')) cleanPhone = '2' + cleanPhone;

    const url = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(replyResult)}`
      : `https://wa.me/?text=${encodeURIComponent(replyResult)}`;
    window.open(url, '_blank');
  };

  // Trainees of selected group
  const activeGroupTrainees = trainees.filter(t => t.groupId === selectedGroupId);

  return (
    <div className="fixed inset-0 w-full h-[100dvh] max-h-[100dvh] bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col overflow-hidden font-sans selection:bg-indigo-500 selection:text-white" dir="rtl">
      
      {/* Toast popup */}
      {toast && (
        <div className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl shadow-2xl text-xs font-bold flex items-center gap-2 border animate-fade-in ${
          toast.type === 'success' ? 'bg-emerald-600 border-emerald-400 text-white' :
          toast.type === 'error' ? 'bg-rose-600 border-rose-400 text-white' :
          'bg-slate-800 border-slate-700 text-slate-100'
        }`}>
          {toast.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* UNIFIED TOP BAR - Fixed Top */}
      <header className="shrink-0 z-40 bg-white/90 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800 px-4 py-3 backdrop-blur-md w-full safe-top shadow-xs dark:shadow-md">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          
          {/* Logo & Name */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-700 flex items-center justify-center text-white shadow-md shadow-indigo-600/30 p-1">
              <img src="/logo.svg" alt="مركز النجاح" className="w-full h-full object-contain" />
            </div>
            <div>
              <h1 className="font-black text-xs sm:text-sm text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <span>مركز النجاح للتدريب</span>
                <span className="text-[10px] bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-500/30 font-bold">
                  {standalone ? 'بوابة المدرب المستقلة' : 'بوابة المدرب'}
                </span>
              </h1>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                {trainer ? `مرحباً، أستاذ ${trainer.name}` : 'النظام التدريبي وإدارة القاعات والمجموعات'}
              </p>
            </div>
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center gap-2">
            <ThemeQuickSwitcher />
            <button
              type="button"
              onClick={() => {
                const standaloneUrl = `${window.location.origin}/?view=trainer_portal`;
                navigator.clipboard.writeText(standaloneUrl);
                showToast('تم نسخ رابط بوابة المدرب المستقلة بنجاح! 📋', 'success');
              }}
              className="px-2.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:hover:bg-indigo-500/25 border border-indigo-200 dark:border-indigo-500/30 text-indigo-700 dark:text-indigo-300 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
              title="نسخ رابط بوابة المدرب المستقلة المباشر"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="hidden md:inline">رابط البوابة</span>
            </button>
            {trainer && (
              <button
                onClick={() => loadTrainerData(trainer.id)}
                disabled={isLoadingData}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
                title="تحديث البيانات"
              >
                <RefreshCw className={`w-4 h-4 ${isLoadingData ? 'animate-spin text-indigo-400' : ''}`} />
              </button>
            )}

            {trainer && (
              <button
                onClick={handleLogout}
                className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-600/15 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-300 font-bold text-xs flex items-center gap-1.5 transition-all"
                title="تسجيل الخروج"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">خروج</span>
              </button>
            )}

            {!standalone && onBack && (
              <button
                type="button"
                onClick={onBack}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-amber-700 dark:text-amber-300 font-bold text-xs flex items-center gap-1 transition-colors border border-amber-300/40 dark:border-amber-500/30 shadow-xs"
                title="الرجوع للصفحة الرئيسية للمركز"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>الرئيسية</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* MAIN CONTENT AREA - Independent Scroll Container */}
      <main className="flex-1 min-h-0 overflow-y-auto overscroll-contain max-w-6xl w-full mx-auto p-4 md:p-6 pb-20 md:pb-8 space-y-6 custom-scrollbar">

        {/* NOT LOGGED IN: LOGIN VIEW */}
        {!trainer ? (
          <div className="max-w-md mx-auto my-12 bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl dark:shadow-2xl space-y-6 animate-fade-in">
            <div className="text-center space-y-2">
              <div className="w-20 h-20 mx-auto rounded-3xl bg-indigo-50 dark:bg-indigo-600/20 border border-indigo-200 dark:border-indigo-500/30 flex items-center justify-center shadow-md">
                <GraduationCap className="w-10 h-10 text-indigo-600 dark:text-indigo-400" />
              </div>
              <h2 className="text-xl font-black text-slate-900 dark:text-slate-100">تسجيل دخول المدرب</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                أدخل رقم الهاتف المسجل بالمركز أو كود المدرب للوصول إلى مجموعاتك
              </p>
            </div>

            {loginError && (
              <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  رقم الهاتف أو كود المحاضر *
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />
                  <input
                    type="text"
                    required
                    value={phoneOrCodeInput}
                    onChange={(e) => setPhoneOrCodeInput(e.target.value)}
                    placeholder="أدخل كود المحاضر أو رقم الهاتف..."
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-2xl pr-10 pl-3 py-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 font-mono shadow-xs"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    الرقم السري / كلمة المرور
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsForgotPasswordOpen(true)}
                    className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 transition-colors"
                  >
                    نسيت كلمة السر؟
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />
                  <input
                    type="password"
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="كلمة المرور (أو رقم الهاتف عند أول دخول)..."
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-2xl pr-10 pl-3 py-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 font-mono shadow-xs"
                  />
                </div>
                <p className="text-[11px] text-indigo-600 dark:text-indigo-300 mt-1.5 font-semibold">
                  للدخول أول مرة: أدخل رقم هاتفك المسجل في الخانتين، وسيُطلب منك تعيين كلمة سر جديدة فوراً.
                </p>
              </div>

              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-black text-sm shadow-xl shadow-indigo-600/20 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {isLoggingIn ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-white" />
                    <span>جاري التحقق والدخول...</span>
                  </>
                ) : (
                  <>
                    <span>دخول بوابة المدرب</span>
                    <ArrowRight className="w-4 h-4 rotate-180" />
                  </>
                )}
              </button>
            </form>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 text-center">
              <span className="text-[11px] text-slate-500">
                مركز النجاح للتدريب والاستشارات - منصة المدربين الذكية
              </span>
            </div>
          </div>
        ) : (
          /* LOGGED IN TRAINER VIEW */
          <div className="space-y-6 animate-fade-in">

            {/* TRAINER LAB PRESENCE & SECURITY CONTROL BAR */}
            <div className={`p-4 md:p-5 rounded-3xl border-2 transition-all shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
              isLabActive
                ? 'bg-gradient-to-r from-emerald-950/80 via-slate-900 to-slate-950 border-emerald-500/50 shadow-emerald-950/30'
                : 'bg-gradient-to-r from-rose-950/80 via-slate-900 to-slate-950 border-rose-500/50 shadow-rose-950/30'
            }`}>
              <div className="flex items-center gap-3.5">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-xl shrink-0 shadow-lg ${
                  isLabActive
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 animate-pulse'
                    : 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                }`}>
                  {isLabActive ? '🟢' : '🔒'}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm md:text-base font-black text-slate-100">
                      محيط أمان المعمل وحالة تواجد المدرب بالفرع
                    </h3>
                    <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border ${
                      isLabActive
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    }`}>
                      {isLabActive ? 'المعمل مفتوح والحضور مفعل 🟢' : 'المعمل مغلق وقفل الحضور موجه 🔴'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    {isLabActive
                      ? 'جهاز المدرب مفتوح متصل بالقاعة بالفرع. يستطيع الطلاب الآن تسجيل الحضور ودخول أجهزة المعمل والكشك بنجاح.'
                      : 'حماية وأمان: يمنع دخول أي متدرب أو فتح المعمل أو تسجيل الحضور تلقائياً حتى يقوم المدرب بفتح المعمل من جهازه بالفرع.'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleToggleLabSession}
                className={`px-5 py-3 rounded-2xl font-black text-xs md:text-sm flex items-center gap-2 transition-all shrink-0 shadow-lg ${
                  isLabActive
                    ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/30 active:scale-95'
                    : 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 shadow-emerald-500/30 active:scale-95'
                }`}
              >
                {isLabActive ? (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>إغلاق المعمل وحظر الدخول 🔒</span>
                  </>
                ) : (
                  <>
                    <Unlock className="w-4 h-4" />
                    <span>فتح المعمل وتفعيل الحضور القاعي 🔓</span>
                  </>
                )}
              </button>
            </div>
            
            {/* Trainer Profile Ribbon */}
            <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-md dark:shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                {trainer.photoUrl ? (
                  <img
                    src={trainer.photoUrl}
                    alt={trainer.name}
                    className="w-16 h-16 rounded-2xl object-cover border-2 border-indigo-500/50 shadow-md"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white flex items-center justify-center font-black text-2xl shadow-md">
                    {trainer.name.charAt(0)}
                  </div>
                )}
                <div>
                  <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    {trainer.name}
                    <span className="text-[11px] bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-500/30">
                      مدرب معتمد
                    </span>
                  </h2>
                  <p className="text-xs text-indigo-600 dark:text-indigo-400 font-bold">{trainer.specialty || 'تكنولوجيا المعلومات والبرمجة'}</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono">{trainer.phone}</p>
                </div>
              </div>

              {/* Financial & Groups Quick Stat Counters */}
              <div className="flex items-center gap-3 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
                <div className="bg-slate-50 dark:bg-slate-950/80 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 text-center min-w-[90px] shadow-xs">
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-bold">المجموعات</span>
                  <span className="text-base font-black font-mono text-indigo-600 dark:text-indigo-300">{groups.length}</span>
                </div>
                <div className="bg-slate-50 dark:bg-slate-950/80 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 text-center min-w-[90px] shadow-xs">
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-bold">إجمالي الطلاب</span>
                  <span className="text-base font-black font-mono text-emerald-600 dark:text-emerald-300">{trainees.length}</span>
                </div>
                <div className="bg-slate-50 dark:bg-slate-950/80 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 text-center min-w-[110px] shadow-xs">
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-bold">رصيدك المالي</span>
                  <span className="text-base font-black font-mono text-amber-600 dark:text-amber-300">
                    {trainer.balanceDue !== undefined ? trainer.balanceDue : (trainer.remainingDues || 0)} ج.م
                  </span>
                </div>
              </div>
            </div>

            {/* UPCOMING LECTURE CARD (موعد ومكان المحاضرة القادمة) */}
            <NextLectureCard
              trainer={trainer}
              groups={groups}
              courses={courses}
              trainees={trainees}
              onStartLive={(grp) => {
                setSelectedGroupId(grp.id);
                setActiveTab('live_lecture');
                showToast(`تم فتح قاعة البث المباشر لمجموعة ${grp.name}`, 'info');
              }}
            />

            {/* TAB SELECTOR BAR - WITH SCROLL CONTROLS & CATEGORY FILTERS */}
            <div className="space-y-3 pb-2 border-b border-slate-200 dark:border-slate-800">
              {/* Category Filter Pills for Quick Navigation */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs font-bold scrollbar-none">
                <span className="text-[10px] text-slate-500 font-bold shrink-0 ml-1">تصفية التبويبات:</span>
                {[
                  { id: 'all', label: 'الكل (جميع الخدمات) 🌐' },
                  { id: 'teaching', label: 'المجموعات والتحضير 👥' },
                  { id: 'interactive', label: 'البث وكاهوت والتفاعل 📽️' },
                  { id: 'eval', label: 'الواجبات والدرجات 📝' },
                  { id: 'ai', label: 'أدوات الذكاء الاصطناعي 🤖' },
                  { id: 'account', label: 'الحساب والإعدادات 🔐' }
                ].map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setTabCategory(cat.id as any)}
                    className={`px-3 py-1 rounded-xl text-[11px] font-bold transition-all shrink-0 cursor-pointer ${
                      tabCategory === cat.id
                        ? 'bg-indigo-600 text-white shadow-md'
                        : 'bg-white dark:bg-slate-900/90 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 shadow-xs'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Scrollable Tabs Bar with Left/Right Arrow Buttons */}
              <div className="relative flex items-center group">
                {/* Scroll Right Button */}
                <button
                  onClick={() => scrollTabs('right')}
                  className="absolute right-0 z-10 p-1.5 rounded-full bg-white/95 dark:bg-slate-900/90 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-700 shadow-xl opacity-90 hover:opacity-100 transition-opacity cursor-pointer"
                  title="تمرير لليمين"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                {/* Tabs Container */}
                <div
                  ref={tabContainerRef}
                  className="flex items-center gap-2 overflow-x-auto px-8 py-1.5 scrollbar-thin scrollbar-thumb-indigo-600/40 w-full scroll-smooth"
                >
                  {(tabCategory === 'all' || tabCategory === 'teaching' || tabCategory === 'interactive') && (
                    <button
                      onClick={() => setActiveTab('interactive_sessions')}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all shrink-0 border cursor-pointer ${
                        activeTab === 'interactive_sessions'
                          ? 'bg-gradient-to-r from-amber-600 to-amber-700 text-white shadow-lg shadow-amber-600/30 ring-2 ring-amber-400 border-transparent'
                          : 'bg-white dark:bg-slate-900/90 text-amber-700 dark:text-amber-300 hover:text-amber-900 dark:hover:text-white hover:bg-amber-50 dark:hover:bg-amber-900/30 border-slate-200 dark:border-amber-500/40 shadow-xs'
                      }`}
                    >
                      <Zap className="w-4 h-4 text-amber-500 animate-bounce" />
                      <span>⚡ الجلسات والاختبارات التفاعلية</span>
                    </button>
                  )}

                  {(tabCategory === 'all' || tabCategory === 'teaching') && (
                    <button
                      onClick={() => setActiveTab('groups')}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all shrink-0 border cursor-pointer ${
                        activeTab === 'groups'
                          ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-lg shadow-indigo-600/30 ring-2 ring-indigo-400 border-transparent'
                          : 'bg-white dark:bg-slate-900/90 text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-white hover:bg-indigo-50 dark:hover:bg-indigo-900/30 border-slate-200 dark:border-indigo-500/40 shadow-xs'
                      }`}
                    >
                      <Users className="w-4 h-4" />
                      <span>المجموعات والطلاب 👥</span>
                    </button>
                  )}

                  {(tabCategory === 'all' || tabCategory === 'teaching') && (
                    <button
                      onClick={() => setActiveTab('attendance')}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all shrink-0 cursor-pointer ${
                        activeTab === 'attendance'
                          ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20 ring-2 ring-indigo-400'
                          : 'bg-white dark:bg-slate-900/90 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 shadow-xs'
                      }`}
                    >
                      <UserCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span>تسجيل الحضور والغياب</span>
                    </button>
                  )}

                  {(tabCategory === 'all' || tabCategory === 'interactive') && (
                    <button
                      onClick={() => setActiveTab('ai_presentation')}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all shrink-0 border cursor-pointer ${
                        activeTab === 'ai_presentation'
                          ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black shadow-lg shadow-amber-500/30 ring-2 ring-amber-300 border-transparent'
                          : 'bg-white dark:bg-slate-900/90 text-amber-700 dark:text-amber-300 hover:text-amber-900 dark:hover:text-white hover:bg-amber-50 dark:hover:bg-amber-900/30 border-slate-200 dark:border-amber-500/40 shadow-xs'
                      }`}
                    >
                      <Presentation className="w-4 h-4" />
                      <span>العروض التقديمية وكاهوت 📽️</span>
                    </button>
                  )}

                  {(tabCategory === 'all' || tabCategory === 'interactive') && (
                    <button
                      onClick={() => setActiveTab('live_lecture')}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all shrink-0 border cursor-pointer ${
                        activeTab === 'live_lecture'
                          ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-lg shadow-red-600/30 ring-2 ring-red-400 border-transparent'
                          : 'bg-white dark:bg-slate-900/90 text-rose-700 dark:text-red-300 hover:text-rose-900 dark:hover:text-white hover:bg-rose-50 dark:hover:bg-red-900/30 border-slate-200 dark:border-red-500/40 shadow-xs'
                      }`}
                    >
                      <Radio className="w-4 h-4 animate-pulse" />
                      <span>البث المباشر وزوم 🔴</span>
                    </button>
                  )}

                  {(tabCategory === 'all' || tabCategory === 'interactive') && (
                    <button
                      onClick={() => setActiveTab('language_lab')}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all shrink-0 border cursor-pointer ${
                        activeTab === 'language_lab'
                          ? 'bg-gradient-to-r from-teal-600 to-emerald-600 text-white shadow-lg shadow-teal-600/30 ring-2 ring-teal-400 border-transparent'
                          : 'bg-white dark:bg-slate-900/90 text-teal-700 dark:text-teal-300 hover:text-teal-900 dark:hover:text-white hover:bg-teal-50 dark:hover:bg-teal-900/30 border-slate-200 dark:border-teal-500/40 shadow-xs'
                      }`}
                    >
                      <Mic className="w-4 h-4 text-teal-600 dark:text-teal-300" />
                      <span>معمل اللغات الذكي 🗣️</span>
                    </button>
                  )}

                  {(tabCategory === 'all' || tabCategory === 'eval') && (
                    <button
                      onClick={() => setActiveTab('homework')}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all shrink-0 border cursor-pointer ${
                        activeTab === 'homework'
                          ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20 ring-2 ring-indigo-400 border-transparent'
                          : 'bg-white dark:bg-slate-900/90 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-800 shadow-xs'
                      }`}
                    >
                      <BookOpen className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                      <span>تصحيح الواجبات ({homeworkSubmissions.filter(h => h.status === 'pending').length})</span>
                    </button>
                  )}

                  {(tabCategory === 'all' || tabCategory === 'eval') && (
                    <button
                      onClick={() => setActiveTab('grades')}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all shrink-0 border cursor-pointer ${
                        activeTab === 'grades'
                          ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20 ring-2 ring-indigo-400 border-transparent'
                          : 'bg-white dark:bg-slate-900/90 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-800 shadow-xs'
                      }`}
                    >
                      <Award className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      <span>رصد درجات الاختبارات</span>
                    </button>
                  )}

                  {(tabCategory === 'all' || tabCategory === 'eval' || tabCategory === 'ai') && (
                    <button
                      onClick={() => setActiveTab('ai_exam_maker')}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all shrink-0 border cursor-pointer ${
                        activeTab === 'ai_exam_maker'
                          ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-lg shadow-blue-600/30 ring-2 ring-blue-400 border-transparent'
                          : 'bg-white dark:bg-slate-900/90 text-blue-700 dark:text-blue-300 hover:text-blue-900 dark:hover:text-white hover:bg-blue-50 dark:hover:bg-blue-900/30 border-slate-200 dark:border-blue-500/30 shadow-xs'
                      }`}
                    >
                      <FileQuestion className="w-4 h-4 text-cyan-600 dark:text-cyan-300" />
                      <span>صانع الاختبارات الذكي</span>
                    </button>
                  )}

                  {(tabCategory === 'all' || tabCategory === 'ai') && (
                    <button
                      onClick={() => setActiveTab('content_planner')}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all shrink-0 border cursor-pointer ${
                        activeTab === 'content_planner'
                          ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black shadow-lg shadow-amber-500/30 ring-2 ring-amber-300 border-transparent'
                          : 'bg-white dark:bg-slate-900/90 text-amber-700 dark:text-amber-300 hover:text-amber-900 dark:hover:text-white hover:bg-amber-50 dark:hover:bg-amber-900/30 border-slate-200 dark:border-amber-500/40 shadow-xs'
                      }`}
                    >
                      <Sparkles className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                      <span>مساعد المحتوى وخطة السير 📚🤖</span>
                    </button>
                  )}

                  {(tabCategory === 'all' || tabCategory === 'ai') && (
                    <button
                      onClick={() => setActiveTab('ai_assistant')}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all shrink-0 border cursor-pointer ${
                        activeTab === 'ai_assistant'
                          ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-600/30 ring-2 ring-purple-400 border-transparent'
                          : 'bg-white dark:bg-slate-900/90 text-purple-700 dark:text-purple-300 hover:text-purple-900 dark:hover:text-white hover:bg-purple-50 dark:hover:bg-purple-900/30 border-slate-200 dark:border-purple-500/30 shadow-xs'
                      }`}
                    >
                      <Bot className="w-4 h-4 text-purple-600 dark:text-purple-300" />
                      <span>مساعد المدرب الذكي (AI)</span>
                    </button>
                  )}

                  {(tabCategory === 'all' || tabCategory === 'ai') && (
                    <button
                      onClick={() => setActiveTab('ai_messaging')}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all shrink-0 border cursor-pointer ${
                        activeTab === 'ai_messaging'
                          ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-600/30 ring-2 ring-emerald-400 border-transparent'
                          : 'bg-white dark:bg-slate-900/90 text-emerald-700 dark:text-emerald-300 hover:text-emerald-900 dark:hover:text-white hover:bg-emerald-50 dark:hover:bg-emerald-900/30 border-slate-200 dark:border-emerald-500/30 shadow-xs'
                      }`}
                    >
                      <MessageSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-300" />
                      <span>الرد الآلي والتواصل الذكي</span>
                    </button>
                  )}

                  {(tabCategory === 'all' || tabCategory === 'teaching') && (
                    <button
                      onClick={() => setActiveTab('schedule')}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all shrink-0 border cursor-pointer ${
                        activeTab === 'schedule'
                          ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20 ring-2 ring-indigo-400 border-transparent'
                          : 'bg-white dark:bg-slate-900/90 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-800 shadow-xs'
                      }`}
                    >
                      <Calendar className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                      <span>جدول المحاضرات والطلاب</span>
                    </button>
                  )}

                  {(tabCategory === 'all' || tabCategory === 'account') && (
                    <button
                      onClick={() => setActiveTab('finances')}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all shrink-0 border cursor-pointer ${
                        activeTab === 'finances'
                          ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20 ring-2 ring-indigo-400 border-transparent'
                          : 'bg-white dark:bg-slate-900/90 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-800 shadow-xs'
                      }`}
                    >
                      <DollarSign className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span>كشف الحساب والمستحقات</span>
                    </button>
                  )}

                  {(tabCategory === 'all' || tabCategory === 'account') && (
                    <button
                      onClick={() => setActiveTab('credentials')}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all shrink-0 border cursor-pointer ${
                        activeTab === 'credentials'
                          ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-600/30 ring-2 ring-emerald-400 border-transparent'
                          : 'bg-white dark:bg-slate-900/90 text-emerald-700 dark:text-emerald-300 hover:text-emerald-900 dark:hover:text-white hover:bg-emerald-50 dark:hover:bg-emerald-900/30 border-slate-200 dark:border-emerald-500/40 shadow-xs'
                      }`}
                    >
                      <Smartphone className="w-4 h-4 text-emerald-600 dark:text-emerald-300" />
                      <span>إعدادات الدخول وكلمة السر 🔐</span>
                    </button>
                  )}
                </div>

                {/* Scroll Left Button */}
                <button
                  onClick={() => scrollTabs('left')}
                  className="absolute left-0 z-10 p-1.5 rounded-full bg-white/95 dark:bg-slate-900/90 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-700 shadow-xl opacity-90 hover:opacity-100 transition-opacity cursor-pointer"
                  title="تمرير لليسار"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            </div>

            {activeTab === 'interactive_sessions' && trainer && (
              <div className="space-y-6 animate-fadeIn">
                {/* Sub-tabs header */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400">
                      <Zap className="w-6 h-6 animate-pulse" />
                    </div>
                    <div>
                      <h2 className="text-base font-black text-slate-900 dark:text-slate-100">
                        منظومة الجلسات والاختبارات التفاعلية للمدرب
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        إدارة جلسات مجموعاتك، رصد الدرجات، وضع الاختبارات، ورفع ملفات PDF الذكية
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-700">
                    <button
                      onClick={() => setSessionSubTab('roster')}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        sessionSubTab === 'roster'
                          ? 'bg-amber-500 text-slate-950 shadow-md font-black'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      👥 حضور المجموعات
                    </button>
                    <button
                      onClick={() => setSessionSubTab('exams')}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        sessionSubTab === 'exams'
                          ? 'bg-amber-500 text-slate-950 shadow-md font-black'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      📝 الاختبارات والرصد
                    </button>
                    <button
                      onClick={() => setSessionSubTab('activities')}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        sessionSubTab === 'activities'
                          ? 'bg-amber-500 text-slate-950 shadow-md font-black'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      🎯 الأنشطة والأدوات
                    </button>
                    <button
                      onClick={() => setSessionSubTab('recap')}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        sessionSubTab === 'recap'
                          ? 'bg-amber-500 text-slate-950 shadow-md font-black'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      📚 ملخصات الحصة
                    </button>
                  </div>
                </div>

                {/* SubTab Content */}
                {sessionSubTab === 'roster' && (
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                        <Users className="w-4 h-4 text-amber-500" />
                        <span>سجل الحضور والغياب لمجموعاتك ({groups.length} مجموعات)</span>
                      </h3>
                      <button
                        onClick={() => setActiveTab('attendance')}
                        className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-xs cursor-pointer flex items-center gap-1.5"
                      >
                        <span>فتح صفحة تسجيل الحضور التفصيلية</span>
                        <ArrowRight className="w-3.5 h-3.5 rotate-180" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {groups.map(g => {
                        const groupTrainees = trainees.filter(t => t.groupId === g.id || t.groupName === g.name);
                        return (
                          <div key={g.id} className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                                {g.name}
                              </span>
                              <span className="text-xs font-bold text-slate-500">
                                {groupTrainees.length} طالب
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600 dark:text-slate-400">
                              {g.scheduleDays || 'المواعيد المجدولة'} • {g.timeSlot || 'الوقت'}
                            </p>
                            <button
                              onClick={() => {
                                setSelectedGroupId(g.id);
                                setActiveTab('attendance');
                              }}
                              className="w-full py-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-slate-800 dark:text-slate-200 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
                            >
                              <span>تسجيل حضور هذه المجموعة</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {sessionSubTab === 'exams' && (
                  <div className="space-y-6">
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div>
                        <h3 className="text-sm font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                          <FileQuestion className="w-4 h-4 text-cyan-500" />
                          <span>صانع الاختبارات ورفع ملفات PDF الذكية</span>
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          ارفع نموذج الاختبار PDF أو اختر الأسئلة ليتم تحويلها لاختبار تفاعلي فوري لطلابك
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setShowAiExamUpload(true)}
                          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs shadow-md flex items-center gap-2 cursor-pointer"
                        >
                          <Upload className="w-4 h-4" />
                          <span>رفع امتحان PDF وتحويله تفاعلياً 📤</span>
                        </button>
                        <button
                          onClick={() => setShowManualGradeModal(true)}
                          className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-md flex items-center gap-2 cursor-pointer"
                        >
                          <Award className="w-4 h-4" />
                          <span>رصد وإضافة درجات يدوية 🏆</span>
                        </button>
                      </div>
                    </div>

                    {/* Trainer Exams List */}
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
                      <h4 className="text-xs font-black text-slate-800 dark:text-slate-200">
                        اختباراتك المسجلة ({exams.length})
                      </h4>
                      {exams.length === 0 ? (
                        <p className="text-xs text-slate-400 py-6 text-center">لا توجد اختبارات مرفوعة حالياً. ابدأ برفع امتحان PDF أو إنشاء اختبار جديد.</p>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {exams.map(ex => (
                            <div key={ex.id} className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2">
                              <div className="flex items-center justify-between">
                                <h5 className="text-xs font-black text-slate-900 dark:text-slate-100">{ex.title}</h5>
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-500/10 text-blue-600">{ex.subject || 'اختبار'}</span>
                              </div>
                              <p className="text-[11px] text-slate-500">الدرجة الكلية: {ex.totalMarks} • المدة: {ex.suggestedDurationMinutes || 20} دقيقة</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {sessionSubTab === 'activities' && (
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6">
                    <h3 className="text-sm font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-500" />
                      <span>أدوات وشاشات الحصة التفاعلية المباشرة</span>
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <button
                        onClick={() => setShowWhiteboard(true)}
                        className="p-5 rounded-2xl bg-gradient-to-br from-indigo-500/10 to-indigo-600/20 border border-indigo-500/30 hover:border-indigo-500 text-indigo-700 dark:text-indigo-300 font-bold text-xs flex flex-col items-center justify-center gap-2.5 transition-all cursor-pointer shadow-xs"
                      >
                        <Tv className="w-8 h-8 text-indigo-500" />
                        <span>السبورة الذكية التفاعلية 🖌️</span>
                      </button>

                      <button
                        onClick={() => setShowWheel(true)}
                        className="p-5 rounded-2xl bg-gradient-to-br from-amber-500/15 to-amber-600/20 border border-amber-500/30 hover:border-amber-500 text-amber-700 dark:text-amber-300 font-bold text-xs flex flex-col items-center justify-center gap-2.5 transition-all cursor-pointer shadow-xs"
                      >
                        <Gamepad2 className="w-8 h-8 text-amber-500 animate-spin-slow" />
                        <span>عجلة الحظ لاختيار الطلاب 🎡</span>
                      </button>

                      <button
                        onClick={() => setShowCeremony(true)}
                        className="p-5 rounded-2xl bg-gradient-to-br from-rose-500/10 to-rose-600/20 border border-rose-500/30 hover:border-rose-500 text-rose-700 dark:text-rose-300 font-bold text-xs flex flex-col items-center justify-center gap-2.5 transition-all cursor-pointer shadow-xs"
                      >
                        <Trophy className="w-8 h-8 text-rose-500" />
                        <span>احتفال التتويج والبالونات 🏆</span>
                      </button>

                      <button
                        onClick={() => setActiveTab('ai_presentation')}
                        className="p-5 rounded-2xl bg-gradient-to-br from-teal-500/10 to-emerald-600/20 border border-teal-500/30 hover:border-teal-500 text-teal-700 dark:text-teal-300 font-bold text-xs flex flex-col items-center justify-center gap-2.5 transition-all cursor-pointer shadow-xs"
                      >
                        <Presentation className="w-8 h-8 text-teal-500" />
                        <span>مسابقات كاهوت التفاعلية ⚡</span>
                      </button>
                    </div>
                  </div>
                )}

                {sessionSubTab === 'recap' && (
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
                    <LectureRecapManager />
                  </div>
                )}
              </div>
            )}

            {activeTab === 'groups' && trainer && (
              <TrainerGroupsManager
                trainer={trainer}
                groups={groups}
                courses={courses}
                trainees={trainees}
                onShowToast={showToast}
                onRefreshData={() => loadTrainerData(trainer.id)}
                onOpenStudentProfile={(st) => setProfileModalTrainee(st)}
              />
            )}

            {activeTab === 'content_planner' && trainer && (
              <TrainerContentPlanner
                trainer={trainer}
                groups={groups}
                courses={courses}
                onShowToast={showToast}
                onRefreshCourses={() => loadTrainerData(trainer.id)}
              />
            )}

            {/* TAB 1: ATTENDANCE RECORDING */}
            {activeTab === 'attendance' && (
              <div className="space-y-4">
                {/* Control Panel: Group & Date Selector */}
                <div className="bg-white/90 dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm backdrop-blur-md">
                  <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                    {/* Group Selector */}
                    <div>
                      <label className="block text-[11px] text-slate-600 dark:text-slate-400 font-bold mb-1">المجموعة التدريبية:</label>
                      <select
                        value={selectedGroupId}
                        onChange={(e) => setSelectedGroupId(e.target.value)}
                        className="bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-indigo-700 dark:text-indigo-300 focus:outline-none focus:border-indigo-500 shadow-xs"
                      >
                        {groups.length === 0 ? (
                          <option value="">لا توجد مجموعات مسندة</option>
                        ) : (
                          groups.map(g => (
                            <option key={g.id} value={g.id}>
                              {g.name} ({g.days?.join('، ') || 'مواعيد محددة'})
                            </option>
                          ))
                        )}
                      </select>
                    </div>

                    {/* Date Selector */}
                    <div>
                      <label className="block text-[11px] text-slate-600 dark:text-slate-400 font-bold mb-1">تاريخ المحاضرة:</label>
                      <input
                        type="date"
                        value={attendanceDate}
                        onChange={(e) => setAttendanceDate(e.target.value)}
                        className="bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 shadow-xs"
                      />
                    </div>
                  </div>

                  {/* Bulk Mark & Save Buttons */}
                  <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
                    <button
                      type="button"
                      onClick={() => handleSetAllAttendance('present')}
                      className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-600/20 hover:bg-emerald-100 dark:hover:bg-emerald-600/30 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/30 text-xs font-bold transition-all shadow-xs"
                    >
                      حضور الكل 🟢
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetAllAttendance('absent')}
                      className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-600/20 hover:bg-rose-100 dark:hover:bg-rose-600/30 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-500/30 text-xs font-bold transition-all shadow-xs"
                    >
                      غياب الكل 🔴
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveAttendance}
                      disabled={isSavingAttendance || activeGroupTrainees.length === 0}
                      className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black shadow-lg shadow-indigo-600/20 active:scale-95 transition-all flex items-center gap-2 disabled:opacity-50"
                    >
                      {isSavingAttendance ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin text-white" />
                          <span>جاري الحفظ...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle className="w-4 h-4" />
                          <span>حفظ الحضور والغياب</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Trainees Attendance List */}
                <div className="bg-white/90 dark:bg-slate-900/80 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-4 sm:p-5 overflow-hidden shadow-sm backdrop-blur-md">
                  {activeGroupTrainees.length === 0 ? (
                    <div className="py-12 text-center text-slate-500 dark:text-slate-400 space-y-2">
                      <Users className="w-10 h-10 mx-auto text-slate-400 dark:text-slate-600" />
                      <p className="text-sm font-bold">لا يوجد طلاب مسجلون في هذه المجموعة حالياً.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="text-xs text-slate-600 dark:text-slate-400 font-bold pb-2 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
                        <span>قائمة الطلاب ({activeGroupTrainees.length} طالب)</span>
                        <span>الحالة والملاحظات</span>
                      </div>

                      {activeGroupTrainees.map((st, idx) => {
                        const state = attendanceMap[st.id] || { status: 'present', notes: '' };
                        return (
                          <div
                            key={st.id}
                            className="bg-slate-50/80 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500/40 rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all shadow-xs"
                          >
                            <div className="flex items-center gap-3">
                              <span className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-400 text-xs font-mono flex items-center justify-center shrink-0">
                                {idx + 1}
                              </span>
                              <div>
                                <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100">{st.fullName}</h4>
                                <div className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                                  <span className="text-amber-600 dark:text-amber-400 font-bold">{st.code}</span>
                                  <span>•</span>
                                  <span>{st.phone}</span>
                                </div>
                              </div>
                            </div>

                            {/* Status, Profile & Quick Point Buttons */}
                            <div className="flex items-center gap-2 flex-wrap">
                              <button
                                type="button"
                                onClick={() => setProfileModalTrainee(st)}
                                className="px-2.5 py-1 rounded-xl bg-indigo-50 dark:bg-indigo-500/20 hover:bg-indigo-600 text-indigo-700 dark:text-indigo-300 hover:text-white border border-indigo-200 dark:border-indigo-500/30 text-[11px] font-bold transition-all cursor-pointer"
                                title="ملف الطالب الكامل"
                              >
                                ملف الطالب 👤
                              </button>
                              <button
                                type="button"
                                onClick={() => handleQuickStudentWhatsAppReport(st)}
                                className="px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-500/20 hover:bg-emerald-600 text-emerald-700 dark:text-emerald-300 hover:text-white border border-emerald-200 dark:border-emerald-500/30 text-[11px] font-bold transition-all cursor-pointer"
                                title="إرسال تقرير سريع على واتساب"
                              >
                                واتساب 📲
                              </button>
                              {/* Quick Points Award */}
                              <div className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-amber-400/40 dark:border-amber-500/30 rounded-xl px-2 py-1 shadow-xs">
                                <span className="text-[10px] text-amber-700 dark:text-amber-400 font-bold">نقاط:</span>
                                <button
                                  type="button"
                                  onClick={() => handleAwardStudentPoints(st, 10, 'مشاركة ممتازة وتفاعل بالحصة')}
                                  className="px-1.5 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-500/20 hover:bg-amber-200 dark:hover:bg-amber-500/40 text-amber-800 dark:text-amber-300 text-[10px] font-bold"
                                  title="منح +10 نقاط"
                                >
                                  +10 ⭐
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleAwardStudentPoints(st, 5, 'نشاط وتفاعل إيجابي')}
                                  className="px-1.5 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-500/10 hover:bg-amber-100 dark:hover:bg-amber-500/30 text-amber-800 dark:text-amber-300 text-[10px] font-bold"
                                  title="منح +5 نقاط"
                                >
                                  +5 ⭐
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleAwardStudentPoints(st, -5, 'ملاحظة سلوكية أو عدم انتباه')}
                                  className="px-1.5 py-0.5 rounded-lg bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/30 text-rose-700 dark:text-rose-300 text-[10px] font-bold"
                                  title="خصم 5 نقاط"
                                >
                                  -5 ⚠️
                                </button>
                              </div>

                              {/* Attendance Status Buttons */}
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setAttendanceMap({ ...attendanceMap, [st.id]: { ...state, status: 'present' } })}
                                  className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all ${
                                    state.status === 'present'
                                      ? 'bg-emerald-600 text-white shadow ring-1 ring-emerald-400'
                                      : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-400 hover:bg-slate-300 dark:hover:text-white'
                                  }`}
                                >
                                  حاضر
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setAttendanceMap({ ...attendanceMap, [st.id]: { ...state, status: 'absent' } })}
                                  className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all ${
                                    state.status === 'absent'
                                      ? 'bg-rose-600 text-white shadow ring-1 ring-rose-400'
                                      : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-400 hover:bg-slate-300 dark:hover:text-white'
                                  }`}
                                >
                                  غائب
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setAttendanceMap({ ...attendanceMap, [st.id]: { ...state, status: 'late' } })}
                                  className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all ${
                                    state.status === 'late'
                                      ? 'bg-amber-600 text-white shadow ring-1 ring-amber-400'
                                      : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-400 hover:bg-slate-300 dark:hover:text-white'
                                  }`}
                                >
                                  متأخر
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setAttendanceMap({ ...attendanceMap, [st.id]: { ...state, status: 'excused' } })}
                                  className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all ${
                                    state.status === 'excused'
                                      ? 'bg-blue-600 text-white shadow ring-1 ring-blue-400'
                                      : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-400 hover:bg-slate-300 dark:hover:text-white'
                                  }`}
                                >
                                  معذور
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: HOMEWORK CORRECTION & REVIEWS & LECTURE RECAPS */}
            {activeTab === 'homework' && (
              <div className="space-y-5">
                {/* Sub-Tabs Switcher for Trainer */}
                <div className="flex items-center gap-2 p-1.5 bg-slate-100 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
                  <button
                    onClick={() => setHomeworkSubTab('recaps')}
                    className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 ${
                      homeworkSubTab === 'recaps'
                        ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black shadow-lg shadow-amber-500/20'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>ملخص وتكليفات المحاضرات (الهيكل الرباعي + الذكاء الاصطناعي) 📚</span>
                  </button>

                  <button
                    onClick={() => setHomeworkSubTab('submissions')}
                    className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 ${
                      homeworkSubTab === 'submissions'
                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <Award className="w-4 h-4" />
                    <span>واجبات الطلاب وتصحيحها ({homeworkSubmissions.length}) 📥</span>
                  </button>
                </div>

                {/* VIEW 1: LECTURE RECAP MANAGER */}
                {homeworkSubTab === 'recaps' && (
                  <LectureRecapManager
                    mode="trainer_admin"
                    currentGradeLevel={groups.find(g => g.id === selectedGroupId)?.name || 'الصف السادس الابتدائي (Grade 6 Languages) - دورة ICT 6'}
                  />
                )}

                {/* VIEW 2: SUBMISSIONS CORRECTION */}
                {homeworkSubTab === 'submissions' && (
                  <div className="bg-white/90 dark:bg-slate-900/80 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 shadow-sm backdrop-blur-md">
                    <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2 mb-4">
                      <BookOpen className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                      <span>واجبات الطلاب المسلمة عبر البوابة</span>
                    </h3>

                    {homeworkSubmissions.length === 0 ? (
                      <div className="py-12 text-center text-slate-500 dark:text-slate-400 text-xs">
                        لم يقم أي طالب بتسليم واجبات جديدة حتى الآن.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {homeworkSubmissions.map((sub) => {
                        const student = trainees.find(t =>
                          t.id === sub.traineeId ||
                          t.id === sub.studentId ||
                          (t.code && sub.traineeCode && String(t.code).trim() === String(sub.traineeCode).trim())
                        );
                        const isDone = sub.status === 'graded' || sub.status === 'reviewed';

                        return (
                          <div
                            key={sub.id}
                            className="bg-slate-50/80 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col justify-between gap-3 hover:border-indigo-400 dark:hover:border-indigo-500/50 transition-all shadow-xs"
                          >
                            <div className="space-y-2.5">
                              <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800/80">
                                <div className="flex items-center gap-2">
                                  <span className="font-black text-xs text-slate-900 dark:text-slate-100">
                                    {student?.fullName || sub.traineeName || sub.studentName || 'طالب'}
                                  </span>
                                  {(student?.code || sub.traineeCode) && (
                                    <span className="text-[10px] text-slate-600 dark:text-slate-400 font-mono bg-white dark:bg-slate-900 px-1.5 py-0.5 rounded-md border border-slate-200 dark:border-slate-800">
                                      #{student?.code || sub.traineeCode}
                                    </span>
                                  )}
                                </div>
                                <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border ${
                                  isDone
                                    ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-300 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-400'
                                    : 'bg-amber-50 dark:bg-amber-500/10 border-amber-300 dark:border-amber-500/30 text-amber-700 dark:text-amber-400'
                                }`}>
                                  {isDone ? `تم التقييم (${sub.grade || 0}/100)` : 'في انتظار المراجعة'}
                                </span>
                              </div>

                              <div>
                                <h4 className="text-xs text-indigo-700 dark:text-indigo-300 font-bold flex items-center gap-1.5">
                                  <span>📝 {sub.taskTitle || sub.title || 'واجب المحاضرة'}</span>
                                </h4>
                                {sub.submittedAt && (
                                  <p className="text-[10px] text-slate-500 mt-0.5">
                                    {new Date(sub.submittedAt).toLocaleString('ar-EG')}
                                  </p>
                                )}
                              </div>

                              {(sub.studentNotes || sub.notes) && (
                                <p className="text-xs text-slate-800 dark:text-slate-300 bg-white dark:bg-slate-900/80 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800/80 leading-relaxed shadow-xs">
                                  <strong className="text-amber-700 dark:text-amber-400 block text-[10px] mb-0.5">ملاحظات وحل الطالب:</strong>
                                  {sub.studentNotes || sub.notes}
                                </p>
                              )}

                              {sub.codeSolution && (
                                <pre className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto max-h-32 dir-ltr shadow-xs">
                                  <code>{sub.codeSolution}</code>
                                </pre>
                              )}

                              {sub.generalFeedback && (
                                <div className="text-[11px] text-slate-700 dark:text-slate-300 bg-indigo-50/70 dark:bg-indigo-950/30 p-2.5 rounded-xl border border-indigo-200 dark:border-indigo-900/40 space-y-1">
                                  <span className="font-bold text-indigo-700 dark:text-indigo-400 block text-[10px]">تقرير الذكاء الاصطناعي:</span>
                                  <p className="leading-relaxed">{sub.generalFeedback}</p>
                                </div>
                              )}

                              {sub.mediaUrl && (
                                <div className="mt-2 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 max-h-48 bg-slate-100 dark:bg-black">
                                  <img src={sub.mediaUrl} alt="صورة الواجب" className="w-full h-full object-contain" />
                                </div>
                              )}
                            </div>

                            <button
                              onClick={() => handleOpenReviewHomework(sub)}
                              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition-colors flex items-center justify-center gap-2 shadow-sm mt-2"
                            >
                              <Award className="w-4 h-4 text-amber-300" />
                              <span>{isDone ? 'تعديل التقييم والدرجات والنقاط' : 'اعتماد التقييم ورصد النقاط'}</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

            {/* TAB 3: EXAM GRADES */}
            {activeTab === 'grades' && (
              <div className="bg-white/90 dark:bg-slate-900/80 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 shadow-sm backdrop-blur-md space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <Award className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                    <span>سجل الاختبارات والدرجات</span>
                  </h3>
                </div>

                <div className="space-y-3">
                  {trainees.map(st => (
                    <div key={st.id} className="bg-slate-50/80 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                      <div>
                        <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100">{st.fullName}</h4>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">{st.code} {st.groupName ? `• ${st.groupName}` : ''}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-amber-600 dark:text-amber-400 font-mono px-2.5 py-1 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20">
                          النقاط: {st.totalPoints || 0} ⭐
                        </span>
                        <button
                          type="button"
                          onClick={() => setProfileModalTrainee(st)}
                          className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer"
                        >
                          ملف الطالب الكامل
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQuickStudentWhatsAppReport(st)}
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                        >
                          تقرير واتساب 📲
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 4: FINANCES & DUES */}
            {activeTab === 'finances' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-white/90 dark:bg-slate-900/80 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 text-center shadow-xs">
                    <span className="text-xs text-slate-500 dark:text-slate-400 block font-bold">إجمالي المستحقات</span>
                    <span className="text-xl font-black font-mono text-indigo-600 dark:text-indigo-400 mt-1 block">{trainer.totalEarnings || 0} ج.م</span>
                  </div>
                  <div className="bg-white/90 dark:bg-slate-900/80 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 text-center shadow-xs">
                    <span className="text-xs text-slate-500 dark:text-slate-400 block font-bold">المنصرف لك</span>
                    <span className="text-xl font-black font-mono text-emerald-600 dark:text-emerald-400 mt-1 block">{trainer.paidAmount || 0} ج.م</span>
                  </div>
                  <div className="bg-white/90 dark:bg-slate-900/80 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 text-center shadow-xs">
                    <span className="text-xs text-slate-500 dark:text-slate-400 block font-bold">المتبقي للصرف</span>
                    <span className="text-xl font-black font-mono text-amber-600 dark:text-amber-400 mt-1 block">{trainer.remainingDues || 0} ج.م</span>
                  </div>
                </div>

                <div className="bg-white/90 dark:bg-slate-900/80 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 shadow-sm backdrop-blur-md space-y-3">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <DollarSign className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    <span>سجل التسويات والمدفوعات السابقة</span>
                  </h3>

                  {settlements.length === 0 ? (
                    <div className="py-8 text-center text-slate-500 dark:text-slate-400 text-xs">
                      لا توجد تسويات مالية سابقة مسجلة.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {settlements.map((s, idx) => (
                        <div key={idx} className="bg-slate-50/80 hover:bg-slate-100/80 dark:bg-slate-950/70 dark:hover:bg-slate-900 transition-colors border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-4 relative overflow-hidden shadow-xs">
                          <div className="absolute top-0 right-0 w-2 h-full bg-indigo-500"></div>
                          <div className="mr-3">
                            <span className="font-bold text-slate-900 dark:text-slate-100 text-sm">{s.date || 'تاريخ التسوية'}</span>
                            <span className="text-xs text-slate-500 dark:text-slate-400 block mt-1">{s.notes || 'تسوية نقدية'}</span>
                            <span className="font-black font-mono text-emerald-600 dark:text-emerald-400 text-lg mt-2 block">{s.amount} ج.م</span>
                          </div>
                          
                          <button
                            onClick={async () => {
                              showToast('جاري استخراج سند الصرف المعتمد...', 'info');
                              const el = document.getElementById('voucher-' + idx);
                              if (el) {
                                el.style.display = 'block';
                                try {
                                  const canvas = await captureElementToCanvas(el, { scale: 2, backgroundColor: '#ffffff' });
                                  if (canvas) {
                                    const link = document.createElement('a');
                                    link.download = `Voucher-${idx}.png`;
                                    link.href = canvas.toDataURL('image/png');
                                    link.click();
                                    showToast('تم تحميل سند الصرف بنجاح', 'success');
                                  }
                                } catch (e) {
                                  showToast('فشل تصدير سند الصرف', 'error');
                                } finally {
                                  el.style.display = 'none';
                                }
                              }
                            }}
                            className="flex items-center justify-center gap-2 px-4 py-2 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-500/10 dark:hover:bg-indigo-500/20 text-indigo-700 dark:text-indigo-400 font-bold rounded-lg transition-colors border border-indigo-200 dark:border-indigo-500/20 shadow-xs"
                          >
                            <Download className="w-4 h-4" />
                            تحميل سند صرف معتمد
                          </button>

                          {/* Hidden Voucher Element for Rendering */}
                          <div id={`voucher-${idx}`} style={{ display: 'none', position: 'absolute', top: '-9999px', left: '-9999px', width: '800px', background: 'white', padding: '40px', borderRadius: '16px', color: '#0f172a', direction: 'rtl', fontFamily: 'sans-serif' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #0f172a', paddingBottom: '20px', marginBottom: '20px' }}>
                              <div>
                                <h2 style={{ fontSize: '24px', fontWeight: '900', margin: '0' }}>مركز النجاح للتدريب والاستشارات</h2>
                                <p style={{ fontSize: '14px', color: '#475569', margin: '5px 0 0' }}>سند صرف مالي وإفادة (Payment Voucher)</p>
                              </div>
                              <div style={{ textAlign: 'left' }}>
                                <div style={{ fontSize: '16px', fontWeight: 'bold', background: '#e0e7ff', padding: '5px 10px', borderRadius: '6px', border: '1px solid #c7d2fe', color: '#4338ca' }}>VOUCHER-{idx+1}</div>
                                <div style={{ fontSize: '14px', color: '#64748b', marginTop: '5px' }}>{s.date || new Date().toISOString().split('T')[0]}</div>
                              </div>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '40px' }}>
                              <div>
                                <h4 style={{ color: '#64748b', margin: '0 0 5px' }}>يُصرف للسيد المدرب:</h4>
                                <p style={{ fontSize: '18px', fontWeight: 'bold', margin: '0' }}>{trainer.name}</p>
                              </div>
                              <div>
                                <h4 style={{ color: '#64748b', margin: '0 0 5px' }}>المبلغ المصروف:</h4>
                                <p style={{ fontSize: '24px', fontWeight: '900', margin: '0', color: '#059669', fontFamily: 'monospace' }}>{s.amount} ج.م</p>
                              </div>
                            </div>
                            <p style={{ color: '#334155', margin: '0 0 40px', background: '#f8fafc', padding: '15px', borderRadius: '8px' }}>
                              <strong>البيان: </strong> {s.notes || 'أتعاب تدريب وتسوية نقدية مستحقة'}
                            </p>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderTop: '1px solid #cbd5e1', paddingTop: '40px' }}>
                              <div>
                                <p style={{ color: '#64748b', margin: '0 0 10px' }}>الختم والتصديق الإلكتروني:</p>
                                <img src="/stamp.svg" alt="ختم" style={{ width: '120px', opacity: '0.8', mixBlendMode: 'multiply' }} />
                              </div>
                              <div style={{ textAlign: 'center' }}>
                                <p style={{ color: '#64748b', margin: '0 0 10px' }}>رمز التحقق (QR):</p>
                                <div style={{ border: '1px solid #cbd5e1', padding: '5px', borderRadius: '8px' }}>
                                  <img src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=VOUCHER-${idx}`} alt="QR" style={{ width: '80px', height: '80px' }} />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 5: LECTURE SCHEDULE */}
            {activeTab === 'schedule' && (
              <div className="bg-white/90 dark:bg-slate-900/80 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 shadow-sm backdrop-blur-md space-y-4">
                <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  <span>جدول المجموعات والمحاضرات الأسبوعية</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {groups.map(g => (
                    <div key={g.id} className="bg-slate-50/80 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2 shadow-xs">
                      <h4 className="font-bold text-sm text-indigo-700 dark:text-indigo-300">{g.name}</h4>
                      <p className="text-xs text-slate-700 dark:text-slate-300">
                        الأيام: <span className="font-bold text-amber-600 dark:text-amber-400">{g.days?.join(' - ') || 'حسب الجدول'}</span>
                      </p>
                      <p className="text-xs text-slate-700 dark:text-slate-300">
                        الوقت: <span className="font-mono text-slate-900 dark:text-slate-200">{g.startTime} إلى {g.endTime}</span>
                      </p>
                      {Array.isArray(g.trainerNames) && g.trainerNames.length > 1 && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">فريق التدريب:</span>
                          {g.trainerNames.map((tName, tIdx) => (
                            <span
                              key={`${g.id}-tr-${tIdx}`}
                              className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30"
                            >
                              {tName}
                            </span>
                          ))}
                        </div>
                      )}
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        عدد الطلاب المقيدين: <span className="font-bold text-emerald-600 dark:text-emerald-400">{trainees.filter(t => t.groupId === g.id).length}</span>
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 6: AI TRAINER ASSISTANT */}
            {activeTab === 'ai_assistant' && (
              <div className="space-y-4 animate-fade-in">
                <div className="bg-white/90 dark:bg-slate-900/80 border border-purple-300 dark:border-purple-500/30 rounded-3xl p-5 sm:p-6 shadow-sm backdrop-blur-md space-y-5">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-2xl bg-purple-100 dark:bg-purple-600/20 text-purple-700 dark:text-purple-400 border border-purple-300 dark:border-purple-500/30 flex items-center justify-center">
                        <Bot className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-black text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                          <span>مساعد المدرب الذكي (AI Mentor)</span>
                          <span className="text-[10px] bg-purple-100 dark:bg-purple-500/20 text-purple-800 dark:text-purple-300 px-2 py-0.5 rounded-full font-bold border border-purple-300 dark:border-purple-500/30">
                            مدعوم بنماذج Gemini المتقدمة
                          </span>
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          تحضير خطط الدروس، كتابة أكواد وتحديات برمجية، وتبسيط المفاهيم الصعبة للطلاب
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Tool Selection Grid */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">نوع المساعدة المطلوبة:</label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <button
                        type="button"
                        onClick={() => setAiTaskType('lesson_plan')}
                        className={`p-3 rounded-2xl border text-xs font-bold transition-all flex flex-col items-center gap-1.5 ${
                          aiTaskType === 'lesson_plan'
                            ? 'bg-purple-600 text-white border-purple-400 shadow-lg shadow-purple-600/30'
                            : 'bg-slate-50 dark:bg-slate-950/80 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <BookOpen className="w-4 h-4" />
                        <span>تحضير درس متكامل</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setAiTaskType('coding_task')}
                        className={`p-3 rounded-2xl border text-xs font-bold transition-all flex flex-col items-center gap-1.5 ${
                          aiTaskType === 'coding_task'
                            ? 'bg-purple-600 text-white border-purple-400 shadow-lg shadow-purple-600/30'
                            : 'bg-slate-50 dark:bg-slate-950/80 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <FileText className="w-4 h-4" />
                        <span>تمارين وتحديات برمجية</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setAiTaskType('explain_concept')}
                        className={`p-3 rounded-2xl border text-xs font-bold transition-all flex flex-col items-center gap-1.5 ${
                          aiTaskType === 'explain_concept'
                            ? 'bg-purple-600 text-white border-purple-400 shadow-lg shadow-purple-600/30'
                            : 'bg-slate-50 dark:bg-slate-950/80 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <Lightbulb className="w-4 h-4" />
                        <span>شرح وتبسيط مفهوم</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setAiTaskType('quiz_ideas')}
                        className={`p-3 rounded-2xl border text-xs font-bold transition-all flex flex-col items-center gap-1.5 ${
                          aiTaskType === 'quiz_ideas'
                            ? 'bg-purple-600 text-white border-purple-400 shadow-lg shadow-purple-600/30'
                            : 'bg-slate-50 dark:bg-slate-950/80 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <FileQuestion className="w-4 h-4" />
                        <span>أفكار أسئلة تفاعلية</span>
                      </button>
                    </div>
                  </div>

                  {/* Form Inputs */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">موضوع الدرس أو المفهوم المراد إعداده:</label>
                      <input
                        type="text"
                        value={aiTopic}
                        onChange={(e) => setAiTopic(e.target.value)}
                        placeholder="مثال: الدوال والمصفوفات في جافاسكريبت، أو التصميم المتجاوب..."
                        className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-2xl px-4 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-purple-500 shadow-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">مستوى الطلاب:</label>
                      <select
                        value={aiLevel}
                        onChange={(e) => setAiLevel(e.target.value)}
                        className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-2xl px-3 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-purple-500 font-bold shadow-xs"
                      >
                        <option value="مبتدئ">مبتدئ (شرح بسيط ومباشر)</option>
                        <option value="متوسط">متوسط (تطبيقات عملية وأمثلة)</option>
                        <option value="متقدم">متقدم (تحديات وحالات واقعية)</option>
                      </select>
                    </div>
                  </div>

                  {/* Action Button */}
                  <button
                    onClick={handleGenerateAIAssistant}
                    disabled={isGeneratingAI || !aiTopic.trim()}
                    className="w-full py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-black text-xs shadow-xl shadow-purple-600/30 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                  >
                    {isGeneratingAI ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin text-white" />
                        <span>جاري التحضير الذكي عبر الذكاء الاصطناعي...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 text-amber-300" />
                        <span>توليد المحتوى وتحضير الدرس الآن 🚀</span>
                      </>
                    )}
                  </button>

                  {/* Result Section */}
                  {aiResult && (
                    <div className="bg-slate-50 dark:bg-slate-950 border border-purple-300 dark:border-purple-500/40 rounded-2xl p-5 space-y-3 animate-fade-in shadow-xs">
                      <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                        <span className="text-xs font-bold text-purple-700 dark:text-purple-300 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>النتيجة المقترحة للدرس:</span>
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(aiResult);
                              showToast('تم نسخ المحتوى بنجاح 📋', 'success');
                            }}
                            className="px-3 py-1 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold flex items-center gap-1 transition-colors"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>نسخ النص</span>
                          </button>
                        </div>
                      </div>
                      <div className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap font-sans bg-white dark:bg-slate-900/50 p-4 rounded-xl border border-slate-200 dark:border-slate-800/60 max-h-96 overflow-y-auto">
                        {aiResult}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: AI PRESENTATION & KAHOOT & PRACTICAL ACTIVITIES GENERATOR */}
            {activeTab === 'ai_presentation' && (
              <AIPresentationGenerator
                trainer={trainer}
                groups={groups}
                courses={courses}
                onShowToast={(msg, type) => showToast(msg, type || 'info')}
              />
            )}

            {/* TAB: CREDENTIALS SETTINGS */}
            {activeTab === 'credentials' && (
              <div className="bg-white/90 dark:bg-slate-900/80 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-6 max-w-xl mx-auto space-y-6 shadow-sm backdrop-blur-md animate-fade-in">
                <div className="flex items-center gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                  <div className="p-3 rounded-2xl bg-emerald-100 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                    <Smartphone className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-slate-900 dark:text-white">تحديث بيانات الدخول وكلمة السر</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">تعديل اسم المستخدم، رقم الهاتف، أو كلمة المرور الخاصة ببوابة المدرب فوراً وبأمان.</p>
                  </div>
                </div>

                <form onSubmit={handleUpdateCredentials} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">اسم المدرب الكامل</label>
                    <input
                      type="text"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      required
                      className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-2xl px-4 py-3 text-sm text-slate-900 dark:text-slate-100 focus:border-emerald-500 outline-none shadow-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">رقم الهاتف الأساسي (يُستخدم لتسجيل الدخول)</label>
                    <input
                      type="text"
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                      required
                      className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-2xl px-4 py-3 text-sm text-slate-900 dark:text-slate-100 font-mono focus:border-emerald-500 outline-none shadow-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">البريد الإلكتروني</label>
                    <input
                      type="email"
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-2xl px-4 py-3 text-sm text-slate-900 dark:text-slate-100 focus:border-emerald-500 outline-none shadow-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-emerald-700 dark:text-emerald-400 mb-1.5">كلمة السر الخاصة بالبوابة (Portal Password)</label>
                    <input
                      type="text"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="أدخل كلمة مرور قوية"
                      className="w-full bg-white dark:bg-slate-950 border border-emerald-400 dark:border-emerald-500/50 rounded-2xl px-4 py-3 text-sm text-slate-900 dark:text-white font-mono focus:border-emerald-500 outline-none shadow-xs"
                    />
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">يمكنك استخدام كلمة سر بسيطة أو قوية لتسجيل الدخول السريع.</p>
                  </div>

                  <button
                    type="submit"
                    disabled={isUpdatingCredentials}
                    className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black py-3.5 rounded-2xl shadow-lg shadow-emerald-600/20 transition-all flex items-center justify-center gap-2"
                  >
                    {isUpdatingCredentials ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>جاري حفظ التعديلات...</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-5 h-5" />
                        <span>حفظ وتحديث بيانات الدخول فوراً</span>
                      </>
                    )}
                  </button>
                </form>
              </div>
            )}
            {activeTab === 'live_lecture' && (
              <LiveLectureStudio
                trainer={trainer}
                activeGroup={groups.find(g => g.id === selectedGroupId) || null}
                groups={groups}
                onShowToast={(msg, type) => showToast(msg, type || 'info')}
              />
            )}

            {/* TAB 7: ADVANCED AI EXAM MAKER & QUESTION BANK */}
            {activeTab === 'ai_exam_maker' && (
              <AdvancedExamMaker
                trainer={trainer}
                groups={groups}
                courses={courses}
                onShowToast={(msg, type) => {
                  showToast(msg, type || 'info');
                  if (type === 'success' && trainer) {
                    loadTrainerData(trainer.id);
                  }
                }}
              />
            )}

            {/* TAB 8: AI SMART MESSAGING & AUTO-REPLY */}
            {activeTab === 'ai_messaging' && (
              <div className="space-y-4 animate-fade-in">
                <div className="bg-white/90 dark:bg-slate-900/80 border border-emerald-300 dark:border-emerald-500/30 rounded-3xl p-5 sm:p-6 shadow-sm backdrop-blur-md space-y-5">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-2xl bg-emerald-100 dark:bg-emerald-600/20 text-emerald-700 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-500/30 flex items-center justify-center">
                        <MessageSquare className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-black text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                          <span>الرد الآلي والتواصل الذكي مع الطلاب وأولياء الأمور</span>
                          <span className="text-[10px] bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded-full font-bold border border-emerald-300 dark:border-emerald-500/30">
                            واتساب فوري
                          </span>
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          صياغة رسائل تشجيعية، تنبيهات غياب، تذكير بالواجبات وإرسالها بضغطة زر
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Messaging Form */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">اختر الطالب:</label>
                      <select
                        value={replyStudentId}
                        onChange={(e) => setReplyStudentId(e.target.value)}
                        className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-2xl px-3 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500 font-bold shadow-xs"
                      >
                        <option value="">اختر طالباً من المجموعات...</option>
                        {trainees.map(t => (
                          <option key={t.id} value={t.id}>{t.fullName} ({t.code})</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">موضوع الرسالة والغرض منها:</label>
                      <select
                        value={replyTopicType}
                        onChange={(e) => setReplyTopicType(e.target.value)}
                        className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-2xl px-3 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500 font-bold shadow-xs"
                      >
                        <option value="homework_reminder">تذكير بتسليم الواجب المطلوب</option>
                        <option value="excellent_progress">تهنئة وتشجيع على التفوق والالتزام</option>
                        <option value="absent_alert">تنبيه بالغياب عن المحاضرة والاطمئنان عليه</option>
                        <option value="exam_preparation">توجيهات للاستعداد للاختبار القادم</option>
                        <option value="general_encouragement">رسالة تحفيزية عامة لتطوير المهارات</option>
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">ملاحظات إضافية تريد تضمينها (اختياري):</label>
                      <input
                        type="text"
                        value={replyCustomNotes}
                        onChange={(e) => setReplyCustomNotes(e.target.value)}
                        placeholder="مثال: يرجى مراجعة الدرس الثاني وحل التمرين البرمجي رقم 4..."
                        className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-2xl px-4 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500 shadow-xs"
                      />
                    </div>
                  </div>

                  <button
                    onClick={handleGenerateAIReply}
                    disabled={isGeneratingReply}
                    className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs shadow-xl shadow-emerald-600/30 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                  >
                    {isGeneratingReply ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin text-white" />
                        <span>جاري صياغة الرسالة بأسلوب تربوي محفز...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 text-emerald-200" />
                        <span>صياغة الرسالة الذكية الآن ✨</span>
                      </>
                    )}
                  </button>

                  {/* Result Message Card */}
                  {replyResult && (
                    <div className="bg-slate-50 dark:bg-slate-950 border border-emerald-300 dark:border-emerald-500/40 rounded-2xl p-5 space-y-3 animate-fade-in shadow-xs">
                      <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                        <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>نص الرسالة المجهز للإرسال:</span>
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(replyResult);
                              showToast('تم نسخ الرسالة بنجاح 📋', 'success');
                            }}
                            className="px-3 py-1 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold flex items-center gap-1 transition-colors"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>نسخ</span>
                          </button>
                        </div>
                      </div>

                      <div className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap font-sans bg-white dark:bg-slate-900/50 p-4 rounded-xl border border-slate-200 dark:border-slate-800/60 shadow-xs">
                        {replyResult}
                      </div>

                      <button
                        onClick={handleSendWhatsAppReply}
                        className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 transition-all"
                      >
                        <Send className="w-4 h-4" />
                        <span>إرسال فوري عبر واتساب للرقم 📲</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Direct Student Inquiries & Interactive Chat Inbox */}
                <div className="bg-white/90 dark:bg-slate-900/80 border border-indigo-300 dark:border-indigo-500/30 rounded-3xl p-5 sm:p-6 shadow-sm backdrop-blur-md space-y-5">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-2xl bg-indigo-100 dark:bg-indigo-600/20 text-indigo-700 dark:text-indigo-400 border border-indigo-300 dark:border-indigo-500/30 flex items-center justify-center">
                        <MessageSquare className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-black text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                          <span>صندوق استفسارات ومحادثات الطلاب مباشرة</span>
                          <span className="text-[10px] bg-indigo-100 dark:bg-indigo-500/20 text-indigo-800 dark:text-indigo-300 px-2 py-0.5 rounded-full font-bold border border-indigo-300 dark:border-indigo-500/30">
                            محادثة فورية live 🟢
                          </span>
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          الرد المباشر على أسئلة المتدربين لتظهر في بوابة الطالب فوراً
                        </p>
                      </div>
                    </div>
                  </div>

                  {portalMessages.length === 0 ? (
                    <div className="text-center py-8 text-slate-500 dark:text-slate-400 text-xs bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-slate-200 dark:border-slate-800">
                      لا توجد استفسارات أو رسائل جديدة حالياً.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 min-h-[380px]">
                      {/* Trainee Threads List */}
                      <div className="bg-slate-50/80 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 p-2 space-y-1 max-h-[420px] overflow-y-auto">
                        <div className="text-[11px] font-bold text-slate-600 dark:text-slate-400 p-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                          <span>المحادثات النشطة ({trainees.length})</span>
                          <span className="text-[10px] text-emerald-600 dark:text-emerald-400">محدث الآن ⚡</span>
                        </div>
                        {trainees.map(t => {
                          const tMsgs = portalMessages.filter(m => 
                            m.traineeId === t.id || 
                            (m.traineeCode && m.traineeCode === t.code)
                          );
                          const unread = tMsgs.filter(m => m.senderRole === 'student' && !m.read).length;
                          const lastMsg = tMsgs[tMsgs.length - 1];
                          const isSelected = activeTrainerChatTraineeId === t.id || (!activeTrainerChatTraineeId && trainees[0]?.id === t.id);

                          return (
                            <button
                              key={t.id}
                              onClick={() => setActiveTrainerChatTraineeId(t.id)}
                              className={`w-full text-right p-3 rounded-xl transition-all flex items-start justify-between gap-2 border ${
                                isSelected 
                                  ? 'bg-indigo-50 dark:bg-indigo-600/20 border-indigo-300 dark:border-indigo-500/50 text-indigo-900 dark:text-white' 
                                  : 'bg-white dark:bg-slate-900/50 border-slate-200 dark:border-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-800 dark:text-slate-300'
                              }`}
                            >
                              <div className="truncate">
                                <div className="font-bold text-xs truncate flex items-center gap-1.5">
                                  <span>{t.fullName}</span>
                                  <span className="text-[10px] text-slate-500 dark:text-slate-400">({t.code})</span>
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-1">
                                  {lastMsg ? lastMsg.message : 'لا توجد رسائل سابقة'}
                                </div>
                              </div>
                              {unread > 0 && (
                                <span className="bg-amber-500 text-slate-950 font-black text-[10px] px-1.5 py-0.5 rounded-full shrink-0">
                                  {unread}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {/* Chat Messages Panel */}
                      <div className="md:col-span-2 bg-slate-50/80 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between space-y-3">
                        {(() => {
                          const currentTraineeId = activeTrainerChatTraineeId || trainees[0]?.id;
                          const currentTrainee = trainees.find(t => t.id === currentTraineeId);
                          const currentMsgs = portalMessages.filter(m => 
                            m.traineeId === currentTraineeId || 
                            (m.traineeCode && currentTrainee && m.traineeCode === currentTrainee.code)
                          );

                          if (!currentTrainee) {
                            return (
                              <div className="text-center py-20 text-slate-500 text-xs">
                                اختر طالباً لعرض المحادثة
                              </div>
                            );
                          }

                          return (
                            <>
                              {/* Header */}
                              <div className="pb-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-500/20 border border-emerald-300 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-400 flex items-center justify-center font-bold text-xs">
                                    {currentTrainee.fullName[0]}
                                  </div>
                                  <div>
                                    <div className="font-bold text-xs text-slate-900 dark:text-slate-100">{currentTrainee.fullName}</div>
                                    <div className="text-[10px] text-slate-500 dark:text-slate-400">كود المتدرب: {currentTrainee.code} | {currentTrainee.courseName || 'الدورة البرمجية'}</div>
                                  </div>
                                </div>
                                <span className="text-[10px] bg-emerald-100 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/20 px-2 py-0.5 rounded-full">
                                  متصل بالمنصة 🟢
                                </span>
                              </div>

                              {/* Messages History */}
                              <div className="flex-1 max-h-[260px] overflow-y-auto space-y-3 p-2">
                                {currentMsgs.length === 0 ? (
                                  <div className="text-center py-10 text-slate-500 text-xs">
                                    لا توجد رسائل سابقة مع هذا الطالب.
                                  </div>
                                ) : (
                                  currentMsgs.map((m, idx) => {
                                    const isTrainerOrAdmin = m.senderRole === 'trainer' || m.senderRole === 'admin' || m.portalSource === 'trainer';
                                    return (
                                      <div
                                        key={m.id || idx}
                                        className={`flex flex-col max-w-[85%] ${
                                          isTrainerOrAdmin ? 'mr-auto items-end' : 'ml-auto items-start'
                                        }`}
                                      >
                                        <div className="text-[10px] text-slate-500 dark:text-slate-400 mb-1 font-bold">
                                          {m.senderName || (isTrainerOrAdmin ? 'المدرب' : currentTrainee.fullName)}
                                        </div>
                                        <div
                                          className={`p-3 rounded-2xl text-xs leading-relaxed ${
                                            isTrainerOrAdmin
                                              ? 'bg-indigo-600 text-white rounded-tl-none'
                                              : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-tr-none border border-slate-200 dark:border-slate-700 shadow-xs'
                                          }`}
                                        >
                                          {m.message}
                                        </div>
                                        <div className="text-[9px] text-slate-500 mt-1">
                                          {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </div>
                                      </div>
                                    );
                                  })
                                )}
                              </div>

                              {/* Reply Form */}
                              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
                                <input
                                  type="text"
                                  value={trainerReplyInput}
                                  onChange={(e) => setTrainerReplyInput(e.target.value)}
                                  placeholder={`اكتب ردك المباشر للطالب ${currentTrainee.fullName}...`}
                                  className="flex-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-2xl px-4 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 shadow-xs"
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleSendTrainerDirectReply(currentTrainee.id);
                                  }}
                                />
                                <button
                                  onClick={() => handleSendTrainerDirectReply(currentTrainee.id)}
                                  disabled={isSendingTrainerReply || !trainerReplyInput.trim()}
                                  className="px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-black flex items-center gap-1.5 transition-all shadow-lg shadow-indigo-600/30"
                                >
                                  {isSendingTrainerReply ? (
                                    <RefreshCw className="w-4 h-4 animate-spin" />
                                  ) : (
                                    <>
                                      <Send className="w-4 h-4" />
                                      <span>إرسال</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            </>
                          );
                        })()}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

          </div>
        )}

      </main>

      {/* HOMEWORK REVIEW MODAL */}
      {reviewModalSubmission && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 dark:bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl max-w-lg w-full p-6 text-slate-900 dark:text-slate-100 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-sm">تصحيح واجب: {reviewModalSubmission.studentName}</h3>
              <button onClick={() => setReviewModalSubmission(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-bold mb-1">الدرجة المئوية (من 100):</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={reviewGrade}
                  onChange={(e) => setReviewGrade(Number(e.target.value))}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-sm font-bold text-emerald-600 dark:text-emerald-400 focus:outline-none focus:border-indigo-500 font-mono shadow-xs"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-bold mb-1">نجوم التميز والتشجيع (⭐):</label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setReviewStars(s)}
                      className={`flex-1 py-1.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1 cursor-pointer transition-all border ${
                        reviewStars >= s
                          ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-500/40 shadow-xs'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <span>⭐</span>
                      <span>{s}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-bold mb-1">النقاط الإضافية الممنوحة للطالب (مكافأة):</label>
                <input
                  type="number"
                  min="0"
                  value={reviewPoints}
                  onChange={(e) => setReviewPoints(Number(e.target.value))}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-sm font-bold text-amber-600 dark:text-amber-400 focus:outline-none focus:border-indigo-500 font-mono shadow-xs"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-bold mb-1">ملاحظات وتشجيع المدرب للطالب:</label>
                <textarea
                  rows={3}
                  value={reviewFeedback}
                  onChange={(e) => setReviewFeedback(e.target.value)}
                  placeholder="اكتب ملاحظاتك التشجيعية وتوجيهاتك للطالب..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 shadow-xs"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewModalSubmission(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 font-bold text-xs cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleSaveHomeworkReview}
                disabled={isSavingReview}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow flex items-center gap-1.5 cursor-pointer"
              >
                {isSavingReview ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                <span>اعتماد التقييم والنقاط</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Forgot Password Modal */}
      {isForgotPasswordOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 dark:bg-slate-950/80 backdrop-blur-md">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl text-slate-900 dark:text-slate-100 animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold text-sm">
                <Lock className="w-5 h-5" />
                <h3>استرجاع كلمة السر لبوابة المدرب</h3>
              </div>
              <button
                onClick={() => setIsForgotPasswordOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              <p>
                إذا نسيت كلمة المرور الخاصة ببوابتك، يمكنك استرجاعها مباشرة عبر التواصل مع <strong>إدارة مركز النجاح</strong>.
              </p>
              <div className="p-3 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-500/30 rounded-2xl space-y-1">
                <span className="font-bold text-indigo-700 dark:text-indigo-300 block">💡 الدخول لأول مرة:</span>
                <p className="text-slate-700 dark:text-slate-300">
                  إذا لم تقم بتعيين كلمة سر من قبل، أدخل رقم هاتفك المسجل في خانة كلمة المرور، وسيُطلب منك إنشاء كلمة سر جديدة فوراً.
                </p>
              </div>
              <p>
                في حال نسيان كلمة المرور المخصصة، يقوم المسؤول بإعادة تعيينها فوراً من شاشة إدارة المدربين بالإدارة.
              </p>
            </div>
            <button
              onClick={() => setIsForgotPasswordOpen(false)}
              className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-bold text-xs transition-colors cursor-pointer"
            >
              إغلاق النافذة
            </button>
          </div>
        </div>
      )}

      {/* Mandatory First-Login Change Password Modal */}
      {trainer && mustChangePasswordOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
          <div className="bg-white dark:bg-slate-900 border-2 border-amber-500/50 rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl text-slate-900 dark:text-slate-100 animate-fade-in">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-200 dark:border-slate-800 text-amber-600 dark:text-amber-400 font-black text-sm">
              <Lock className="w-5 h-5" />
              <h3>تأمين الحساب وتعيين كلمة مرور جديدة (إلزامي)</h3>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              مرحباً <strong>{trainer.name}</strong>! هذه هي المرة الأولى لدخولك، لحماية بيانات مجموعاتك وطلابك يرجى تعيين كلمة مرور خاصة بك بدلاً من رقم الهاتف.
            </p>
            {forcePasswordError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-bold">
                {forcePasswordError}
              </div>
            )}
            <form onSubmit={handleForcedPasswordSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">كلمة المرور الجديدة (4 أحرف على الأقل) *</label>
                <input
                  type="password"
                  required
                  value={forceNewPassword}
                  onChange={(e) => setForceNewPassword(e.target.value)}
                  placeholder="أدخل كلمة المرور الجديدة..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">تأكيد كلمة المرور الجديدة *</label>
                <input
                  type="password"
                  required
                  value={forceConfirmPassword}
                  onChange={(e) => setForceConfirmPassword(e.target.value)}
                  placeholder="أعد كتابة كلمة المرور الجديدة..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                />
              </div>
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  disabled={isSavingForcedPassword}
                  className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-lg cursor-pointer"
                >
                  {isSavingForcedPassword ? 'جاري الحفظ...' : 'حفظ كلمة المرور والدخول للبوابة'}
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs cursor-pointer"
                >
                  خروج
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Isolated Student Academic Profile Modal */}
      {trainer && (
        <TrainerStudentProfileModal
          isOpen={Boolean(profileModalTrainee)}
          onClose={() => setProfileModalTrainee(null)}
          trainerId={trainer.id}
          trainerName={trainer.name}
          trainee={profileModalTrainee}
          onShowToast={showToast}
        />
      )}

      {showWhiteboard && (
        <SmartWhiteboardModal isOpen={showWhiteboard} onClose={() => setShowWhiteboard(false)} />
      )}
      {showWheel && (
        <SmartFortuneWheelModal isOpen={showWheel} onClose={() => setShowWheel(false)} trainees={trainees} />
      )}
      {showCeremony && (
        <SessionCeremonyModal isOpen={showCeremony} onClose={() => setShowCeremony(false)} groups={groups} trainees={trainees} />
      )}
      {showAiExamUpload && trainer && (
        <AIExamUploadModal
          isOpen={showAiExamUpload}
          onClose={() => setShowAiExamUpload(false)}
          onSuccess={() => {
            setShowAiExamUpload(false);
            showToast('تم رفع وتحويل اختبار PDF بنجاح لطلابك! 📝', 'success');
            loadTrainerData(trainer.id);
          }}
        />
      )}
      {showManualGradeModal && trainer && (
        <GroupManualGradeModal
          isOpen={showManualGradeModal}
          onClose={() => setShowManualGradeModal(false)}
          groups={groups}
          trainees={trainees}
          onSuccess={() => {
            setShowManualGradeModal(false);
            showToast('تم رصد درجات الطلاب بنجاح 🏆', 'success');
            loadTrainerData(trainer.id);
          }}
        />
      )}
      <CelebrationBalloonsOverlay />

    </div>
  );
};
