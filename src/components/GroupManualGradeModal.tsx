import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Users,
  Award,
  CheckCircle2,
  AlertCircle,
  Save,
  Trophy,
  Star,
  Search,
  BookOpen,
  Plus,
  Flame,
  Check,
  Zap,
  Medal,
  ChevronDown,
  Printer,
  Edit2,
  Maximize2,
  Minimize2
} from 'lucide-react';
import { Course, Group, Trainee, Exam, ExamResult } from '../types';
import { api } from '../services/api';
import { useCenter } from '../context/CenterContext';
import { buildA4CertificateStandaloneHtml, printBatchCertificatesAsA4Pdf, CERTIFICATE_LIGHT_THEMES, CertificateThemeId } from '../utils/certificatePrintHelper';
import { buildExamCertificateText } from '../utils/certificateHelpers';
import { getEffectiveCenterLogo, getResolvedTraineePhoto } from '../utils/centerLogo';
import { audioService } from '../services/audioService';
import { buildStructuredGroupOptgroups } from '../utils/groupHierarchy';

interface GroupManualGradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  courses: Course[];
  groups: Group[];
  trainees: Trainee[];
  exams: Exam[];
  initialCourseId?: string;
  initialGroupId?: string;
  initialExamId?: string;
  onGradesSaved?: (savedExamId?: string) => void;
  onIssueCertificate?: (trainee: Trainee, examInfo: { title: string; score: number; totalMarks: number; rank: number; courseName: string; groupName: string }) => void;
}

interface StudentGradeRow {
  traineeId: string;
  traineeCode: string;
  traineeName: string;
  traineePhoto?: string;
  attendanceStatus: 'present' | 'absent' | 'excused';
  score: number | string;
  notes: string;
}

export const GroupManualGradeModal: React.FC<GroupManualGradeModalProps> = ({
  isOpen,
  onClose,
  courses,
  groups,
  trainees,
  exams,
  initialCourseId,
  initialGroupId,
  initialExamId,
  onGradesSaved,
  onIssueCertificate
}) => {
  const { showToast, setPrintData, settings, trainers } = useCenter();
  // Course, Group, and Exam selections
  const [selectedCourseId, setSelectedCourseId] = useState<string>(initialCourseId || courses[0]?.id || '');
  const [selectedGroupId, setSelectedGroupId] = useState<string>(initialGroupId || '');
  const [selectedExamId, setSelectedExamId] = useState<string>(initialExamId || '');
  const [customExamTitle, setCustomExamTitle] = useState<string>('تقييم أعمال السنة والاختبار الورقي');
  const [totalMarks, setTotalMarks] = useState<number>(100);
  const [passingMarks, setPassingMarks] = useState<number>(60);
  const [isEditingExistingMeta, setIsEditingExistingMeta] = useState<boolean>(false);
  const [searchStudent, setSearchStudent] = useState<string>('');

  // Table rows
  const [gradeRows, setGradeRows] = useState<StudentGradeRow[]>([]);
  const userEditsRef = React.useRef<Record<string, { score: number | string; attendanceStatus: 'present' | 'absent' | 'excused'; notes: string }>>({});
  const lastLoadedGroupExamRef = React.useRef<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isLoadingExisting, setIsLoadingExisting] = useState<boolean>(false);
  const [batchCertTheme, setBatchCertTheme] = useState<CertificateThemeId>('royal_gold');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Sync initial props when modal opens
  useEffect(() => {
    if (!isOpen) return;
    if (initialGroupId) {
      setSelectedGroupId(initialGroupId);
      const g = groups.find(gr => gr.id === initialGroupId);
      if (g?.courseId) setSelectedCourseId(g.courseId);
    } else if (initialCourseId) {
      setSelectedCourseId(initialCourseId);
    } else if (!selectedCourseId && courses[0]?.id) {
      setSelectedCourseId(courses[0].id);
    }

    if (initialExamId) {
      setSelectedExamId(initialExamId);
      const ex = exams.find(e => e.id === initialExamId);
      if (ex) {
        setCustomExamTitle(ex.title || '');
        setTotalMarks(ex.totalMarks || 100);
        setPassingMarks(ex.passingMarks || 60);
        if (ex.courseId) setSelectedCourseId(ex.courseId);
        if (ex.groupId && !initialGroupId) setSelectedGroupId(ex.groupId);
      }
    }
    setIsEditingExistingMeta(false);
  }, [isOpen, initialCourseId, initialGroupId, initialExamId]);

  // Filter groups for selected course
  const availableGroups = useMemo(() => {
    return groups.filter(g => !selectedCourseId || g.courseId === selectedCourseId);
  }, [groups, selectedCourseId]);

  // Set default group when available groups change
  useEffect(() => {
    if (availableGroups.length > 0 && (!selectedGroupId || !availableGroups.find(g => g.id === selectedGroupId))) {
      setSelectedGroupId(availableGroups[0].id);
    }
  }, [availableGroups, selectedGroupId]);

  // Prioritize exams belonging to this group, then course exams
  const availableExams = useMemo(() => {
    const filtered = exams.filter(e =>
      (!selectedCourseId || e.courseId === selectedCourseId || e.groupId === selectedGroupId)
    );
    return [...filtered].sort((a, b) => {
      const aMatch = a.groupId === selectedGroupId ? 1 : 0;
      const bMatch = b.groupId === selectedGroupId ? 1 : 0;
      if (bMatch !== aMatch) return bMatch - aMatch;
      return String(b.createdAt || b.examDate || '').localeCompare(String(a.createdAt || a.examDate || ''));
    });
  }, [exams, selectedCourseId, selectedGroupId]);

  // Populate grade rows safely without wiping user's typed scores
  useEffect(() => {
    if (!isOpen || !selectedGroupId) {
      if (!selectedGroupId) setGradeRows([]);
      return;
    }

    const currentKey = `${selectedGroupId}-${selectedExamId}`;
    const isDifferentGroupOrExam = lastLoadedGroupExamRef.current !== currentKey;
    if (isDifferentGroupOrExam) {
      lastLoadedGroupExamRef.current = currentKey;
      userEditsRef.current = {};
    }

    // Get all trainees enrolled in this group (including traineeIds list or currentGroupId fallback)
    const activeGrp = groups.find(g => g.id === selectedGroupId);
    const groupTrainees = trainees.filter(
      t => t.groupId === selectedGroupId || (t as any).currentGroupId === selectedGroupId || (Array.isArray(activeGrp?.traineeIds) && activeGrp.traineeIds.includes(t.id))
    );

    // If an existing exam is selected, load saved results cleanly
    const loadData = async () => {
      let existingResultsMap: Record<string, ExamResult> = {};
      if (selectedExamId && selectedExamId !== 'new') {
        setIsLoadingExisting(true);
        try {
          const res = await api.getExamResults(selectedExamId);
          if (Array.isArray(res)) {
            res.forEach(r => {
              existingResultsMap[r.traineeId] = r;
            });
          }
        } catch (e) {
          // ignore
        } finally {
          setIsLoadingExisting(false);
        }
      }

      const rows: StudentGradeRow[] = groupTrainees.map(t => {
        const userEdit = userEditsRef.current[t.id];
        const exist = existingResultsMap[t.id];

        return {
          traineeId: t.id,
          traineeCode: t.code || '—',
          traineeName: t.fullName,
          traineePhoto: t.photoUrl,
          attendanceStatus: userEdit?.attendanceStatus || (exist as any)?.attendanceStatus || (exist?.rating === 'راسب' && exist.score === 0 && (exist.notes || '').includes('غائب') ? 'absent' : 'present'),
          score: userEdit !== undefined ? userEdit.score : (exist ? exist.score : ''),
          notes: userEdit !== undefined ? userEdit.notes : (exist?.notes || '')
        };
      });

      setGradeRows(rows);
    };

    loadData();
  }, [isOpen, selectedGroupId, selectedExamId, trainees.length]);

  // Calculate ranks and top scorers (handles ties cleanly so multiple full scorers all share rank 1)
  const rankedStudents = useMemo(() => {
    const scored = gradeRows
      .filter(r => r.score !== '' && !isNaN(Number(r.score)) && r.attendanceStatus === 'present')
      .map(r => ({
        traineeId: r.traineeId,
        score: Number(r.score)
      }))
      .sort((a, b) => b.score - a.score);

    const rankMap: Record<string, number> = {};
    let currentRank = 1;
    scored.forEach((s, idx) => {
      if (idx > 0 && s.score < scored[idx - 1].score) {
        currentRank = idx + 1;
      }
      rankMap[s.traineeId] = currentRank;
    });

    const topScore = scored.length > 0 ? scored[0].score : null;
    return { rankMap, topScore, count: scored.length };
  }, [gradeRows]);

  // Calculate summary stats
  const stats = useMemo(() => {
    const presentRows = gradeRows.filter(r => r.attendanceStatus === 'present');
    const validScores = presentRows.map(r => Number(r.score)).filter(s => !isNaN(s) && s > 0);
    const avg = validScores.length > 0 ? Math.round(validScores.reduce((a, b) => a + b, 0) / validScores.length) : 0;
    const passedCount = validScores.filter(s => s >= passingMarks).length;
    const passRate = validScores.length > 0 ? Math.round((passedCount / validScores.length) * 100) : 0;

    return {
      total: gradeRows.length,
      present: presentRows.length,
      absent: gradeRows.filter(r => r.attendanceStatus === 'absent').length,
      average: avg,
      passRate
    };
  }, [gradeRows, passingMarks]);

  // Filtered rows by search query
  const visibleRows = useMemo(() => {
    const q = searchStudent.trim().toLowerCase();
    if (!q) return gradeRows;
    return gradeRows.filter(
      r => r.traineeName.toLowerCase().includes(q) || r.traineeCode.toLowerCase().includes(q)
    );
  }, [gradeRows, searchStudent]);

  // Bulk actions
  const handleBulkSetScore = (val: number) => {
    setGradeRows(gradeRows.map(r => ({ ...r, score: r.attendanceStatus === 'present' ? val : 0 })));
  };

  const handleBulkPass = () => {
    setGradeRows(gradeRows.map(r => ({ ...r, score: r.attendanceStatus === 'present' ? passingMarks : 0 })));
  };

  const handleClearScores = () => {
    setGradeRows(gradeRows.map(r => ({ ...r, score: '' })));
  };

  // Save grades incrementally (preserves ungraded students so teacher can finish remaining students later!)
  const handleSaveAllGrades = async (closeAfter = false) => {
    if (!selectedGroupId) {
      showToast('يرجى اختيار المجموعة أولاً.', 'warning');
      return;
    }

    const gradedPayload = gradeRows
      .filter(r => r.attendanceStatus === 'absent' || (r.score !== '' && r.score !== null && r.score !== undefined && !isNaN(Number(r.score))))
      .map(r => ({
        traineeId: r.traineeId,
        score: r.attendanceStatus === 'absent' ? 0 : Number(r.score),
        attendanceStatus: r.attendanceStatus,
        notes: r.notes
      }));

    if (gradedPayload.length === 0 && (!selectedExamId || selectedExamId === 'new')) {
      showToast('أدخل درجة طالب واحد على الأقل أو أنشئ الاختبار أولاً.', 'warning');
      return;
    }

    setIsSaving(true);
    try {
      let activeExamId = selectedExamId;
      const groupObj = groups.find(g => g.id === selectedGroupId);
      const courseObj = courses.find(c => c.id === selectedCourseId);
      const effectiveBranchId = groupObj?.branchId || courseObj?.branchId || 'branch-1';

      if (!activeExamId || activeExamId === 'new') {
        const newExamRes = await api.createExam({
          title: customExamTitle.trim() || 'اختبار يدوي للمجموعة',
          branchId: effectiveBranchId,
          courseId: selectedCourseId,
          groupId: selectedGroupId,
          totalMarks: Number(totalMarks) || 100,
          passingMarks: Number(passingMarks) || 60,
          durationMinutes: 60,
          status: 'completed',
          examDate: new Date().toISOString().split('T')[0]
        });

        if (newExamRes.success && newExamRes.exam) {
          activeExamId = newExamRes.exam.id;
          setSelectedExamId(activeExamId);
        } else {
          throw new Error('فشل إنشاء سجل الاختبار الجديد');
        }
      } else if (isEditingExistingMeta) {
        await api.updateExam(activeExamId, {
          title: customExamTitle.trim() || undefined,
          totalMarks: Number(totalMarks) || 100,
          passingMarks: Number(passingMarks) || 60,
          groupId: selectedGroupId
        });
        setIsEditingExistingMeta(false);
      }

      if (gradedPayload.length > 0) {
        await api.saveExamResultsBatch(activeExamId, {
          results: gradedPayload,
          totalMarks: Number(totalMarks) || 100
        });
      }

      if (onGradesSaved) {
        onGradesSaved(activeExamId);
      }

      const pendingCount = gradeRows.length - gradedPayload.length;
      showToast(
        pendingCount > 0
          ? `تم حفظ درجات ${gradedPayload.length} طلاب بنجاح! يمكنك استكمال باقي الطلاب (${pendingCount}) في أي وقت.`
          : `تم حفظ ورصد جميع درجات المجموعة (${gradedPayload.length} طالب) بنجاح!`,
        'success'
      );
      if (closeAfter) onClose();
    } catch (err: any) {
      console.error('Error saving batch grades:', err);
      showToast(err.message || 'حدث خطأ أثناء حفظ الدرجات', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  // Print clean Exam Result / Grade Sheet
  const handlePrintGradeSheet = () => {
    const courseObj = courses.find(c => c.id === selectedCourseId);
    const groupObj = groups.find(g => g.id === selectedGroupId);
    const examObj = exams.find(e => e.id === selectedExamId);
    const trainerObj = trainers?.find(t => t.id === groupObj?.trainerId);

    const rowsForPrint = gradeRows.map((r, idx) => {
      const scoreNum = Number(r.score);
      const isGraded = r.attendanceStatus === 'absent' || (r.score !== '' && !isNaN(scoreNum));
      const pct = isGraded && r.attendanceStatus !== 'absent'
        ? Math.round((scoreNum / Math.max(totalMarks, 1)) * 100)
        : 0;
      let rating = 'لم يُرصد';
      if (r.attendanceStatus === 'absent') rating = 'غائب';
      else if (isGraded) {
        if (pct >= 90) rating = 'ممتاز';
        else if (pct >= 80) rating = 'جيد جداً';
        else if (pct >= 65) rating = 'جيد';
        else if (pct >= 50) rating = 'مقبول';
        else rating = 'راسب';
      }
      return {
        index: idx + 1,
        rank: rankedStudents.rankMap[r.traineeId] || null,
        traineeCode: r.traineeCode,
        traineeName: r.traineeName,
        attendanceStatus: r.attendanceStatus,
        score: isGraded ? (r.attendanceStatus === 'absent' ? 0 : scoreNum) : null,
        percentage: isGraded ? pct : null,
        rating,
        notes: r.notes
      };
    });

    setPrintData({
      type: 'exam_results',
      title: `كشف درجات ونتائج: ${examObj?.title || customExamTitle}`,
      data: {
        examTitle: examObj?.title || customExamTitle,
        examDate: examObj?.examDate || new Date().toISOString().split('T')[0],
        totalMarks,
        passingMarks,
        courseName: courseObj?.name || 'الدورة التدريبية',
        groupName: groupObj?.name || 'المجموعة',
        trainerName: trainerObj?.fullName || settings?.trainerName || 'المحاضر المشرف',
        stats,
        rows: rowsForPrint
      }
    });
  };

  // Trigger certificate for student
  const handleOpenCertificate = (row: StudentGradeRow) => {
    const traineeObj = trainees.find(t => t.id === row.traineeId);
    if (!traineeObj) return;

    const studentGroup = groups.find(g => g.id === traineeObj.groupId);
    const groupObj = studentGroup || groups.find(g => g.id === selectedGroupId);
    const courseObj = courses.find(c => c.id === (traineeObj.courseId || selectedCourseId || groupObj?.courseId));
    const examObj = exams.find(e => e.id === selectedExamId);

    const rank = rankedStudents.rankMap[row.traineeId] || 1;
    const currentScore = Number(row.score) || 100;

    if (onIssueCertificate) {
      onIssueCertificate(traineeObj, {
        title: examObj?.title || customExamTitle || 'اختبار تقييم المجموعة',
        score: currentScore,
        totalMarks: totalMarks || 100,
        rank,
        courseName: courseObj?.name || 'الدورة التدريبية',
        groupName: studentGroup?.name || groupObj?.name || ''
      });
    }
  };

  // Batch print certificates for top scorers or all passed students directly into a single PDF / printer job
  const handleBatchPrintCertificates = (mode: 'top_only' | 'top_three' | 'all_passed') => {
    const eligibleRows = gradeRows.filter(r => {
      if (r.attendanceStatus !== 'present') return false;
      const score = Number(r.score);
      if (isNaN(score) || score <= 0 || score < passingMarks) return false;
      const rank = rankedStudents.rankMap[r.traineeId] || 999;
      if (mode === 'top_only') return rank === 1 || score === totalMarks;
      if (mode === 'top_three') return rank <= 3;
      return true;
    });

    if (eligibleRows.length === 0) {
      showToast('لا توجد درجات مرصودة لطلاب ناجحين أو أوائل للطباعة حالياً.', 'warning');
      return;
    }

    const courseObj = courses.find(c => c.id === selectedCourseId);
    const groupObj = groups.find(g => g.id === selectedGroupId);
    const examObj = exams.find(e => e.id === selectedExamId);
    const trainerObj = trainers.find(tr => tr.id === (courseObj?.trainerId || groupObj?.trainerId));
    const effectiveTrainer = trainerObj?.name || 'د. محمد رمضان بخيت';

    const certsHtml = eligibleRows.map((row, idx) => {
      const traineeObj = trainees.find(t => t.id === row.traineeId);
      const studentGroup = groups.find(g => g.id === traineeObj?.groupId);
      const studentCourse = courses.find(c => c.id === (traineeObj?.courseId || selectedCourseId));
      const rank = rankedStudents.rankMap[row.traineeId] || 1;
      const score = Number(row.score) || 100;

      const certText = buildExamCertificateText({
        examTitle: examObj?.title || customExamTitle || 'اختبار تقييم المجموعة',
        score,
        totalMarks: Number(totalMarks) || 100,
        rank,
        courseName: studentCourse?.name || courseObj?.name
      });

      const certSerial = `${(studentCourse?.code || 'ICT4')}-${traineeObj?.code || 'C' + String(idx + 1).padStart(3, '0')}-C${rank}`;

      // Persist to certificates archive
      api.createCertificate({
        certificateNumber: certSerial,
        serialNumber: certSerial,
        traineeId: row.traineeId,
        traineeCode: traineeObj?.code || row.traineeCode,
        traineeName: traineeObj?.fullName || row.traineeName,
        courseId: studentCourse?.id || courseObj?.id || 'manual',
        courseName: studentCourse?.name || courseObj?.name || 'الدورة التدريبية',
        groupId: studentGroup?.id || groupObj?.id || '',
        groupName: studentGroup?.name || groupObj?.name || '',
        branchId: traineeObj?.branchId || groupObj?.branchId || 'branch-1',
        issueDate: examObj?.examDate || new Date().toISOString().split('T')[0],
        grade: `${certText.awardTitle} (${score}/${totalMarks})`,
        awardTitle: certText.awardTitle,
        customPraise: certText.customPraise,
        certificateText: certText.customPraise,
        lectureTitle: examObj?.title || customExamTitle,
        pointsEarned: certText.points,
        starsCount: certText.stars,
        durationText: `اختبار تقييمي (${score}/${totalMarks})`,
        trainerName: effectiveTrainer,
        managerName: 'د. محمد رمضان بخيت',
        type: rank === 1 ? 'excellence' : 'appreciation',
        templateTheme: batchCertTheme
      }).catch(() => {});

      return buildA4CertificateStandaloneHtml({
        id: `batch-${row.traineeId}`,
        certificateTitle: rank === 1 ? 'وسام تميز وتفوق' : 'شهادة شكر وتقدير',
        type: rank === 1 ? 'excellence' : 'appreciation',
        traineeName: traineeObj?.fullName || row.traineeName,
        traineeCode: traineeObj?.code || row.traineeCode,
        traineePhoto: getResolvedTraineePhoto(traineeObj) || traineeObj?.photoUrl || '',
        groupName: studentGroup?.name || groupObj?.name || '',
        courseName: studentCourse?.name || courseObj?.name || 'الدورة التدريبية',
        awardTitle: certText.awardTitle,
        grade: `${certText.awardTitle} (${score}/${totalMarks})`,
        customPraise: certText.customPraise,
        durationText: `اختبار تقييمي (${score}/${totalMarks})`,
        lectureTitle: examObj?.title || customExamTitle || 'اختبار تقييم المجموعة',
        issueDate: examObj?.examDate || new Date().toISOString().split('T')[0],
        serialNumber: certSerial,
        trainerName: effectiveTrainer,
        managerName: 'د. محمد رمضان بخيت',
        logoUrl: getEffectiveCenterLogo(),
        templateTheme: batchCertTheme,
        pointsEarned: certText.points,
        starsCount: certText.stars
      });
    });

    const docTitle = `شهادات_${mode === 'top_only' ? 'المركز_الأول' : mode === 'top_three' ? 'الثلاثة_الأوائل' : 'كافة_الناجحين'}_${groupObj?.name || 'المجموعة'}`;
    const printed = printBatchCertificatesAsA4Pdf(certsHtml, docTitle);
    if (printed) {
      showToast(`تم فتح نافذة الطباعة لـ ${eligibleRows.length} شهادة دفعة واحدة (A4 Landscape PDF)! 🖨️🎓`, 'success');
      audioService.playClapping(2);
    }
  };

  if (!isOpen) return null;

  const modalContent = (
    <div
      data-modal-fullscreen={isFullscreen ? 'true' : undefined}
      className={`fixed inset-0 z-[135] bg-slate-950/75 backdrop-blur-md flex items-center justify-center ${
        isFullscreen ? 'p-0' : 'p-1.5 sm:p-4'
      }`}
      dir="rtl"
    >
      <div
        data-modal-fullscreen={isFullscreen ? 'true' : undefined}
        className={`bg-white dark:bg-slate-900 w-full shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden transition-all duration-150 ${
          isFullscreen
            ? 'w-screen h-[100dvh] max-w-none rounded-none border-0'
            : 'max-w-[96vw] xl:max-w-7xl h-[92dvh] rounded-2xl sm:rounded-3xl'
        }`}
      >
        
        {/* Header */}
        <div className="shrink-0 px-4 sm:px-6 py-3.5 bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center shadow-inner shrink-0">
              <Award className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h2 className="font-black text-base sm:text-xl leading-tight truncate">
                رصد درجات الاختبار يدوياً لمجموعة تدريبية 📋✍️
              </h2>
              <p className="text-xs sm:text-sm text-emerald-100 mt-0.5 truncate">
                حدد الجروب وقم برصد درجات المتدربين دفعة واحدة مع إمكانية إصدار شهادة تقدير للمركز الأول مباشرة
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-modal-fs-toggle="true"
              onClick={() => setIsFullscreen(v => !v)}
              className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-black flex items-center gap-1.5 cursor-pointer"
              title={isFullscreen ? 'تصغير للوضع العادي' : 'تكبير لملء الشاشة بالكامل'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              <span>{isFullscreen ? 'حجم عادي' : 'ملء الشاشة'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-white/80 hover:text-white hover:bg-white/15 rounded-xl transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filters & Configuration Header */}
        <div className="shrink-0 p-4 sm:p-5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Course select */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                الدورة التدريبية
              </label>
              <select
                value={selectedCourseId}
                onChange={e => setSelectedCourseId(e.target.value)}
                className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {courses.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Group select */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-emerald-600" />
                <span>المجموعة المستهدفة *</span>
              </label>
              <select
                value={selectedGroupId}
                onChange={e => setSelectedGroupId(e.target.value)}
                className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {availableGroups.length === 0 && <option value="">لا توجد مجموعات مسجلة لهذه الدورة</option>}
                {buildStructuredGroupOptgroups(availableGroups, courses).map((sec) => (
                  <optgroup key={sec.key} label={`── ${sec.label} ──`}>
                    {sec.groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            {/* Exam select */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center justify-between">
                <span>الاختبار أو التقييم</span>
                {selectedExamId && selectedExamId !== 'new' && (
                  <button
                    type="button"
                    onClick={() => setIsEditingExistingMeta(!isEditingExistingMeta)}
                    className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Edit2 className="w-3 h-3" />
                    <span>{isEditingExistingMeta ? 'إخفاء التعديل' : 'تعديل المسمى والدرجة'}</span>
                  </button>
                )}
              </label>
              <select
                value={selectedExamId}
                onChange={e => {
                  const val = e.target.value;
                  setSelectedExamId(val);
                  const found = exams.find(ex => ex.id === val);
                  if (found) {
                    setCustomExamTitle(found.title || '');
                    setTotalMarks(found.totalMarks || 100);
                    setPassingMarks(found.passingMarks || 60);
                  } else {
                    setIsEditingExistingMeta(false);
                  }
                }}
                className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="new">+ إنشاء اختبار/تقييم يدوي جديد للمجموعة</option>
                {availableExams.map(ex => (
                  <option key={ex.id} value={ex.id}>
                    {ex.groupId === selectedGroupId ? '★ [للمجموعة] ' : ''}{ex.title} ({ex.totalMarks} درجة)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Exam Title & Marks Config (shown for new exam or when editing existing exam metadata) */}
          {(!selectedExamId || selectedExamId === 'new' || isEditingExistingMeta) && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  مسمى الاختبار
                </label>
                <input
                  type="text"
                  value={customExamTitle}
                  onChange={e => setCustomExamTitle(e.target.value)}
                  placeholder="مثال: اختبار شهر مارس الورقي، تقييم المنتصف"
                  className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  الدرجة العظمى (الإجمالية)
                </label>
                <input
                  type="number"
                  value={totalMarks}
                  onChange={e => setTotalMarks(Number(e.target.value))}
                  className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  درجة النجاح
                </label>
                <input
                  type="number"
                  value={passingMarks}
                  onChange={e => setPassingMarks(Number(e.target.value))}
                  className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-emerald-600 tabular-nums"
                />
              </div>
            </div>
          )}

          {/* Quick Stats, Search & Bulk Actions Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-700/60">
            <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-slate-600 dark:text-slate-300">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchStudent}
                  onChange={e => setSearchStudent(e.target.value)}
                  placeholder="بحث بالاسم أو الكود..."
                  className="pr-8 pl-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs w-44 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <span className="tabular-nums">
                مرصود: <strong className="text-emerald-600">{rankedStudents.count}</strong> / {stats.total} طالب
              </span>
              <span className="tabular-nums">
                المتوسط: <strong className="text-blue-600">{stats.average} / {totalMarks}</strong>
              </span>
              <span className="tabular-nums">
                نسبة النجاح: <strong className="text-emerald-600">{stats.passRate}%</strong>
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handlePrintGradeSheet}
                disabled={gradeRows.length === 0}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>طباعة كشف الدرجات</span>
              </button>

              <button
                type="button"
                onClick={() => handleBulkSetScore(totalMarks)}
                className="px-2.5 py-1 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                الدرجة الكاملة ({totalMarks})
              </button>

              <button
                type="button"
                onClick={handleBulkPass}
                className="px-2.5 py-1 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                النجاح ({passingMarks})
              </button>

              <button
                type="button"
                onClick={handleClearScores}
                className="px-2.5 py-1 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 text-slate-600 dark:text-slate-300 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                تفريغ
              </button>
            </div>
          </div>
        </div>

        {/* Student Grades Table */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain custom-scrollbar p-4 sm:p-5">
          {isLoadingExisting ? (
            <div className="text-center py-12 text-slate-400 text-xs font-bold">جاري تحميل الدرجات المسجلة...</div>
          ) : visibleRows.length === 0 ? (
            <div className="text-center py-12 text-slate-400 space-y-2">
              <Users className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600" />
              <p className="text-sm font-bold">لا يوجد متدربون مطابقون في هذه المجموعة حالياً</p>
              <p className="text-xs text-slate-500">اختر مجموعة تدريبية أخرى أو امسح نص البحث</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold bg-slate-50/50 dark:bg-slate-800/30">
                    <th className="p-3 w-12 text-center">الترتيب</th>
                    <th className="p-3">بيانات المتدرب</th>
                    <th className="p-3 w-32">حالة الحضور</th>
                    <th className="p-3 w-36">الدرجة المحققة</th>
                    <th className="p-3 w-28 text-center">النسبة والتقدير</th>
                    <th className="p-3">ملاحظات إضافية</th>
                    <th className="p-3 w-36 text-center">شهادة التقدير</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {visibleRows.map((row, idx) => {
                    const scoreNum = Number(row.score);
                    const hasValidScore = row.score !== '' && !isNaN(scoreNum) && row.attendanceStatus === 'present';
                    const percentage = hasValidScore ? Math.round((scoreNum / Math.max(totalMarks, 1)) * 100) : 0;
                    const rank = rankedStudents.rankMap[row.traineeId];
                    const isFirstPlace = rank === 1 && hasValidScore;

                    let rating = 'راسب';
                    let ratingColor = 'text-red-600 bg-red-50 dark:bg-red-950/40';
                    if (percentage >= 90) {
                      rating = 'ممتاز';
                      ratingColor = 'text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 font-bold';
                    } else if (percentage >= 80) {
                      rating = 'جيد جداً';
                      ratingColor = 'text-blue-700 bg-blue-50 dark:bg-blue-950/40 font-bold';
                    } else if (percentage >= 65) {
                      rating = 'جيد';
                      ratingColor = 'text-teal-700 bg-teal-50 dark:bg-teal-950/40';
                    } else if (percentage >= 50) {
                      rating = 'مقبول';
                      ratingColor = 'text-amber-700 bg-amber-50 dark:bg-amber-950/40';
                    }

                    return (
                      <tr
                        key={row.traineeId}
                        className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors ${
                          isFirstPlace ? 'bg-amber-50/40 dark:bg-amber-950/10' : ''
                        }`}
                      >
                        {/* Rank or Trophy */}
                        <td className="p-3 text-center">
                          {isFirstPlace ? (
                            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-500 text-white font-bold text-xs shadow-md shadow-amber-500/30" title="المركز الأول على المجموعة!">
                              🥇
                            </span>
                          ) : rank === 2 ? (
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-300 dark:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-[11px]">
                              🥈
                            </span>
                          ) : rank === 3 ? (
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-700/60 text-white font-bold text-[11px]">
                              🥉
                            </span>
                          ) : (
                            <span className="text-slate-400 font-medium">{idx + 1}</span>
                          )}
                        </td>

                        {/* Trainee Info */}
                        <td className="p-3">
                          <div className="flex items-center gap-2.5">
                            {row.traineePhoto ? (
                              <img src={row.traineePhoto} alt="" className="w-8 h-8 rounded-lg object-cover" />
                            ) : (
                              <div className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center font-bold text-xs">
                                {row.traineeName.charAt(0)}
                              </div>
                            )}
                            <div>
                              <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                                <span>{row.traineeName}</span>
                                {isFirstPlace && (
                                  <span className="text-[10px] bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 px-1.5 py-0.2 rounded font-bold">
                                    الأول 🏆
                                  </span>
                                )}
                              </p>
                              <p className="text-[11px] text-slate-400">كود: {row.traineeCode}</p>
                            </div>
                          </div>
                        </td>

                        {/* Attendance Status */}
                        <td className="p-3">
                          <select
                            value={row.attendanceStatus}
                            onChange={e => {
                              const newStatus = e.target.value as StudentGradeRow['attendanceStatus'];
                              const newScore = newStatus === 'absent' ? 0 : row.score;
                              userEditsRef.current[row.traineeId] = {
                                ...userEditsRef.current[row.traineeId],
                                attendanceStatus: newStatus,
                                score: newScore,
                                notes: row.notes
                              };
                              setGradeRows(
                                gradeRows.map(r =>
                                  r.traineeId === row.traineeId
                                    ? {
                                        ...r,
                                        attendanceStatus: newStatus,
                                        score: newScore
                                      }
                                    : r
                                )
                              );
                            }}
                            className={`p-1.5 rounded-lg text-xs font-semibold border-none focus:outline-none ${
                              row.attendanceStatus === 'present'
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                                : row.attendanceStatus === 'absent'
                                ? 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300'
                                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                            }`}
                          >
                            <option value="present">حاضر ✔️</option>
                            <option value="absent">غائب ❌</option>
                            <option value="excused">معتذر 📝</option>
                          </select>
                        </td>

                        {/* Score Input */}
                        <td className="p-3">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min={0}
                              max={totalMarks}
                              value={row.score}
                              disabled={row.attendanceStatus === 'absent'}
                              onChange={e => {
                                const val = e.target.value;
                                userEditsRef.current[row.traineeId] = {
                                  attendanceStatus: row.attendanceStatus,
                                  notes: row.notes,
                                  ...userEditsRef.current[row.traineeId],
                                  score: val
                                };
                                setGradeRows(
                                  gradeRows.map(r => (r.traineeId === row.traineeId ? { ...r, score: val } : r))
                                );
                              }}
                              placeholder="الدرجة"
                              className={`w-24 p-2 rounded-xl text-center font-bold text-sm border focus:outline-none focus:ring-2 ${
                                row.attendanceStatus === 'absent'
                                  ? 'bg-slate-100 dark:bg-slate-800/50 text-slate-400 border-slate-200 dark:border-slate-800'
                                  : isFirstPlace
                                  ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 text-amber-900 dark:text-amber-200 focus:ring-amber-500'
                                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:ring-emerald-500'
                              }`}
                            />
                            <span className="text-slate-400 text-xs">/ {totalMarks}</span>
                          </div>
                        </td>

                        {/* Percentage & Rating Badge */}
                        <td className="p-3 text-center">
                          {hasValidScore ? (
                            <div className="space-y-0.5">
                              <span className={`px-2 py-0.5 rounded-full text-[11px] ${ratingColor}`}>
                                {rating}
                              </span>
                              <span className="text-[10px] text-slate-400 block">{percentage}%</span>
                            </div>
                          ) : (
                            <span className="text-slate-400 text-[11px]">—</span>
                          )}
                        </td>

                        {/* Notes */}
                        <td className="p-3">
                          <input
                            type="text"
                            value={row.notes}
                            onChange={e => {
                              const val = e.target.value;
                              userEditsRef.current[row.traineeId] = {
                                attendanceStatus: row.attendanceStatus,
                                score: row.score,
                                ...userEditsRef.current[row.traineeId],
                                notes: val
                              };
                              setGradeRows(
                                gradeRows.map(r => (r.traineeId === row.traineeId ? { ...r, notes: val } : r))
                              );
                            }}
                            placeholder="ملاحظات للطالب..."
                            className="w-full p-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                          />
                        </td>

                        {/* Certificate Button */}
                        <td className="p-3 text-center">
                          {(() => {
                            const numericScore = Number(row.score);
                            const isFullMark = row.score !== '' && !isNaN(numericScore) && numericScore >= (totalMarks || 100);
                            return (
                              <button
                                onClick={() => handleOpenCertificate(row)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 mx-auto transition-all shadow-sm cursor-pointer ${
                                  isFullMark || isFirstPlace
                                    ? 'bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-950 font-black shadow-amber-500/25 active:scale-95'
                                    : 'bg-purple-50 dark:bg-purple-950/40 hover:bg-purple-100 text-purple-700 dark:text-purple-300'
                                }`}
                              >
                                <Trophy className="w-3.5 h-3.5" />
                                <span>
                                  {isFullMark && isFirstPlace
                                    ? 'الدرجة النهائية والأول 🥇'
                                    : isFullMark
                                    ? 'الدرجة النهائية 🌟'
                                    : isFirstPlace
                                    ? 'شهادة الأول 🥇'
                                    : 'شهادة تقدير 📜'}
                                </span>
                              </button>
                            );
                          })()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="shrink-0 p-4 sm:p-5 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-800 flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap w-full md:w-auto justify-start">
            <select
              value={batchCertTheme}
              onChange={(e) => setBatchCertTheme(e.target.value as CertificateThemeId)}
              title="اختيار شكل وتصميم الشهادة عند الطباعة الجماعية"
              className="px-2.5 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-[11px] font-bold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-amber-400 outline-none cursor-pointer"
            >
              {Object.values(CERTIFICATE_LIGHT_THEMES).map((th) => (
                <option key={th.id} value={th.id}>
                  {th.shortLabel}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => handleBatchPrintCertificates('top_only')}
              disabled={rankedStudents.count === 0}
              className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-950 font-black text-xs rounded-xl shadow-md flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap active:scale-95 disabled:opacity-50"
              title="طباعة شهادات المركز الأول والأعلى درجة دفعة واحدة في ملف PDF واحد"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة شهادات الأوائل (PDF) 🖨️🥇</span>
            </button>

            <button
              type="button"
              onClick={() => handleBatchPrintCertificates('top_three')}
              disabled={rankedStudents.count === 0}
              className="px-3.5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap active:scale-95 disabled:opacity-50"
              title="طباعة شهادات المراكز الثلاثة الأولى"
            >
              <Trophy className="w-4 h-4 text-amber-300" />
              <span>الثلاثة الأوائل 🏆</span>
            </button>

            <button
              type="button"
              onClick={() => handleBatchPrintCertificates('all_passed')}
              disabled={rankedStudents.count === 0}
              className="px-3.5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap active:scale-95 disabled:opacity-50"
              title="طباعة شهادات جميع الطلاب الناجحين في الاختبار"
            >
              <Award className="w-4 h-4" />
              <span>كافة الناجحين 📜</span>
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap w-full md:w-auto justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              إغلاق
            </button>

            <button
              type="button"
              onClick={() => handleSaveAllGrades(false)}
              disabled={isSaving || gradeRows.length === 0}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'جاري الحفظ...' : 'حفظ الدرجات'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleSaveAllGrades(true)}
              disabled={isSaving || gradeRows.length === 0}
              className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold text-xs rounded-xl shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'جاري الحفظ...' : 'حفظ وإغلاق 💾'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
