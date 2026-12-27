import React, { useState, useEffect } from 'react';
import { useCenter } from '../context/CenterContext';
import { api } from '../services/api';
import {
  Award,
  Plus,
  Printer,
  QrCode,
  Search,
  CheckCircle,
  X,
  ExternalLink,
  ShieldCheck,
  LayoutTemplate,
  Palette,
  Sparkles,
  Check,
  Settings,
  Eye,
  FileCheck,
  Trash2,
  Layers,
  Crown,
  Star
} from 'lucide-react';
import { Certificate, CertificateTemplate, Trainee, Course, Trainer } from '../types';
import { CertificateTemplateBuilderModal } from '../components/CertificateTemplateBuilderModal';
import { LectureExcellenceCertificateModal } from '../components/LectureExcellenceCertificateModal';
import { getSavedActiveGroupId, resolveConcreteGroupId, saveActiveGroupId } from '../utils/activeGroupSync';
import { buildStructuredGroupOptgroups } from '../utils/groupHierarchy';
import {
  resolveLightCertificateTheme,
  CERTIFICATE_LIGHT_THEMES,
  CertificateThemeId,
  buildA4CertificateStandaloneHtml,
  printBatchCertificatesAsA4Pdf
} from '../utils/certificatePrintHelper';
import { getResolvedTraineePhoto, getEffectiveCenterLogo } from '../utils/centerLogo';
import {
  transliterateArabicToEnglish,
  translateCourseToEnglish,
  translateTrainerToEnglish,
  translateHoursToEnglish,
  translateGradeToEnglish
} from '../utils/certificateHelpers';

export const CertificatesView: React.FC = () => {
  const { 
    branches, 
    activeBranchId, 
    showToast, 
    setPrintData, 
    refreshKey,
    settings,
    groups: ctxGroups = [],
    trainees: ctxTrainees,
    courses: ctxCourses,
    trainers: ctxTrainers
  } = useCenter();
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [templates, setTemplates] = useState<CertificateTemplate[]>([]);
  const [trainees, setTrainees] = useState<Trainee[]>(() => ctxTrainees || []);
  const [courses, setCourses] = useState<Course[]>(() => ctxCourses || []);
  const [trainers, setTrainers] = useState<Trainer[]>(() => ctxTrainers || []);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (ctxTrainees && ctxTrainees.length > 0) setTrainees(ctxTrainees);
  }, [ctxTrainees]);

  useEffect(() => {
    if (ctxCourses && ctxCourses.length > 0) setCourses(ctxCourses);
  }, [ctxCourses]);

  useEffect(() => {
    if (ctxTrainers && ctxTrainers.length > 0) setTrainers(ctxTrainers);
  }, [ctxTrainers]);
  const [activeTab, setActiveTab] = useState<'certificates' | 'templates'>('certificates');
  const [certBranchFilter, setCertBranchFilter] = useState<string>('all');
  const [certGroupFilter, setCertGroupFilter] = useState<string>(() => resolveConcreteGroupId(getSavedActiveGroupId()) || 'all');

  useEffect(() => {
    const list = ctxGroups || [];
    if (certGroupFilter !== 'all' && list.length > 0 && !list.some((g: any) => g.id === certGroupFilter)) {
      setCertGroupFilter('all');
    }
  }, [ctxGroups, certGroupFilter]);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isLectureModalOpen, setIsLectureModalOpen] = useState(false);
  const [isTop3ModalOpen, setIsTop3ModalOpen] = useState(false);
  const [top3CourseId, setTop3CourseId] = useState('');
  const [top3GroupId, setTop3GroupId] = useState(() => resolveConcreteGroupId(getSavedActiveGroupId()) || '');
  const [top3AwardTitle, setTop3AwardTitle] = useState('أوائل المجموعة والتفوق الدراسي');
  const [top3Theme, setTop3Theme] = useState<CertificateThemeId>('royal_gold');
  const [isIssuingTop3, setIsIssuingTop3] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [bulkCourseId, setBulkCourseId] = useState('');
  const [isAddTemplateModalOpen, setIsAddTemplateModalOpen] = useState(false);
  const [isVisualBuilderOpen, setIsVisualBuilderOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<CertificateTemplate | undefined>(undefined);
  const [searchQuery, setSearchQuery] = useState('');
  const [traineeModalSearch, setTraineeModalSearch] = useState('');

  // Certificate Issuance Form State
  const [formData, setFormData] = useState<any>({
    traineeId: '',
    courseId: '',
    branchId: '',
    templateId: '',
    grade: 'امتياز مع مرتبة الشرف (A+)',
    issueDate: new Date().toISOString().split('T')[0],
    durationText: '30 ساعة تدريبية معتمدة',
    trainerName: 'المدرب المعتمد',
    managerName: 'د. محمد رمضان بخيت'
  });

  // Template Form State
  const [templateForm, setTemplateForm] = useState<Partial<CertificateTemplate>>({
    name: 'نموذج التميز الإداري',
    theme: 'classic_gold',
    primaryColor: '#d97706',
    accentColor: '#b45309',
    titleArabic: 'شهادة إتمام برنامج تدريبي وتفوق',
    titleEnglish: 'CERTIFICATE OF PROFESSIONAL ACHIEVEMENT',
    subTitleArabic: 'يشهد مركز النجاح للتدريب والاستشارات بأن المتدرب قد أتم بنجاح متطلبات البرنامج التدريبي',
    bodyTemplate: 'وقد اجتاز الاختبارات والتقييمات العملية بكفاءة وتفوق عاليين متمنين له دوام التوفيق والنجاح.',
    sealText: 'الختم الرسمي المعتمد',
    managerTitle: 'مدير عام المركز',
    managerName: 'د. محمد رمضان بخيت',
    trainerTitle: 'المدرب المعتمد',
    showQrCode: true,
    borderStyle: 'double',
    isDefault: false
  });

  useEffect(() => {
    loadData();
  }, [activeBranchId, refreshKey]);

  
  const handleSaveVisualTemplate = async (template: CertificateTemplate) => {
    try {
      if (editingTemplate) {
        // update (simulated or real api)
        await api.updateCertificateTemplate(template.id, template);
        showToast('تم تحديث القالب بنجاح', 'success');
      } else {
        await api.createCertificateTemplate(template);
        showToast('تم حفظ القالب بنجاح', 'success');
      }
      setIsVisualBuilderOpen(false);
      setEditingTemplate(undefined);
      loadData();
    } catch (err: any) {
      showToast(err.message || 'فشل حفظ القالب', 'error');
    }
  };

  
  const handleBulkIssue = async () => {
    if (!bulkCourseId || !formData.templateId) {
      showToast('يرجى تحديد الدورة التدريبية واختيار القالب', 'warning');
      return;
    }
    const eligibleTrainees = trainees.filter(t => t.courseId === bulkCourseId && t.status === 'completed');
    if (eligibleTrainees.length === 0) {
      showToast('لا يوجد طلاب خريجين (مكتملين) في هذه الدورة', 'error');
      return;
    }

    try {
      let count = 0;
      const course = courses.find(c => c.id === bulkCourseId);
      const courseCode = course?.code || (course?.name ? course.name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() : 'ICT4');
      for (const t of eligibleTrainees) {
        // Prevent duplicate certs
        if (!certificates.find(c => c.traineeId === t.id && c.courseId === bulkCourseId)) {
          const traineeCode = t.code || 'C001';
          const countExistingInCourse = certificates.filter(
            (c) => c.traineeId === t.id && c.courseId === bulkCourseId
          ).length;
          const nextNumber = countExistingInCourse + 1;
          const serial = `${courseCode}-${traineeCode}-C${nextNumber}`;

          await api.createCertificate({
            ...formData,
            traineeId: t.id,
            courseId: bulkCourseId,
            serialNumber: serial,
            certificateNumber: serial
          });
          count++;
        }
      }
      showToast(`تم إصدار ${count} شهادات مجمعة بنجاح`, 'success');
      setIsBulkModalOpen(false);
      loadData();
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const loadData = async () => {
    try {
      const [certRes, tmplRes] = await Promise.all([
        api.getCertificates().catch(() => []),
        api.getCertificateTemplates().catch(() => [])
      ]);
      const rawList = Array.isArray(certRes) ? certRes : [];
      const seenKeys = new Set<string>();
      const dedupedList: Certificate[] = [];
      for (const c of rawList) {
        if (!c || (!c.traineeName && !c.serialNumber && !c.certificateNumber)) continue;
        const serial = String(c.serialNumber || c.certificateNumber || '').trim().toUpperCase();
        const ctxKey = `${String(c.traineeId || c.traineeName || '').trim().toLowerCase()}__${String(c.courseId || c.courseName || '').trim().toLowerCase()}__${String(c.issueDate || '').trim()}__${String((c as any).durationText || (c as any).lectureTitle || '').trim().toLowerCase()}`;
        if ((serial && serial !== 'NAGAH-CERT' && seenKeys.has(`S:${serial}`)) || seenKeys.has(`C:${ctxKey}`)) {
          continue;
        }
        if (serial && serial !== 'NAGAH-CERT') seenKeys.add(`S:${serial}`);
        seenKeys.add(`C:${ctxKey}`);
        dedupedList.push(c);
      }
      setCertificates(dedupedList);
      setTemplates(Array.isArray(tmplRes) ? tmplRes : []);

      if (tmplRes && tmplRes.length > 0 && !formData.templateId) {
        const defaultTmpl = tmplRes.find(t => t.isDefault) || tmplRes?.[0];
        if (defaultTmpl?.id) {
          setFormData((prev: any) => ({ ...prev, templateId: defaultTmpl.id }));
        }
      }
    } catch (err: any) {
      showToast(err.message || 'فشل تحميل الشهادات', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteCertificate = async (id: string) => {
    if (!window.confirm('هل أنت متأكد من رغبتك في حذف هذه الشهادة الصادرة نهائياً؟')) return;
    try {
      const res = await api.deleteCertificate(id);
      if (res.success) {
        showToast('تم حذف الشهادة بنجاح 🗑️', 'success');
        loadData();
      }
    } catch (err: any) {
      showToast(err.message || 'تعذر حذف الشهادة', 'error');
    }
  };

  const handleDeleteTemplate = async (id: string) => {
    if (!window.confirm('هل أنت متأكد من رغبتك في حذف قالب الشهادة هذا نهائياً؟')) return;
    try {
      const res = await api.deleteCertificateTemplate(id);
      if (res.success) {
        showToast('تم حذف قالب الشهادة بنجاح 🗑️', 'success');
        loadData();
      }
    } catch (err: any) {
      showToast(err.message || 'تعذر حذف قالب الشهادة', 'error');
    }
  };

  const handleOpenAdd = () => {
    const defaultTmpl = (templates && templates.length > 0) ? (templates.find(t => t.isDefault) || templates?.[0]) : null;
    const initialCourse = courses?.[0];
    const initialCourseId = initialCourse?.id || '';
    const initialCourseName = initialCourse?.name || 'دورة IC3 الدولية لإتقان الحاسب والإنترنت';
    
    let defaultTrainer = 'م. محمد نجيب';
    let defaultTrainerEn = 'Eng. Mohamed Nagib';
    if (initialCourse && initialCourse.trainerId) {
      const trainer = trainers.find(t => t.id === initialCourse.trainerId);
      if (trainer) {
        const prefix = trainer.prefix || trainer.title;
        const prefixStr = prefix === 'DR' ? 'د. ' : prefix === 'ENG' ? 'م. ' : prefix === 'TR' ? 'المدرب ' : '';
        defaultTrainer = `${prefixStr}${trainer.name}`;
        defaultTrainerEn = translateTrainerToEnglish(defaultTrainer);
      }
    }

    const firstTrainee = trainees[0];
    const traineeId = firstTrainee ? firstTrainee.id : '';
    const traineeNameEn = firstTrainee ? (firstTrainee.englishTraineeName || transliterateArabicToEnglish(firstTrainee.fullName)) : '';

    setTraineeModalSearch('');
    setFormData({
      isCustomTrainee: false,
      traineeId,
      customTraineeName: '',
      customTraineeNameEn: '',
      customTraineeCode: '',
      customTraineePhone: '',
      isCustomCourse: false,
      courseId: initialCourseId,
      customCourseName: initialCourseName,
      customCourseNameEn: translateCourseToEnglish(initialCourseName),
      branchId: activeBranchId !== 'all' ? activeBranchId : branches?.[0]?.id || 'branch-1',
      templateId: defaultTmpl?.id || '',
      templateTheme: 'royal_gold',
      grade: 'امتياز مع مرتبة الشرف (A+)',
      issueDate: new Date().toISOString().split('T')[0],
      durationText: '30 ساعة تدريبية معتمدة',
      durationTextEn: '30 Accredited Training Hours',
      trainerName: defaultTrainer,
      trainerNameEn: defaultTrainerEn,
      managerName: 'د. محمد رمضان بخيت',
      managerNameEn: 'Dr. M. Ramadan Bkeet',
      language: 'ar',
      certificateTitle: 'شهادة إتمام دورة',
      certificateTitleEn: 'Certificate of Course Completion',
      traineeNameEn,
      customPraise: 'تقديراً لاجتيازه متطلبات الدورة بنجاح وتفوق، وإتقانه للتطبيقات العملية والتقييمات المقررة.',
      customPraiseEn: 'In recognition of successfully completing the program requirements with distinction and exemplary performance.'
    });
    setIsAddModalOpen(true);
  };

  const handleCourseChange = (courseId: string) => {
    if (courseId === 'custom_course') {
      setFormData((prev: any) => ({
        ...prev,
        isCustomCourse: true,
        courseId: '',
        customCourseName: prev.customCourseName || 'دورة IC3 الدولية لإتقان الحاسب والإنترنت',
        customCourseNameEn: prev.customCourseNameEn || translateCourseToEnglish(prev.customCourseName || 'دورة IC3 الدولية لإتقان الحاسب والإنترنت')
      }));
      return;
    }

    const course = courses.find(c => c.id === courseId);
    let trainerName = formData.trainerName || 'م. محمد نجيب';
    let trainerNameEn = formData.trainerNameEn || 'Eng. Mohamed Nagib';
    if (course && course.trainerId) {
      const trainer = trainers.find(t => t.id === course.trainerId);
      if (trainer) {
        const prefix = trainer.prefix || trainer.title;
        const prefixStr = prefix === 'DR' ? 'د. ' : prefix === 'ENG' ? 'م. ' : prefix === 'TR' ? 'المدرب ' : '';
        trainerName = `${prefixStr}${trainer.name}`;
        trainerNameEn = translateTrainerToEnglish(trainerName);
      }
    }

    const cName = course?.name || 'دورة تدريبية';
    const cHours = course?.durationHours || course?.hoursCount || 30;

    setFormData((prev: any) => ({
      ...prev,
      isCustomCourse: false,
      courseId,
      customCourseName: cName,
      customCourseNameEn: translateCourseToEnglish(cName),
      trainerName,
      trainerNameEn,
      durationText: `${cHours} ساعة تدريبية معتمدة`,
      durationTextEn: `${cHours} Accredited Training Hours`
    }));
  };

  const handleSwitchLanguage = (lang: 'ar' | 'en') => {
    const isEn = lang === 'en';
    const activeTrainee = trainees.find(t => t.id === formData.traineeId);
    const activeCourse = courses.find(c => c.id === formData.courseId);

    const arTrainee = formData.isCustomTrainee ? formData.customTraineeName : (activeTrainee?.fullName || '');
    const enTrainee = formData.isCustomTrainee
      ? (formData.customTraineeNameEn || transliterateArabicToEnglish(arTrainee))
      : (activeTrainee?.englishTraineeName || formData.traineeNameEn || transliterateArabicToEnglish(arTrainee));

    const arCourse = formData.isCustomCourse ? formData.customCourseName : (activeCourse?.name || formData.customCourseName || '');
    const enCourse = formData.customCourseNameEn || translateCourseToEnglish(arCourse);

    const arTrainer = formData.trainerName || 'م. محمد نجيب';
    const enTrainer = formData.trainerNameEn || translateTrainerToEnglish(arTrainer);

    const arDuration = formData.durationText || '30 ساعة تدريبية معتمدة';
    const enDuration = formData.durationTextEn || translateHoursToEnglish(arDuration);

    setFormData((prev: any) => ({
      ...prev,
      language: lang,
      traineeNameEn: enTrainee,
      customTraineeNameEn: enTrainee,
      customCourseName: arCourse,
      customCourseNameEn: enCourse,
      trainerName: arTrainer,
      trainerNameEn: enTrainer,
      durationText: arDuration,
      durationTextEn: enDuration,
      certificateTitle: prev.certificateTitle || 'شهادة إتمام دورة',
      certificateTitleEn: prev.certificateTitleEn || 'Certificate of Course Completion'
    }));
  };

  const handleSaveCertificate = async (e: React.FormEvent) => {
    e.preventDefault();

    let finalTraineeId = formData.traineeId;
    let finalTraineeName = '';
    let finalTraineeNameEn = '';
    let finalTraineeCode = '';

    if (formData.isCustomTrainee) {
      if (!formData.customTraineeName || !formData.customTraineeName.trim()) {
        showToast('يرجى إدخال اسم المتدرب', 'error');
        return;
      }
      finalTraineeName = formData.customTraineeName.trim();
      finalTraineeNameEn = formData.customTraineeNameEn?.trim() || transliterateArabicToEnglish(finalTraineeName);
      finalTraineeCode = formData.customTraineeCode?.trim() || 'TR' + Math.floor(100 + Math.random() * 900);
      finalTraineeId = 'custom-' + Date.now();
    } else {
      const tr = trainees.find(t => t.id === formData.traineeId);
      if (!tr) {
        showToast('يرجى اختيار المتدرب', 'error');
        return;
      }
      finalTraineeId = tr.id;
      finalTraineeName = tr.fullName;
      finalTraineeNameEn = formData.traineeNameEn || tr.englishTraineeName || transliterateArabicToEnglish(tr.fullName);
      finalTraineeCode = tr.code || 'C001';
    }

    let finalCourseId = formData.courseId || 'custom-course';
    let finalCourseName = '';
    let finalCourseNameEn = '';

    if (formData.isCustomCourse || !formData.courseId) {
      if (!formData.customCourseName || !formData.customCourseName.trim()) {
        showToast('يرجى إدخال اسم الدورة أو البرنامج', 'error');
        return;
      }
      finalCourseName = formData.customCourseName.trim();
      finalCourseNameEn = formData.customCourseNameEn?.trim() || translateCourseToEnglish(finalCourseName);
    } else {
      const cr = courses.find(c => c.id === formData.courseId);
      finalCourseName = formData.customCourseName || cr?.name || 'دورة تدريبية';
      finalCourseNameEn = formData.customCourseNameEn || translateCourseToEnglish(finalCourseName);
    }

    const courseCode = finalCourseName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || 'CRS';
    const countExisting = certificates.filter(
      (c) => (c.traineeId === finalTraineeId || c.traineeName === finalTraineeName) && (c.courseId === finalCourseId || c.courseName === finalCourseName)
    ).length;
    const serial = `${courseCode}-${finalTraineeCode}-C${countExisting + 1}`;

    const effectiveBranch = formData.branchId || (activeBranchId !== 'all' ? activeBranchId : 'branch-1');

    const finalTrainer = formData.trainerName || 'م. محمد نجيب';
    const finalTrainerEn = formData.trainerNameEn || translateTrainerToEnglish(finalTrainer);
    const finalDuration = formData.durationText || '30 ساعة تدريبية معتمدة';
    const finalDurationEn = formData.durationTextEn || translateHoursToEnglish(finalDuration);

    const selectedRegisteredTrainee = !formData.isCustomTrainee
      ? trainees.find(t => t.id === finalTraineeId)
      : undefined;
    const isDifferentCourse = Boolean(
      formData.isCustomCourse ||
        !selectedRegisteredTrainee ||
        (selectedRegisteredTrainee.courseId && finalCourseId !== selectedRegisteredTrainee.courseId)
    );

    const payload = {
      ...formData,
      traineeId: finalTraineeId,
      traineeName: finalTraineeName,
      traineeNameEn: finalTraineeNameEn,
      traineeCode: finalTraineeCode,
      courseId: finalCourseId,
      courseName: finalCourseName,
      courseNameEn: finalCourseNameEn,
      isCustomCourse: Boolean(formData.isCustomCourse),
      isDifferentCourse,
      groupName: isDifferentCourse ? '' : (selectedRegisteredTrainee?.groupName || ''),
      trainerName: finalTrainer,
      trainerNameEn: finalTrainerEn,
      managerName: formData.managerName || 'د. محمد رمضان بخيت',
      managerNameEn: formData.managerNameEn || 'Dr. M. Ramadan Bkeet',
      gradeEn: translateGradeToEnglish(formData.grade || 'امتياز مع مرتبة الشرف (A+)'),
      durationText: finalDuration,
      durationTextEn: finalDurationEn,
      branchId: effectiveBranch,
      serialNumber: serial,
      certificateNumber: serial,
      type: 'achievement',
      templateTheme: formData.templateTheme || 'royal_gold',
      language: formData.language || 'ar',
      qrPayload: serial
    };

    try {
      const res = await api.createCertificate(payload);
      if (res.success) {
        showToast('تم إصدار وتوثيق شهادة الدورة بنجاح! 🎓✨', 'success');
        setIsAddModalOpen(false);
        loadData();
        handlePrintCert(res.certificate || payload);
      }
    } catch (err: any) {
      showToast(err.message || 'فشل إصدار الشهادة', 'error');
    }
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!templateForm.name || !templateForm.titleArabic) return;

    try {
      const res = await api.createCertificateTemplate(templateForm);
      if (res.success) {
        showToast(`تم إنشاء نموذج الشهادة (${res.template.name}) بنجاح! 🎨`, 'success');
        setIsAddTemplateModalOpen(false);
        loadData();
      }
    } catch (err: any) {
      showToast(err.message || 'فشل حفظ النموذج', 'error');
    }
  };

  const handlePrintCert = (c: Certificate) => {
    const certTemplate = templates.find(t => t.id === c.templateId) || templates.find(t => t.isDefault) || templates?.[0];
    const trainee = trainees.find(
      t =>
        t.id === c.traineeId ||
        (c.traineeCode && t.code && String(t.code).toLowerCase() === String(c.traineeCode).toLowerCase()) ||
        (c.traineeName && t.fullName && t.fullName.trim() === String(c.traineeName).trim())
    );
    const course = courses.find(cr => cr.id === (c.courseId || trainee?.courseId));
    const studentGroup = ctxGroups.find((g: any) => g.id === trainee?.groupId);

    const isEn = c.language === 'en';
    const displayTrainee = isEn
      ? (c.traineeNameEn || transliterateArabicToEnglish(String(c.traineeName || trainee?.fullName || '')))
      : String(c.traineeName || trainee?.fullName || 'اسم المتدرب');
    const displayCourse = isEn
      ? (c.courseNameEn || translateCourseToEnglish(String(c.courseName || course?.name || '')))
      : String(c.courseName || course?.name || 'اسم الدورة التدريبية');
    const displayTrainer = isEn
      ? (c.trainerNameEn || translateTrainerToEnglish(String(c.trainerName || 'المدرب المعتمد')))
      : String(c.trainerName || 'المدرب المعتمد');
    const displayDuration = isEn
      ? (translateHoursToEnglish(String(c.durationText || '30 ساعة تدريبية')))
      : String(c.durationText || '30 ساعة تدريبية معتمدة');
    const displayGrade = isEn ? translateGradeToEnglish(String(c.grade || 'امتياز')) : String(c.grade || 'ممتاز');
    const isCompletionTitle =
      String(c.certificateTitle || '').includes('إتمام') ||
      String((c as any).awardTitle || '').includes('إتمام') ||
      (c as any).type === 'achievement';
    const isDifferentCourse = Boolean(
      (c as any).isDifferentCourse ||
        (c as any).isCustomCourse ||
        c.courseId === 'custom-course' ||
        (trainee?.courseId && c.courseId && c.courseId !== trainee.courseId)
    );
    const displayGroupName = (isDifferentCourse || isCompletionTitle)
      ? ''
      : (studentGroup?.name || (c as any).groupName || trainee?.groupName || '');
    const resolvedPhoto = getResolvedTraineePhoto(trainee) || trainee?.photoUrl || (c as any).traineePhoto || '';

    setPrintData({
      title: `${(isEn ? (c as any).certificateTitleEn : c.certificateTitle) || 'شهادة'} - ${displayTrainee}`,
      type: 'certificate',
      data: {
        certificate: c,
        cert: {
          ...c,
          language: c.language || 'ar',
          traineeNameEn: displayTrainee,
          courseNameEn: displayCourse,
          trainerNameEn: displayTrainer,
          managerNameEn: (c as any).managerNameEn || 'Dr. M. Ramadan Bkeet',
          durationText: displayDuration,
          grade: displayGrade,
          groupName: displayGroupName,
          traineePhoto: resolvedPhoto,
          isDifferentCourse
        },
        template: certTemplate,
        trainee: trainee ? { ...trainee, photoUrl: resolvedPhoto } : { fullName: displayTrainee, code: c.traineeCode, photoUrl: resolvedPhoto },
        course: course || { name: displayCourse },
        traineeName: displayTrainee,
        courseName: displayCourse,
        groupName: displayGroupName,
        grade: displayGrade,
        serialNumber: c.serialNumber || c.certificateNumber,
        issueDate: c.issueDate,
        branchName: branches.find(b => b.id === c.branchId)?.name || 'مركز النجاح للتدريب والاستشارات'
      }
    });
  };

  const handleChangeCertTheme = async (cert: Certificate, newTheme: CertificateThemeId) => {
    setCertificates(prev => prev.map(item => (item.id === cert.id ? { ...item, templateTheme: newTheme } : item)));
    try {
      await api.updateCertificate(cert.id, { templateTheme: newTheme });
      const themeSpec = resolveLightCertificateTheme(newTheme);
      showToast(`تم تحديث تصميم شهادة "${cert.traineeName}" إلى ${themeSpec.shortLabel} بنجاح ✨`, 'success');
    } catch {
      showToast('تم تطبيق التصميم محلياً، تعذر الحفظ على الخادم', 'warning');
    }
  };

  const handleBatchPrintFiltered = () => {
    if (filtered.length === 0) {
      showToast('لا توجد شهادات مطابقة للطباعة حالياً', 'warning');
      return;
    }
    const centerLogo = getEffectiveCenterLogo(settings?.logoUrl);
    const htmlList = filtered.map((c) => {
      const trainee = trainees.find(
        t =>
          t.id === c.traineeId ||
          (c.traineeCode && t.code && String(t.code).toLowerCase() === String(c.traineeCode).toLowerCase()) ||
          (c.traineeName && t.fullName && t.fullName.trim() === String(c.traineeName).trim())
      );
      const studentGroup = ctxGroups.find((g: any) => g.id === trainee?.groupId);
      const isCompletionTitle = String(c.certificateTitle || '').includes('إتمام') || (c as any).type === 'achievement';
      const isDiffCourse = Boolean((c as any).isDifferentCourse || (c as any).isCustomCourse || c.courseId === 'custom-course');
      const groupName = (isCompletionTitle || isDiffCourse) ? '' : (studentGroup?.name || (c as any).groupName || '');
      return buildA4CertificateStandaloneHtml({
        id: c.id,
        certificateTitle: c.certificateTitle,
        type: (c as any).type,
        traineeName: String(c.traineeName || trainee?.fullName || 'متدرب متميز'),
        traineeCode: c.traineeCode || trainee?.code || '',
        traineePhoto: getResolvedTraineePhoto(trainee) || trainee?.photoUrl || (c as any).traineePhoto || '',
        courseName: String(c.courseName || 'الدورة التدريبية'),
        groupName,
        grade: String(c.grade || ''),
        awardTitle: (c as any).awardTitle || String(c.grade || ''),
        customPraise: (c as any).customPraise || (c as any).certificateText || '',
        durationText: c.durationText,
        lectureTitle: (c as any).lectureTitle,
        issueDate: c.issueDate,
        serialNumber: c.serialNumber || c.certificateNumber,
        trainerName: c.trainerName,
        managerName: c.managerName || settings?.managerName || 'د. محمد رمضان بخيت',
        logoUrl: centerLogo,
        signatureImageUrl: settings?.signatureImageUrl,
        trainerSignatureUrl: settings?.trainerSignatureUrl,
        templateTheme: (c as any).templateTheme || 'royal_gold',
        pointsEarned: (c as any).pointsEarned,
        starsCount: (c as any).starsCount
      });
    });
    const ok = printBatchCertificatesAsA4Pdf(htmlList, `الشهادات_المعتمدة_${filtered.length}`);
    if (ok) {
      showToast(`تم تجهيز ملف PDF موحد لطباعة ${filtered.length} شهادة دفعة واحدة! 🖨️📄`, 'success');
    }
  };

  const handlePreviewBeforeIssue = () => {
    let finalTraineeName = formData.isCustomTrainee ? formData.customTraineeName : '';
    let finalTraineeNameEn = formData.isCustomTrainee ? formData.customTraineeNameEn : '';
    let finalTraineeCode = formData.isCustomTrainee ? formData.customTraineeCode : '';
    const registeredTrainee = !formData.isCustomTrainee
      ? trainees.find(t => t.id === formData.traineeId)
      : undefined;

    if (!formData.isCustomTrainee) {
      finalTraineeName = registeredTrainee?.fullName || 'اسم المتدرب التجريبي';
      finalTraineeNameEn = formData.traineeNameEn || registeredTrainee?.englishTraineeName || transliterateArabicToEnglish(finalTraineeName);
      finalTraineeCode = registeredTrainee?.code || 'C001';
    } else {
      if (!finalTraineeName) finalTraineeName = 'أميرة أحمد';
      if (!finalTraineeNameEn) finalTraineeNameEn = transliterateArabicToEnglish(finalTraineeName);
      if (!finalTraineeCode) finalTraineeCode = 'TR101';
    }

    const finalCourseName = formData.customCourseName || courses.find(c => c.id === formData.courseId)?.name || 'دورة IC3 الدولية لإتقان الحاسب والإنترنت';
    const finalCourseNameEn = formData.customCourseNameEn || translateCourseToEnglish(finalCourseName);
    const finalTrainer = formData.trainerName || 'م. محمد نجيب';
    const finalTrainerEn = formData.trainerNameEn || translateTrainerToEnglish(finalTrainer);
    const finalDuration = formData.durationText || '30 ساعة تدريبية معتمدة';
    const finalDurationEn = formData.durationTextEn || translateHoursToEnglish(finalDuration);

    const isEn = formData.language === 'en';
    const englishGrade = translateGradeToEnglish(formData.grade || 'امتياز مع مرتبة الشرف (A+)');
    const isDifferentCourse = Boolean(
      formData.isCustomCourse ||
        !registeredTrainee ||
        (registeredTrainee.courseId && formData.courseId && formData.courseId !== registeredTrainee.courseId)
    );
    const isCompletionTitle = (formData.certificateTitle || '').includes('إتمام');
    const previewGroupName = (isDifferentCourse || formData.isCustomCourse || isCompletionTitle) ? '' : (registeredTrainee?.groupName || '');
    const serial = 'CERT-PREVIEW-00000';

    const mockCert: any = {
      id: 'preview-temp',
      certificateNumber: serial,
      serialNumber: serial,
      traineeId: formData.traineeId || 'custom',
      traineeName: isEn ? finalTraineeNameEn : finalTraineeName,
      traineeNameEn: finalTraineeNameEn,
      traineeCode: finalTraineeCode,
      courseId: formData.isCustomCourse ? 'custom-course' : (formData.courseId || 'custom-course'),
      courseName: isEn ? finalCourseNameEn : finalCourseName,
      courseNameEn: finalCourseNameEn,
      isCustomCourse: Boolean(formData.isCustomCourse),
      isDifferentCourse,
      groupName: previewGroupName,
      branchId: formData.branchId || 'branch-1',
      issueDate: formData.issueDate || new Date().toISOString().split('T')[0],
      grade: isEn ? englishGrade : (formData.grade || 'امتياز مع مرتبة الشرف (A+)'),
      awardTitle: isEn ? englishGrade : (formData.grade || 'امتياز مع مرتبة الشرف (A+)'),
      awardTitleEn: englishGrade,
      durationText: isEn ? finalDurationEn : finalDuration,
      trainerName: isEn ? finalTrainerEn : finalTrainer,
      trainerNameEn: finalTrainerEn,
      managerName: isEn ? (formData.managerNameEn || 'Dr. Mohamed Ramadan Bkeet') : (formData.managerName || 'د. محمد رمضان بخيت'),
      managerNameEn: formData.managerNameEn || 'Dr. Mohamed Ramadan Bkeet',
      templateId: formData.templateId || undefined,
      templateTheme: formData.templateTheme || 'royal_gold',
      certificateTitle: formData.certificateTitle || 'شهادة إتمام دورة',
      certificateTitleEn: formData.certificateTitleEn || 'Certificate of Course Completion',
      language: formData.language || 'ar',
      customPraise: isEn ? (formData.customPraiseEn || 'In recognition of successfully completing the program requirements with distinction.') : (formData.customPraise || 'تقديراً لاجتيازه متطلبات الدورة بنجاح وتفوق.'),
      customPraiseEn: formData.customPraiseEn || 'In recognition of successfully completing the program requirements with distinction.',
      certificateText: isEn ? (formData.customPraiseEn || 'In recognition of successfully completing the program requirements with distinction.') : (formData.customPraise || 'تقديراً لاجتيازه متطلبات الدورة بنجاح وتفوق.')
    };

    const certTemplate = templates.find(t => t.id === formData.templateId) || templates.find(t => t.isDefault) || templates?.[0];

    setPrintData({
      title: `${isEn ? 'Certificate Preview' : 'معاينة شهادة'} - ${mockCert.traineeName}`,
      type: 'certificate',
      data: {
        certificate: mockCert,
        cert: mockCert,
        template: certTemplate,
        trainee: { fullName: mockCert.traineeName, code: mockCert.traineeCode, courseId: registeredTrainee?.courseId, photoUrl: getResolvedTraineePhoto(registeredTrainee) || registeredTrainee?.photoUrl, photo: (registeredTrainee as any)?.photo },
        course: { name: mockCert.courseName },
        traineeName: mockCert.traineeName,
        courseName: mockCert.courseName,
        groupName: previewGroupName,
        grade: mockCert.grade,
        serialNumber: mockCert.serialNumber,
        issueDate: mockCert.issueDate,
        branchName: branches.find(b => b.id === mockCert.branchId)?.name || 'مركز النجاح للتدريب والاستشارات'
      }
    });
  };

  const resolveCertBranchId = (c: Certificate): string => {
    if (c.branchId && c.branchId !== 'all') return c.branchId;
    const tr = trainees.find(t => t.id === c.traineeId || (t.code && t.code === c.traineeCode));
    if (tr?.branchId && tr.branchId !== 'all') return tr.branchId;
    return 'branch-1';
  };

  const resolveCertGroupId = (c: Certificate): string => {
    const direct = String((c as any).groupId || '').trim();
    if (direct) return direct;
    const tr = trainees.find(t => t.id === c.traineeId || (t.code && t.code === c.traineeCode));
    if (tr?.groupId) return String(tr.groupId);
    if ((tr as any)?.currentGroupId) return String((tr as any).currentGroupId);
    if (tr?.id) {
      const matchedGrp = (ctxGroups || []).find((g: any) => Array.isArray(g.traineeIds) && g.traineeIds.includes(tr.id));
      if (matchedGrp?.id) return String(matchedGrp.id);
    }
    return '';
  };

  const filtered = certificates.filter(
    (c) => {
      if (!c) return false;
      const branchId = resolveCertBranchId(c);
      const matchBranch = certBranchFilter === 'all' || branchId === certBranchFilter;
      const matchGroup = certGroupFilter === 'all' || resolveCertGroupId(c) === certGroupFilter;
      const q = searchQuery.toLowerCase().trim();
      const matchQuery = !q ||
        String(c.traineeName || '').toLowerCase().includes(q) ||
        String(c.traineeNameEn || '').toLowerCase().includes(q) ||
        String(c.courseName || '').toLowerCase().includes(q) ||
        String(c.courseNameEn || '').toLowerCase().includes(q) ||
        String(c.certificateTitle || '').toLowerCase().includes(q) ||
        String(c.serialNumber || c.certificateNumber || '').toLowerCase().includes(q);
      return matchBranch && matchGroup && matchQuery;
    }
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 sm:p-5 rounded-2xl shadow-xs backdrop-blur-md">
        <div className="min-w-0">
          <h2 className="text-base sm:text-xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-500 shrink-0" />
            <span className="truncate">إدارة الشهادات والنماذج المعتمدة</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 hidden sm:block">
            إصدار شهادات التقدير والتفوق في المحاضرات ونماذج الشهادات الموثقة بالباركود
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2">
          {/* Prominent Lecture Excellence Certificate Button */}
          <button
            onClick={() => setIsLectureModalOpen(true)}
            className="col-span-2 sm:col-span-1 flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-lg sm:rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px] sm:text-xs shadow-xs transition-all active:scale-95 cursor-pointer"
          >
            <Crown className="w-3.5 h-3.5 text-slate-950 shrink-0" />
            <span className="truncate">شهادة تفوق في محاضرة</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (!top3CourseId && courses[0]?.id) setTop3CourseId(courses[0].id);
              setIsTop3ModalOpen(true);
            }}
            className="flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg sm:rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] sm:text-xs shadow-xs transition-all cursor-pointer"
          >
            <Star className="w-3.5 h-3.5 text-amber-200 shrink-0" />
            <span className="truncate">أوائل المجموعة</span>
          </button>

          <button
            onClick={() => {
              setEditingTemplate(undefined);
              setIsVisualBuilderOpen(true);
            }}
            className="flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg sm:rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] sm:text-xs shadow-xs transition-all active:scale-95 cursor-pointer"
          >
            <Palette className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">تصميم مرئي</span>
          </button>

          <button
            onClick={() => setIsAddTemplateModalOpen(true)}
            className="flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg sm:rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-[11px] sm:text-xs border border-slate-200 dark:border-slate-700 transition-all cursor-pointer"
          >
            <LayoutTemplate className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
            <span className="truncate">نموذج نصي</span>
          </button>

          <button
            onClick={handleOpenAdd}
            className="flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-lg sm:rounded-xl bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-slate-950 font-bold text-[11px] sm:text-xs shadow-xs transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-amber-400 dark:text-amber-600 shrink-0" />
            <span className="truncate">شهادة دورة</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-2 sm:flex items-center gap-1.5 sm:gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('certificates')}
          className={`px-3 sm:px-4 py-2 rounded-xl text-[11px] sm:text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === 'certificates'
              ? 'bg-amber-500 text-slate-950 shadow-xs font-black'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800/80'
          }`}
        >
          <FileCheck className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">الشهادات ({certificates.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('templates')}
          className={`px-3 sm:px-4 py-2 rounded-xl text-[11px] sm:text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === 'templates'
              ? 'bg-amber-500 text-slate-950 shadow-xs font-black'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800/80'
          }`}
        >
          <LayoutTemplate className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">القوالب ({templates.length})</span>
        </button>
      </div>

      {/* Search & Filter Bar (Certificates Tab) */}
      {activeTab === 'certificates' && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-slate-900/80 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">الفرع:</span>
            <button
              onClick={() => setCertBranchFilter('all')}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition-all ${
                certBranchFilter === 'all'
                  ? 'bg-amber-500 text-slate-950 font-black shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              🏢 جميع الفروع ({certificates.length})
            </button>
            {(branches || []).map(b => (
              <button
                key={b.id}
                onClick={() => setCertBranchFilter(b.id)}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition-all ${
                  certBranchFilter === b.id
                    ? 'bg-amber-500 text-slate-950 font-black shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                📍 {b.name} ({certificates.filter(c => resolveCertBranchId(c) === b.id).length})
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={certGroupFilter}
              onChange={(e) => {
                const nextVal = e.target.value;
                setCertGroupFilter(nextVal);
                setTop3GroupId(nextVal === 'all' ? '' : nextVal);
                saveActiveGroupId(nextVal === 'all' ? 'all_branch' : nextVal);
              }}
              className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            >
              <option value="all">جميع المجموعات</option>
              {(ctxGroups || [])
                .filter((g: any) => certBranchFilter === 'all' || g.branchId === certBranchFilter)
                .map((g: any) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
            </select>
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
              <input
                type="text"
                placeholder="بحث بالرقم المسلسل، اسم الطالب، أو الدورة..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pr-9 pl-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
            </div>
            {filtered.length > 0 && (
              <button
                type="button"
                onClick={handleBatchPrintFiltered}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-200 text-white dark:text-slate-950 font-black text-xs shadow-xs transition-all cursor-pointer whitespace-nowrap"
                title="طباعة أو حفظ جميع الشهادات المعروضة في ملف PDF واحد"
              >
                <Printer className="w-3.5 h-3.5 text-amber-400 dark:text-amber-600" />
                <span>طباعة الكل (PDF) ({filtered.length})</span>
              </button>
            )}
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono font-bold whitespace-nowrap">
              {filtered.length} شهادة صادرة
            </span>
          </div>
        </div>
      )}

      {/* TAB 1: Issued Certificates Grid */}
      {activeTab === 'certificates' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {isLoading ? (
            <div className="col-span-full py-12 text-center text-slate-500 dark:text-slate-400">
              جاري تحميل سجل الشهادات...
            </div>
          ) : filtered.length === 0 ? (
            <div className="col-span-full py-14 px-6 text-center bg-white dark:bg-slate-900/60 rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800 shadow-xs">
              <div className="w-16 h-16 mx-auto rounded-3xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-500 mb-3 shadow-xs">
                <Award className="w-8 h-8" />
              </div>
              <h3 className="font-black text-base text-slate-900 dark:text-slate-100">
                لا توجد شهادات صادرة تطابق البحث
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
                يمكنك إصدار شهادة تقدير فورية لمتدرب متميز في محاضرة، أو إصدار شهادة دورة تدريبية معتمدة.
              </p>
              
              <div className="mt-5 flex items-center justify-center gap-3">
                <button
                  onClick={() => setIsLectureModalOpen(true)}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:brightness-105 text-slate-950 font-black text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Crown className="w-4 h-4 text-slate-950" />
                  <span>إصدار شهادة تفوق في محاضرة 🎖️</span>
                </button>
                <button
                  onClick={handleOpenAdd}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs border border-slate-200 dark:border-slate-700 transition-all cursor-pointer"
                >
                  إصدار شهادة دورة
                </button>
              </div>
            </div>
          ) : (
            filtered.map((cert) => {
              const tmpl = templates.find((t) => t.id === cert.templateId);
              const certTitleStr = String(cert.certificateTitle || '');
              const certGradeStr = String(cert.grade || '');
              const certSerialStr = String(cert.serialNumber || cert.certificateNumber || '');
              const isMedal = cert.type === 'excellence' || certTitleStr.includes('وسام') || certGradeStr.includes('وسام');
              const isLectureCert = isMedal || certSerialStr.includes('STAR') || certGradeStr.includes('نجم') || certGradeStr.includes('نقطة');
              const certBranch = branches.find(b => b.id === resolveCertBranchId(cert))?.name || 'فرع النجاح';
              const isEn = cert.language === 'en';
              const displayTraineeName = isEn ? (cert.traineeNameEn || cert.traineeName) : cert.traineeName;
              const displayCourseName = isEn ? (cert.courseNameEn || cert.courseName) : cert.courseName;
              const currentThemeKey = ((cert as any).templateTheme && (cert as any).templateTheme in CERTIFICATE_LIGHT_THEMES)
                ? (cert as any).templateTheme as CertificateThemeId
                : 'royal_gold';

              return (
                <div
                  key={cert.id}
                  className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xs hover:shadow-md hover:border-amber-400 dark:hover:border-amber-500/50 transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2 flex-wrap">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <div className="flex items-center gap-1 text-[11px] font-mono text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 px-2.5 py-0.5 rounded-lg border border-amber-300 dark:border-amber-500/20">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>{cert.serialNumber || cert.certificateNumber}</span>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 rounded-lg font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                          📍 {certBranch}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded-lg font-bold bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                          {isEn ? '🇺🇸 English' : '🇸🇦 عربي'}
                        </span>
                      </div>
                      <span className={`text-[10px] px-2 py-0.5 rounded-lg font-bold border ${
                        isMedal
                          ? 'bg-amber-400 text-slate-950 border-amber-500 font-black shadow-xs'
                          : isLectureCert
                            ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700/60'
                            : 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                      }`}>
                        {isMedal ? '🏅 وسام تميز ملكي' : isLectureCert ? '⭐ تفوق في محاضرة' : 'مصدقة وفعالة 🌟'}
                      </span>
                    </div>

                    <h3 className="font-black text-base text-slate-900 dark:text-slate-100 mt-2">{displayTraineeName}</h3>
                    <p className="text-xs text-amber-700 dark:text-amber-300 font-bold">{displayCourseName}</p>

                    <div className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-700/60 my-3">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 dark:text-slate-400">التقدير / الاستحقاق:</span>
                        <span className="font-bold text-amber-700 dark:text-amber-300">{cert?.grade || 'امتياز'}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 dark:text-slate-400">الفرع المعتمد:</span>
                        <span className="font-bold text-slate-700 dark:text-slate-300">{certBranch}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500 dark:text-slate-400 shrink-0">النموذج المستخدم:</span>
                        <select
                          value={currentThemeKey}
                          onChange={(e) => handleChangeCertTheme(cert, e.target.value as CertificateThemeId)}
                          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-0.5 text-[11px] font-bold text-indigo-700 dark:text-indigo-300 focus:outline-none focus:ring-1 focus:ring-amber-400 cursor-pointer"
                          title="تحديث تصميم ونموذج هذه الشهادة فوراً"
                        >
                          {(Object.keys(CERTIFICATE_LIGHT_THEMES) as CertificateThemeId[]).map(tid => (
                            <option key={tid} value={tid}>
                              {CERTIFICATE_LIGHT_THEMES[tid].shortLabel}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 dark:text-slate-400">تاريخ الإصدار:</span>
                        <span className="font-mono text-slate-600 dark:text-slate-300">{cert.issueDate}</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono flex items-center gap-1">
                      <QrCode className="w-3.5 h-3.5 text-amber-500" />
                      QR Verified
                    </span>

                    <div className="flex gap-2">
                      <button
                        onClick={() => handleDeleteCertificate(cert.id)}
                        className="flex items-center justify-center w-8 h-8 rounded-xl bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-500 hover:text-white text-rose-500 dark:text-rose-400 border border-rose-200 dark:border-rose-500/25 transition-all duration-150 active:scale-90 cursor-pointer"
                        title="حذف الشهادة"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handlePrintCert(cert)}
                        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors shadow-xs cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>معاينة وطباعة</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: Certificate Templates & Modern A4 Design Gallery */}
      {activeTab === 'templates' && (
        <div className="space-y-6">
          {/* Built-in Updated 9 A4 Landscape Designs Gallery */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="font-black text-sm sm:text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <Palette className="w-4 h-4 text-pink-500" />
                  <span>النماذج والتصاميم الحديثة المعتمدة (A4 Landscape) — {Object.keys(CERTIFICATE_LIGHT_THEMES).length} نماذج</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  معاينة جميع تصاميم الشهادات المحدثة وإصدار أو تجربة أي نموذج فوراً بضغطة زر
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {(Object.values(CERTIFICATE_LIGHT_THEMES)).map((th) => (
                <div
                  key={th.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 flex flex-col justify-between gap-3 hover:border-amber-400 dark:hover:border-amber-500/60 transition-all shadow-2xs"
                >
                  {/* Miniature Certificate Visual Preview */}
                  <div
                    className="w-full aspect-[297/210] rounded-xl p-3 flex flex-col justify-between relative overflow-hidden shadow-xs"
                    style={{
                      background: th.paperGradient,
                      border: `3px double ${th.outerBorder}`
                    }}
                  >
                    <div
                      className="w-full py-1.5 px-3 rounded-lg text-center flex items-center justify-between"
                      style={{
                        background: ['sapphire_banner', 'amethyst_creative', 'tech_grid', 'vip_navy_frame', 'crimson_medallion'].includes(th.layoutVariant)
                          ? th.bannerBg
                          : th.layoutVariant === 'rose_blossom'
                          ? 'linear-gradient(90deg, #fff1f5, #fce7f3, #fff1f5)'
                          : 'transparent',
                        borderBottom: `1.5px solid ${th.innerBorder}`
                      }}
                    >
                      <span className="text-xs font-black" style={{ color: th.rosetteColor }}>{th.cornerSymbol}</span>
                      <span
                        className="text-xs font-black truncate"
                        style={{
                          color: ['sapphire_banner', 'amethyst_creative', 'tech_grid', 'vip_navy_frame', 'crimson_medallion'].includes(th.layoutVariant)
                            ? th.bannerText
                            : th.titleText
                        }}
                      >
                        شهادة شكر وتقدير
                      </span>
                      <span className="text-xs font-black" style={{ color: th.rosetteColor }}>{th.cornerSymbol}</span>
                    </div>

                    <div className="text-center space-y-1 my-auto">
                      <div className="text-[10px] font-bold" style={{ color: th.introText }}>
                        يمنحها مركز النجاح للمتدرب المتميز:
                      </div>
                      <div
                        className="text-sm font-black inline-block px-4 pb-0.5"
                        style={{ color: th.nameColor, borderBottom: `2px solid ${th.nameRule}` }}
                      >
                        الاسم الكامل للمتدرب
                      </div>
                      <div
                        className="mx-auto w-fit px-3 py-0.5 text-[10px] font-black mt-1"
                        style={{
                          background: th.plaqueBg,
                          border: `1px solid ${th.plaqueBorder}`,
                          color: th.plaqueText,
                          borderRadius: '999px'
                        }}
                      >
                        {th.cornerSymbol} التميز والتفوق {th.cornerSymbol}
                      </div>
                    </div>

                    <div
                      className="flex items-center justify-between pt-1.5 text-[9px] font-bold"
                      style={{ borderTop: `1px solid ${th.footerBorder}`, color: th.footerLabel }}
                    >
                      <span>المدرب المشرف</span>
                      <span>د. محمد رمضان بخيت</span>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-black text-xs sm:text-sm text-slate-900 dark:text-white">{th.name}</h4>
                      <span
                        className="w-4 h-4 rounded-full border border-white shadow-xs shrink-0"
                        style={{ background: `linear-gradient(135deg, ${th.swatchPrimary}, ${th.swatchSecondary})` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{th.shortDesc}</p>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        const sampleTrainee = trainees[0];
                        const sampleCourse = courses[0];
                        const mockPreviewCert: any = {
                          id: 'preview-' + th.id,
                          serialNumber: 'NAGAH-PREVIEW-01',
                          certificateNumber: 'NAGAH-PREVIEW-01',
                          traineeId: sampleTrainee?.id || 'sample',
                          traineeName: sampleTrainee?.fullName || 'نموذج عرض الشهادة',
                          traineeCode: sampleTrainee?.code || 'C001',
                          courseId: sampleCourse?.id || 'course-1',
                          courseName: sampleCourse?.name || 'تكنولوجيا المعلومات والحاسب الآلي',
                          groupName: ctxGroups.find((g: any) => g.id === sampleTrainee?.groupId)?.name || '',
                          issueDate: new Date().toISOString().split('T')[0],
                          grade: 'المركز الأول والدرجة النهائية (100/100)',
                          awardTitle: 'المركز الأول والدرجة النهائية 🏆',
                          certificateTitle: 'شهادة شكر وتقدير',
                          trainerName: 'المدرب المشرف',
                          managerName: settings?.managerName || 'د. محمد رمضان بخيت',
                          templateTheme: th.id,
                          type: 'appreciation',
                          language: 'ar'
                        };
                        handlePrintCert(mockPreviewCert);
                      }}
                      className="flex-1 py-2 px-3 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                    >
                      <Eye className="w-3.5 h-3.5 text-indigo-500" />
                      <span>معاينة</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleOpenAdd();
                        setFormData((prev: any) => ({ ...prev, templateTheme: th.id }));
                      }}
                      className="flex-1 py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>إصدار شهادة</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Saved Custom & Legacy Templates List */}
          {templates && templates.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-black text-sm text-slate-800 dark:text-slate-200 flex items-center gap-2">
                <LayoutTemplate className="w-4 h-4 text-indigo-500" />
                <span>القوالب المحفوظة المخصصة ({templates.length})</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(templates || []).filter(Boolean).map((tmpl) => (
                  <div
                    key={tmpl.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xs flex flex-col justify-between hover:border-indigo-400 dark:hover:border-indigo-500/50 transition-all relative overflow-hidden"
                  >
                    {tmpl.isDefault && (
                      <div className="absolute top-0 left-0 bg-amber-500 text-slate-950 text-[10px] font-black px-3 py-0.5 rounded-br-xl shadow-xs">
                        النموذج الافتراضي ⭐
                      </div>
                    )}

                    <div>
                      <div className="flex items-center gap-2 mb-3 mt-1">
                        <div
                          className="w-4 h-4 rounded-full border border-white/40 shadow-xs"
                          style={{ backgroundColor: tmpl.primaryColor || '#d97706' }}
                        />
                        <h3 className="font-black text-sm text-slate-900 dark:text-slate-100">{tmpl.name}</h3>
                      </div>

                      <div className="p-4 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-center space-y-2 mb-4">
                        <span className="text-[10px] uppercase tracking-wider text-amber-700 dark:text-amber-400 font-bold font-mono">
                          {tmpl.theme}
                        </span>
                        <h4 className="font-bold text-xs text-slate-900 dark:text-slate-100">{tmpl.titleArabic}</h4>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">{tmpl.subTitleArabic}</p>
                        <div className="flex justify-between items-center text-[9px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-700">
                          <span>{tmpl.trainerTitle}: المعتمد</span>
                          <span className="font-mono text-amber-600 dark:text-amber-400">{tmpl.sealText}</span>
                          <span>{tmpl.managerTitle}: {tmpl.managerName}</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 flex items-center justify-between border-t border-slate-100 dark:border-slate-800">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">إطار {tmpl.borderStyle}</span>
                      <div className="flex gap-1.5 items-center">
                        <button
                          onClick={() => handleDeleteTemplate(tmpl.id)}
                          className="text-[10px] bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-600 text-rose-500 hover:text-white border border-rose-200 dark:border-rose-500/20 px-2 py-1 rounded-lg shadow-2xs transition-all duration-150 flex items-center gap-1 active:scale-95 cursor-pointer"
                          title="حذف نموذج الشهادة"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>حذف</span>
                        </button>
                        {tmpl.isCustomVisual && (
                          <button
                            onClick={() => {
                              setEditingTemplate(tmpl);
                              setIsVisualBuilderOpen(true);
                            }}
                            className="text-[10px] bg-slate-200 dark:bg-slate-700 hover:bg-emerald-600 text-slate-800 dark:text-white px-2 py-1 rounded-lg shadow-2xs transition-colors flex items-center gap-1 cursor-pointer"
                          >
                            <Palette className="w-3 h-3" />
                            تعديل
                          </button>
                        )}
                        <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold">
                          {tmpl.showQrCode ? '✓ يدعم الـ QR' : ''}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODAL: Issue Course Certificate */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-md overflow-hidden" dir="rtl">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden text-slate-900 dark:text-slate-100">
            {/* Header */}
            <div className="shrink-0 p-4 sm:px-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-gradient-to-r from-amber-500/10 via-slate-50 to-amber-500/10 dark:from-amber-500/5 dark:via-slate-900 dark:to-amber-500/5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center text-slate-950 font-black shadow-md shadow-amber-500/20">
                  <Award className="w-5 h-5 text-slate-950" />
                </div>
                <div>
                  <h3 className="font-black text-base sm:text-lg text-slate-900 dark:text-slate-100">
                    إصدار وتوثيق شهادة دورة معتمدة 📜
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    إصدار شهادة لدورة حالية أو برنامج مخصص (مثل IC3، ICDL)، مع الترجمة التلقائية الفورية بالكامل
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCertificate} className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-6 space-y-5 text-xs">
              {/* TOP BAR: Language Selector + Branch Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700/70">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>لغة إصدار الشهادة (Language):</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleSwitchLanguage('ar')}
                      className={`py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        formData.language !== 'en'
                          ? 'bg-amber-500 text-slate-950 font-black shadow-sm ring-2 ring-amber-400/40'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <span>🇸🇦</span>
                      <span>شهادة بالعربية</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitchLanguage('en')}
                      className={`py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        formData.language === 'en'
                          ? 'bg-indigo-600 text-white font-black shadow-sm ring-2 ring-indigo-400/40'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <span>🇺🇸</span>
                      <span>English Certificate</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5">
                    الفرع المعتمد للإصدار والتوثيق *
                  </label>
                  <select
                    value={formData.branchId || 'branch-1'}
                    onChange={(e) => setFormData({ ...formData, branchId: e.target.value })}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-bold focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                  >
                    {(branches || []).map(b => (
                      <option key={b.id} value={b.id}>
                        📍 {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* SECTION 1: TRAINEE SELECTION / CUSTOM ENTRY */}
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    <h4 className="font-black text-sm text-slate-900 dark:text-slate-100">بيانات المتدرب / الطالب</h4>
                  </div>
                  <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setFormData((prev: any) => ({ ...prev, isCustomTrainee: false }))}
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                        !formData.isCustomTrainee
                          ? 'bg-amber-500 text-slate-950 font-black shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                      }`}
                    >
                      👥 اختيار طالب مسجل
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData((prev: any) => ({ ...prev, isCustomTrainee: true }))}
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                        formData.isCustomTrainee
                          ? 'bg-amber-500 text-slate-950 font-black shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                      }`}
                    >
                      ✍️ متدرب مخصص (غير مسجل)
                    </button>
                  </div>
                </div>

                {!formData.isCustomTrainee ? (
                  <div className="space-y-3">
                    {(() => {
                      const q = traineeModalSearch.trim().toLowerCase();
                      const filteredModalTrainees = (trainees || []).filter((t) => {
                        if (!q) return true;
                        return (
                          (t.fullName || '').toLowerCase().includes(q) ||
                          (t.code || '').toLowerCase().includes(q) ||
                          (t.phone || '').toLowerCase().includes(q)
                        );
                      });
                      const selectModalTrainee = (tid: string) => {
                        const tr = trainees.find((t) => t.id === tid);
                        const enName = tr?.englishTraineeName || (tr ? transliterateArabicToEnglish(tr.fullName) : '');
                        setFormData((prev: any) => ({
                          ...prev,
                          traineeId: tid,
                          traineeNameEn: enName,
                          customTraineeNameEn: enName
                        }));
                      };
                      return (
                        <div className="space-y-2">
                          <label className="block text-slate-700 dark:text-slate-300 font-bold">
                            ابحث بالاسم أو الكود أو اختر من قاعدة البيانات ({filteredModalTrainees.length} / {(trainees || []).length} متدرب) *
                          </label>
                          <div className="relative">
                            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
                            <input
                              type="text"
                              value={traineeModalSearch}
                              onChange={(e) => {
                                const val = e.target.value;
                                setTraineeModalSearch(val);
                                const lower = val.trim().toLowerCase();
                                if (lower) {
                                  const exactCodeMatch = (trainees || []).find(
                                    (t) => (t.code || '').toLowerCase() === lower
                                  );
                                  if (exactCodeMatch) {
                                    selectModalTrainee(exactCodeMatch.id);
                                  } else {
                                    const matches = (trainees || []).filter(
                                      (t) =>
                                        (t.fullName || '').toLowerCase().includes(lower) ||
                                        (t.code || '').toLowerCase().includes(lower) ||
                                        (t.phone || '').toLowerCase().includes(lower)
                                    );
                                    if (matches.length === 1) {
                                      selectModalTrainee(matches[0].id);
                                    }
                                  }
                                }
                              }}
                              placeholder="اكتب اسم الطالب أو كوده (مثال: أميرة أو C005) للبحث الفوري..."
                              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pr-9 pl-8 py-2 text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                            />
                            {traineeModalSearch && (
                              <button
                                type="button"
                                onClick={() => setTraineeModalSearch('')}
                                className="absolute left-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                                title="مسح البحث"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>

                          {traineeModalSearch.trim() && filteredModalTrainees.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1.5 rounded-xl bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30">
                              {filteredModalTrainees.slice(0, 8).map((t) => {
                                const isSel = formData.traineeId === t.id;
                                return (
                                  <button
                                    key={t.id}
                                    type="button"
                                    onClick={() => selectModalTrainee(t.id)}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                                      isSel
                                        ? 'bg-amber-500 text-slate-950 font-black shadow-xs'
                                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-amber-400'
                                    }`}
                                  >
                                    <span>{t.fullName}</span>
                                    <span className="font-mono text-[10px] opacity-75">({t.code || '-'})</span>
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          <select
                            value={formData.traineeId || ''}
                            onChange={(e) => selectModalTrainee(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/20 font-medium"
                          >
                            <option value="">-- اختر المتدرب ({filteredModalTrainees.length}) --</option>
                            {filteredModalTrainees.map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.fullName} ({t.code || 'بدون كود'}) - {courses.find(c => c.id === t.courseId)?.name || 'دورة'}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    })()}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <div>
                        <label className="block text-slate-600 dark:text-slate-400 font-bold mb-1">
                          اسم المتدرب بالعربية:
                        </label>
                        <input
                          type="text"
                          readOnly
                          value={trainees.find(t => t.id === formData.traineeId)?.fullName || 'يرجى اختيار متدرب'}
                          className="w-full bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-bold focus:outline-none"
                        />
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-slate-600 dark:text-slate-400 font-bold">
                            اسم المتدرب بالإنجليزية:
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              const tr = trainees.find(t => t.id === formData.traineeId);
                              if (tr) {
                                const en = transliterateArabicToEnglish(tr.fullName);
                                setFormData((prev: any) => ({ ...prev, traineeNameEn: en, customTraineeNameEn: en }));
                              }
                            }}
                            className="text-[10px] text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1 font-bold cursor-pointer"
                          >
                            <Sparkles className="w-3 h-3" />
                            <span>تحديث الترجمة</span>
                          </button>
                        </div>
                        <input
                          type="text"
                          value={formData.traineeNameEn || ''}
                          onChange={(e) => setFormData((prev: any) => ({ ...prev, traineeNameEn: e.target.value, customTraineeNameEn: e.target.value }))}
                          placeholder="English Trainee Name"
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-[11px] text-amber-800 dark:text-amber-300">
                      💡 يمكنك هنا كتابة اسم أي متدرب (مثل طالبة قديمة كانت مسجلة منذ سنوات كـ <strong>أميرة أحمد</strong>) دون الحاجة لتسجيلها المسبق.
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                          اسم المتدرب بالعربية *
                        </label>
                        <input
                          type="text"
                          required={formData.isCustomTrainee}
                          placeholder="مثال: أميرة أحمد محمود"
                          value={formData.customTraineeName || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setFormData((prev: any) => ({
                              ...prev,
                              customTraineeName: val,
                              customTraineeNameEn: transliterateArabicToEnglish(val),
                              traineeNameEn: transliterateArabicToEnglish(val)
                            }));
                          }}
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-bold focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-slate-700 dark:text-slate-300 font-bold">
                            الاسم بالإنجليزية (مترجم تلقائياً) *
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              if (formData.customTraineeName) {
                                const en = transliterateArabicToEnglish(formData.customTraineeName);
                                setFormData((prev: any) => ({ ...prev, customTraineeNameEn: en, traineeNameEn: en }));
                              }
                            }}
                            className="text-[10px] text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1 font-bold cursor-pointer"
                          >
                            <Sparkles className="w-3 h-3" />
                            <span>✨ ترجمة الاسم</span>
                          </button>
                        </div>
                        <input
                          type="text"
                          required={formData.isCustomTrainee}
                          placeholder="e.g. Amira Ahmed Mahmoud"
                          value={formData.customTraineeNameEn || ''}
                          onChange={(e) => setFormData((prev: any) => ({ ...prev, customTraineeNameEn: e.target.value, traineeNameEn: e.target.value }))}
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-600 dark:text-slate-400 font-bold mb-1">
                          كود المتدرب (اختياري)
                        </label>
                        <input
                          type="text"
                          placeholder="مثال: TR-2023"
                          value={formData.customTraineeCode || ''}
                          onChange={(e) => setFormData((prev: any) => ({ ...prev, customTraineeCode: e.target.value }))}
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-600 dark:text-slate-400 font-bold mb-1">
                          رقم الهاتف (اختياري)
                        </label>
                        <input
                          type="text"
                          placeholder="01xxxxxxxxx"
                          value={formData.customTraineePhone || ''}
                          onChange={(e) => setFormData((prev: any) => ({ ...prev, customTraineePhone: e.target.value }))}
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* SECTION 2: COURSE SELECTION / CUSTOM COURSE */}
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-indigo-500" />
                    <h4 className="font-black text-sm text-slate-900 dark:text-slate-100">الدورة التدريبية أو البرنامج</h4>
                  </div>
                  <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setFormData((prev: any) => ({ ...prev, isCustomCourse: false }))}
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                        !formData.isCustomCourse
                          ? 'bg-indigo-600 text-white font-black shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                      }`}
                    >
                      📚 اختيار دورة حالية
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData((prev: any) => ({ ...prev, isCustomCourse: true }))}
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                        formData.isCustomCourse
                          ? 'bg-indigo-600 text-white font-black shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                      }`}
                    >
                      ⚡ دورة / برنامج مخصص
                    </button>
                  </div>
                </div>

                {!formData.isCustomCourse ? (
                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                      اختر الدورة من الدورات النشطة *
                    </label>
                    <select
                      value={formData.courseId ?? ''}
                      onChange={(e) => handleCourseChange(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    >
                      {(courses || []).map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.hoursCount || c.durationHours || 30} ساعة تدريبية)
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/30 text-[11px] text-indigo-900 dark:text-indigo-300">
                      💡 يمكنك كتابة أي برنامج تدريبي (مثل <strong>دورة IC3 الدولية لإتقان الحاسب والإنترنت</strong> أو <strong>ICDL</strong>) وسيقوم النظام بترجمته تلقائياً للإنجليزية!
                    </div>

                    {/* Quick Course Presets */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">برامج سريعة:</span>
                      {[
                        { ar: 'دورة IC3 الدولية لإتقان الحاسب والإنترنت', en: 'IC3 Internet and Computing Core Certification' },
                        { ar: 'برنامج الرخصة الدولية لقيادة الحاسب ICDL', en: 'International Computer Driving Licence (ICDL)' },
                        { ar: 'دورة تطوير تطبيقات الويب والبرمجة', en: 'Full-Stack Web Development Program' },
                        { ar: 'دورة الذكاء الاصطناعي وتحليل البيانات', en: 'Artificial Intelligence & Data Analytics Course' },
                        { ar: 'دورة التصميم الجرافيكي والمونتاج', en: 'Graphic Design & Digital Media Course' },
                        { ar: 'مهارات الحاسب الآلي وتكنولوجيا المعلومات ICT', en: 'Information & Communications Technology (ICT)' }
                      ].map((preset, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setFormData((prev: any) => ({
                              ...prev,
                              customCourseName: preset.ar,
                              customCourseNameEn: preset.en
                            }));
                          }}
                          className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-slate-100 dark:bg-slate-800 hover:bg-amber-100 dark:hover:bg-amber-500/20 text-slate-700 dark:text-slate-300 hover:text-amber-800 transition-colors border border-slate-200 dark:border-slate-700 cursor-pointer"
                        >
                          + {preset.ar.split(' ')[1] || preset.ar.slice(0, 15)}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                          اسم الدورة / البرنامج بالعربية *
                        </label>
                        <input
                          type="text"
                          required={formData.isCustomCourse}
                          placeholder="مثال: دورة IC3 الدولية لإتقان الحاسب والإنترنت"
                          value={formData.customCourseName || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setFormData((prev: any) => ({
                              ...prev,
                              customCourseName: val,
                              customCourseNameEn: translateCourseToEnglish(val)
                            }));
                          }}
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-bold focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-slate-700 dark:text-slate-300 font-bold">
                            اسم الدورة بالإنجليزية (مترجم تلقائياً) *
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              if (formData.customCourseName) {
                                setFormData((prev: any) => ({
                                  ...prev,
                                  customCourseNameEn: translateCourseToEnglish(prev.customCourseName)
                                }));
                              }
                            }}
                            className="text-[10px] text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 font-bold cursor-pointer"
                          >
                            <Sparkles className="w-3 h-3" />
                            <span>✨ ترجمة الدورة</span>
                          </button>
                        </div>
                        <input
                          type="text"
                          required={formData.isCustomCourse}
                          placeholder="e.g. IC3 Internet and Computing Core Certification"
                          value={formData.customCourseNameEn || ''}
                          onChange={(e) => setFormData((prev: any) => ({ ...prev, customCourseNameEn: e.target.value }))}
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* SECTION 3: TRAINING HOURS & INSTRUCTOR / MANAGER DETAILS */}
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <h4 className="font-black text-sm text-slate-900 dark:text-slate-100">ساعات التدريب والاعتماد والمدرب المشرف</h4>
                </div>

                {/* Training Hours with Quick Chips */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-slate-700 dark:text-slate-300">
                      عدد ساعات التدريب المعتمدة:
                    </label>
                    <div className="flex items-center gap-1">
                      {[15, 20, 30, 45, 60, 120].map((h) => (
                        <button
                          key={h}
                          type="button"
                          onClick={() => {
                            setFormData((prev: any) => ({
                              ...prev,
                              durationText: `${h} ساعة تدريبية معتمدة`,
                              durationTextEn: `${h} Accredited Training Hours`
                            }));
                          }}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                            formData.durationText?.startsWith(String(h))
                              ? 'bg-emerald-600 text-white font-black'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                          }`}
                        >
                          {h} س
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <input
                        type="text"
                        placeholder="مثال: 30 ساعة تدريبية معتمدة"
                        value={formData.durationText || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFormData((prev: any) => ({
                            ...prev,
                            durationText: val,
                            durationTextEn: translateHoursToEnglish(val)
                          }));
                        }}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-bold focus:outline-none"
                      />
                    </div>
                    <div>
                      <input
                        type="text"
                        placeholder="e.g. 30 Accredited Training Hours"
                        value={formData.durationTextEn || ''}
                        onChange={(e) => setFormData((prev: any) => ({ ...prev, durationTextEn: e.target.value }))}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-bold focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Trainer & Manager Names */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-slate-700 dark:text-slate-300 font-bold">
                        اسم المدرب المشرف (عربي):
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          if (formData.trainerName) {
                            setFormData((prev: any) => ({
                              ...prev,
                              trainerNameEn: translateTrainerToEnglish(prev.trainerName)
                            }));
                          }
                        }}
                        className="text-[10px] text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 font-bold cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>ترجمة المدرب</span>
                      </button>
                    </div>
                    <input
                      type="text"
                      placeholder="مثال: م. محمد نجيب"
                      value={formData.trainerName || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFormData((prev: any) => ({
                          ...prev,
                          trainerName: val,
                          trainerNameEn: translateTrainerToEnglish(val)
                        }));
                      }}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-bold focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                      اسم المدرب بالإنجليزية:
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Eng. Mohamed Nagib"
                      value={formData.trainerNameEn || ''}
                      onChange={(e) => setFormData((prev: any) => ({ ...prev, trainerNameEn: e.target.value }))}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-bold focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                      مدير عام المركز (الاعتماد الرسمي):
                    </label>
                    <input
                      type="text"
                      value={formData.managerName || 'د. محمد رمضان بخيت'}
                      onChange={(e) => setFormData((prev: any) => ({ ...prev, managerName: e.target.value }))}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-bold focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                      المدير بالإنجليزية:
                    </label>
                    <input
                      type="text"
                      value={formData.managerNameEn || 'Dr. M. Ramadan Bkeet'}
                      onChange={(e) => setFormData((prev: any) => ({ ...prev, managerNameEn: e.target.value }))}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-bold focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 4: GRADE, DATE & CERTIFICATE TITLE */}
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <h4 className="font-black text-sm text-slate-900 dark:text-slate-100">التقدير العام وتاريخ الإصدار ومسمى الشهادة</h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                      التقدير العام *
                    </label>
                    <select
                      value={formData.grade ?? ''}
                      onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-bold focus:outline-none"
                    >
                      <option value="امتياز مع مرتبة الشرف (A+)">امتياز مع مرتبة الشرف (A+)</option>
                      <option value="ممتاز (Excellent - A)">ممتاز (Excellent - A)</option>
                      <option value="جيد جداً مرتفع (Very Good - B+)">جيد جداً مرتفع (Very Good - B+)</option>
                      <option value="جيد جداً (Very Good - B)">جيد جداً (Very Good - B)</option>
                      <option value="جيد (Good - C)">جيد (Good - C)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                      مسمى الشهادة بالعربية:
                    </label>
                    <input
                      type="text"
                      value={formData.certificateTitle || 'شهادة إتمام دورة'}
                      onChange={(e) => setFormData({ ...formData, certificateTitle: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-bold focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                      تاريخ التوثيق والإصدار:
                    </label>
                    <input
                      type="date"
                      value={formData.issueDate ?? ''}
                      onChange={(e) => setFormData({ ...formData, issueDate: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono focus:outline-none font-bold"
                    />
                  </div>
                </div>

                {formData.language === 'en' && (
                  <div>
                    <label className="block text-indigo-900 dark:text-indigo-300 font-bold mb-1">
                      مسمى الشهادة بالإنجليزية (Title in English):
                    </label>
                    <input
                      type="text"
                      value={formData.certificateTitleEn || 'Certificate of Course Completion'}
                      onChange={(e) => setFormData({ ...formData, certificateTitleEn: e.target.value })}
                      className="w-full bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-bold focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {/* SECTION 5: DISTINCT THEME SELECTION */}
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <Palette className="w-4 h-4 text-amber-500" />
                    <h4 className="font-black text-sm text-slate-900 dark:text-slate-100">
                      قالب وتصميم الشهادة الرسمي
                    </h4>
                  </div>
                  <span className="text-[11px] text-slate-500">اختر الطابع اللوني والزخرفي</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
                  {Object.values(CERTIFICATE_LIGHT_THEMES).map((th) => {
                    const isSelected = (formData.templateTheme || 'royal_gold') === th.id;
                    return (
                      <button
                        key={th.id}
                        type="button"
                        onClick={() => setFormData({ ...formData, templateTheme: th.id })}
                        className={`p-2.5 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center justify-between gap-1.5 ${
                          isSelected
                            ? 'border-amber-500 bg-amber-50 dark:bg-amber-500/10 ring-2 ring-amber-400 shadow-sm'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100'
                        }`}
                      >
                        <div
                          className="w-7 h-7 rounded-full shadow-xs flex items-center justify-center border-2 border-white"
                          style={{ backgroundColor: th.rosetteColor }}
                        >
                          {isSelected && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
                        </div>
                        <span className="font-bold text-[11px] text-slate-900 dark:text-slate-100 leading-tight">
                          {th.shortLabel}
                        </span>
                        <span className="text-[9px] text-slate-500 dark:text-slate-400 font-mono">
                          {th.id.split('_')[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* ACTION BUTTONS */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-bold text-xs cursor-pointer"
                >
                  إلغاء
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePreviewBeforeIssue}
                    className="px-4 py-2.5 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                  >
                    <Eye className="w-4 h-4" />
                    <span>معاينة ومراجعة فورية</span>
                  </button>

                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-gradient-to-r from-amber-500 to-amber-400 hover:brightness-105 text-slate-950 font-black rounded-xl shadow-md text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Award className="w-4 h-4 text-slate-950" />
                    <span>تأكيد وتوثيق وإصدار الشهادة 🎓</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Visual Certificate Template Builder */}
      <CertificateTemplateBuilderModal
        isOpen={isVisualBuilderOpen}
        onClose={() => {
          setIsVisualBuilderOpen(false);
          setEditingTemplate(undefined);
        }}
        onSave={handleSaveVisualTemplate}
        initialTemplate={editingTemplate}
      />

      {/* MODAL: Create Certificate Template */}
      {isAddTemplateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-md overflow-hidden">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden text-slate-900 dark:text-slate-100">
            <div className="shrink-0 p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/90">
              <div className="flex items-center gap-2">
                <LayoutTemplate className="w-5 h-5 text-indigo-500" />
                <h3 className="font-bold text-sm">تصميم نموذج شهادة جديد</h3>
              </div>
              <button onClick={() => setIsAddTemplateModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTemplate} className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-6 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">اسم النموذج *</label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: النموذج الألماسي الفاخر"
                    value={templateForm.name}
                    onChange={(e) => setTemplateForm({ ...templateForm, name: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">الطابع الفني (Theme)</label>
                  <select
                    value={templateForm.theme}
                    onChange={(e) => setTemplateForm({ ...templateForm, theme: e.target.value as any })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none"
                  >
                    <option value="classic_gold">الملكي الذهبي (Royal Gold)</option>
                    <option value="modern_tech">التقني الحديث (Modern Tech)</option>
                    <option value="royal_emerald">الأكاديمي الزمردي (Royal Emerald)</option>
                    <option value="diamond_blue">الماسي الأزرق (Diamond Blue)</option>
                    <option value="rose_blossom">الوردي اللؤلؤي المزهر (Rose Pearl)</option>
                    <option value="custom_uploaded">قالب مخصص بخلفية (Custom)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">عنوان الشهادة الرئيسي بالعربية *</label>
                <input
                  type="text"
                  required
                  value={templateForm.titleArabic}
                  onChange={(e) => setTemplateForm({ ...templateForm, titleArabic: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-bold focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">العنوان بالإنجليزية (Sub Title English)</label>
                <input
                  type="text"
                  value={templateForm.titleEnglish}
                  onChange={(e) => setTemplateForm({ ...templateForm, titleEnglish: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">نص الاعتماد والافتتاحية</label>
                <textarea
                  rows={2}
                  value={templateForm.subTitleArabic}
                  onChange={(e) => setTemplateForm({ ...templateForm, subTitleArabic: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">نص الختم المعتمد</label>
                  <input
                    type="text"
                    value={templateForm.sealText}
                    onChange={(e) => setTemplateForm({ ...templateForm, sealText: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">نمط الإطار</label>
                  <select
                    value={templateForm.borderStyle}
                    onChange={(e) => setTemplateForm({ ...templateForm, borderStyle: e.target.value as any })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none"
                  >
                    <option value="double">إطار ذهبي مزدوج (Double)</option>
                    <option value="solid">إطار متصل عريض (Solid)</option>
                    <option value="ornate">زخرفي ملكي (Ornate)</option>
                    <option value="minimal">بسيط وبدون حواف (Minimal)</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddTemplateModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-bold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl shadow-md cursor-pointer"
                >
                  حفظ النموذج
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DEDICATED LUXURY LECTURE EXCELLENCE CERTIFICATE MODAL */}
      <LectureExcellenceCertificateModal
        isOpen={isLectureModalOpen}
        onClose={() => setIsLectureModalOpen(false)}
        onCertificateIssued={() => loadData()}
      />

      {/* TOP-3 GROUP CERTIFICATES GENERATOR MODAL */}
      {isTop3ModalOpen && (() => {
        const filteredGroups = (ctxGroups || []).filter((g: any) => !top3CourseId || g.courseId === top3CourseId);
        const candidates = trainees
          .filter((t) => {
            if (top3GroupId) return t.groupId === top3GroupId;
            if (top3CourseId) return t.courseId === top3CourseId;
            return true;
          })
          .slice()
          .sort((a, b) => {
            const ptsDiff = Number(b.points || 0) - Number(a.points || 0);
            if (ptsDiff !== 0) return ptsDiff;
            return Number(b.attendanceCount || 0) - Number(a.attendanceCount || 0);
          })
          .slice(0, 3);

        const rankLabels = ['المركز الأول 🥇', 'المركز الثاني 🥈', 'المركز الثالث 🥉'];

        const handleIssueTop3 = async (andPrint: boolean) => {
          if (candidates.length === 0) {
            showToast('لا يوجد طلاب في النطاق المحدد لإصدار الشهادات', 'error');
            return;
          }
          setIsIssuingTop3(true);
          try {
            const selectedCourse = courses.find(c => c.id === top3CourseId);
            const selectedGroup = (ctxGroups || []).find((g: any) => g.id === top3GroupId);
            const todayStr = new Date().toISOString().split('T')[0];
            const centerLogo = getEffectiveCenterLogo(settings?.logoUrl);
            const issuedObjects: any[] = [];

            for (let i = 0; i < candidates.length; i++) {
              const t = candidates[i];
              const rankLabel = rankLabels[i] || `المركز ${i + 1}`;
              const courseObj = courses.find(c => c.id === t.courseId) || selectedCourse;
              const courseName = courseObj?.name || t.courseName || 'البرنامج التدريبي';
              const grpObj = (ctxGroups || []).find((g: any) => g.id === t.groupId) || selectedGroup;
              const courseCode = courseObj?.code || 'TOP3';
              const serial = `${courseCode}-${t.code || 'S'}-R${i + 1}-${Date.now().toString().slice(-3)}`;

              const payload: any = {
                traineeId: t.id,
                traineeName: t.fullName,
                traineeNameEn: t.englishTraineeName || transliterateArabicToEnglish(t.fullName),
                traineeCode: t.code,
                courseId: t.courseId || top3CourseId || 'general',
                courseName,
                courseNameEn: translateCourseToEnglish(courseName),
                groupName: grpObj?.name || t.groupName || '',
                branchId: t.branchId || activeBranchId || 'branch-1',
                grade: `${rankLabel} — ${top3AwardTitle}`,
                awardTitle: rankLabel,
                certificateTitle: top3AwardTitle || 'شهادة تفوق أوائل المجموعة',
                issueDate: todayStr,
                durationText: `${t.points || 0} نقطة تميز`,
                trainerName: formData.trainerName || 'المدرب المعتمد',
                managerName: settings?.managerName || 'د. محمد رمضان بخيت',
                templateId: formData.templateId || templates?.[0]?.id,
                templateTheme: top3Theme,
                serialNumber: serial,
                certificateNumber: serial,
                pointsEarned: Number(t.points || 0)
              };

              await api.createCertificate(payload);
              issuedObjects.push({ trainee: t, payload });
            }

            await loadData();
            showToast(`تم إصدار ${issuedObjects.length} شهادات لأوائل المجموعة بنجاح! 🏆`, 'success');

            if (andPrint && issuedObjects.length > 0) {
              const htmlList = issuedObjects.map(({ trainee, payload }) =>
                buildA4CertificateStandaloneHtml({
                  ...payload,
                  traineePhoto: getResolvedTraineePhoto(trainee) || trainee?.photoUrl || '',
                  logoUrl: centerLogo,
                  signatureImageUrl: settings?.signatureImageUrl,
                  trainerSignatureUrl: settings?.trainerSignatureUrl
                })
              );
              printBatchCertificatesAsA4Pdf(htmlList, `أوائل_المجموعة_Top3`);
            }
            setIsTop3ModalOpen(false);
          } catch (err: any) {
            showToast(err?.message || 'تعذر إصدار شهادات الأوائل', 'error');
          } finally {
            setIsIssuingTop3(false);
          }
        };

        return (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
            <div className="max-w-2xl w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Crown className="w-5 h-5 text-amber-500" />
                  <span>إصدار وطباعة شهادات أوائل المجموعة (Top 3) بضغطة واحدة</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setIsTop3ModalOpen(false)}
                  className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">الدورة التدريبية</label>
                  <select
                    value={top3CourseId}
                    onChange={(e) => {
                      setTop3CourseId(e.target.value);
                      setTop3GroupId('');
                    }}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-white"
                  >
                    <option value="">كل الدورات</option>
                    {courses.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">المجموعة التدريبية</label>
                  <select
                    value={top3GroupId}
                    onChange={(e) => setTop3GroupId(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-white"
                  >
                    <option value="">جميع المجموعات</option>
                    {buildStructuredGroupOptgroups(filteredGroups, courses).map((sec) => (
                      <optgroup key={sec.key} label={`── ${sec.label} ──`}>
                        {sec.groups.map((g: any) => (
                          <option key={g.id} value={g.id}>{g.name}</option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">مسمى التكريم</label>
                  <input
                    type="text"
                    value={top3AwardTitle}
                    onChange={(e) => setTop3AwardTitle(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">تصميم الشهادات</label>
                  <select
                    value={top3Theme}
                    onChange={(e) => setTop3Theme(e.target.value as CertificateThemeId)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-white"
                  >
                    {(Object.keys(CERTIFICATE_LIGHT_THEMES) as CertificateThemeId[]).map(tid => (
                      <option key={tid} value={tid}>{CERTIFICATE_LIGHT_THEMES[tid].name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Top 3 Preview */}
              <div className="space-y-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5">
                <span className="text-xs font-black text-slate-700 dark:text-slate-200 block">
                  المرشحون للثلاثة مراكز الأولى (ترتيب تلقائي حسب النقاط والحضور):
                </span>
                {candidates.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-4">لا يوجد طلاب في هذه المجموعة.</p>
                ) : (
                  <div className="space-y-2">
                    {candidates.map((t, i) => (
                      <div key={t.id} className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 font-black">
                            {rankLabels[i]}
                          </span>
                          <span className="font-black text-slate-900 dark:text-white">{t.fullName}</span>
                          <span className="font-mono text-slate-500">({t.code})</span>
                        </div>
                        <span className="font-mono tabular-nums font-black text-emerald-600 dark:text-emerald-400">
                          {t.points || 0} نقطة
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsTop3ModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  disabled={isIssuingTop3 || candidates.length === 0}
                  onClick={() => handleIssueTop3(false)}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs cursor-pointer disabled:opacity-50"
                >
                  {isIssuingTop3 ? 'جاري الإصدار...' : 'إصدار وحفظ فقط'}
                </button>
                <button
                  type="button"
                  disabled={isIssuingTop3 || candidates.length === 0}
                  onClick={() => handleIssueTop3(true)}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{isIssuingTop3 ? 'جاري التجهيز...' : 'إصدار وطباعة PDF فوري (Top 3)'}</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
