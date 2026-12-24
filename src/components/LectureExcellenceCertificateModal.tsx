import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useCenter } from '../context/CenterContext';
import {
  Award, Crown, Star, Medal, Printer, Download, Share2,
  X, Sparkles, CheckCircle2, ShieldCheck, User, Calendar,
  BookOpen, Eye, Check, Send, Users,
  MessageSquare, Copy, ExternalLink, Image as ImageIcon,
  ZoomIn, ZoomOut, Maximize2, Type, Sliders, Palette, Link as LinkIcon, Edit3
} from 'lucide-react';
import QRCode from 'qrcode';
import { CertificateA4Sheet } from './CertificateA4Sheet';
import { captureA4CertificateToCanvas, A4_LANDSCAPE_PX } from '../utils/captureUtils';
import confetti from 'canvas-confetti';
import { audioService } from '../services/audioService';
import { Trainee, Course, Group } from '../types';
import { api } from '../services/api';
import { getEffectiveCenterLogo, getResolvedTraineePhoto } from '../utils/centerLogo';
import { getPublicBaseUrl } from '../utils/urlHelper';
import {
  printCertificateHtmlAsA4,
  CERTIFICATE_LIGHT_THEMES,
  CertificateThemeId,
  resolveLightCertificateTheme
} from '../utils/certificatePrintHelper';

export interface LectureCertificateInitialData {
  traineeId?: string;
  traineeName?: string;
  traineeCode?: string;
  traineePhoto?: string;
  traineePhone?: string;
  courseId?: string;
  courseName?: string;
  groupId?: string;
  groupName?: string;
  whatsappGroupLink?: string;
  lectureTitle?: string;
  lectureDate?: string;
  points?: number;
  stars?: number;
  awardTitle?: string;
  awardTitleEn?: string;
  customPraise?: string;
  trainerName?: string;
  hallName?: string;
}

interface LectureExcellenceCertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: LectureCertificateInitialData;
  onCertificateIssued?: (cert: any) => void;
}

type NameSizeMode = 'auto' | 'sm' | 'md' | 'lg' | 'xl';
type NameFontMode = 'amiri' | 'cairo' | 'aref' | 'tajawal';

const transliterateArabicToEnglish = (arabicName: string): string => {
  if (!arabicName) return '';
  
  const nameMap: { [key: string]: string } = {
    'محمد': 'Mohamed',
    'احمد': 'Ahmed',
    'أحمد': 'Ahmed',
    'محمود': 'Mahmoud',
    'علي': 'Ali',
    'حسن': 'Hassan',
    'حسين': 'Hussein',
    'ابراهيم': 'Ibrahim',
    'إبراهيم': 'Ibrahim',
    'عبد': 'Abdel',
    'الرحمن': 'Rahman',
    'الرحيم': 'Rahim',
    'الله': 'Allah',
    'خالد': 'Khaled',
    'عمر': 'Omar',
    'عمرو': 'Amr',
    'يوسف': 'Youssef',
    'مصطفى': 'Mostafa',
    'سعيد': 'Said',
    'سعد': 'Saad',
    'طه': 'Taha',
    'ياسر': 'Yasser',
    'هاني': 'Hany',
    'هشام': 'Hisham',
    'طارق': 'Tarek',
    'شريف': 'Sherif',
    'رائد': 'Raed',
    'عماد': 'Emad',
    'رفيف': 'Rafif',
    'محمد رمضان بخيت': 'Mohamed Ramadan Bkeet',
    'رمضان': 'Ramadan',
    'بخيت': 'Bkeet',
    'وليد': 'Waleed',
    'جمال': 'Gamal',
    'سامح': 'Sameh',
    'سيد': 'Sayed',
    'أيمن': 'Ayman',
    'ايمن': 'Ayman',
    'كريم': 'Karim',
    'مجدي': 'Magdy',
    'مريم': 'Maryam',
    'نور': 'Nour',
    'سارة': 'Sarah',
    'فاطمة': 'Fatma',
    'زينب': 'Zainab',
    'منى': 'Mona',
    'رنا': 'Rana',
    'ندى': 'Nada',
    'أميرة': 'Amira',
    'اميرة': 'Amira',
    'هدى': 'Hoda',
    'آية': 'Aya',
    'ايه': 'Aya',
    'دعاء': 'Doaa',
    'شيماء': 'Shaimaa',
    'إيمان': 'Eman',
    'ايمان': 'Eman',
    'منار': 'Manar',
    'منة': 'Menna',
    'منة الله': 'Menna Allah',
    'شروق': 'Shorouk',
    'أسماء': 'Asmaa',
    'نهى': 'Noha',
    'ريهام': 'Reham',
    'سلوى': 'Salwa'
  };

  const words = arabicName.trim().split(/\s+/);
  const englishWords = words.map(word => {
    if (nameMap[word]) return nameMap[word];
    const cleanedWord = word.replace(/[أإآ]/g, 'ا').replace(/ة$/g, 'ه');
    if (nameMap[cleanedWord]) return nameMap[cleanedWord];
    
    let eng = word;
    eng = eng.replace(/ش/g, 'sh');
    eng = eng.replace(/خ/g, 'kh');
    eng = eng.replace(/غ/g, 'gh');
    eng = eng.replace(/ع/g, 'a');
    eng = eng.replace(/ح/g, 'h');
    eng = eng.replace(/ج/g, 'g');
    eng = eng.replace(/ق/g, 'q');
    eng = eng.replace(/ص/g, 's');
    eng = eng.replace(/ض/g, 'd');
    eng = eng.replace(/ط/g, 't');
    eng = eng.replace(/ظ/g, 'z');
    eng = eng.replace(/ث/g, 'th');
    eng = eng.replace(/ذ/g, 'th');
    eng = eng.replace(/ف/g, 'f');
    eng = eng.replace(/ب/g, 'b');
    eng = eng.replace(/ت/g, 't');
    eng = eng.replace(/د/g, 'd');
    eng = eng.replace(/ر/g, 'r');
    eng = eng.replace(/ز/g, 'z');
    eng = eng.replace(/س/g, 's');
    eng = eng.replace(/ك/g, 'k');
    eng = eng.replace(/ل/g, 'l');
    eng = eng.replace(/م/g, 'm');
    eng = eng.replace(/ن/g, 'n');
    eng = eng.replace(/ه/g, 'h');
    eng = eng.replace(/و/g, 'w');
    eng = eng.replace(/ي/g, 'y');
    eng = eng.replace(/[أإآا]/g, 'a');
    eng = eng.replace(/[ُ]/g, 'u');
    eng = eng.replace(/[ِ]/g, 'i');
    eng = eng.replace(/[َ]/g, 'a');
    
    return eng.charAt(0).toUpperCase() + eng.slice(1);
  });

  return englishWords.join(' ');
};

const translateCourseToEnglish = (arName: string): string => {
  if (!arName) return 'IC3 Digital Literacy Certification';
  const lower = arName.toLowerCase();
  if (lower.includes('ic3') || lower.includes('اي سي ثري')) return 'IC3 Digital Literacy Certification Program';
  if (lower.includes('icdl') || lower.includes('رخصة دولية')) return 'ICDL International Computer Driving License';
  if (lower.includes('python') || lower.includes('بايثون')) return 'Python Programming Mastery';
  if (lower.includes('ict') || lower.includes('تكنولوجيا') || lower.includes('سادسة')) return 'Information & Communication Technology (ICT 6)';
  if (lower.includes('برمجة')) return 'Advanced Software Programming Course';
  return arName.replace(/دورة/g, 'Course').replace(/برنامج/g, 'Program').replace(/تدريب/g, 'Training');
};

const translateTrainerToEnglish = (arTrainer: string): string => {
  if (!arTrainer) return 'Eng. Mohamed Nagib';
  let t = arTrainer.trim();
  if (t.includes('محمد نجيب') || t.includes('Mohamed Nagib')) return 'Eng. Mohamed Nagib';
  if (t.startsWith('مهندس') || t.startsWith('م.')) {
    t = t.replace(/^مهندس\s*|^م\.\s*/, 'Eng. ');
  } else if (t.startsWith('دكتور') || t.startsWith('د.')) {
    t = t.replace(/^دكتور\s*|^د\.\s*/, 'Dr. ');
  }
  return transliterateArabicToEnglish(t);
};

export const LectureExcellenceCertificateModal: React.FC<LectureExcellenceCertificateModalProps> = ({
  isOpen,
  onClose,
  initialData,
  onCertificateIssued
}) => {
  const { trainees, courses, groups, settings, showToast, refreshAll, activeBranchId, branches, trainers = [] } = useCenter();
  const certRef = useRef<HTMLDivElement>(null);

  const hasPrefilledTarget = Boolean(
    initialData?.traineeId || initialData?.traineeCode || initialData?.traineeName
  );

  // Form selections & customizable data
  const [selectedCourseId, setSelectedCourseId] = useState<string>(initialData?.courseId || '');
  const [selectedTraineeId, setSelectedTraineeId] = useState<string>(initialData?.traineeId || '');
  const [showManualSelector, setShowManualSelector] = useState<boolean>(!hasPrefilledTarget);
  const [traineeSearch, setTraineeSearch] = useState<string>('');
  const [lectureTitle, setLectureTitle] = useState<string>(initialData?.lectureTitle || 'المحاضرة التفاعلية والتطبيق العملي');
  const [lectureDate, setLectureDate] = useState<string>(initialData?.lectureDate || new Date().toISOString().split('T')[0]);
  const [awardTitle, setAwardTitle] = useState<string>(initialData?.awardTitle || 'نجم المحاضرة الذهبي والمركز الأول');
  const [starsCount, setStarsCount] = useState<number>(initialData?.stars || 5);
  const [pointsEarned, setPointsEarned] = useState<number>(initialData?.points ?? (initialData as any)?.pointsEarned ?? 25);
  const [themeStyle, setThemeStyle] = useState<CertificateThemeId>('royal_gold');
  
  // Intelligent Name Styling & Formatting Controls
  const [nameSizeMode, setNameSizeMode] = useState<NameSizeMode>('auto');
  const [nameCustomPx, setNameCustomPx] = useState<number>(32);
  const [nameFontMode, setNameFontMode] = useState<NameFontMode>('amiri');
  const [showFlourishes, setShowFlourishes] = useState<boolean>(true);
  const [showTraineePhoto, setShowTraineePhoto] = useState<boolean>(true);
  
  // Bilingual & Type Options (Arabic and English models)
  const [certLanguage, setCertLanguage] = useState<'ar' | 'en'>('ar');
  const [englishTraineeName, setEnglishTraineeName] = useState<string>('');
  const [englishAwardTitle, setEnglishAwardTitle] = useState<string>('Golden Star of the Lecture & First Place');
  const [certificateType, setCertificateType] = useState<'appreciation' | 'achievement' | 'excellence'>('appreciation');

  // Praise sentence & Signatures
  const [customPraise, setCustomPraise] = useState<string>('تقديراً لتفوقه الاستثنائي، وحضوره المبكر، وتفاعله النموذجي وإتقانه للتطبيقات العملية');
  const [trainerName, setTrainerName] = useState<string>(initialData?.trainerName || settings?.trainerName || 'المحاضر المشرف');
  const [managerName, setManagerName] = useState<string>(settings?.managerName || 'د. محمد رمضان بخيت');
  const [courseNameInput, setCourseNameInput] = useState<string>(initialData?.courseName || 'دورة IC3 الدولية المعتمدة');
  const [trainingHoursInput, setTrainingHoursInput] = useState<string>('30 ساعة تدريبية');

  // Persistence edit guards
  const hasUserEditedEnglishRef = useRef<boolean>(false);
  const hasUserEditedPraiseRef = useRef<boolean>(false);

  // Preview & Export States
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');
  const [isSaved, setIsSaved] = useState<boolean>(false);
  const [savedSerialOverride, setSavedSerialOverride] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [showDesktopNotice, setShowDesktopNotice] = useState<boolean>(false);
  const [includeTextMessage, setIncludeTextMessage] = useState<boolean>(false);
  const [previewScale, setPreviewScale] = useState<number>(100);
  const previewHostRef = useRef<HTMLDivElement>(null);
  const [fitScale, setFitScale] = useState<number>(0.72);

  // Compute exact proportional A4 fit scale for any screen size so preview never squashes or crops
  useEffect(() => {
    if (!isOpen) return;
    const updateScale = () => {
      const host = previewHostRef.current;
      const availableW = Math.max(500, host?.clientWidth || (typeof window !== 'undefined' ? window.innerWidth - 80 : 900));
      const availableH = Math.max(400, (typeof window !== 'undefined' ? window.innerHeight : 820) - 180);
      const calculated = Math.min(1, availableW / A4_LANDSCAPE_PX.width, availableH / A4_LANDSCAPE_PX.height);
      setFitScale(isNaN(calculated) || calculated <= 0.1 ? 0.68 : calculated);
    };
    updateScale();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && previewHostRef.current) {
      ro = new ResizeObserver(updateScale);
      ro.observe(previewHostRef.current);
    }
    window.addEventListener('resize', updateScale);
    return () => {
      window.removeEventListener('resize', updateScale);
      if (ro) ro.disconnect();
    };
  }, [isOpen]);

  // Load existing certificates to accurately calculate sequential index (C1, C2...) & avoid duplicates
  const [existingCerts, setExistingCerts] = useState<any[]>([]);
  const [certsLoaded, setCertsLoaded] = useState<boolean>(false);
  const autoIssuedSessionRef = useRef<string>('');
  const savingPromiseRef = useRef<Promise<any> | null>(null);

  useEffect(() => {
    if (isOpen) {
      setCertsLoaded(false);
      setIsSaved(false);
      setSavedSerialOverride('');
      autoIssuedSessionRef.current = '';
      api.getCertificates()
        .then(res => {
          if (Array.isArray(res)) {
            setExistingCerts(res);
          }
        })
        .catch(err => console.error("Failed to load certificates:", err))
        .finally(() => setCertsLoaded(true));
    } else {
      autoIssuedSessionRef.current = '';
    }
  }, [isOpen]);

  // Resolve trainer display name helper for a course
  const resolveTrainerNameForCourse = (courseId: string): string | null => {
    const course = courses.find(c => c.id === courseId);
    if (!course) return null;
    if (course.trainerId && trainers && trainers.length > 0) {
      const trainer = trainers.find((t: any) => t.id === course.trainerId);
      if (trainer) {
        const prefix = trainer.prefix || trainer.title;
        const prefixStr = prefix === 'DR' ? 'د. ' : prefix === 'ENG' ? 'م. ' : prefix === 'TR' ? 'المدرب ' : '';
        return `${prefixStr}${trainer.name}`;
      }
    }
    return course.trainerName || null;
  };

  // Auto-init & smart-resolve trainee + course + group + trainer from initialData (NEVER overwrites target trainee!)
  useEffect(() => {
    if (!isOpen) return;

    const targetIsPrefilled = Boolean(
      initialData?.traineeId || initialData?.traineeCode || initialData?.traineeName
    );
    setShowManualSelector(!targetIsPrefilled);

    // 1. Resolve target trainee first by ID -> Code -> Name
    let matchedTrainee = initialData?.traineeId
      ? trainees.find(t => t.id === initialData.traineeId)
      : undefined;
    if (!matchedTrainee && initialData?.traineeCode) {
      const cleanCode = String(initialData.traineeCode).trim().toLowerCase();
      matchedTrainee = trainees.find(t => String(t.code || '').trim().toLowerCase() === cleanCode);
    }
    if (!matchedTrainee && initialData?.traineeName) {
      const cleanName = String(initialData.traineeName).trim().toLowerCase();
      matchedTrainee = trainees.find(t => String(t.fullName || '').trim().toLowerCase() === cleanName);
    }

    if (matchedTrainee?.id) {
      setSelectedTraineeId(matchedTrainee.id);
    } else if (initialData?.traineeId) {
      setSelectedTraineeId(initialData.traineeId);
    } else if (!targetIsPrefilled && trainees.length > 0 && !selectedTraineeId) {
      setSelectedTraineeId(trainees[0].id);
    }

    // 2. Resolve course cleanly from initialData.courseId -> courseName -> group.courseId -> trainee.courseId -> courses[0]
    let resolvedCourseId = '';
    if (initialData?.courseId && courses.some(c => c.id === initialData.courseId)) {
      resolvedCourseId = initialData.courseId;
    } else if (initialData?.courseName) {
      const normName = String(initialData.courseName).trim().toLowerCase();
      const byName = courses.find(c => String(c.name || '').trim().toLowerCase() === normName);
      if (byName) resolvedCourseId = byName.id;
    }
    if (!resolvedCourseId) {
      const grpId = initialData?.groupId || matchedTrainee?.groupId;
      const grp = grpId ? groups.find(g => g.id === grpId) : undefined;
      if (grp?.courseId && courses.some(c => c.id === grp.courseId)) {
        resolvedCourseId = grp.courseId;
      }
    }
    if (!resolvedCourseId && matchedTrainee) {
      const candidateCId = matchedTrainee.courseId || matchedTrainee.courseIds?.[0];
      if (candidateCId && courses.some(c => c.id === candidateCId)) {
        resolvedCourseId = candidateCId;
      }
    }
    if (!resolvedCourseId && initialData?.courseId) {
      resolvedCourseId = initialData.courseId;
    }
    if (!resolvedCourseId && !targetIsPrefilled && courses.length > 0) {
      resolvedCourseId = selectedCourseId || courses[0].id;
    }

    if (resolvedCourseId) {
      setSelectedCourseId(resolvedCourseId);
      if (!initialData?.trainerName) {
        const autoTrainer = resolveTrainerNameForCourse(resolvedCourseId);
        if (autoTrainer) setTrainerName(autoTrainer);
      }
    }

    if (initialData?.lectureTitle) setLectureTitle(initialData.lectureTitle);
    if (initialData?.lectureDate) setLectureDate(initialData.lectureDate);
    if (initialData?.awardTitle) {
      setAwardTitle(initialData.awardTitle);
      if (initialData.awardTitleEn) {
        setEnglishAwardTitle(initialData.awardTitleEn);
      } else if (initialData.awardTitle.includes('الدرجة النهائية') && initialData.awardTitle.includes('المركز الأول')) {
        setEnglishAwardTitle('Full Score & First Place with Distinction');
      } else if (initialData.awardTitle.includes('المركز الأول')) {
        setEnglishAwardTitle('First Place — Certificate of Academic Excellence');
      } else if (initialData.awardTitle.includes('المركز الثاني')) {
        setEnglishAwardTitle('Second Place — Certificate of Academic Merit');
      } else if (initialData.awardTitle.includes('المركز الثالث')) {
        setEnglishAwardTitle('Third Place — Certificate of Academic Merit');
      } else {
        setEnglishAwardTitle('Golden Star of the Lecture & First Place');
      }
    }
    if (initialData?.customPraise && !hasUserEditedPraiseRef.current) {
      setCustomPraise(initialData.customPraise);
    } else if (!hasUserEditedPraiseRef.current && !initialData?.customPraise) {
      setCustomPraise('تقديراً لتفوقه الاستثنائي، وحضوره المبكر، وتفاعله النموذجي وإتقانه للتطبيقات العملية');
    }
    if (initialData?.points ?? (initialData as any)?.pointsEarned) {
      setPointsEarned(initialData?.points ?? (initialData as any)?.pointsEarned);
    }
    if (initialData?.stars) setStarsCount(initialData.stars);
    if (initialData?.trainerName) setTrainerName(initialData.trainerName);
  }, [isOpen, initialData, courses, trainees, groups, trainers]);

  // Manual course change handler (ONLY changes trainee if the user manually selects a different course)
  const handleManualCourseChange = (newCourseId: string) => {
    setSelectedCourseId(newCourseId);
    const autoTrainer = resolveTrainerNameForCourse(newCourseId);
    if (autoTrainer) setTrainerName(autoTrainer);

    const courseTrainees = trainees.filter(
      t => t.courseId === newCourseId || t.courseIds?.includes(newCourseId)
    );
    if (courseTrainees.length > 0) {
      const isCurrentInCourse = courseTrainees.some(t => t.id === selectedTraineeId);
      if (!isCurrentInCourse) {
        setSelectedTraineeId(courseTrainees[0].id);
      }
    }
  };

  // Resolve trainee details (supports ID, Code, or initialData inline fallback)
  const currentTrainee = useMemo(() => {
    const foundById = trainees.find(t => t.id === selectedTraineeId);
    if (foundById) return foundById;
    if (initialData?.traineeCode) {
      const cleanCode = String(initialData.traineeCode).trim().toLowerCase();
      const byCode = trainees.find(t => String(t.code || '').trim().toLowerCase() === cleanCode);
      if (byCode) return byCode;
    }
    if (initialData?.traineeName) {
      return {
        id: initialData.traineeId || 'custom',
        fullName: initialData.traineeName,
        code: initialData.traineeCode || '101',
        photoUrl: initialData.traineePhoto || '',
        phone: initialData.traineePhone || '',
        courseId: initialData.courseId || '',
        groupId: initialData.groupId || '',
        parentPhone: ''
      } as any;
    }
    return null;
  }, [trainees, selectedTraineeId, initialData]);

  const currentCourse = useMemo(() => {
    const found = courses.find(c => c.id === selectedCourseId);
    if (found) return found;
    if (initialData?.courseName) {
      return {
        id: initialData.courseId || 'custom',
        name: initialData.courseName
      } as any;
    }
    return null;
  }, [courses, selectedCourseId, initialData]);

  // Auto translate name when currentTrainee is resolved (unless user edited or saved in trainee record)
  useEffect(() => {
    if (hasUserEditedEnglishRef.current) return;
    if (currentTrainee?.englishTraineeName) {
      setEnglishTraineeName(currentTrainee.englishTraineeName);
    } else if (currentTrainee?.fullName) {
      setEnglishTraineeName(transliterateArabicToEnglish(currentTrainee.fullName));
    } else {
      setEnglishTraineeName('');
    }
  }, [currentTrainee]);

  // Resolve group: Priority 1 is the trainee's OWN actual assigned group/class!
  const targetGroup = useMemo(() => {
    if (currentTrainee?.groupId) {
      const byTrainee = groups.find(g => g.id === currentTrainee.groupId);
      if (byTrainee) return byTrainee;
    }
    if (initialData?.groupId) {
      const byInitial = groups.find(g => g.id === initialData.groupId);
      if (byInitial) return byInitial;
    }
    if (initialData?.groupName) {
      const byName = groups.find(g => g.name === initialData.groupName);
      if (byName) return byName;
    }
    if (selectedCourseId) {
      const byCourse = groups.find(g => g.courseId === selectedCourseId);
      if (byCourse) return byCourse;
    }
    return undefined;
  }, [groups, currentTrainee?.groupId, initialData?.groupId, initialData?.groupName, selectedCourseId]);

  // Dr. Mohamed Ramadan Bkeet's rule:
  // For course completion certificates ('شهادة إتمام دورة' / 'achievement'), omit group name completely.
  const isCourseCompletion = useMemo(() => {
    return (
      certificateType === 'achievement' ||
      (initialData?.certificateTitle || '').includes('إتمام') ||
      (englishAwardTitle || '').toLowerCase().includes('completion') ||
      (awardTitle || '').includes('إتمام') ||
      (initialData?.lectureTitle || '').includes('إتمام')
    );
  }, [certificateType, initialData?.certificateTitle, englishAwardTitle, awardTitle, initialData?.lectureTitle]);

  const effectiveGroupName = useMemo(() => {
    if (isCourseCompletion) return '';
    return targetGroup?.name || initialData?.groupName || '';
  }, [isCourseCompletion, targetGroup?.name, initialData?.groupName]);

  const courseCode = currentCourse?.code || (currentCourse?.name ? currentCourse.name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() : 'ICT4') || 'ICT4';
  const traineeCode = currentTrainee?.code || initialData?.traineeCode || 'C001';

  // Calculate sequential C-index (e.g. C1, C2...) based on existing certificates
  const countExistingInCourse = useMemo(() => {
    const tId = currentTrainee?.id || selectedTraineeId;
    const cId = currentCourse?.id || selectedCourseId;
    if (!tId || !cId) return 0;
    return existingCerts.filter(
      (c: any) => c.traineeId === tId && c.courseId === cId
    ).length;
  }, [existingCerts, currentTrainee?.id, selectedTraineeId, currentCourse?.id, selectedCourseId]);

  const nextNumber = countExistingInCourse + 1;
  const serialNumber = savedSerialOverride || `${courseCode}-${traineeCode}-C${nextNumber}`;

  const detectedGroupLink = 
    initialData?.whatsappGroupLink ||
    targetGroup?.whatsappGroupLink ||
    (targetGroup as any)?.whatsappLink ||
    (currentCourse as any)?.whatsappGroupLink ||
    (currentCourse as any)?.whatsappLink ||
    settings?.whatsappGroupLink ||
    '';

  // Shared bright stamp-friendly executive theme palette
  const currentTheme = useMemo(() => resolveLightCertificateTheme(themeStyle), [themeStyle]);

  // Dynamic Trainee Name Font Size Calculation
  const computedNameStyle = useMemo(() => {
    const rawName = certLanguage === 'en' 
      ? (englishTraineeName || 'Distinguished Trainee') 
      : (currentTrainee?.fullName || 'اسم المتدرب المتميز');
    const charCount = rawName.trim().length;

    // Font family mapping
    let fontFamily = certLanguage === 'en' 
      ? "'Georgia', 'Times New Roman', serif" 
      : "'Amiri', 'Traditional Arabic', serif";
    if (certLanguage === 'ar') {
      if (nameFontMode === 'cairo') fontFamily = "'Cairo', system-ui, sans-serif";
      if (nameFontMode === 'aref') fontFamily = "'Aref Ruqaa', 'Amiri', serif";
      if (nameFontMode === 'tajawal') fontFamily = "'Tajawal', system-ui, sans-serif";
    } else {
      if (nameFontMode === 'cairo' || nameFontMode === 'tajawal') fontFamily = "system-ui, -apple-system, sans-serif";
      if (nameFontMode === 'aref' || nameFontMode === 'amiri') fontFamily = "'Georgia', 'Times New Roman', serif";
    }

    // Auto sizing logic based on character length (tuned for canonical 1123x794 A4 sheet)
    if (nameSizeMode === 'auto') {
      let sizePx = 38;
      if (charCount > 40) sizePx = 24;
      else if (charCount > 30) sizePx = 28;
      else if (charCount > 22) sizePx = 32;
      else if (charCount > 15) sizePx = 36;
      else sizePx = 40;

      return {
        fontSize: `${sizePx}px`,
        lineHeight: 1.25,
        fontFamily,
        color: currentTheme.nameColor
      };
    }

    // Manual size presets
    let sizePx = nameCustomPx;
    if (nameSizeMode === 'sm') sizePx = 24;
    if (nameSizeMode === 'md') sizePx = 30;
    if (nameSizeMode === 'lg') sizePx = 38;
    if (nameSizeMode === 'xl') sizePx = 46;

    return {
      fontSize: `${sizePx}px`,
      lineHeight: 1.25,
      fontFamily,
      color: currentTheme.nameColor
    };
  }, [currentTrainee, englishTraineeName, certLanguage, nameSizeMode, nameCustomPx, nameFontMode, currentTheme]);

  // Generate verification QR code pointing directly to official verification portal with document text & serial
  useEffect(() => {
    const publicBase = getPublicBaseUrl();
    const qrVerifyUrl = `${publicBase}/?verify=${encodeURIComponent(serialNumber)}&code=${encodeURIComponent(traineeCode)}`;
    
    QRCode.toDataURL(qrVerifyUrl, {
      width: 180,
      margin: 1,
      color: {
        dark: currentTheme.qrDarkHex || '#1c1917',
        light: '#ffffff'
      }
    }).then(setQrCodeDataUrl).catch(() => {});
  }, [traineeCode, serialNumber, currentTheme.qrDarkHex]);

  const centerLogo = getEffectiveCenterLogo(settings?.logoUrl);

  // Award Presets
  const awardPresets = [
    { title: 'نجم المحاضرة الذهبي والمركز الأول', stars: 5, points: 25, reason: 'تقديراً لحصوله على المركز الأول والتفوق الاستثنائي في تفاعل وأنشطة المحاضرة' },
    { title: 'النجم الفضي والمركز الثاني', stars: 4, points: 20, reason: 'تقديراً لحصوله على المركز الثاني والإتقان الرائع للمهام التدريبية' },
    { title: 'النجم البرونزي والمركز الثالث', stars: 4, points: 15, reason: 'تقديراً لحصوله على المركز الثالث والتفاعل المتميز في قاعة التدريب' },
    { title: 'فارس التميز الأكاديمي والعملي', stars: 5, points: 30, reason: 'تقديراً للحلول المبتكرة والتطبيق العملي الاحترافي على أجهزة المعمل' },
    { title: 'وسام الانضباط والحضور المبكر', stars: 5, points: 20, reason: 'تقديراً لالتزامه النموذجي بالمواعيد، وحسن السمت والمشاركة الفعالة' }
  ];

  // Direct OpenGraph-enabled verification URL (shows certificate preview image on WhatsApp & Facebook)
  const publicBase = getPublicBaseUrl();
  const verifyUrl = `${publicBase}/share/cert/${encodeURIComponent(serialNumber)}${traineeCode ? `?code=${encodeURIComponent(traineeCode)}` : ''}`;

  const handleCopyVerifyLink = () => {
    try {
      navigator.clipboard.writeText(verifyUrl);
      setCopiedLink(true);
      showToast('تم نسخ رابط الشهادة المباشر بنجاح! 🔗✅', 'success');
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      showToast('تعذر النسخ التلقائي، يمكنك نسخ الرابط يدوياً من الخانة', 'info');
    }
  };

  // Save certificate to database (idempotent with mutex lock to prevent duplicate cards)
  const handleSaveToCertificates = async (silentAutoIssue: boolean = false) => {
    if (savingPromiseRef.current) {
      return await savingPromiseRef.current;
    }

    const runSave = async () => {
      try {
        const branch = branches.find(b => b.id === activeBranchId) || branches[0];
        const certTitle = certificateType === 'excellence'
          ? 'وسام تميز وتفوق'
          : certificateType === 'achievement'
            ? 'شهادة إتمام وتفوق'
            : 'شهادة شكر وتقدير';
        const certTitleEn = certificateType === 'excellence'
          ? 'Medal of Excellence'
          : certificateType === 'achievement'
            ? 'Certificate of Completion'
            : 'Certificate of Appreciation';

        const activeSerial = savedSerialOverride || serialNumber;

        const newCertData = {
          certificateNumber: activeSerial,
          serialNumber: activeSerial,
          traineeId: currentTrainee?.id || 'manual',
          traineeCode: traineeCode,
          traineeName: currentTrainee?.fullName || 'متدرب متميز',
          courseId: currentCourse?.id || 'manual',
          courseName: currentCourse?.name || 'الدورة التدريبية',
          groupId: targetGroup?.id || currentTrainee?.groupId || initialData?.groupId || '',
          groupName: effectiveGroupName,
          traineePhoto: getResolvedTraineePhoto(currentTrainee) || currentTrainee?.photoUrl || initialData?.traineePhoto || '',
          branchId: currentTrainee?.branchId || (branch?.id !== 'all' ? branch?.id : 'branch-1') || 'branch-1',
          issueDate: lectureDate,
          grade: `${awardTitle} (${pointsEarned} نقطة)`,
          awardTitle,
          customPraise,
          certificateText: customPraise,
          lectureTitle,
          pointsEarned,
          starsCount,
          durationText: lectureTitle,
          trainerName,
          managerName,
          certificateTitle: certTitle,
          certificateTitleEn: certTitleEn,
          type: certificateType,
          templateTheme: themeStyle,
          qrPayload: activeSerial
        };

        const res: any = await api.createCertificate(newCertData);
        const createdSerial = res?.certificate?.serialNumber || res?.certificate?.certificateNumber || activeSerial;
        setSavedSerialOverride(createdSerial);
        setIsSaved(true);

        if (res?.certificate) {
          setExistingCerts((prev) => {
            const exists = prev.some((c: any) => c.id === res.certificate.id || (c.serialNumber && c.serialNumber === createdSerial));
            return exists
              ? prev.map((c: any) => (c.id === res.certificate.id || (c.serialNumber && c.serialNumber === createdSerial) ? res.certificate : c))
              : [...prev, res.certificate];
          });
        }

        if (!silentAutoIssue) {
          showToast(
            res?.deduplicated
              ? `تم تحديث وتنسيق الشهادة (${currentTrainee?.fullName}) بنجاح ✨`
              : certificateType === 'excellence'
              ? `تم اعتماد وتوثيق وسام التميز بنجاح لـ (${currentTrainee?.fullName}) في ملف الطالب وسجل الشهادات 🏅`
              : `تم توثيق شهادة التقدير بنجاح لـ (${currentTrainee?.fullName}) في ملف الطالب وسجل الشهادات 📜`,
            'success'
          );
          audioService.playClapping(2);
          try {
            confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
          } catch {}
        } else {
          showToast(`✅ تم تجهيز وتوثيق شهادة (${currentTrainee?.fullName}) وتفعيل الرابط المباشر فوراً! 🔗`, 'success');
        }

        if (onCertificateIssued) {
          onCertificateIssued({ ...newCertData, serialNumber: createdSerial });
        }
        refreshAll();
        return res;
      } catch (err: any) {
        console.error('Error saving lecture certificate:', err);
        if (!silentAutoIssue) {
          showToast('تم تجهيز الشهادة بنجاح وجاهزة للطباعة', 'info');
        }
        return null;
      } finally {
        savingPromiseRef.current = null;
      }
    };

    savingPromiseRef.current = runSave();
    return await savingPromiseRef.current;
  };

  // Automatically save & link certificate right away when opened directly from a 1st-place / trainee trigger
  useEffect(() => {
    if (!isOpen || !hasPrefilledTarget || !certsLoaded || !currentTrainee?.id || currentTrainee.id === 'custom') return;

    const sessionKey = `${currentTrainee.id}__${currentCourse?.id || ''}__${lectureTitle}__${lectureDate}`;
    if (autoIssuedSessionRef.current === sessionKey) return;
    autoIssuedSessionRef.current = sessionKey;

    const existingMatch = existingCerts.find((c: any) => {
      const sameTrainee =
        c.traineeId === currentTrainee.id ||
        (currentTrainee.fullName && String(c.traineeName || '').trim() === String(currentTrainee.fullName).trim());
      const sameCourse = !currentCourse?.id || c.courseId === currentCourse.id || String(c.courseName || '').trim() === String(currentCourse.name || '').trim();
      const sameContext = String(c.durationText || '').trim() === String(lectureTitle).trim() && String(c.issueDate || '') === String(lectureDate);
      return sameTrainee && sameCourse && sameContext;
    });

    if (existingMatch) {
      const existingSerial = existingMatch.serialNumber || existingMatch.certificateNumber;
      if (existingSerial) setSavedSerialOverride(existingSerial);
      setIsSaved(true);
    } else {
      handleSaveToCertificates(true);
    }
  }, [isOpen, hasPrefilledTarget, certsLoaded, currentTrainee?.id, currentCourse?.id, lectureTitle, lectureDate]);

  // Direct Clean Safe A4 Landscape Print handler
  const handlePrint = () => {
    if (!isSaved) {
      handleSaveToCertificates();
    }

    // Play celebratory sound & confetti
    audioService.playClapping(2.5);
    try {
      confetti({ particleCount: 70, spread: 60, origin: { y: 0.7 } });
    } catch {}

    if (certRef.current) {
      const traineeLabel = currentTrainee?.fullName || 'متدرب';
      printCertificateHtmlAsA4(
        certRef.current.outerHTML,
        `شهادة - ${traineeLabel} (${serialNumber})`,
        certLanguage === 'en' ? 'ltr' : 'rtl'
      );
    } else {
      window.print();
    }
  };

  // Download High-Res Full-Bleed A4 Landscape Image (2246x1588px exact 297:210)
  const handleDownloadImage = async () => {
    if (!certRef.current) return;
    setIsExporting(true);
    try {
      if (!isSaved) handleSaveToCertificates();
      const canvas = await captureA4CertificateToCanvas(certRef.current, 2);
      if (!canvas) throw new Error('فشل معالجة صورة الشهادة');
      const link = document.createElement('a');
      link.download = `شهادة_تقدير_${currentTrainee?.fullName?.replace(/\s+/g, '_') || 'متدرب'}_${serialNumber}.png`;
      link.href = canvas.toDataURL('image/png', 1.0);
      link.click();
      showToast('تم تحميل صورة الشهادة عالية الدقة بمقاس A4 كامل بنجاح 🖼️✨', 'success');
      audioService.playClapping(2);
    } catch (err: any) {
      console.error('Export error:', err);
      showToast('حدث خطأ أثناء تحميل الصورة', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  // Build rich congratulatory text
  const buildShareMessage = () => {
    const publicBase = getPublicBaseUrl();
    const verifyUrl = `${publicBase}/share/cert/${encodeURIComponent(serialNumber)}${currentTrainee?.code ? `?code=${encodeURIComponent(currentTrainee.code)}` : ''}`;
    const studentPortalUrl = `${publicBase}/?view=student_portal`;
    const studentCodeText = currentTrainee?.code ? `🪪 كود الدخول للبوابة: *${currentTrainee.code}*\n` : '';
    return `🌟🏆 تهانينا الحارة من مركز النجاح للتدريب والاستشارات! 🏆🌟\n\n` +
      `نهنئ المتدرب المتميز البطل: *${currentTrainee?.fullName || 'المتدرب'}* 🎓\n` +
      `بمناسبة تفوقه وحصوله على استحقاق:\n✨ *${awardTitle}* ✨\n\n` +
      `📌 المادة / الدورة: ${currentCourse?.name || 'الدورة التدريبية'}\n` +
      (targetGroup?.name ? `👥 المجموعة: ${targetGroup.name}\n` : '') +
      `📌 تفاصيل التكريم: ${lectureTitle}\n` +
      `⭐ التقييم: ${starsCount} نجوم (+${pointsEarned} نقطة تميز إضافية ⚡)\n` +
      `🔒 الرقم المرجعي المعتمد: ${serialNumber}\n\n` +
      `🔍 رابط فحص واعتماد الشهادة رسمياً:\n${verifyUrl}\n\n` +
      `🎓 بوابة المتدرب الشخصية لمتابعة الإنجازات:\n${studentPortalUrl}\n` +
      studentCodeText +
      `🔐 (للدخول أول مرة: أدخل الكود ثم رقم الهاتف المسجل، ثم عيّن كلمة مرور خاصة بك)\n\n` +
      `💙 خالص الشكر والتقدير للبطل على اجتهاده وتفوقه، ولولي الأمر الكريم على دعمه المستمر ومتابعته الرائعة!\n` +
      `نتمنى لك دوام التألق والريادة دائماً! 🚀👏\n` +
      `${settings?.centerName || 'مركز النجاح للتدريب والاستشارات'}`;
  };

  // 1. Share Certificate Image to WhatsApp Group
  const handleShareImageToGroup = async () => {
    if (!certRef.current) return;
    setIsExporting(true);
    try {
      if (!isSaved) handleSaveToCertificates();
      const canvas = await captureA4CertificateToCanvas(certRef.current, 2);
      if (!canvas) throw new Error('فشل معالجة صورة الشهادة');
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png', 1.0));
      if (!blob) throw new Error('فشل معالجة صورة الشهادة');

      const fileName = `شهادة_تقدير_${currentTrainee?.fullName?.replace(/\s+/g, '_') || 'متدرب'}_${serialNumber}.png`;
      const file = new File([blob], fileName, { type: 'image/png' });
      const message = includeTextMessage ? buildShareMessage() : '';

      // Mobile / Web Share API with File (wrapped so expired user-gesture NotAllowedError falls back cleanly)
      if (typeof navigator !== 'undefined' && navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          const shareData: ShareData = {
            files: [file],
            title: `شهادة تقدير - ${currentTrainee?.fullName || 'المتدرب'}`
          };
          if (message) shareData.text = message;

          await navigator.share(shareData);
          showToast('تمت مشاركة صورة الشهادة بنجاح! 🖼️✨', 'success');
          audioService.playClapping(2);
          return;
        } catch (shareErr: any) {
          if (shareErr?.name === 'AbortError') {
            return;
          }
          // NotAllowedError (expired user gesture after async canvas capture) or iframe restriction -> fall through to download + WhatsApp fallback
        }
      }

      // Desktop / fallback: copy image to clipboard + download PNG + open WhatsApp
      let copiedImageToClipboard = false;
      try {
        if (navigator.clipboard && (window as any).ClipboardItem) {
          const item = new (window as any).ClipboardItem({ 'image/png': blob });
          await navigator.clipboard.write([item]);
          copiedImageToClipboard = true;
        }
      } catch {
        // Clipboard image write may be unavailable when window loses focus or on mobile; download & WhatsApp still proceed
      }

      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = fileName;
      link.href = objectUrl;
      link.click();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 5000);

      const whatsappUrl = detectedGroupLink && detectedGroupLink.trim().startsWith('http')
        ? detectedGroupLink.trim()
        : (message ? `https://wa.me/?text=${encodeURIComponent(message)}` : `https://web.whatsapp.com/`);

      window.open(whatsappUrl, '_blank');
      setShowDesktopNotice(true);
      showToast(
        copiedImageToClipboard
          ? 'تم نسخ صورة الشهادة للحافظة وتنزيلها! الصقها مباشرة بـ (Ctrl + V) في جروب الواتساب 📋🖼️'
          : 'تم تنزيل صورة الشهادة بنجاح وفتح الواتساب! أرفق الصورة مباشرة في الجروب 🖼️✨',
        'success'
      );
      audioService.playClapping(2);
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      console.error('Group image share error:', err);
      showToast(err.message || 'حدث خطأ أثناء تجهيز الصورة', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  // 2. Share Certificate Image to Parent (Private Chat)
  const handleShareImageToParent = async () => {
    if (!certRef.current) return;
    setIsExporting(true);
    try {
      if (!isSaved) handleSaveToCertificates();
      const canvas = await captureA4CertificateToCanvas(certRef.current, 2);
      if (!canvas) throw new Error('فشل معالجة صورة الشهادة');
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png', 1.0));
      if (!blob) throw new Error('فشل معالجة صورة الشهادة');

      const fileName = `شهادة_تقدير_${currentTrainee?.fullName?.replace(/\s+/g, '_') || 'متدرب'}_${serialNumber}.png`;
      const file = new File([blob], fileName, { type: 'image/png' });
      const message = includeTextMessage ? buildShareMessage() : '';

      if (typeof navigator !== 'undefined' && navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          const shareData: ShareData = {
            files: [file],
            title: `شهادة تقدير - ${currentTrainee?.fullName || 'المتدرب'}`
          };
          if (message) shareData.text = message;

          await navigator.share(shareData);
          showToast('تمت مشاركة صورة الشهادة بنجاح! 🖼️✨', 'success');
          audioService.playClapping(2);
          return;
        } catch (shareErr: any) {
          if (shareErr?.name === 'AbortError') {
            return;
          }
          // NotAllowedError or iframe restriction -> fall through cleanly to download + WhatsApp fallback
        }
      }

      let copiedImageToClipboard = false;
      try {
        if (navigator.clipboard && (window as any).ClipboardItem) {
          const item = new (window as any).ClipboardItem({ 'image/png': blob });
          await navigator.clipboard.write([item]);
          copiedImageToClipboard = true;
        }
      } catch {
        // Ignore clipboard fallback warnings
      }

      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = fileName;
      link.href = objectUrl;
      link.click();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 5000);

      const phone = currentTrainee?.phone || currentTrainee?.parentPhone;
      const cleanPhone = phone?.replace(/[^0-9]/g, '');
      const whatsappUrl = cleanPhone 
        ? (message ? `https://wa.me/${cleanPhone.startsWith('2') ? cleanPhone : '2' + cleanPhone}?text=${encodeURIComponent(message)}` : `https://wa.me/${cleanPhone.startsWith('2') ? cleanPhone : '2' + cleanPhone}`)
        : (message ? `https://wa.me/?text=${encodeURIComponent(message)}` : `https://web.whatsapp.com/`);

      window.open(whatsappUrl, '_blank');
      setShowDesktopNotice(true);
      showToast(
        copiedImageToClipboard
          ? 'تم نسخ صورة الشهادة للحافظة وتنزيلها! الصقها بـ (Ctrl + V) في شات ولي الأمر 📋🖼️'
          : 'تم تنزيل صورة الشهادة بنجاح وفتح الواتساب! أرفق الصورة مباشرة في شات ولي الأمر 🖼️✨',
        'success'
      );
      audioService.playClapping(2);
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      console.error('Parent image share error:', err);
      showToast(err.message || 'حدث خطأ أثناء تجهيز الصورة', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto print-modal-overlay">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-[1400px] w-full my-auto max-h-[96vh] flex flex-col overflow-hidden text-slate-900 dark:text-slate-100 animate-in fade-in zoom-in-95 print-modal-box">
        
        {/* Top Header Bar */}
        <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/90 shrink-0 print:hidden">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 shadow-xs">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-black text-sm sm:text-base text-slate-900 dark:text-slate-100 flex items-center gap-2">
                إصدار وتوثيق شهادة التميز الملكية
                <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-950/70 border border-amber-300 dark:border-amber-700/60 px-2 py-0.5 rounded-full">
                  احتواء تلقائي متكامل 100%
                </span>
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                تصميم متناسق الألوان بدقة هندسية، تحكم مرن في حجم وتنميق اسم المتدرب، وضمان ظهور كامل المحتويات والأختام
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
              title="إغلاق النافذة"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body: Controls Column (Left) + Interactive Live Canvas Column (Right) */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-5 p-4 sm:p-5 bg-slate-100/70 dark:bg-slate-950/50 print:p-0 print:bg-white print:block">
          
          {/* Controls Column (4 cols on large screens) */}
          <div className="lg:col-span-4 space-y-3.5 overflow-y-auto pr-0.5 custom-scrollbar print:hidden">
            
            {/* Auto-Prepared Champion & Course Summary + Direct Link Card */}
            <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <h3 className="font-black text-xs text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <User className="w-4 h-4 text-amber-500" />
                  <span>{hasPrefilledTarget && !showManualSelector ? 'تم تجهيز البيانات تلقائياً ✅' : 'بيانات المتدرب والدورة'}</span>
                </h3>
                {hasPrefilledTarget && (
                  <button
                    type="button"
                    onClick={() => setShowManualSelector(prev => !prev)}
                    className="text-[10px] font-bold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>{showManualSelector ? 'إخفاء الاختيار اليدوي' : 'تغيير'}</span>
                  </button>
                )}
              </div>

              {/* Ready Summary Box when pre-filled */}
              {hasPrefilledTarget && !showManualSelector && (
                <div className="p-2.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-300/70 dark:border-amber-700/50 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-slate-900 dark:text-amber-100 truncate">
                      {currentTrainee?.fullName || initialData?.traineeName || 'المتدرب المتميز'}
                    </span>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg bg-amber-500 text-slate-950 shrink-0">
                      {traineeCode}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300 gap-2">
                    <span className="truncate font-bold">
                      📚 {currentCourse?.name || initialData?.courseName || 'الدورة التدريبية'}
                    </span>
                    {targetGroup?.name && (
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 shrink-0">
                        • {targetGroup.name}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Custom Course Name & Training Hours Inputs (User request: Custom course name + hours + auto translation) */}
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    اسم الدورة أو البرنامج التدريبي (قابل للتعديل):
                  </label>
                  <input
                    type="text"
                    value={courseNameInput}
                    onChange={(e) => setCourseNameInput(e.target.value)}
                    placeholder="مثال: دورة IC3 الدولية / الرخصة الدولية ICDL"
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 font-bold focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    عدد الساعات التدريبية / التفاصيل:
                  </label>
                  <input
                    type="text"
                    value={trainingHoursInput}
                    onChange={(e) => setTrainingHoursInput(e.target.value)}
                    placeholder="مثال: 30 ساعة تدريبية / 30 Training Hours"
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 font-bold focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                  />
                </div>
              </div>

              {/* Direct Verification & Share Link Box (Available immediately) */}
              <div className="p-2.5 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-700/50 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-black text-emerald-800 dark:text-emerald-300 flex items-center gap-1">
                    <LinkIcon className="w-3.5 h-3.5" />
                    <span>لينك الشهادة المباشر ({serialNumber})</span>
                  </span>
                  <span className={`text-[9px] font-black px-2 py-0.5 rounded-full ${
                    isSaved
                      ? 'bg-emerald-600 text-white'
                      : 'bg-amber-200 text-amber-950'
                  }`}>
                    {isSaved ? 'موثقة وجاهزة ✅' : 'جاري التوثيق...'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    readOnly
                    value={verifyUrl}
                    onClick={(e) => (e.target as HTMLInputElement).select()}
                    dir="ltr"
                    className="flex-1 bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 rounded-lg px-2 py-1 text-[10px] font-mono text-slate-700 dark:text-slate-200 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleCopyVerifyLink}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[10px] flex items-center gap-1 cursor-pointer shrink-0 transition-all"
                  >
                    {copiedLink ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedLink ? 'نُسخ' : 'نسخ'}</span>
                  </button>
                  <a
                    href={verifyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-slate-700 text-amber-300 flex items-center justify-center shrink-0 transition-all"
                    title="فتح رابط الشهادة المباشر"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {/* Manual Course & Trainee Selectors (shown automatically only when no target trainee was passed, or if user clicked 'تغيير') */}
              {showManualSelector && (
                <>
                  {/* Course Selector */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                      الدورة التدريبية:
                    </label>
                    <select
                      value={selectedCourseId}
                      onChange={(e) => handleManualCourseChange(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                    >
                      {courses.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Trainee Selector with Search Filter */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[10px] font-bold text-slate-700 dark:text-slate-300">
                        المتدرب المكرم:
                      </label>
                      <input
                        type="text"
                        placeholder="بحث بالاسم..."
                        value={traineeSearch}
                        onChange={(e) => setTraineeSearch(e.target.value)}
                        className="w-28 px-2 py-0.5 text-[10px] bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none"
                      />
                    </div>
                    <select
                      value={selectedTraineeId}
                      onChange={(e) => setSelectedTraineeId(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                    >
                      {(() => {
                        const courseMatches = trainees.filter(
                          t => !selectedCourseId || t.courseId === selectedCourseId || t.courseIds?.includes(selectedCourseId)
                        );
                        const basePool = courseMatches.length > 0 ? courseMatches : trainees;
                        const finalPool = currentTrainee && currentTrainee.id !== 'custom' && !basePool.some(t => t.id === currentTrainee.id)
                          ? [currentTrainee, ...basePool]
                          : basePool;
                        const filteredPool = finalPool.filter(
                          t => !traineeSearch || t.fullName.toLowerCase().includes(traineeSearch.toLowerCase()) || (t.code && t.code.includes(traineeSearch))
                        );
                        if (filteredPool.length === 0) {
                          return <option value="">لا يوجد متدربين مطابقين</option>;
                        }
                        return filteredPool.map(t => (
                          <option key={t.id} value={t.id}>
                            {t.fullName} ({t.code || '—'})
                          </option>
                        ));
                      })()}
                    </select>
                  </div>
                </>
              )}

              {/* Toggle Photo Avatar */}
              <div className="flex items-center justify-between pt-1 text-[11px] text-slate-700 dark:text-slate-300">
                <span className="font-semibold flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-amber-500" />
                  <span>إظهار صورة المتدرب بالشهادة:</span>
                </span>
                <input
                  type="checkbox"
                  checked={showTraineePhoto}
                  onChange={(e) => setShowTraineePhoto(e.target.checked)}
                  className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 cursor-pointer"
                />
              </div>

              {/* Certificate Type Selector */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  نوع ونموذج الشهادة:
                </label>
                <select
                  value={certificateType}
                  onChange={(e) => setCertificateType(e.target.value as any)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 font-bold focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                >
                  <option value="appreciation">🏆 شهادة شكر وتقدير (Appreciation)</option>
                  <option value="achievement">🎓 شهادة دورة / إتمام (Completion)</option>
                  <option value="excellence">⭐ وسام تميز وتفوق (Excellence Medal)</option>
                </select>
              </div>

              {/* Certificate Language Selector */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  نموذج لغة الشهادة:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setCertLanguage('ar')}
                    className={`py-1.5 px-3 rounded-xl text-xs font-bold border cursor-pointer text-center transition-all ${
                      certLanguage === 'ar'
                        ? 'bg-amber-500 text-slate-950 border-amber-500 font-black shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    🇸🇦 نموذج عربي كامل
                  </button>
                  <button
                    type="button"
                    onClick={() => setCertLanguage('en')}
                    className={`py-1.5 px-3 rounded-xl text-xs font-bold border cursor-pointer text-center transition-all ${
                      certLanguage === 'en'
                        ? 'bg-amber-500 text-slate-950 border-amber-500 font-black shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    🇺🇸 English Model (إنجليزي)
                  </button>
                </div>
              </div>

              {/* English Name Input - shown always for flexibility but crucial for English model */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1">
                <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300">
                  اسم المتدرب بالإنجليزية (قابل للتعديل):
                </label>
                <input
                  type="text"
                  value={englishTraineeName}
                  onChange={(e) => {
                    hasUserEditedEnglishRef.current = true;
                    const val = e.target.value;
                    setEnglishTraineeName(val);
                    if (currentTrainee?.id && currentTrainee.id !== 'custom') {
                      api.updateTrainee(currentTrainee.id, { englishTraineeName: val }).catch(() => {});
                    }
                  }}
                  placeholder="English Name"
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 font-bold focus:outline-none focus:ring-2 focus:ring-amber-500/30 font-mono"
                />
              </div>

              {/* English Award Title Input */}
              {certLanguage === 'en' && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1">
                  <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300">
                    لقب التكريم بالإنجليزية (English Award Title):
                  </label>
                  <input
                    type="text"
                    value={englishAwardTitle}
                    onChange={(e) => setEnglishAwardTitle(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 font-bold focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                  />
                </div>
              )}
            </div>

            {/* SMART NAME RESIZING & EMBELLISHMENT CONTROL (المطلوب في الشكوى) */}
            <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-amber-300/80 dark:border-amber-700/60 shadow-xs space-y-3 ring-2 ring-amber-400/20">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <h3 className="font-black text-xs text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                  <Type className="w-4 h-4 text-amber-500" />
                  <span>تنميق وحجم اسم المتدرب (المرونة والذكاء)</span>
                </h3>
                <span className="text-[9px] font-bold bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200 px-2 py-0.5 rounded-full">
                  {nameSizeMode === 'auto' ? '⚡ ذكي تلقائي' : `${computedNameStyle.fontSize}`}
                </span>
              </div>

              {/* Quick Size Mode Selector */}
              <div>
                <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  نمط القياس:
                </label>
                <div className="grid grid-cols-4 gap-1">
                  {[
                    { id: 'auto', label: '⚡ احتواء تلقائي', title: 'يضبط حجم الاسم تلقائياً حسب طول الحروف ليظهر منمقاً' },
                    { id: 'sm', label: 'صغير منمق', title: 'حجم مقتضب وناعم يتناسق مع النصوص الطويلة' },
                    { id: 'md', label: 'متوسط متزن', title: 'حجم متوسط مثالي' },
                    { id: 'lg', label: 'كبير بارز', title: 'حجم عريض للاسم القصير' }
                  ].map((btn) => (
                    <button
                      key={btn.id}
                      type="button"
                      onClick={() => setNameSizeMode(btn.id as NameSizeMode)}
                      className={`py-1.5 px-1 rounded-xl text-[10px] font-black border transition-all cursor-pointer text-center ${
                        nameSizeMode === btn.id
                          ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-xs scale-[1.02]'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-amber-400'
                      }`}
                      title={btn.title}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Fine-Tuning Slider if not auto */}
              {nameSizeMode !== 'auto' && (
                <div className="space-y-1 pt-1">
                  <div className="flex items-center justify-between text-[10px] text-slate-600 dark:text-slate-400">
                    <span>الضبط الدقيق لحجم الخط:</span>
                    <span className="font-mono font-bold text-amber-600 dark:text-amber-400">{nameCustomPx}px</span>
                  </div>
                  <input
                    type="range"
                    min="18"
                    max="48"
                    step="1"
                    value={nameCustomPx}
                    onChange={(e) => {
                      setNameCustomPx(Number(e.target.value));
                      setNameSizeMode('custom' as any);
                    }}
                    className="w-full accent-amber-500 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
                  />
                </div>
              )}

              {/* Arabic Calligraphy Font Style */}
              <div>
                <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  نوع الخط العربي لاسم المتدرب:
                </label>
                <div className="grid grid-cols-3 gap-1">
                  {[
                    { id: 'amiri', label: 'النسخ الأميري' },
                    { id: 'aref', label: 'الرقعة الكلاسيكي' },
                    { id: 'cairo', label: 'كايرو الحديث' }
                  ].map((font) => (
                    <button
                      key={font.id}
                      type="button"
                      onClick={() => setNameFontMode(font.id as NameFontMode)}
                      className={`py-1 px-1.5 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer text-center ${
                        nameFontMode === font.id
                          ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-200 border-amber-400 font-black'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {font.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Name Flourishes (❖ ───) Toggle */}
              <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-700 dark:text-slate-300">
                <span className="font-semibold">زخرفة جوانب الاسم (❖ ───):</span>
                <input
                  type="checkbox"
                  checked={showFlourishes}
                  onChange={(e) => setShowFlourishes(e.target.checked)}
                  className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 cursor-pointer"
                />
              </div>
            </div>

            {/* DISTINCT ATTRACTIVE CERTIFICATE DESIGNS & TEMPLATES */}
            <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <h3 className="font-black text-xs text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Palette className="w-4 h-4 text-amber-500" />
                  <span>تصاميم وقوالب الشهادات المتنوعة</span>
                </h3>
                <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded-full">
                  {Object.keys(CERTIFICATE_LIGHT_THEMES).length} قوالب مختلفة
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(CERTIFICATE_LIGHT_THEMES) as CertificateThemeId[]).map(key => {
                  const th = CERTIFICATE_LIGHT_THEMES[key];
                  const isSelected = themeStyle === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setThemeStyle(key)}
                      className={`p-2 rounded-xl text-[11px] font-black border text-right transition-all cursor-pointer flex flex-col gap-1.5 ${
                        isSelected
                          ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-slate-950 dark:text-white shadow-sm ring-2 ring-amber-400/40'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 hover:border-slate-400'
                      }`}
                    >
                      {/* Miniature Architectural Preview Swatch */}
                      <div
                        className="w-full h-5 rounded-md border-2 overflow-hidden flex flex-col justify-between p-0.5"
                        style={{
                          borderColor: th.outerBorder,
                          background: th.layoutVariant === 'vip_navy_frame' ? th.outerMatBg : th.paperGradient
                        }}
                      >
                        <div
                          className="w-full h-1.5 rounded-xs"
                          style={{ background: th.bannerBg }}
                        />
                        <div className="flex items-center justify-between px-1">
                          <span className="text-[7px] leading-none font-black" style={{ color: th.rosetteColor }}>
                            {th.cornerSymbol}
                          </span>
                          <span
                            className="h-1 flex-1 mx-1 rounded-full"
                            style={{ background: th.plaqueBg }}
                          />
                          <span className="text-[7px] leading-none font-black" style={{ color: th.rosetteColor }}>
                            {th.cornerSymbol}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-1">
                        <span className="flex items-center gap-1.5 truncate">
                          <span
                            className="w-3 h-3 rounded-full border border-white shadow-xs shrink-0"
                            style={{ background: `linear-gradient(135deg, ${th.swatchPrimary}, ${th.swatchSecondary})` }}
                          />
                          <span className="truncate">{th.shortLabel}</span>
                        </span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />}
                      </div>
                      <span className="text-[9px] font-normal text-slate-500 dark:text-slate-400 line-clamp-1">
                        {th.shortDesc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Lecture & Award Configuration */}
            <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-2.5">
              <h3 className="font-black text-xs text-slate-900 dark:text-slate-100 flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-2">
                <Medal className="w-4 h-4 text-amber-500" />
                <span>تفاصيل التكريم والاستحقاق</span>
              </h3>

              {/* Award Title Presets */}
              <div>
                <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  نماذج واستحقاقات التكريم السريعة:
                </label>
                <select
                  onChange={(e) => {
                    const preset = awardPresets[Number(e.target.value)];
                    if (preset) {
                      setAwardTitle(preset.title);
                      setStarsCount(preset.stars);
                      setPointsEarned(preset.points);
                      setCustomPraise(preset.reason);
                    }
                  }}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 font-semibold focus:outline-none"
                >
                  {awardPresets.map((p, i) => (
                    <option key={i} value={i}>{p.title} (+{p.points} نقطة)</option>
                  ))}
                </select>
              </div>

              {/* Custom Award Title */}
              <div>
                <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  لقب التكريم الظاهر على الوشاح:
                </label>
                <input
                  type="text"
                  value={awardTitle}
                  onChange={(e) => setAwardTitle(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 font-bold focus:outline-none"
                />
              </div>

              {/* Lecture Title & Date */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    عنوان المحاضرة:
                  </label>
                  <input
                    type="text"
                    value={lectureTitle}
                    onChange={(e) => setLectureTitle(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    تاريخ التكريم:
                  </label>
                  <input
                    type="date"
                    value={lectureDate}
                    onChange={(e) => setLectureDate(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 font-mono focus:outline-none"
                  />
                </div>
              </div>

              {/* Stars & Points */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    النقاط الإضافية:
                  </label>
                  <input
                    type="number"
                    min="5"
                    max="100"
                    step="5"
                    value={pointsEarned}
                    onChange={(e) => setPointsEarned(Number(e.target.value))}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 font-bold focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    التقييم بالنجوم:
                  </label>
                  <select
                    value={starsCount}
                    onChange={(e) => setStarsCount(Number(e.target.value))}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 font-bold focus:outline-none"
                  >
                    <option value={5}>⭐⭐⭐⭐⭐ (5 نجوم)</option>
                    <option value={4}>⭐⭐⭐⭐ (4 نجوم)</option>
                    <option value={3}>⭐⭐⭐ (3 نجوم)</option>
                  </select>
                </div>
              </div>

              {/* Praise Sentence */}
              <div>
                <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  نص عبارة التقدير والشكر:
                </label>
                <textarea
                  rows={2}
                  value={customPraise}
                  onChange={(e) => {
                    hasUserEditedPraiseRef.current = true;
                    setCustomPraise(e.target.value);
                  }}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none resize-none leading-relaxed"
                />
              </div>

              {/* Signatures Names */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    المحاضر المشرف:
                  </label>
                  <input
                    type="text"
                    value={trainerName}
                    onChange={(e) => setTrainerName(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1 text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    مدير عام المركز:
                  </label>
                  <input
                    type="text"
                    value={managerName}
                    onChange={(e) => setManagerName(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1 text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Quick Actions & Export Buttons */}
            <div className="space-y-2 pt-1">
              {/* Image only toggle */}
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 text-[11px]">
                <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-amber-500" />
                  <span>إرسال صورة الشهادة فقط (بدون نصوص إضافية)</span>
                </span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!includeTextMessage}
                    onChange={(e) => setIncludeTextMessage(!e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-8 h-4 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all dark:border-slate-600 peer-checked:bg-emerald-600"></div>
                </label>
              </div>

              {/* Notice Banner for Desktop Image Pasting */}
              {showDesktopNotice && (
                <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 text-amber-900 dark:text-amber-200 text-xs space-y-1 animate-in fade-in">
                  <div className="font-black flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>تم نسخ صورة الشهادة للحافظة! 📋🖼️</span>
                  </div>
                  <p className="text-[10px] leading-relaxed text-amber-800 dark:text-amber-300">
                    في محادثة الواتساب، اضغط فوراً على <b>Ctrl + V</b> للصق الصورة وإرسالها مباشرة.
                  </p>
                </div>
              )}

              {/* Direct Save & Issue Certificate/Medal Button */}
              <button
                type="button"
                onClick={() => handleSaveToCertificates(false)}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:brightness-110 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/30 transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer ring-2 ring-amber-400/50"
              >
                <Award className="w-4 h-4 text-slate-950" />
                <span>{isSaved ? '✅ تم التوثيق والربط باللينك (تحديث الشهادة)' : '💾 اعتماد وتوثيق في ملف الطالب وسجل الشهادات'}</span>
              </button>

              {/* 1. Share Image to WhatsApp Group */}
              <button
                type="button"
                onClick={handleShareImageToGroup}
                disabled={isExporting}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 hover:brightness-110 text-white font-black text-xs shadow-md transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Users className="w-4 h-4 text-emerald-200" />
                <span>{isExporting ? 'جاري تجهيز الصورة...' : 'مشاركة صورة الشهادة على جروب الواتساب 👥'}</span>
              </button>

              {/* 2. Share Image to Parent */}
              <button
                type="button"
                onClick={handleShareImageToParent}
                disabled={isExporting}
                className="w-full py-2 px-4 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-black text-xs shadow-md transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-4 h-4 text-teal-200" />
                <span>{isExporting ? 'جاري تجهيز الصورة...' : 'إرسال صورة الشهادة لولي الأمر (خاص) 📱'}</span>
              </button>

              {/* Print / PDF Button */}
              <button
                type="button"
                onClick={handlePrint}
                className="w-full py-2 px-4 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:brightness-110 text-slate-950 font-black text-xs shadow-md transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>طباعة الشهادة فوراً / حفظ PDF</span>
              </button>

              {/* Download PNG file */}
              <button
                type="button"
                onClick={handleDownloadImage}
                disabled={isExporting}
                className="w-full py-2 px-3 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white font-bold text-xs shadow transition-all active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5 text-amber-400" />
                <span>{isExporting ? 'جاري التحميل...' : 'تحميل صورة الشهادة PNG عالية الدقة'}</span>
              </button>

              {isSaved && (
                <div className="text-center text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center justify-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>تم حفظ الشهادة وتوثيقها في سجل الشهادات الرسمي</span>
                </div>
              )}
            </div>
          </div>

          {/* Live High-Fidelity Preview Column (8 cols on large screens) */}
          <div className="lg:col-span-8 flex flex-col items-center justify-start overflow-y-auto pb-4 print:w-full print:block print:p-0 print:overflow-visible">
            
            {/* Preview Toolbar with Zoom Controls & Fit Notice */}
            <div className="w-full flex items-center justify-between mb-2 px-2 text-xs text-slate-600 dark:text-slate-400 print:hidden">
              <span className="font-bold flex items-center gap-1.5 text-slate-800 dark:text-slate-200">
                <Eye className="w-4 h-4 text-amber-500" />
                معاينة الشهادة المعتمدة (كاملة المحتويات والأختام دون أي اقتطاع)
              </span>
              
              {/* Zoom Controls */}
              <div className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-2 py-1 shadow-2xs">
                <button
                  type="button"
                  onClick={() => setPreviewScale(Math.max(75, previewScale - 5))}
                  className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-600 dark:text-slate-300"
                  title="تصغير المعاينة"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="font-mono text-[10px] font-bold px-1">{previewScale}%</span>
                <button
                  type="button"
                  onClick={() => setPreviewScale(Math.min(115, previewScale + 5))}
                  className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-600 dark:text-slate-300"
                  title="تكبير المعاينة"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewScale(100)}
                  className="text-[9px] font-bold text-amber-600 px-1 border-r border-slate-200 dark:border-slate-700 mr-1"
                  title="إعادة للوضع الافتراضي"
                >
                  100%
                </button>
              </div>
            </div>

            {/* PREVIEW CONTAINER WITH EXACT 1123×794 (297:210 A4 LANDSCAPE) SCALED RENDERING */}
            {(() => {
              const effectiveScale = fitScale * (previewScale / 100);
              const scaledWidth = Math.round(A4_LANDSCAPE_PX.width * effectiveScale);
              const scaledHeight = Math.round(A4_LANDSCAPE_PX.height * effectiveScale);
              const isEn = certLanguage === 'en';
              const resolvedEnglishPraise = (() => {
                if (!customPraise || customPraise === 'تقديراً لتفوقه الاستثنائي، وحضوره المبكر، وتفاعله النموذجي وإتقانه للتطبيقات العملية') {
                  return 'In recognition of outstanding performance, active participation, and exemplary dedication throughout the training program.';
                }
                if (customPraise.includes('الدرجة النهائية') && customPraise.includes('المركز الأول')) {
                  const scoreMatch = customPraise.match(/\(([^)]+)\)/);
                  return `In recognition of achieving the Full Score (${scoreMatch ? scoreMatch[1] : '100%'}) and First Place with distinction.`;
                }
                if (customPraise.includes('المركز الأول')) {
                  return 'In recognition of achieving First Place with outstanding academic distinction.';
                }
                return customPraise;
              })();

              return (
                <div ref={previewHostRef} className="w-full flex justify-center items-start overflow-x-auto py-1">
                  <div
                    className="relative shrink-0 shadow-2xl border border-slate-300/80 bg-white overflow-hidden"
                    style={{
                      width: `${scaledWidth}px`,
                      height: `${scaledHeight}px`
                    }}
                  >
                    {/* CANONICAL FULL-BLEED A4 LANDSCAPE CERTIFICATE SHEET (1123×794 = exact 297:210) */}
                    <CertificateA4Sheet
                      sheetRef={certRef}
                      scale={effectiveScale}
                      themeId={themeStyle}
                      isEnglish={isEn}
                      certificateType={certificateType}
                      traineeName={
                        isEn
                          ? (englishTraineeName || 'Distinguished Trainee')
                          : (currentTrainee?.fullName || 'اسم المتدرب المتميز')
                      }
                      traineeCode={currentTrainee?.code || ''}
                      traineePhoto={getResolvedTraineePhoto(currentTrainee) || currentTrainee?.photoUrl || initialData?.traineePhoto || ''}
                      showTraineePhoto={showTraineePhoto}
                      groupName={effectiveGroupName}
                      courseName={isEn ? translateCourseToEnglish(courseNameInput) : courseNameInput}
                      detailsText={isEn ? trainingHoursInput.replace(/ساعة تدريبية/g, 'Training Hours').replace(/ساعة/g, 'Hours') : trainingHoursInput}
                      awardTitle={isEn ? englishAwardTitle : awardTitle}
                      praiseText={isEn ? resolvedEnglishPraise : customPraise}
                      trainerName={isEn ? translateTrainerToEnglish(trainerName) : trainerName}
                      managerName={managerName}
                      serialNumber={serialNumber}
                      issueDate={lectureDate}
                      pointsEarned={pointsEarned}
                      starsCount={starsCount}
                      qrCodeDataUrl={qrCodeDataUrl}
                      verifyUrl={verifyUrl}
                      centerLogo={centerLogo}
                      centerName={settings?.centerName || 'مركز النجاح للتدريب والاستشارات'}
                      trainerSignatureUrl={settings?.trainerSignatureUrl}
                      managerSignatureUrl={settings?.signatureImageUrl}
                      sealImageUrl={settings?.sealImageUrl}
                      nameStyle={computedNameStyle}
                      showFlourishes={showFlourishes}
                    />
                  </div>
                </div>
              );
            })()}
          </div>

        </div>

      </div>
    </div>
  );
};
