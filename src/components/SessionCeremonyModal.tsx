import React, { useState, useEffect, useRef } from 'react';
import { Trainee, Group, AttendanceRecord } from '../types';
import { api } from '../services/api';
import {
  Trophy,
  Award,
  Star,
  Sparkles,
  X,
  Volume2,
  Crown,
  PartyPopper,
  Users,
  CheckCircle2,
  UserCheck,
  Shield,
  ChevronDown,
  Camera,
  Share2,
  Download,
  Copy,
  MessageCircle,
  ExternalLink,
  Check,
  FileText,
  Send,
  Image as ImageIcon,
  Smartphone
} from 'lucide-react';
import { audioService } from '../services/audioService';
import { captureElementToCanvas } from '../utils/captureUtils';
import { getResolvedTraineePhoto, handleTraineePhotoError } from '../utils/centerLogo';
import { getPublicBaseUrl } from '../utils/urlHelper';
import confetti from 'canvas-confetti';
import { LectureExcellenceCertificateModal, LectureCertificateInitialData } from './LectureExcellenceCertificateModal';
import { buildStructuredGroupOptgroups } from '../utils/groupHierarchy';

interface SessionCeremonyModalProps {
  trainees: Trainee[];
  groups: Group[];
  initialGroupId?: string;
  initialAttendeesOnly?: boolean;
  onClose: () => void;
  onAwardBonus: (traineeId: string, points: number, reason: string) => void;
}

export const SessionCeremonyModal: React.FC<SessionCeremonyModalProps> = ({
  trainees = [],
  groups = [],
  initialGroupId,
  initialAttendeesOnly = false,
  onClose,
  onAwardBonus,
}) => {
  // Celebration timeframe: 'today' | 'week' | 'month' | 'all_time'
  const [celebrationTimeframe, setCelebrationTimeframe] = useState<'today' | 'week' | 'month' | 'all_time'>('today');

  const safeGroups = Array.isArray(groups) ? groups : [];
  const safeTrainees = Array.isArray(trainees) ? trainees : [];

  // Determine default selected group
  const [selectedGroup, setSelectedGroup] = useState<string>(() => {
    if (initialGroupId && initialGroupId !== 'all' && initialGroupId !== 'auto' && initialGroupId !== 'all_branch') {
      return initialGroupId;
    }
    if (safeGroups.length > 0) {
      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      const matched = safeGroups.find(g => {
        if (!g?.scheduleTime) return false;
        const [h, m] = g.scheduleTime.split(':').map(Number);
        if (isNaN(h)) return false;
        const groupStart = h * 60 + (m || 0);
        return Math.abs(currentMinutes - groupStart) <= 120;
      });
      return matched?.id || safeGroups[0]?.id || 'all';
    }
    return 'all';
  });

  const [filterMode, setFilterMode] = useState<'present_only' | 'group_all'>(
    initialAttendeesOnly ? 'present_only' : 'group_all'
  );
  const [sessionName, setSessionName] = useState<string>('حفل تتويج نجوم اليوم 🌟');

  useEffect(() => {
    if (initialGroupId && initialGroupId !== 'all' && initialGroupId !== 'auto' && initialGroupId !== 'all_branch') {
      setSelectedGroup(initialGroupId);
    }
  }, [initialGroupId]);

  useEffect(() => {
    setFilterMode(initialAttendeesOnly ? 'present_only' : 'group_all');
  }, [initialAttendeesOnly]);

  const [ceremonyStep, setCeremonyStep] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [activeDeviceTraineeIds, setActiveDeviceTraineeIds] = useState<string[]>([]);
  const [pointTransactions, setPointTransactions] = useState<any[]>([]);
  const [isLoadingAttendance, setIsLoadingAttendance] = useState<boolean>(false);
  const [bonusAwardedMap, setBonusAwardedMap] = useState<Record<string, boolean>>({});

  // Capture & Share State
  const podiumCardRef = useRef<HTMLDivElement>(null);
  const ceremonyPostIdRef = useRef<string | null>(null);
  const podiumImageUploadedRef = useRef<boolean>(false);
  const [isCapturing, setIsCapturing] = useState<boolean>(false);
  const [isCopiedImage, setIsCopiedImage] = useState<boolean>(false);
  const [isPublishingWall, setIsPublishingWall] = useState<boolean>(false);
  const [wallPublished, setWallPublished] = useState<boolean>(false);
  const [certInitialData, setCertInitialData] = useState<LectureCertificateInitialData | undefined>(undefined);
  const [isCertModalOpen, setIsCertModalOpen] = useState<boolean>(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [lastWhatsappUrl, setLastWhatsappUrl] = useState<string | null>(null);

  // Fetch attendance records, active lab devices, and point transactions
  useEffect(() => {
    let isMounted = true;
    const fetchSessionData = async () => {
      try {
        setIsLoadingAttendance(true);
        const [attList, devList, ptsList] = await Promise.all([
          api.getAttendance({}).catch(() => [] as AttendanceRecord[]),
          api.getDevices().catch(() => []),
          api.getPointTransactions().catch(() => [])
        ]);

        if (!isMounted) return;
        setAttendanceRecords(attList || []);
        setPointTransactions(ptsList || []);

        const activeIds: string[] = [];
        (devList || []).forEach((d: any) => {
          if (d?.currentTraineeId) activeIds.push(d.currentTraineeId);
          if (d?.currentTraineeCode) activeIds.push(d.currentTraineeCode);
        });
        setActiveDeviceTraineeIds(activeIds);
      } catch (err) {
        console.warn('Attendance sync error for ceremony:', err);
      } finally {
        if (isMounted) setIsLoadingAttendance(false);
      }
    };

    fetchSessionData();
    return () => {
      isMounted = false;
      try { audioService.stopAll(); } catch (e) {}
    };
  }, []);

  // Update session name when timeframe or group changes
  useEffect(() => {
    const activeGrp = safeGroups.find(g => g?.id === selectedGroup);
    const grpLabel = activeGrp ? ` (${activeGrp.name})` : '';

    if (celebrationTimeframe === 'today') {
      setSessionName(`🌟 حفل تتويج نجوم اليوم${grpLabel}`);
    } else if (celebrationTimeframe === 'week') {
      setSessionName(`🏆 حفل تتويج أبطال الأسبوع${grpLabel}`);
    } else if (celebrationTimeframe === 'month') {
      setSessionName(`🎖️ حفل فرسان وشرف الشهر${grpLabel}`);
    } else {
      setSessionName(`👑 حفل لوحة الشرف العامة للمركز${grpLabel}`);
    }
  }, [celebrationTimeframe, selectedGroup, safeGroups]);

  // Compute eligible trainees strictly based on celebrationTimeframe
  const eligibleTrainees = React.useMemo(() => {
    let list: Trainee[] = [...safeTrainees];

    // Filter by group if specified
    if (selectedGroup !== 'all') {
      const groupMembers = list.filter(t => t?.groupId === selectedGroup || (t as any)?.group_id === selectedGroup);
      if (groupMembers.length > 0) {
        list = groupMembers;
      }
    }

    // If present only mode, check attendance or lab devices
    if (filterMode === 'present_only') {
      const presentList = list.filter(t => {
        if (!t) return false;
        const hasAtt = (attendanceRecords || []).some(a => 
          a && (a.traineeId === t.id || a.traineeId === t.code) && 
          (a.status === 'present' || a.status === 'late')
        );
        const isAtDevice = (activeDeviceTraineeIds || []).includes(t.id) || (t.code && (activeDeviceTraineeIds || []).includes(t.code));
        return hasAtt || isAtDevice;
      });

      if (presentList.length > 0) {
        list = presentList;
      }
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const weekStart = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).getTime();
    const monthPrefix = new Date().toISOString().slice(0, 7);

    // Map each student with their specific period score
    const mapped = list.map(t => {
      const tid = t.id;
      const tcode = t.code ? String(t.code).toUpperCase() : '';

      let periodPoints = 0;
      let periodLabel = 'نجمة اليوم ⭐';

      if (celebrationTimeframe === 'today') {
        const studentTx = (pointTransactions || []).filter((pt: any) => {
          if (!pt) return false;
          const matchId = pt.traineeId === tid || (tcode && pt.traineeId === tcode);
          if (!matchId) return false;
          const d = (pt.createdAt || pt.date || '').split('T')[0];
          return d === todayStr;
        });
        periodPoints = studentTx.reduce((acc: number, curr: any) => acc + (Number(curr.points) || 0), 0);
        periodLabel = 'نجمة اليوم ⭐';
      } else if (celebrationTimeframe === 'week') {
        const studentTx = (pointTransactions || []).filter((pt: any) => {
          if (!pt) return false;
          const matchId = pt.traineeId === tid || (tcode && pt.traineeId === tcode);
          if (!matchId) return false;
          const time = new Date(pt.createdAt || pt.date || 0).getTime();
          return time >= weekStart;
        });
        periodPoints = studentTx.reduce((acc: number, curr: any) => acc + (Number(curr.points) || 0), 0);
        periodLabel = 'نجمة الأسبوع 🏆';
      } else if (celebrationTimeframe === 'month') {
        const studentTx = (pointTransactions || []).filter((pt: any) => {
          if (!pt) return false;
          const matchId = pt.traineeId === tid || (tcode && pt.traineeId === tcode);
          if (!matchId) return false;
          const str = String(pt.createdAt || pt.date || '');
          return str.startsWith(monthPrefix);
        });
        periodPoints = studentTx.reduce((acc: number, curr: any) => acc + (Number(curr.points) || 0), 0);
        periodLabel = 'نجمة الشهر 🎖️';
      } else {
        periodPoints = Number(t.totalPoints !== undefined ? t.totalPoints : (t.points || 0));
        periodLabel = 'نجمة تراكمي 👑';
      }

      return {
        ...t,
        periodPoints,
        periodLabel
      };
    });

    // Sort strictly by period points, tie-breaker by totalPoints
    return mapped.sort((a, b) => {
      if (b.periodPoints !== a.periodPoints) {
        return b.periodPoints - a.periodPoints;
      }
      return ((b.totalPoints ?? b.points ?? 0) - (a.totalPoints ?? a.points ?? 0));
    });
  }, [safeTrainees, selectedGroup, filterMode, attendanceRecords, activeDeviceTraineeIds, pointTransactions, celebrationTimeframe]);

  const top3 = eligibleTrainees.slice(0, 3);
  const activeGroupObj = safeGroups.find(g => g?.id === selectedGroup);

  const handleCloseModal = async () => {
    try { audioService.stopAll(); } catch (e) {}
    if (ceremonyStep >= 3 && !podiumImageUploadedRef.current && top3.length > 0) {
      setActionNotice('⏳ جاري نشر صورة منصة التتويج على النجاح بوك...');
      try {
        await publishPodiumToWall(ceremonyStep, true);
      } catch {}
    }
    if (ceremonyStep > 0) {
      api.broadcastCeremony({ step: 0, top3: [], sessionName, isFinished: true, isCleared: true }).catch(() => {});
      api.forceCeremony(false).catch(() => {});
    }
    if (onClose) onClose();
  };

  const playChime = (freqs: number[]) => {
    if (isMuted) return;
    try { audioService.playChime(freqs); } catch (e) {}
  };

  const speakText = async (text: string) => {
    if (isMuted) return;
    try { await audioService.speakText(text); } catch (e) {}
  };

  const fireConfetti = (originY = 0.6) => {
    try {
      confetti({
        particleCount: 90,
        spread: 80,
        origin: { y: originY },
        colors: ['#f59e0b', '#fbbf24', '#38bdf8', '#818cf8', '#10b981']
      });
    } catch {}
  };

  const startCeremony = async () => {
    if (top3.length === 0) return;
    setCeremonyStep(1); // Reveal 3rd (Bronze)
    playChime([440, 554.37, 659.25]);
    fireConfetti(0.7);

    try {
      const pLabel = celebrationTimeframe === 'today' ? 'اليوم' : celebrationTimeframe === 'week' ? 'الأسبوع' : celebrationTimeframe === 'month' ? 'الشهر' : 'المركز';
      await speakText(`المركز الثالث، المتألق ${top3[2]?.fullName || ''} بإجمالي ${(top3[2] as any)?.periodPoints || 0} نجمة!`);
    } catch {}

    try {
      await api.broadcastCeremony({
        step: 1,
        top3,
        sessionName,
        isStarting: true
      });
      await api.forceCeremony(true);
    } catch (e) {
      console.error('Broadcast failed:', e);
    }
  };

  const nextStep = async () => {
    if (ceremonyStep === 1) {
      setCeremonyStep(2); // Reveal 2nd (Silver)
      playChime([523.25, 659.25, 783.99]);
      fireConfetti(0.6);
      try {
        await speakText(`المركز الثاني، الفارس المتميز ${top3[1]?.fullName || ''} برصيد ${(top3[1] as any)?.periodPoints || 0} نجمة!`);
      } catch {}
      try { await api.broadcastCeremony({ step: 2, top3, sessionName }); } catch (e) {}
    } else if (ceremonyStep === 2) {
      setCeremonyStep(3); // Reveal 1st (Gold Champion)
      if (!isMuted) {
        try { audioService.playWinnerFanfare(); } catch {}
        try { audioService.playClapping(4); } catch {}
      }
      playChime([523.25, 659.25, 783.99, 1046.5]);
      fireConfetti(0.5);
      try {
        const periodTitle = celebrationTimeframe === 'today' ? 'اليوم' : celebrationTimeframe === 'week' ? 'الأسبوع' : celebrationTimeframe === 'month' ? 'الشهر' : 'المركز';
        await speakText(`والآن نحتفل ببطل ونجم ${periodTitle}، صاحب التاج الذهبي، البطل ${top3[0]?.fullName || ''} برصيد استثنائي بلغ ${(top3[0] as any)?.periodPoints || 0} نجمة! ألف مبروك لجميع أبطالنا!`);
      } catch {}
      try {
        const res = await api.broadcastCeremony({
          step: 3,
          top3,
          sessionName,
          platformUrl: getPublicBaseUrl(),
          ceremonyPostId: ceremonyPostIdRef.current || undefined
        });
        if (res?.ceremonyPostId) ceremonyPostIdRef.current = res.ceremonyPostId;
      } catch (e) {}
      // Auto-capture the actual podium snapshot and attach it to the Nagah Book post
      setTimeout(() => {
        publishPodiumToWall(3, true).catch(() => {});
      }, 650);
    } else if (ceremonyStep === 3) {
      setCeremonyStep(4); // Finished ceremony
      fireConfetti(0.4);
      if (!podiumImageUploadedRef.current) {
        await publishPodiumToWall(4, true).catch(() => {});
      }
      try {
        await api.broadcastCeremony({
          step: 4,
          top3,
          sessionName,
          isFinished: true,
          platformUrl: getPublicBaseUrl(),
          ceremonyPostId: ceremonyPostIdRef.current || undefined
        });
        await api.forceCeremony(false);
      } catch (e) {}
    }
  };

  const handleGiveBonus = async (trainee: Trainee, points: number, rankTitle: string) => {
    if (!trainee) return;
    const traineeKey = trainee.id || trainee.code || 'unknown';
    if (bonusAwardedMap[traineeKey]) return;
    try {
      if (onAwardBonus) onAwardBonus(trainee.id, points, `مكافأة منصة التتويج (${rankTitle}) في ${sessionName}`);
      await api.addPoints({
        traineeId: trainee.id || trainee.code,
        points,
        reason: `مكافأة منصة التتويج (${rankTitle}) في ${sessionName}`
      });
      setBonusAwardedMap(prev => ({ ...prev, [traineeKey]: true }));
      playChime([600, 800, 1000]);
      fireConfetti(0.6);
    } catch (e) {
      console.warn('Failed to add bonus points:', e);
    }
  };

  // Build Arabic Congratulatory Text for WhatsApp & Sharing (with Thank-You + Platform Link)
  const buildCongratsMessage = () => {
    const groupName = activeGroupObj?.name || (selectedGroup === 'all' ? 'طلاب المركز العام' : 'المجموعة التدريبية');
    const periodName =
      celebrationTimeframe === 'today' ? 'نجوم اليوم' :
      celebrationTimeframe === 'week' ? 'أبطال الأسبوع' :
      celebrationTimeframe === 'month' ? 'فرسان وشرف الشهر' : 'لوحة الشرف العامة للمركز';
    const platformUrl = getPublicBaseUrl();

    const firstPlace = top3[0]
      ? `🥇 *المركز الأول (بطل ${periodName} والتاج):* ${top3[0].fullName} (كود: ${top3[0].code || '---'}) - *+${(top3[0] as any)?.periodPoints || 0} ${(top3[0] as any)?.periodLabel || 'نجمة'}* 👑`
      : '';
    const secondPlace = top3[1]
      ? `🥈 *المركز الثاني (فارس التميز):* ${top3[1].fullName} (كود: ${top3[1].code || '---'}) - *+${(top3[1] as any)?.periodPoints || 0} ${(top3[1] as any)?.periodLabel || 'نجمة'}* ⭐`
      : '';
    const thirdPlace = top3[2]
      ? `🥉 *المركز الثالث (نجم الإصرار):* ${top3[2].fullName} (كود: ${top3[2].code || '---'}) - *+${(top3[2] as any)?.periodPoints || 0} ${(top3[2] as any)?.periodLabel || 'نجمة'}* ⭐`
      : '';

    const winnersBlock = [firstPlace, secondPlace, thirdPlace].filter(Boolean).join('\n');

    return `🏆✨ *حفل تتويج ${periodName}* ✨🏆\n` +
      `🏢 *مركز النجاح للتدريب والاستشارات*\n` +
      `👥 *المجموعة:* ${groupName}\n` +
      `📅 *التاريخ:* ${new Date().toLocaleDateString('ar-EG')}\n\n` +
      `🌟 *لوحة شرف وفرسان المنصة:*\n${winnersBlock}\n\n` +
      `💙 *كلمة شكر وتقدير:* ألف مبروك لجميع أبطالنا المتميزين، وشكراً جزيلاً لكم على اجتهادكم وتفاعلكم الاستثنائي، وخالص الشكر لأولياء الأمور الكرام على دعمهم المستمر لأبنائهم! 🚀👏` +
      (platformUrl ? `\n\n🔗 *رابط المنصة الرسمي لمتابعة النتائج والشهادات:*\n${platformUrl}` : '');
  };

  // Generate high-resolution image capture of the podium (Guaranteed 100% visible & oklab safe)
  const capturePodiumCanvas = async (): Promise<HTMLCanvasElement | null> => {
    if (!podiumCardRef.current) return null;
    setIsCapturing(true);

    // Give React 180ms to render the capture mode (ensuring all 3 cards are fully visible & buttons hidden)
    await new Promise((resolve) => setTimeout(resolve, 180));

    try {
      const isDark = document.documentElement.classList.contains('dark');
      const canvas = await captureElementToCanvas(podiumCardRef.current, {
        scale: 2,
        backgroundColor: isDark ? '#0f172a' : '#ffffff',
        ignoreClass: 'no-capture'
      });
      return canvas;
    } catch (err) {
      console.error('Error generating podium snapshot:', err);
      return null;
    } finally {
      setIsCapturing(false);
    }
  };

  // Capture actual podium card image & publish/update it on Nagah Book wall
  const publishPodiumToWall = async (stepValue = ceremonyStep || 3, silent = false) => {
    if (top3.length === 0) return false;
    setIsPublishingWall(true);
    if (!silent) {
      setActionNotice('⏳ جاري التقاط صورة منصة التتويج ونشرها على النجاح بوك...');
    }
    try {
      const canvas = await capturePodiumCanvas();
      let podiumImageUrl: string | undefined;
      if (canvas) {
        podiumImageUrl = canvas.toDataURL('image/jpeg', 0.85);
      }
      const res = await api.broadcastCeremony({
        step: stepValue,
        top3,
        sessionName,
        podiumImageUrl,
        ceremonyPostId: ceremonyPostIdRef.current || undefined,
        platformUrl: getPublicBaseUrl(),
        updateWallOnly: true
      });
      if (res?.ceremonyPostId) {
        ceremonyPostIdRef.current = res.ceremonyPostId;
      }
      if (res?.success || res?.imageAttached || podiumImageUrl) {
        podiumImageUploadedRef.current = true;
        setWallPublished(true);
        setActionNotice('🌐✅ تم نشر منصة التتويج مع كلمة الشكر والرابط على النجاح بوك بنجاح!');
        setTimeout(() => setActionNotice(null), 5000);
        return true;
      }
      if (!silent) {
        setActionNotice('⚠️ تم نشر نص التتويج على النجاح بوك لكن تعذر التقاط الصورة، يمكنك إعادة المحاولة.');
        setTimeout(() => setActionNotice(null), 4000);
      }
      return false;
    } catch {
      if (!silent) {
        setActionNotice('⚠️ تعذر النشر على النجاح بوك حالياً، تأكد من الاتصال وحاول مرة أخرى.');
        setTimeout(() => setActionNotice(null), 4000);
      }
      return false;
    } finally {
      setIsPublishingWall(false);
    }
  };

  // Download Screenshot as PNG
  const handleDownloadSnapshot = async () => {
    const canvas = await capturePodiumCanvas();
    if (!canvas) {
      setActionNotice('⚠️ تعذر التقاط صورة المنصة، يرجى المحاولة مرة أخرى.');
      setTimeout(() => setActionNotice(null), 3000);
      return;
    }
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    const groupTitle = (activeGroupObj?.name || 'الطلاب').replace(/[\/\s]/g, '_');
    link.download = `منصة_تتويج_${groupTitle}_${new Date().toISOString().split('T')[0]}.png`;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setActionNotice('📸 تم حفظ وتنزيل لقطة منصة التتويج بنجاح كملف PNG!');
    setTimeout(() => setActionNotice(null), 4000);
  };

  // Copy Image to System Clipboard
  const handleCopySnapshot = async () => {
    const canvas = await capturePodiumCanvas();
    if (!canvas) {
      setActionNotice('⚠️ تعذر التقاط الصورة، يرجى المحاولة مرة أخرى.');
      setTimeout(() => setActionNotice(null), 3000);
      return;
    }

    try {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (blob && navigator.clipboard && (window as any).ClipboardItem) {
        await navigator.clipboard.write([
          new (window as any).ClipboardItem({ 'image/png': blob })
        ]);
        setIsCopiedImage(true);
        setActionNotice('📋 تم نسخ صورة منصة التتويج إلى الحافظة! يمكنك لصقها (Ctrl+V) مباشرة في واتساب');
        setTimeout(() => setIsCopiedImage(false), 3500);
        setTimeout(() => setActionNotice(null), 5000);
        return;
      }
    } catch (err) {
      console.warn('Direct image clipboard copy failed, downloading image as fallback:', err);
    }

    // Fallback if clipboard image writing is denied
    handleDownloadSnapshot();
    setActionNotice('📥 تم تنزيل صورة المنصة مباشرة على جهازك لسهولة إرفاقها ومشاركتها!');
    setTimeout(() => setActionNotice(null), 5000);
  };

  // Share to WhatsApp (Native Web Share first -> Desktop Clipboard copy + inline clickable link; NO auto PNG download)
  const handleShareToWhatsApp = async () => {
    setActionNotice('⏳ جاري تجهيز نص الشكر والرابط وصورة التتويج...');
    const msg = buildCongratsMessage();
    const groupTitle = (activeGroupObj?.name || 'الطلاب').replace(/[\/\s]/g, '_');
    const safeFileName = `منصة_تتويج_${groupTitle}_${new Date().toISOString().split('T')[0]}.png`;

    let podiumBlob: Blob | null = null;
    let podiumFile: File | null = null;
    try {
      const canvas = await capturePodiumCanvas();
      if (canvas) {
        podiumBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png', 1.0));
        if (podiumBlob) {
          podiumFile = new File([podiumBlob], safeFileName, { type: 'image/png' });
        }
      }
    } catch {}

    // A) Try native OS share sheet (mobile & supported browsers send image + Arabic text together!)
    if (podiumFile && typeof navigator !== 'undefined' && typeof (navigator as any).share === 'function') {
      const canShareFiles =
        typeof (navigator as any).canShare !== 'function' ||
        (navigator as any).canShare({ files: [podiumFile] });
      if (canShareFiles) {
        try {
          await (navigator as any).share({
            files: [podiumFile],
            text: msg,
            title: sessionName || 'منصة تتويج الأبطال'
          });
          setActionNotice('✅ تمت مشاركة صورة منصة التتويج مع نص الشكر والرابط بنجاح!');
          setTimeout(() => setActionNotice(null), 5000);
          return;
        } catch (err: any) {
          if (err?.name === 'AbortError') {
            setActionNotice(null);
            return;
          }
        }
      }
    }

    // B) Desktop fallback: Clipboard copy + inline clickable WhatsApp link (never auto-download a PNG)
    let copiedImage = false;
    let copiedText = false;
    if (podiumBlob) {
      try {
        if (navigator.clipboard && (window as any).ClipboardItem) {
          try {
            await navigator.clipboard.write([
              new (window as any).ClipboardItem({
                'image/png': podiumBlob,
                'text/plain': new Blob([msg], { type: 'text/plain' })
              })
            ]);
            copiedImage = true;
            copiedText = true;
            setIsCopiedImage(true);
            setTimeout(() => setIsCopiedImage(false), 3500);
          } catch {
            await navigator.clipboard.write([
              new (window as any).ClipboardItem({ 'image/png': podiumBlob })
            ]);
            copiedImage = true;
            setIsCopiedImage(true);
            setTimeout(() => setIsCopiedImage(false), 3500);
          }
        }
      } catch {}
    }

    if (!copiedText) {
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(msg);
          copiedText = true;
        }
      } catch {}
      if (!copiedText) {
        try {
          const ta = document.createElement('textarea');
          ta.value = msg;
          ta.style.position = 'fixed';
          ta.style.left = '-9999px';
          document.body.appendChild(ta);
          ta.focus();
          ta.select();
          copiedText = document.execCommand('copy');
          document.body.removeChild(ta);
        } catch {}
      }
    }

    const rawGroupLink = activeGroupObj?.whatsappGroupLink?.trim() || '';
    const hasSavedGroupLink = Boolean(rawGroupLink);
    const whatsappUrl = hasSavedGroupLink
      ? (rawGroupLink.startsWith('http') ? rawGroupLink : `https://${rawGroupLink}`)
      : `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
    setLastWhatsappUrl(whatsappUrl);

    if (hasSavedGroupLink) {
      setActionNotice(
        copiedImage && copiedText
          ? '✅ تم نسخ الصورة ونص الشكر للحافظة! اضغط «فتح واتساب الآن» ثم Ctrl+V داخل الجروب.'
          : copiedText
          ? '✅ تم نسخ رسالة التهنئة للحافظة! اضغط «فتح واتساب الآن» للصقها داخل الجروب.'
          : '✅ تم تجهيز رابط جروب الواتساب — اضغط «فتح واتساب الآن» للمشاركة.'
      );
    } else {
      setActionNotice('✅ تم تجهيز رسالة الواتساب ونسخها — اضغط «فتح واتساب الآن» للإرسال.');
    }
    setTimeout(() => {
      setActionNotice(null);
      setLastWhatsappUrl(null);
    }, 10000);
  };

  return (
    <div
      data-no-autofit="true"
      className="fixed inset-0 z-[200] h-[100dvh] w-[100vw] flex items-stretch justify-stretch bg-slate-900/65 dark:bg-slate-950/95 overflow-hidden p-0"
      dir="rtl"
    >
      <div className="bg-white dark:bg-slate-900 border-0 rounded-none shadow-2xl w-full h-full max-w-none max-h-full flex flex-col text-slate-900 dark:text-slate-100 relative overflow-hidden transition-colors">
        
        {/* Ambient Subtle Shimmers */}
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-amber-400/15 dark:bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-orange-400/15 dark:bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />

        {/* Modal Header (Compact Fixed Top) */}
        <div className="shrink-0 px-3 py-2 sm:px-5 sm:py-3 border-b border-amber-200/80 dark:border-slate-800 flex items-center justify-between gap-2 bg-gradient-to-r from-amber-50/80 via-white to-amber-50/80 dark:from-slate-900 dark:via-slate-900 dark:to-slate-900 relative z-10">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-amber-400 via-amber-500 to-amber-600 flex items-center justify-center text-slate-950 shadow-md shadow-amber-500/30 shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base lg:text-lg font-black text-amber-900 dark:text-amber-300 truncate">
                منصة تتويج نجوم الجلسة الأبطال 🏆
              </h2>
              <p className="hidden sm:block text-[11px] text-slate-600 dark:text-slate-300 truncate">
                إعلان أوائل المجموعة تصاعدياً مع نطق الأسماء والتأثيرات التفاعلية
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {ceremonyStep > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleShareToWhatsApp}
                  className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-sm flex items-center gap-1 transition-all active:scale-95 cursor-pointer"
                  title="مشاركة نتائج التتويج وبطاقة الأبطال على جروب الواتساب"
                >
                  <MessageCircle className="w-3.5 h-3.5 fill-white" />
                  <span className="hidden sm:inline">واتساب</span>
                </button>
                <button
                  type="button"
                  disabled={isCapturing}
                  onClick={handleDownloadSnapshot}
                  className="px-2.5 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 font-bold text-xs rounded-xl shadow-xs flex items-center gap-1 transition-all active:scale-95 cursor-pointer"
                  title="تنزيل منصة التتويج كصورة PNG"
                >
                  <Camera className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span className="hidden md:inline">{isCapturing ? '...' : 'صورة'}</span>
                </button>
                <button
                  type="button"
                  disabled={isCapturing}
                  onClick={handleCopySnapshot}
                  className="px-2.5 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 font-bold text-xs rounded-xl shadow-xs flex items-center gap-1 transition-all active:scale-95 cursor-pointer"
                  title="نسخ صورة منصة التتويج للحافظة"
                >
                  {isCopiedImage ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  )}
                  <span className="hidden md:inline">{isCopiedImage ? 'تم' : 'نسخ'}</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setIsMuted(!isMuted)}
              className={`p-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                isMuted
                  ? 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                  : 'bg-amber-100 dark:bg-amber-500/20 border-amber-300 dark:border-amber-500/40 text-amber-800 dark:text-amber-300'
              }`}
              title={isMuted ? 'إلغاء كتم الصوت' : 'كتم الصوت'}
            >
              <Volume2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleCloseModal}
              className="p-2 rounded-xl bg-slate-100 hover:bg-rose-500 hover:text-white dark:bg-slate-800 dark:hover:bg-rose-600 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
              title="إغلاق"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        {/* Action Notice Bar (Toast for Capture / WhatsApp / Wall) */}
        {(actionNotice || lastWhatsappUrl || wallPublished) && (
          <div className="shrink-0 bg-emerald-600 text-white font-bold text-xs py-1.5 px-3 text-center flex items-center justify-center gap-2.5 flex-wrap shadow-inner transition-all animate-fadeIn relative z-20">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="truncate">
              {actionNotice || (wallPublished ? '🌐 تم نشر لوحة الشرف على حائط النجاح بوك' : '')}
            </span>
            {lastWhatsappUrl && (
              <a
                href={lastWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-0.5 rounded-lg bg-white text-emerald-800 hover:bg-emerald-50 font-black text-xs inline-flex items-center gap-1 shadow-xs"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>فتح واتساب الآن</span>
              </a>
            )}
          </div>
        )}

        {/* Modal Body — Fullscreen Scroll-Safe Stage (always scrollable on short screens so nothing is ever clipped) */}
        <div
          className={`flex-1 min-h-0 relative z-10 overflow-y-auto overflow-x-hidden overscroll-y-contain touch-pan-y custom-scrollbar ${
            ceremonyStep > 0
              ? 'p-2 sm:p-3 lg:p-4 flex flex-col'
              : 'p-3 sm:p-5'
          }`}
        >
          {ceremonyStep === 0 && (
            <div className="space-y-3.5 sm:space-y-4 max-w-4xl mx-auto">
              
              {/* Scope Selector Tabs - Strict Day / Week / Month / All-time */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => setCelebrationTimeframe('today')}
                  className={`p-2.5 rounded-2xl border text-center transition-all flex flex-col items-center gap-1 cursor-pointer ${
                    celebrationTimeframe === 'today'
                      ? 'bg-amber-100 dark:bg-amber-500/20 border-amber-400 dark:border-amber-400 text-amber-900 dark:text-amber-300 ring-2 ring-amber-400/40 font-black shadow-md'
                      : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span className="text-xs font-bold">🌟 نجوم اليوم (اليوم فقط)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCelebrationTimeframe('week')}
                  className={`p-2.5 rounded-2xl border text-center transition-all flex flex-col items-center gap-1 cursor-pointer ${
                    celebrationTimeframe === 'week'
                      ? 'bg-indigo-100 dark:bg-indigo-500/20 border-indigo-400 dark:border-indigo-400 text-indigo-900 dark:text-indigo-300 ring-2 ring-indigo-400/40 font-black shadow-md'
                      : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Trophy className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span className="text-xs font-bold">🏆 نجوم الأسبوع</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCelebrationTimeframe('month')}
                  className={`p-2.5 rounded-2xl border text-center transition-all flex flex-col items-center gap-1 cursor-pointer ${
                    celebrationTimeframe === 'month'
                      ? 'bg-emerald-100 dark:bg-emerald-500/20 border-emerald-400 dark:border-emerald-400 text-emerald-900 dark:text-emerald-300 ring-2 ring-emerald-400/40 font-black shadow-md'
                      : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-xs font-bold">🎖️ نجوم الشهر</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCelebrationTimeframe('all_time')}
                  className={`p-2.5 rounded-2xl border text-center transition-all flex flex-col items-center gap-1 cursor-pointer ${
                    celebrationTimeframe === 'all_time'
                      ? 'bg-purple-100 dark:bg-purple-500/20 border-purple-400 dark:border-purple-400 text-purple-900 dark:text-purple-300 ring-2 ring-purple-400/40 font-black shadow-md'
                      : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Crown className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                  <span className="text-xs font-bold">👑 النجم العام (التراكمي)</span>
                </button>
              </div>

              {/* Filter & Group Selector Card */}
              <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-4 space-y-4 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <label className="block text-xs font-black text-amber-800 dark:text-amber-300 mb-1">المجموعة التدريبية:</label>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">اختر المجموعة المراد استعراض نجومها وتكريمهم</p>
                  </div>
                  <select
                    value={selectedGroup}
                    onChange={(e) => setSelectedGroup(e.target.value)}
                    className="bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-500/40 text-slate-900 dark:text-white font-bold rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-amber-500 outline-none shadow-xs"
                  >
                    {buildStructuredGroupOptgroups(groups).map((sec) => (
                      <optgroup key={sec.key} label={`── ${sec.label} ──`}>
                        {sec.groups.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.name} {g.scheduleTime ? `(${g.scheduleTime})` : ''}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                    <option value="all">🌐 كل طلاب المركز</option>
                  </select>
                </div>

                {/* Filter Mode Selector */}
                {selectedGroup !== 'all' && (
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-700/60">
                    <span className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">نطاق التتويج والتكريم:</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setFilterMode('present_only')}
                        className={`p-3 rounded-xl border text-right transition-all flex items-start gap-2.5 cursor-pointer ${
                          filterMode === 'present_only'
                            ? 'bg-amber-100 dark:bg-amber-500/20 border-amber-400 text-amber-900 dark:text-amber-200 shadow-sm ring-1 ring-amber-400/50'
                            : 'bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        <UserCheck className={`w-4 h-4 mt-0.5 shrink-0 ${filterMode === 'present_only' ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400'}`} />
                        <div>
                          <div className="font-bold text-xs">الحاضرون في جلسة اليوم فقط 🟢</div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400">استبعاد الغائبين وتتويج المتفاعلين بالحصة الحالية</div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setFilterMode('group_all')}
                        className={`p-3 rounded-xl border text-right transition-all flex items-start gap-2.5 cursor-pointer ${
                          filterMode === 'group_all'
                            ? 'bg-amber-100 dark:bg-amber-500/20 border-amber-400 text-amber-900 dark:text-amber-200 shadow-sm ring-1 ring-amber-400/50'
                            : 'bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        <Users className={`w-4 h-4 mt-0.5 shrink-0 ${filterMode === 'group_all' ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400'}`} />
                        <div>
                          <div className="font-bold text-xs">جميع طلاب المجموعة المسجلين 👥</div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400">ترتيب تراكمي لكافة مقاعد المجموعة</div>
                        </div>
                      </button>
                    </div>
                  </div>
                )}

                {/* Session Title Input */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-700/60">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">عنوان الجلسة / المحاضرة:</label>
                  <input
                    type="text"
                    value={sessionName}
                    onChange={(e) => setSessionName(e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 font-bold shadow-xs focus:ring-2 focus:ring-amber-500 outline-none"
                    placeholder="مثال: حفل ختام جلسة البرمجة والذكاء الاصطناعي"
                  />
                </div>
              </div>

              {/* Candidate Preview Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-800 dark:text-slate-300 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    المؤهلون لمنصة التتويج ({eligibleTrainees.length} متدرب):
                  </span>
                  <span className="text-[11px] text-amber-700 dark:text-amber-400 font-bold">
                    {selectedGroup !== 'all' ? `مجموعة: ${activeGroupObj?.name || selectedGroup}` : 'الترتيب العام'}
                  </span>
                </div>

                {top3.length === 0 ? (
                  <div className="p-4 bg-amber-50 dark:bg-rose-950/40 border border-amber-300 dark:border-rose-500/40 rounded-2xl text-amber-800 dark:text-rose-300 text-xs font-bold text-center">
                    ⚠️ لم يتم العثور على متدربين لديهم نقاط في هذا النطاق. امنح الطلاب بعض النجوم خلال الجلسة لتتويجهم!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {top3.map((st, index) => {
                      if (!st) return null;
                      const ranks = [
                        { label: 'المركز الأول 🥇', badge: 'bg-amber-500 text-slate-950', ring: 'ring-amber-400' },
                        { label: 'المركز الثاني 🥈', badge: 'bg-slate-300 text-slate-950', ring: 'ring-slate-300' },
                        { label: 'المركز الثالث 🥉', badge: 'bg-amber-700 text-white', ring: 'ring-amber-600' }
                      ];
                      const rank = ranks[index] || ranks[0];
                      const photo = getResolvedTraineePhoto(st);
                      const displayName = st.fullName || 'متدرب متميز';

                      return (
                        <div key={st.id || index} className="bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-2xl p-3 flex items-center gap-3 shadow-sm">
                          <div className={`w-12 h-12 rounded-full overflow-hidden shrink-0 border-2 ${rank.ring} bg-slate-100 dark:bg-slate-900 flex items-center justify-center relative`}>
                            <span className="font-bold text-xs text-amber-600 dark:text-amber-400">{displayName.slice(0, 1)}</span>
                            {photo && (
                              <img
                                src={photo}
                                alt=""
                                referrerPolicy="no-referrer"
                                onError={handleTraineePhotoError}
                                className="absolute inset-0 w-full h-full object-cover"
                              />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md ${rank.badge} inline-block mb-1`}>
                              {rank.label}
                            </span>
                            <div className="font-bold text-xs text-slate-900 dark:text-white truncate">{displayName}</div>
                            <div className="text-[10px] text-amber-700 dark:text-amber-300 font-bold mt-0.5 flex items-center gap-1.5 flex-wrap">
                              <span className="bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 px-1.5 py-0.5 rounded font-black font-mono">
                                +{(st as any)?.periodPoints ?? 0} {(st as any)?.periodLabel || 'نجمة'}
                              </span>
                              <span className="text-slate-400 dark:text-slate-500 text-[9px] font-mono">
                                (الكلي: {st.totalPoints ?? st.points ?? 0})
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Start Ceremony Button */}
              {top3.length > 0 && (
                <button
                  type="button"
                  onClick={startCeremony}
                  className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:from-amber-300 hover:to-amber-500 text-slate-950 font-black text-sm shadow-xl shadow-amber-500/30 flex items-center justify-center gap-2 transform active:scale-95 transition-all cursor-pointer border border-amber-300"
                >
                  <PartyPopper className="w-5 h-5 text-slate-950" />
                  <span>بدء حفل التتويج وإعلان الأبطال 🚀</span>
                </button>
              )}
            </div>
          )}

          {/* Active Podium Stages (Steps 1, 2, 3, 4) — Scroll-Safe & Fits Full Screen */}
          {ceremonyStep > 0 && (
            <div className="flex-1 min-h-0 flex flex-col justify-center">
              {/* Podium Canvas for HTML2CANVAS Capture (overflow-visible so crowns, points & buttons are never clipped!) */}
              <div
                ref={podiumCardRef}
                id="podium-capture-card"
                className="w-full shrink-0 my-auto flex flex-col justify-between gap-2 sm:gap-3 bg-gradient-to-b from-amber-50/75 via-white to-amber-50/50 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950 px-3 py-2.5 sm:px-6 sm:py-3.5 lg:px-8 lg:py-4 rounded-2xl sm:rounded-3xl border-2 border-amber-300/80 dark:border-slate-800 shadow-md transition-colors relative overflow-visible"
              >
                {/* Header in Snapshot */}
                <div className="shrink-0 text-center space-y-0.5 pb-1.5 border-b border-amber-200/70 dark:border-slate-800">
                  <div className="flex items-center justify-center gap-2 text-amber-700 dark:text-amber-400">
                    <Trophy className="w-4 h-4 fill-current" />
                    <span className="font-black text-xs sm:text-sm uppercase tracking-wider">لوحة الشرف والتتويج الرسمية</span>
                    <Trophy className="w-4 h-4 fill-current" />
                  </div>
                  <h2 className="text-base sm:text-lg lg:text-2xl font-black text-slate-900 dark:text-white truncate">
                    {sessionName}
                  </h2>
                  <div className="flex items-center justify-center gap-2 sm:gap-3 text-[11px] sm:text-xs font-bold text-slate-600 dark:text-slate-300 flex-wrap">
                    <span>👥 المجموعة: <strong className="text-amber-800 dark:text-amber-300">{activeGroupObj?.name || 'المركز العام'}</strong></span>
                    <span>•</span>
                    <span>📅 <strong className="font-mono text-slate-800 dark:text-slate-200">{new Date().toLocaleDateString('ar-EG')}</strong></span>
                  </div>
                </div>

                {/* Podium Stage Grid — Always 3 Columns Side-by-Side Fitting Cleanly */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-4 lg:gap-6 items-end pt-7 sm:pt-8 pb-2 max-w-6xl w-full mx-auto">
                  {/* 2nd Place (Silver) */}
                  <div className={`transition-all duration-700 transform min-w-0 ${
                    (isCapturing || ceremonyStep === 0 || ceremonyStep >= 2) ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10 pointer-events-none'
                  }`}>
                    {top3[1] && (
                      <div className="bg-gradient-to-b from-slate-50 via-sky-50 to-slate-200 dark:from-slate-200 dark:via-slate-300 dark:to-cyan-100 text-slate-950 border-2 border-slate-300 dark:border-white rounded-2xl p-2 sm:p-3.5 lg:p-4 text-center shadow-lg relative space-y-1.5 sm:space-y-2.5">
                        <div className="absolute -top-4 sm:-top-5 right-1/2 translate-x-1/2 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white dark:bg-slate-950 border-2 border-slate-300 flex items-center justify-center font-black text-sm sm:text-lg shadow-md">
                          🥈
                        </div>

                        <div className="pt-2 sm:pt-3 flex justify-center">
                          <div className="relative w-12 h-12 sm:w-16 sm:h-16 lg:w-20 lg:h-20 rounded-full overflow-hidden border-3 border-sky-500 dark:border-cyan-600 shadow-md bg-slate-100 dark:bg-slate-900 flex items-center justify-center">
                            <span className="font-black text-sky-700 dark:text-cyan-400 text-base sm:text-xl">
                              {(top3[1]?.fullName || 'م').slice(0, 1)}
                            </span>
                            {getResolvedTraineePhoto(top3[1]) && (
                              <img
                                src={getResolvedTraineePhoto(top3[1])}
                                alt=""
                                referrerPolicy="no-referrer"
                                onError={handleTraineePhotoError}
                                className="absolute inset-0 w-full h-full object-cover"
                              />
                            )}
                          </div>
                        </div>

                        <div className="min-w-0">
                          <span className="text-[9px] sm:text-[11px] font-black text-slate-700 block">المركز الثاني 🥈</span>
                          <h4 className="font-black text-[11px] sm:text-sm lg:text-base text-slate-950 mt-0.5 line-clamp-2 leading-tight">
                            {top3[1]?.fullName || 'متدرب متميز'}
                          </h4>
                          <p className="hidden sm:block text-[10px] text-slate-600 font-mono font-bold mt-0.5 truncate">كود: {top3[1]?.code || '---'}</p>
                        </div>

                        <div className="bg-white dark:bg-slate-950 text-slate-900 dark:text-cyan-300 py-1 px-2 sm:py-1.5 sm:px-3 rounded-xl border border-slate-300 dark:border-cyan-400/40 shadow-sm">
                          <span className="font-black text-sm sm:text-lg lg:text-xl font-mono text-sky-700 dark:text-cyan-300 tabular-nums">
                            +{(top3[1] as any)?.periodPoints ?? top3[1]?.points ?? 0}
                          </span>
                          <span className="text-[9px] sm:text-[10px] text-slate-600 dark:text-slate-400 block font-bold truncate">
                            {(top3[1] as any)?.periodLabel || 'نجمة التميز ⭐'}
                          </span>
                        </div>

                        {!isCapturing && (
                          <button
                            type="button"
                            disabled={bonusAwardedMap[top3[1]?.id || top3[1]?.code || '2']}
                            onClick={() => handleGiveBonus(top3[1], 15, 'المركز الثاني')}
                            className={`w-full py-1 sm:py-1.5 rounded-xl text-[10px] sm:text-xs font-black transition-all cursor-pointer no-capture ${
                              bonusAwardedMap[top3[1]?.id || top3[1]?.code || '2']
                                ? 'bg-emerald-600 text-white'
                                : 'bg-sky-600 hover:bg-sky-700 text-white dark:bg-slate-950 dark:hover:bg-slate-900 dark:text-cyan-300 dark:border dark:border-cyan-400/50 shadow active:scale-95'
                            }`}
                          >
                            {bonusAwardedMap[top3[1]?.id || top3[1]?.code || '2'] ? 'تم المنح ✨' : '+15 وسام 🥈'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* 1st Place (Gold Champion - Center & Tallest) */}
                  <div className={`transition-all duration-700 transform min-w-0 ${
                    (isCapturing || ceremonyStep === 0 || ceremonyStep >= 3) ? 'opacity-100 translate-y-0 sm:-translate-y-2' : 'opacity-0 translate-y-12 pointer-events-none'
                  }`}>
                    {top3[0] && (
                      <div className="bg-gradient-to-b from-amber-100 via-yellow-100 to-amber-300 dark:from-amber-400 dark:via-amber-500 dark:to-amber-600 text-slate-950 border-2 sm:border-3 border-amber-400 dark:border-yellow-200 rounded-2xl sm:rounded-3xl p-2.5 sm:p-4 lg:p-5 text-center shadow-xl relative space-y-1.5 sm:space-y-2.5 ring-2 sm:ring-4 ring-amber-400/35">
                        <div className="absolute -top-5 sm:-top-7 right-1/2 translate-x-1/2 w-10 h-10 sm:w-13 sm:h-13 rounded-full bg-amber-500 text-white dark:bg-slate-950 dark:text-amber-400 border-2 border-white dark:border-amber-400 flex items-center justify-center font-black shadow-lg animate-bounce">
                          <Crown className="w-5 h-5 sm:w-7 sm:h-7 fill-current" />
                        </div>

                        <div className="pt-3 sm:pt-4 flex justify-center">
                          <div className="relative w-16 h-16 sm:w-20 sm:h-20 lg:w-24 lg:h-24 rounded-full overflow-hidden border-3 sm:border-4 border-amber-500 dark:border-slate-950 shadow-md bg-amber-50 dark:bg-slate-950 flex items-center justify-center">
                            <span className="font-black text-amber-700 dark:text-amber-400 text-xl sm:text-2xl">
                              {(top3[0]?.fullName || 'ب').slice(0, 1)}
                            </span>
                            {getResolvedTraineePhoto(top3[0]) && (
                              <img
                                src={getResolvedTraineePhoto(top3[0])}
                                alt=""
                                referrerPolicy="no-referrer"
                                onError={handleTraineePhotoError}
                                className="absolute inset-0 w-full h-full object-cover"
                              />
                            )}
                          </div>
                        </div>

                        <div className="min-w-0">
                          <span className="text-[9px] sm:text-xs font-black text-amber-900 block">🥇 بطل الجلسة والتاج</span>
                          <h3 className="font-black text-xs sm:text-base lg:text-lg text-slate-950 mt-0.5 line-clamp-2 leading-tight">
                            {top3[0]?.fullName || 'البطل الأول'}
                          </h3>
                          <p className="hidden sm:block text-[10px] text-amber-900 font-mono font-bold mt-0.5 truncate">كود: {top3[0]?.code || '---'}</p>
                        </div>

                        <div className="bg-white dark:bg-slate-950 text-amber-950 dark:text-amber-400 py-1.5 px-2 sm:py-2 sm:px-3 rounded-xl sm:rounded-2xl border border-amber-300 dark:border-amber-400/50 shadow-md">
                          <span className="text-base sm:text-2xl lg:text-3xl font-black font-mono text-amber-700 dark:text-amber-400 tabular-nums">
                            +{(top3[0] as any)?.periodPoints ?? top3[0]?.points ?? 0}
                          </span>
                          <span className="text-[9px] sm:text-[11px] text-amber-800 dark:text-amber-300 block font-bold truncate">
                            {(top3[0] as any)?.periodLabel || 'نجمة البطل 👑'}
                          </span>
                        </div>

                        {!isCapturing && (
                          <div className="space-y-1 no-capture">
                            <button
                              type="button"
                              disabled={bonusAwardedMap[top3[0]?.id || top3[0]?.code || '1']}
                              onClick={() => handleGiveBonus(top3[0], 25, 'المركز الأول والبطل')}
                              className={`w-full py-1.5 rounded-xl text-[10px] sm:text-xs font-black transition-all cursor-pointer ${
                                bonusAwardedMap[top3[0]?.id || top3[0]?.code || '1']
                                  ? 'bg-emerald-700 text-white'
                                  : 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black shadow-md border border-amber-600/30 dark:bg-slate-950 dark:hover:bg-slate-900 dark:text-amber-300 dark:border-amber-400 active:scale-95'
                              }`}
                            >
                              {bonusAwardedMap[top3[0]?.id || top3[0]?.code || '1'] ? 'تم التاج ⭐' : '+25 تاج 👑'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const champion = top3[0];
                                const grp = safeGroups.find(g => g.id === (champion?.groupId || selectedGroup));
                                setCertInitialData({
                                  traineeId: champion?.id,
                                  traineeName: champion?.fullName,
                                  traineeCode: champion?.code,
                                  traineePhoto: champion?.photoUrl || (champion as any)?.photo,
                                  traineePhone: champion?.phone,
                                  courseId: champion?.courseId || grp?.courseId,
                                  courseName: (champion as any)?.courseName || 'الدورة التدريبية',
                                  groupId: grp?.id,
                                  groupName: grp?.name || champion?.groupName,
                                  whatsappGroupLink: grp?.whatsappGroupLink || (grp as any)?.whatsappLink,
                                  lectureTitle: sessionName || 'حفل تتويج نجم المحاضرة',
                                  awardTitle: 'نجم المحاضرة الذهبي والمركز الأول 🥇🏆',
                                  points: 25,
                                  stars: 5
                                });
                                setIsCertModalOpen(true);
                              }}
                              className="w-full py-1.5 rounded-xl text-[10px] sm:text-xs font-black bg-slate-950 hover:bg-slate-900 text-amber-300 border border-amber-400/50 shadow-md flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-all"
                            >
                              <Award className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                              <span className="truncate">شهادة الأول 📜</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* 3rd Place (Bronze) */}
                  <div className={`transition-all duration-700 transform min-w-0 ${
                    (isCapturing || ceremonyStep === 0 || ceremonyStep >= 1) ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10 pointer-events-none'
                  }`}>
                    {top3[2] && (
                      <div className="bg-gradient-to-b from-orange-100 via-amber-100 to-orange-200 dark:from-amber-700 dark:via-amber-800 dark:to-amber-900 text-slate-950 dark:text-white border-2 border-orange-300 dark:border-amber-500 rounded-2xl p-2 sm:p-3.5 lg:p-4 text-center shadow-lg relative space-y-1.5 sm:space-y-2.5">
                        <div className="absolute -top-4 sm:-top-5 right-1/2 translate-x-1/2 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-orange-500 text-white dark:bg-slate-950 dark:text-amber-400 border-2 border-white dark:border-amber-500 flex items-center justify-center font-black text-sm sm:text-lg shadow-md">
                          🥉
                        </div>

                        <div className="pt-2 sm:pt-3 flex justify-center">
                          <div className="relative w-12 h-12 sm:w-16 sm:h-16 lg:w-20 lg:h-20 rounded-full overflow-hidden border-3 border-orange-400 shadow-md bg-orange-50 dark:bg-slate-950 flex items-center justify-center">
                            <span className="font-black text-orange-700 dark:text-amber-400 text-base sm:text-xl">
                              {(top3[2]?.fullName || 'م').slice(0, 1)}
                            </span>
                            {getResolvedTraineePhoto(top3[2]) && (
                              <img
                                src={getResolvedTraineePhoto(top3[2])}
                                alt=""
                                referrerPolicy="no-referrer"
                                onError={handleTraineePhotoError}
                                className="absolute inset-0 w-full h-full object-cover"
                              />
                            )}
                          </div>
                        </div>

                        <div className="min-w-0">
                          <span className="text-[9px] sm:text-[11px] font-black text-orange-800 dark:text-amber-300 block">المركز الثالث 🥉</span>
                          <h4 className="font-black text-[11px] sm:text-sm lg:text-base text-slate-950 dark:text-white mt-0.5 line-clamp-2 leading-tight">
                            {top3[2]?.fullName || 'متدرب متميز'}
                          </h4>
                          <p className="hidden sm:block text-[10px] text-orange-800/80 dark:text-amber-200/80 font-mono font-bold mt-0.5 truncate">كود: {top3[2]?.code || '---'}</p>
                        </div>

                        <div className="bg-white dark:bg-slate-950 text-orange-950 dark:text-amber-300 py-1 px-2 sm:py-1.5 sm:px-3 rounded-xl border border-orange-300 dark:border-amber-500/40 shadow-sm">
                          <span className="font-black text-sm sm:text-lg lg:text-xl font-mono text-orange-700 dark:text-amber-300 tabular-nums">
                            +{(top3[2] as any)?.periodPoints ?? top3[2]?.points ?? 0}
                          </span>
                          <span className="text-[9px] sm:text-[10px] text-orange-800 dark:text-slate-400 block font-bold truncate">
                            {(top3[2] as any)?.periodLabel || 'نجمة التميز ⭐'}
                          </span>
                        </div>

                        {!isCapturing && (
                          <button
                            type="button"
                            disabled={bonusAwardedMap[top3[2]?.id || top3[2]?.code || '3']}
                            onClick={() => handleGiveBonus(top3[2], 10, 'المركز الثالث')}
                            className={`w-full py-1 sm:py-1.5 rounded-xl text-[10px] sm:text-xs font-black transition-all cursor-pointer no-capture ${
                              bonusAwardedMap[top3[2]?.id || top3[2]?.code || '3']
                                ? 'bg-emerald-600 text-white'
                                : 'bg-orange-600 hover:bg-orange-700 text-white font-black shadow active:scale-95'
                            }`}
                          >
                            {bonusAwardedMap[top3[2]?.id || top3[2]?.code || '3'] ? 'تم المنح ✨' : '+10 وسام 🥉'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer in Snapshot: Watermark & Brand */}
                <div className="shrink-0 pt-2 border-t border-amber-200/60 dark:border-slate-800 flex items-center justify-between text-[10px] sm:text-xs font-bold text-slate-500 dark:text-slate-400">
                  <span>🏢 مركز النجاح للتدريب والاستشارات</span>
                  <span>✨ منصة التتويج التفاعلية الذكية</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Fixed Compact Footer Actions */}
        {ceremonyStep > 0 && (
          <div className="shrink-0 px-3 py-2 sm:px-5 sm:py-3 border-t border-amber-200/80 dark:border-slate-800 flex items-center justify-between gap-2 bg-gradient-to-r from-amber-50/70 via-white to-amber-50/70 dark:bg-slate-900/95 relative z-10">
            <button
              type="button"
              onClick={() => setCeremonyStep(0)}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl cursor-pointer"
            >
              تغيير المجموعة ⚙️
            </button>

            <div className="flex items-center gap-2">
              {ceremonyStep < 3 && (
                <button
                  type="button"
                  onClick={nextStep}
                  className="px-5 py-2 sm:px-7 sm:py-2.5 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-xs sm:text-sm rounded-xl shadow-md flex items-center gap-2 cursor-pointer border border-amber-400"
                >
                  <span>{ceremonyStep === 1 ? 'إعلان المركز الثاني 🥈' : 'إعلان البطل الأول والتاج 👑'}</span>
                </button>
              )}

              {ceremonyStep >= 3 && (
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-5 py-2 sm:px-7 sm:py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs sm:text-sm rounded-xl shadow-md flex items-center gap-2 cursor-pointer"
                >
                  <span>إنهاء الحفل بنجاح 🎉</span>
                </button>
              )}
            </div>
          </div>
        )}

      </div>

      {isCertModalOpen && (
        <LectureExcellenceCertificateModal
          isOpen={isCertModalOpen}
          onClose={() => {
            setIsCertModalOpen(false);
            setCertInitialData(undefined);
          }}
          initialData={certInitialData}
        />
      )}
    </div>
  );
};
