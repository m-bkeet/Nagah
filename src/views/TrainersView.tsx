import React, { useState, useEffect } from 'react';
import { useCenter } from '../context/CenterContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { getStaffAuthHeaders } from '../utils/authHeaders';
import { cloudDb } from '../services/cloudDatabase';
import {
  GraduationCap,
  Plus,
  Edit,
  DollarSign,
  Printer,
  Search,
  BookOpen,
  Phone,
  Mail,
  CheckCircle,
  X,
  CreditCard,
  Building,
  Calendar,
  Share2,
  Clock,
  Sparkles,
  MessageCircle,
  Trash2,
  Upload,
  Camera,
  User,
  Award,
  IdCard,
  FileText,
  ExternalLink,
  Copy,
  Smartphone,
  Download,
  Send,
  Lock,
  Key,
  RefreshCw,
  UserPlus
} from 'lucide-react';
import { Trainer, Course, Branch, LabScheduleSlot } from '../types';
import { formatTimeAMPM, timeToMinutes } from '../utils/timeFormat';
import { ShareTrainerRegistrationModal } from '../components/ShareTrainerRegistrationModal';
import { TrainerPortalModal } from '../components/TrainerPortalModal';
import { TrainerAttestationsManagerModal } from '../components/TrainerAttestationsManagerModal';
import { SubstituteTrainerModal } from '../components/SubstituteTrainerModal';
import { getPublicTrainerPortalUrl } from '../utils/urlHelper';

export const TrainersView: React.FC = () => {
  const { branches, activeBranchId, showToast, setPrintData, refreshKey } = useCenter();
  const { user } = useAuth();

  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'createdAt' | 'name' | 'specialty' | 'dues'>('createdAt');
  const [brokenPhotoIds, setBrokenPhotoIds] = useState<Record<string, boolean>>({});

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isTrainerPortalModalOpen, setIsTrainerPortalModalOpen] = useState(false);
  const [isAttestationsModalOpen, setIsAttestationsModalOpen] = useState(false);
  const [isSubstituteModalOpen, setIsSubstituteModalOpen] = useState(false);
  const [substituteGroupsList, setSubstituteGroupsList] = useState<any[]>([]);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isSettlementModalOpen, setIsSettlementModalOpen] = useState(false);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [isPasswordResetModalOpen, setIsPasswordResetModalOpen] = useState(false);
  const [passwordResetTrainer, setPasswordResetTrainer] = useState<Trainer | null>(null);
  const [passwordResetValue, setPasswordResetValue] = useState('');
  const [isSavingPasswordReset, setIsSavingPasswordReset] = useState(false);
  const [activeTrainer, setActiveTrainer] = useState<Trainer | null>(null);
  const [trainerScheduleSlots, setTrainerScheduleSlots] = useState<LabScheduleSlot[]>([]);
  const [scheduleSortMode, setScheduleSortMode] = useState<'time-asc' | 'time-desc' | 'group' | 'course'>('time-asc');
  const [scheduleSortOrder, setScheduleSortOrder] = useState<'time-asc' | 'time-desc' | 'group-name'>('time-asc');

  // Form State
  const [formData, setFormData] = useState<any>({
    name: '',
    phone: '',
    email: '',
    nationalId: '',
    qualification: '',
    specialty: '',
    photoUrl: '',
    commissionType: 'percentage',
    commissionValue: 50,
    commissionRate: 50,
    status: 'active',
    contractDate: new Date().toISOString().split('T')[0],
    notes: '',
    courseIds: [] as string[],
    branchId: ''
  });

  // Settlement Form State
  const [settlementAmount, setSettlementAmount] = useState<number>(0);
  const [settlementMethod, setSettlementMethod] = useState<string>('cash');
  const [settlementNotes, setSettlementNotes] = useState<string>('');

  useEffect(() => {
    loadData();
  }, [activeBranchId, refreshKey]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const safeCall = async <T,>(p: Promise<T>): Promise<T | null> => {
        try { return await p; } catch (e) { console.warn('[TrainersView] API fetch warning:', e); return null; }
      };

      const [trainersRes, coursesRes] = await Promise.all([
        safeCall(api.getTrainers()),
        safeCall(api.getCourses())
      ]);

      if (Array.isArray(trainersRes)) {
        setTrainers(activeBranchId !== 'all' ? trainersRes.filter(t => t.branchId === activeBranchId) : trainersRes);
      }
      if (Array.isArray(coursesRes)) {
        setCourses(coursesRes);
      }
    } catch (err: any) {
      showToast(err.message || 'فشل تحميل بيانات المدربين', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenPasswordResetModal = (t: Trainer) => {
    setPasswordResetTrainer(t);
    setPasswordResetValue('');
    setIsPasswordResetModalOpen(true);
  };

  const handleSavePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordResetTrainer) return;
    if (!passwordResetValue.trim()) {
      showToast('يرجى إدخال كلمة المرور', 'warning');
      return;
    }
    setIsSavingPasswordReset(true);
    try {
      const res = await api.updateTrainer(passwordResetTrainer.id, {
        portalPassword: passwordResetValue.trim()
      });
      if (res.success) {
        showToast(`تم تغيير وتعيين كلمة السر للمدرب (${passwordResetTrainer.name}) بنجاح 🔐`, 'success');
        setIsPasswordResetModalOpen(false);
        loadData();
      } else {
        showToast('فشل حفظ كلمة السر الجديدة', 'error');
      }
    } catch (err: any) {
      showToast(err.message || 'حدث خطأ أثناء حفظ كلمة السر', 'error');
    } finally {
      setIsSavingPasswordReset(false);
    }
  };

  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('يرجى اختيار ملف صورة صالح', 'warning');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      showToast('حجم الصورة كبير جداً، يرجى اختيار صورة أقل من 10 ميجابايت', 'warning');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const rawDataUrl = event.target?.result as string;
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 420;
          let targetW = img.width || maxDim;
          let targetH = img.height || maxDim;
          if (targetW > maxDim || targetH > maxDim) {
            const ratio = Math.min(maxDim / targetW, maxDim / targetH);
            targetW = Math.max(1, Math.round(targetW * ratio));
            targetH = Math.max(1, Math.round(targetH * ratio));
          }
          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, targetW, targetH);
            ctx.drawImage(img, 0, 0, targetW, targetH);
            const compressed = canvas.toDataURL('image/jpeg', 0.84);
            setFormData((prev: any) => ({ ...prev, photoUrl: compressed }));
            if (activeTrainer?.id) {
              setBrokenPhotoIds((prev) => ({ ...prev, [activeTrainer.id]: false }));
            }
            showToast('تم تجهيز وضغط صورة المدرب بنجاح — اضغط حفظ التعديلات', 'success');
            return;
          }
        } catch {
          // fallback below
        }
        setFormData((prev: any) => ({ ...prev, photoUrl: rawDataUrl }));
        showToast('تم اختيار صورة المدرب بنجاح', 'success');
      };
      img.onerror = () => {
        showToast('تعذر قراءة الصورة المختارة، جرب صورة أخرى', 'error');
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const generateNextTrainerCode = (prefix: 'DR' | 'ENG' | 'MR' | 'TR' | 'ACC', list: Trainer[]) => {
    const matchingCodes = list
      .map(t => (t.code || '').toUpperCase().trim())
      .filter(c => c.startsWith(prefix));

    let maxSeq = 0;
    matchingCodes.forEach(c => {
      const numPart = parseInt(c.substring(prefix.length), 10);
      if (!isNaN(numPart) && numPart > maxSeq) {
        maxSeq = numPart;
      }
    });

    const seqStr = String(maxSeq + 1).padStart(2, '0');
    return `${prefix}${seqStr}`;
  };

  const handlePrefixSelect = (newPrefix: 'DR' | 'ENG' | 'MR' | 'TR' | 'ACC') => {
    const nextCode = generateNextTrainerCode(newPrefix, trainers);
    const isAcc = newPrefix === 'ACC';
    setFormData((prev: any) => ({
      ...prev,
      prefix: newPrefix,
      title: newPrefix,
      code: nextCode,
      portalRole: isAcc ? 'collector' : 'trainer',
      ...(isAcc
        ? {
            commissionType: 'fixed_salary',
            commissionValue: 0,
            commissionRate: 0,
            courseIds: [],
            specialty: prev.specialty && prev.specialty.trim() ? prev.specialty : 'محاسب ومراجع مالي',
            branchId: prev.branchId || 'all'
          }
        : {
            commissionType: prev.commissionType === 'fixed_salary' ? 'percentage' : prev.commissionType || 'percentage',
            commissionValue: prev.commissionValue || 50,
            commissionRate: prev.commissionRate || 50,
            branchId: !prev.branchId || prev.branchId === 'all' ? branches?.[0]?.id || 'branch-1' : prev.branchId
          })
    }));
  };

  const handleFixAllTrainerCodes = async () => {
    try {
      setIsLoading(true);
      const res = await api.fixTrainerCodes();
      if (res.success) {
        showToast(`تم إنجاز توحيد وتحديث أكواد ${res.count} حساب بنجاح وفق الألقاب والبادئات (DR, ENG, MR, TR, ACC)!`, 'success');
        loadData();
      }
    } catch (err: any) {
      showToast('تعذر تحديث الأكواد: ' + err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenAddModal = () => {
    const defaultPrefix: 'DR' | 'ENG' | 'MR' | 'TR' | 'ACC' = 'TR';
    const generatedCode = generateNextTrainerCode(defaultPrefix, trainers);
    setFormData({
      prefix: defaultPrefix,
      title: defaultPrefix,
      code: generatedCode,
      portalRole: 'trainer',
      name: '',
      phone: '',
      email: '',
      nationalId: '',
      qualification: '',
      specialty: '',
      photoUrl: '',
      portalPassword: '',
      commissionType: 'percentage',
      commissionValue: 50,
      commissionRate: 50,
      status: 'active',
      contractDate: new Date().toISOString().split('T')[0],
      notes: '',
      courseIds: (courses || []).slice(0, 1).map(c => c.id),
      branchId: activeBranchId !== 'all' ? activeBranchId : branches?.[0]?.id || 'branch-1'
    });
    setIsAddModalOpen(true);
  };

  const handleOpenAddCollectorModal = () => {
    const generatedCode = generateNextTrainerCode('ACC', trainers);
    setFormData({
      prefix: 'ACC',
      title: 'ACC',
      code: generatedCode,
      portalRole: 'collector',
      name: '',
      phone: '',
      email: '',
      nationalId: '',
      qualification: '',
      specialty: 'محاسب ومراجع مالي',
      photoUrl: '',
      portalPassword: '',
      commissionType: 'fixed_salary',
      commissionValue: 0,
      commissionRate: 0,
      status: 'active',
      contractDate: new Date().toISOString().split('T')[0],
      notes: 'حساب محاسب للاشتراكات والتقارير المالية بدون صلاحيات أكاديمية',
      courseIds: [],
      branchId: 'all'
    });
    setIsAddModalOpen(true);
  };

  const handleSaveAddTrainer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.phone.trim()) {
      showToast('يرجى ملء الاسم ورقم الهاتف', 'warning');
      return;
    }

    const commVal = Number(formData.commissionValue ?? formData.commissionRate ?? 50);
    const payload = {
      ...formData,
      commissionValue: commVal,
      commissionRate: commVal
    };

    try {
      const res = await api.createTrainer(payload);
      if (res.success) {
        if (res.trainer) {
          
        }
        showToast(`تمت إضافة المدرب (${res.trainer.name}) بنجاح`, 'success');
        setIsAddModalOpen(false);
        loadData();
      }
    } catch (err: any) {
      showToast(err.message || 'فشل حفظ المدرب', 'error');
    }
  };

  const handleOpenEditModal = (t: Trainer) => {
    setActiveTrainer(t);
    const commVal = t.commissionValue ?? t.commissionRate ?? 50;
    const isAcc = t.portalRole === 'collector' || String(t.code || '').toUpperCase().startsWith('ACC');
    const pref = (isAcc ? 'ACC' : (t.prefix || t.title || 'TR')) as 'DR' | 'ENG' | 'MR' | 'TR' | 'ACC';
    const code = t.code || generateNextTrainerCode(pref, trainers);
    setFormData({
      prefix: pref,
      title: pref,
      code: code,
      portalRole: isAcc ? 'collector' : 'trainer',
      name: t.name,
      phone: t.phone,
      email: t.email || '',
      nationalId: t.nationalId || '',
      qualification: t.qualification || '',
      specialty: t.specialty,
      photoUrl: t.photoUrl || '',
      commissionType: t.commissionType || (isAcc ? 'fixed_salary' : 'percentage'),
      commissionValue: isAcc ? 0 : commVal,
      commissionRate: isAcc ? 0 : commVal,
      status: t.status || 'active',
      contractDate: t.contractDate || new Date().toISOString().split('T')[0],
      notes: t.notes || '',
      courseIds: t.courseIds || [],
      branchId: t.branchId || (isAcc ? 'all' : branches?.[0]?.id || 'branch-1')
    });
    setIsEditModalOpen(true);
  };

  const handleSaveEditTrainer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrainer) return;

    const commVal = Number(formData.commissionValue ?? formData.commissionRate ?? 50);
    const payload: any = {
      ...formData,
      commissionValue: commVal,
      commissionRate: commVal
    };
    if (!String(payload.portalPassword || '').trim()) {
      delete payload.portalPassword;
    }

    try {
      const res = await api.updateTrainer(activeTrainer.id, payload);
      if (res.success) {
        if (res.trainer) {
          
        }
        showToast('تم تعديل بيانات المدرب بنجاح', 'success');
        setIsEditModalOpen(false);
        loadData();
      }
    } catch (err: any) {
      showToast(err.message || 'فشل تعديل المدرب', 'error');
    }
  };

  const handleOpenSettlement = (t: Trainer) => {
    setActiveTrainer(t);
    const calculatedDue = (t.remainingDues && t.remainingDues > 0) ? t.remainingDues : ((t.balanceDue && t.balanceDue > 0) ? t.balanceDue : 0);
    setSettlementAmount(calculatedDue);
    setSettlementMethod('cash');
    setSettlementNotes(`صرف مستحقات تدريبية للمدرب ${t.name}`);
    setIsSettlementModalOpen(true);
  };

  const handleSaveSettlement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrainer || settlementAmount <= 0) return;

    try {
      const res = await api.createTrainerSettlement({
        trainerId: activeTrainer.id,
        branchId: activeTrainer.branchId,
        amount: settlementAmount,
        paymentMethod: settlementMethod,
        notes: settlementNotes,
        paidByUserId: user?.id,
        paidByUserName: user?.fullName
      });

      if (res.success) {
        showToast(`تم صرف مبلغ ${settlementAmount} ج.م للمدرب ${activeTrainer.name} بنجاح`, 'success');
        setIsSettlementModalOpen(false);
        loadData();
      }
    } catch (err: any) {
      showToast(err.message || 'فشل تسجيل التسوية', 'error');
    }
  };

  const handlePrintStatement = (t: Trainer) => {
    const branchName = branches.find(b => b.id === t.branchId)?.name;
    setPrintData({
      title: `كشف حساب ومستحقات المدرب - ${t.name}`,
      type: 'statement',
      data: {
        trainer: t,
        branchName,
        totalEarnings: t.totalEarnings,
        paidAmount: t.paidAmount,
        remainingDues: t.remainingDues
      }
    });
  };

  const handleOpenTrainerSchedule = async (t: Trainer) => {
    setActiveTrainer(t);
    try {
      const res = await fetch('/api/lab-schedules', {
        headers: getStaffAuthHeaders(false)
      });
      const data = await res.json();
      if (Array.isArray(data)) {
        const slots = data.filter((s: LabScheduleSlot) => s.trainerId === t.id || s.trainerName === t.name);
        setTrainerScheduleSlots(slots);
      }
    } catch (e) {
      console.error(e);
      setTrainerScheduleSlots([]);
    }
    setIsScheduleModalOpen(true);
  };

  const handleSendTrainerScheduleWhatsApp = (t: Trainer, slots: LabScheduleSlot[]) => {
    const phone = t.phone.replace(/[^0-9]/g, '');
    const cleanPhone = phone.startsWith('0') ? '2' + phone : phone;

    let msg = `*جدول الحصص والمحاضرات الأسبوعي للمعلم/المدرب: ${t.name}*\n`;
    msg += `🏛️ *مركز النجاح للتدريب والاستشارات*\n`;
    msg += `التخصص: ${t.specialty} | الهاتف: ${t.phone}\n`;
    msg += `------------------------------------\n`;

    if (!slots || slots.length === 0) {
      msg += `لا توجد حصص مسجلة في الجدول حالياً.\n`;
    } else {
      const daysOrder = ['السبت', 'الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
      daysOrder.forEach(day => {
        const daySlots = slots.filter(s => {
          if (s.dayOfWeek === day) return true;
          if (day === 'الإثنين' && (s.dayOfWeek === 'الاثنين' || s.dayOfWeek === 'الإثنين')) return true;
          if (day === 'الأحد' && (s.dayOfWeek === 'الاحد' || s.dayOfWeek === 'الأحد')) return true;
          if (day === 'الأربعاء' && (s.dayOfWeek === 'الاربعاء' || s.dayOfWeek === 'الأربعاء')) return true;
          return false;
        }).sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

        if (daySlots.length > 0) {
          msg += `\n📅 *يوم ${day}:*\n`;
          daySlots.forEach(s => {
            msg += `   • من ${formatTimeAMPM(s.startTime)} إلى ${formatTimeAMPM(s.endTime)}\n`;
            msg += `     المجموعة: ${s.groupName} (${s.courseName})\n`;
            msg += `     القاعة: ${s.roomName}\n`;
          });
        }
      });
    }

    msg += `\nنتمنى لكم دوام التوفيق والنجاح! 🚀`;

    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
  };

  const handleOpenTrainerPortal = (tr?: Trainer | null) => {
    const url = getPublicTrainerPortalUrl(tr?.id);
    window.open(url, '_blank');
  };

  const handleCopyTrainerPortalLink = (tr?: Trainer | null) => {
    const url = getPublicTrainerPortalUrl(tr?.id);
    navigator.clipboard.writeText(url);
    showToast(tr ? `تم نسخ رابط بوابة المدرب (${tr.name}) بنجاح! 📋` : 'تم نسخ رابط بوابة المدرب العام بنجاح! 📋', 'success');
  };

  const handleSendTrainerPortalWhatsApp = (tr: Trainer) => {
    const url = getPublicTrainerPortalUrl(tr.id);
    const cleanPhone = (tr.phone || '').replace(/\D/g, '');
    let targetPhone = cleanPhone;
    if (targetPhone.startsWith('01')) targetPhone = '2' + targetPhone;

    const message = `مرحباً أستاذ ${tr.name} 👨‍🏫
يسعدنا إرسال رابط بوابة المدرب الخاصة بك في مركز النجاح للتدريب والاستشارات:

🔗 ${url}

من خلال البوابة يمكنك:
✅ تسجيل الحضور والغياب للطلاب بلمسة واحدة
✅ تصحيح وتقييم الواجبات بالذكاء الاصطناعي
✅ استخدام مساعد المدرب الذكي وصانع الاختبارات الفورية
✅ متابعة رصيدك المالي ومستحقاتك لحظياً
✅ تثبيت البوابة كتطبيق مباشر على الموبايل والكمبيوتر!

بالتوفيق دائماً 🌟`;

    const waUrl = targetPhone ? `https://wa.me/${targetPhone}?text=${encodeURIComponent(message)}` : `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(waUrl, '_blank');
  };

  const filteredTrainers = (Array.isArray(trainers) ? trainers : []).filter(t =>
    t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.specialty.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.phone.includes(searchQuery)
  );

  const sortedTrainers = [...filteredTrainers].sort((a, b) => {
    if (sortBy === 'name') return a.name.localeCompare(b.name, 'ar');
    if (sortBy === 'specialty') return (a.specialty || '').localeCompare(b.specialty || '', 'ar');
    if (sortBy === 'dues') return (b.remainingDues || 0) - (a.remainingDues || 0);
    return 0;
  });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white dark:bg-slate-850 border border-slate-200 dark:border-slate-800 p-3.5 sm:p-4 rounded-2xl shadow-xs backdrop-blur-md">
        <div className="min-w-0">
          <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-blue-500 dark:text-blue-400 shrink-0" />
            <span className="truncate">إدارة المدربين ومستحقاتهم</span>
            <span className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400 shrink-0">
              ({trainers.length})
            </span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 hidden sm:block">
            حساب العمولات ونسب الدورات، صرف المستحقات، وجدولة المحاضرات
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
          {/* Search & Sort Row */}
          <div className="grid grid-cols-2 sm:flex items-center gap-1.5 sm:gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-500/40 rounded-lg sm:rounded-xl px-2.5 py-2 text-[11px] sm:text-xs text-amber-800 dark:text-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-500/20 font-bold"
              title="ترتيب المدربين"
            >
              <option value="createdAt">الأحدث</option>
              <option value="name">حسب الاسم</option>
              <option value="specialty">حسب التخصص</option>
              <option value="dues">حسب المستحقات</option>
            </select>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-2.5" />
              <input
                type="text"
                placeholder="بحث..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg sm:rounded-xl pr-8 pl-2.5 py-2 text-[11px] sm:text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          {/* Compact Action Buttons */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              onClick={handleOpenAddModal}
              className="flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-lg sm:rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px] sm:text-xs shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">إضافة مدرب</span>
            </button>

            <button
              onClick={() => { setActiveTrainer(null); setIsTrainerPortalModalOpen(true); }}
              className="flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-lg sm:rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] sm:text-xs shadow-xs transition-all cursor-pointer"
            >
              <GraduationCap className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">بوابة المدرب</span>
            </button>

            <button
              onClick={async () => {
                setIsSubstituteModalOpen(true);
                try {
                  const res = await api.getGroups();
                  setSubstituteGroupsList(Array.isArray(res) ? res : []);
                } catch {
                  setSubstituteGroupsList([]);
                }
              }}
              className="flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-lg sm:rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] sm:text-xs shadow-xs transition-all cursor-pointer"
              title="تكليف مدرب احتياطي لمحاضرة أو يوم كامل أو عدة مجموعات بكامل الصلاحيات ورصد الدرجات"
            >
              <UserPlus className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">مدرب احتياطي</span>
            </button>

            <button
              onClick={() => setIsAttestationsModalOpen(true)}
              className="flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-lg sm:rounded-xl bg-amber-50 dark:bg-amber-500/20 hover:bg-amber-100 dark:hover:bg-amber-500/30 text-amber-800 dark:text-amber-300 font-bold text-[11px] sm:text-xs border border-amber-200 dark:border-amber-500/40 transition-all cursor-pointer"
              title="إصدار وعرض الإفادات والشهادات الرسمية للمدربين"
            >
              <Award className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
              <span className="truncate">إفادات المدربين</span>
            </button>

            <button
              onClick={() => setIsShareModalOpen(true)}
              className="flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-lg sm:rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold text-[11px] sm:text-xs border border-slate-200 dark:border-slate-700 transition-all cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
              <span className="truncate">رابط التسجيل</span>
            </button>

            <button
              onClick={() => handleCopyTrainerPortalLink(null)}
              className="flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-lg sm:rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-indigo-700 dark:text-indigo-300 font-bold text-[11px] sm:text-xs border border-indigo-200 dark:border-indigo-500/30 transition-all cursor-pointer whitespace-nowrap"
              title="نسخ رابط بوابة المدرب"
            >
              <Copy className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">نسخ رابط البوابة</span>
            </button>

            <button
              onClick={handleOpenAddCollectorModal}
              className="flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-lg sm:rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] sm:text-xs border-b-2 border-emerald-800 active:border-b-0 active:translate-y-px shadow-xs transition-all cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">حساب محاسب</span>
            </button>
          </div>
        </div>
      </div>

      {/* Trainers Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          <div className="col-span-full py-12 text-center text-slate-500 dark:text-slate-400">
            جاري تحميل سجلات المدربين...
          </div>
        ) : sortedTrainers.length === 0 ? (
          <div className="col-span-full py-12 text-center text-slate-500 dark:text-slate-400">
            لا يوجد مدربون مسجلون مطابقون للبحث.
          </div>
        ) : (
          sortedTrainers.map((tr) => {
            const branch = tr.branchId === 'all' ? { id: 'all', name: 'جميع الفروع' } : branches.find((b) => b.id === tr.branchId);
            const isCollector = tr.portalRole === 'collector' || String(tr.code || '').toUpperCase().startsWith('ACC');
            const hasValidPhoto = Boolean(tr.photoUrl && !brokenPhotoIds[tr.id]);

            return (
              <div
                key={tr.id}
                className={`bg-white dark:bg-slate-850 border rounded-2xl p-4 shadow-xs dark:shadow-md backdrop-blur-md flex flex-col justify-between transition-all space-y-3 ${
                  isCollector
                    ? 'border-emerald-300 dark:border-emerald-500/40 hover:border-emerald-500'
                    : 'border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500/50'
                }`}
              >
                <div>
                  {/* Top info */}
                  <div className="flex items-start justify-between gap-3 mb-2.5">
                    <div className="flex items-center gap-3">
                      {hasValidPhoto ? (
                        <img
                          src={tr.photoUrl}
                          alt={tr.name}
                          onError={() => setBrokenPhotoIds((prev) => ({ ...prev, [tr.id]: true }))}
                          className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shadow-xs shrink-0"
                        />
                      ) : (
                        <div className={`w-12 h-12 rounded-xl text-white flex items-center justify-center font-bold text-lg shadow-xs shrink-0 ${
                          isCollector ? 'bg-gradient-to-br from-emerald-500 to-teal-600' : 'bg-gradient-to-br from-blue-500 to-indigo-600'
                        }`}>
                          {tr.name?.charAt(0) || '?'}
                        </div>
                      )}
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">{tr.name}</h3>
                          {tr.code && (
                            <span className={`text-[10px] font-mono font-black px-1.5 py-0.5 rounded-lg border tracking-wider ${
                              isCollector
                                ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/40'
                                : 'bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-500/40'
                            }`}>
                              {tr.code}
                            </span>
                          )}
                          {isCollector && (
                            <span className="text-[10px] font-black px-1.5 py-0.5 rounded-lg bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/40">
                              محاسب مالي 💰
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-amber-700 dark:text-amber-400 font-bold">{tr.specialty}</p>
                        {tr.qualification && (
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{tr.qualification}</p>
                        )}
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">{branch?.name || 'الفرع الرئيسي'}</p>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        tr.status === 'active'
                          ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/40'
                          : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-600'
                      }`}
                    >
                      {tr.status === 'active' ? 'نشط' : 'متوقف'}
                    </span>
                  </div>

                  {/* Contact & Extra info */}
                  <div className="space-y-1 text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/60 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700/60 mb-2.5">
                    <div className="flex items-center gap-2 font-mono text-[11px]">
                      <Phone className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                      <span>{tr.phone}</span>
                    </div>
                    {tr.email && (
                      <div className="flex items-center gap-2 text-[11px]">
                        <Mail className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                        <span className="truncate">{tr.email}</span>
                      </div>
                    )}
                    {!isCollector && (
                      <div className="flex items-center justify-between pt-1 border-t border-slate-200 dark:border-slate-700 text-[11px]">
                        <span className="text-slate-500 dark:text-slate-400">العمولة:</span>
                        <span className="font-bold text-amber-700 dark:text-amber-300">
                          {(() => {
                            const commType = tr.commissionType || 'percentage';
                            const commVal = tr.commissionValue ?? tr.commissionRate ?? 50;
                            if (commType === 'percentage') return `${commVal}% من رسوم الدورة`;
                            if (commType === 'per_hour' || commType === 'fixed_per_hour') return `${commVal} ج.م / ساعة`;
                            if (commType === 'per_trainee') return `${commVal} ج.م / متدرب`;
                            return `${commVal}% من رسوم الدورة`;
                          })()}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Financial Balance Summary (Hidden for Collector accounts) */}
                  {isCollector ? (
                    <div className="p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-500/30 text-[11px] font-bold text-emerald-800 dark:text-emerald-300 mb-3 text-center">
                      حساب مالي لتحصيل الاشتراكات وإصدار الإيصالات والتقارير الشاملة بدون عمولات تدريس
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-1.5 text-center text-xs p-2 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 mb-3">
                      <div>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block">المستحق</span>
                        <span className="font-bold font-mono text-slate-800 dark:text-slate-200 text-[11px]">{tr.totalEarnings || 0} ج</span>
                      </div>
                      <div className="border-x border-slate-200 dark:border-slate-800">
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block">المنصرف</span>
                        <span className="font-bold font-mono text-emerald-700 dark:text-emerald-400 text-[11px]">{tr.paidAmount || 0} ج</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block">المتبقي</span>
                        <span className="font-bold font-mono text-amber-700 dark:text-amber-400 text-[11px]">{tr.remainingDues || 0} ج</span>
                      </div>
                    </div>
                  )}

                  {/* Dedicated Portal Action Buttons & Password Management for this Trainer */}
                  <div className="bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-500/30 p-2.5 rounded-xl space-y-2 mb-2">
                    <div className="flex items-center justify-between gap-1 text-[11px] font-bold text-indigo-900 dark:text-indigo-300">
                      <span className="flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                        <span>بوابة المدرب ({tr.name.split(' ')[0]}):</span>
                      </span>
                      <button
                        onClick={() => handleOpenPasswordResetModal(tr)}
                        className="text-[10px] bg-amber-100 dark:bg-amber-500/20 hover:bg-amber-200 dark:hover:bg-amber-500/30 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40 px-2 py-0.5 rounded-lg flex items-center gap-1 transition-all cursor-pointer"
                        title="تخصيص وتعديل أو استرجاع الرقم السري للمدرب"
                      >
                        <Key className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                        <span>كلمة المرور ({tr.hasPassword ? 'مخصصة' : 'رقم الهاتف لأول دخول'})</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        onClick={() => handleOpenTrainerPortal(tr)}
                        className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] transition-all shadow-xs cursor-pointer"
                        title="فتح بوابة المدرب مباشرة"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>فتح البوابة</span>
                      </button>

                      <button
                        onClick={() => handleCopyTrainerPortalLink(tr)}
                        className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-indigo-700 dark:text-indigo-200 font-bold text-[11px] border border-slate-200 dark:border-indigo-500/30 transition-all cursor-pointer"
                        title="نشر ونسخ رابط المدرب"
                      >
                        <Share2 className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                        <span>نشر الرابط</span>
                      </button>

                      <button
                        onClick={() => handleSendTrainerPortalWhatsApp(tr)}
                        className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] transition-all shadow-xs cursor-pointer"
                        title="إرسال الرابط عبر واتساب للمدرب"
                      >
                        <Send className="w-3 h-3" />
                        <span>إرسال الرابط</span>
                      </button>

                      <button
                        onClick={() => { setActiveTrainer(tr); setIsTrainerPortalModalOpen(true); }}
                        className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-amber-100/80 hover:bg-amber-200/80 dark:bg-amber-500/20 dark:hover:bg-amber-500/30 text-amber-800 dark:text-amber-300 font-bold text-[11px] border border-amber-300 dark:border-amber-500/30 transition-all cursor-pointer"
                        title="تنزيل وتثبيت تطبيق بوابة المدرب"
                      >
                        <Smartphone className="w-3 h-3" />
                        <span>تثبيت التطبيق</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Management Bottom Actions */}
                <div className="flex items-center gap-1.5 pt-2 border-t border-slate-200 dark:border-slate-700/60">
                  {!isCollector && (
                    <>
                      <button
                        onClick={() => handleOpenSettlement(tr)}
                        className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-colors shadow-xs cursor-pointer"
                      >
                        <DollarSign className="w-3.5 h-3.5" />
                        <span>صرف مستحقات</span>
                      </button>

                      <button
                        onClick={() => handleOpenTrainerSchedule(tr)}
                        className="p-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-600/20 dark:hover:bg-indigo-600/30 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 transition-colors cursor-pointer"
                        title="جدول المحاضرات الشخصي للمدرب"
                      >
                        <Calendar className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => {
                          setActiveTrainer(tr);
                          setIsAttestationsModalOpen(true);
                        }}
                        className="p-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/20 dark:hover:bg-amber-500/30 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 transition-colors cursor-pointer"
                        title="إصدار وعرض الإفادات والشهادات الرسمية للمدرب 📜"
                      >
                        <Award className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      </button>

                      <button
                        onClick={() => handlePrintStatement(tr)}
                        className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-amber-300 border border-slate-200 dark:border-transparent transition-colors cursor-pointer"
                        title="طباعة كشف الحساب"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                    </>
                  )}

                  <button
                    onClick={() => handleOpenEditModal(tr)}
                    className={`${isCollector ? 'flex-1 flex items-center justify-center gap-1 py-1.5' : 'p-1.5'} rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-blue-700 dark:text-blue-300 border border-slate-200 dark:border-transparent transition-colors cursor-pointer font-bold text-xs`}
                    title="تعديل البيانات"
                  >
                    <Edit className="w-4 h-4" />
                    {isCollector && <span>تعديل حساب المحاسب</span>}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ----------------- MODAL: Add Trainer ----------------- */}
      {isAddModalOpen && (
        <div
          className="fixed inset-0 z-[250] flex items-center justify-center p-2.5 sm:p-5 bg-slate-950/55 backdrop-blur-xs overflow-hidden"
          onClick={() => setIsAddModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl sm:rounded-3xl shadow-2xl max-w-xl w-full text-slate-900 dark:text-slate-100 animate-in fade-in zoom-in-95 flex flex-col max-h-[82dvh] sm:max-h-[88dvh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Fixed Header */}
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-l from-indigo-50 via-white to-amber-50/70 dark:from-indigo-950/40 dark:via-slate-900 dark:to-slate-900 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0 border-b-2 shadow-xs ${
                  formData.portalRole === 'collector' || formData.prefix === 'ACC'
                    ? 'bg-emerald-600 border-emerald-800'
                    : 'bg-indigo-600 border-indigo-800'
                }`}>
                  <Plus className="w-4 h-4" />
                </div>
                <h3 className="font-black text-sm text-slate-900 dark:text-white truncate">
                  {formData.portalRole === 'collector' || formData.prefix === 'ACC' ? 'إضافة محاسب' : 'إضافة مدرب'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                aria-label="إغلاق"
                className="w-8 h-8 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 border-b-2 border-b-rose-300 active:translate-y-px flex items-center justify-center cursor-pointer shrink-0 transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <form
              id="add-trainer-form"
              onSubmit={handleSaveAddTrainer}
              className="p-3.5 sm:p-5 overflow-y-auto overscroll-contain flex-1 min-h-0 space-y-3 text-xs"
            >
              {/* Photo Upload Section */}
              <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-700/70 flex items-center gap-3">
                <div className="relative group shrink-0">
                  {formData.photoUrl ? (
                    <img
                      src={formData.photoUrl}
                      alt="صورة"
                      className="w-14 h-14 rounded-2xl object-cover border-2 border-indigo-400/70 shadow-sm"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-2xl bg-white dark:bg-slate-700 border-2 border-dashed border-slate-300 dark:border-slate-600 flex items-center justify-center text-slate-400">
                      <User className="w-6 h-6" />
                    </div>
                  )}
                </div>

                <div className="flex-1 space-y-1.5 min-w-0">
                  <label className="block text-slate-800 dark:text-slate-200 font-bold text-xs">الصورة الشخصية</label>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs cursor-pointer border-b-2 border-amber-600 active:translate-y-px shadow-xs transition-all">
                      <Upload className="w-3.5 h-3.5" />
                      <span>رفع صورة</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleImageFileUpload}
                      />
                    </label>
                    {formData.photoUrl && (
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, photoUrl: '' })}
                        className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 border-b-2 text-xs font-bold cursor-pointer transition-all"
                      >
                        حذف
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Prefix & Auto Generated Code */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-indigo-50/60 dark:bg-slate-950/60 p-3 rounded-2xl border border-indigo-200/80 dark:border-indigo-500/30">
                <div>
                  <label className="block text-indigo-900 dark:text-amber-300 font-black mb-1">اللقب / النوع *</label>
                  <select
                    value={formData.prefix || 'TR'}
                    onChange={(e) => handlePrefixSelect(e.target.value as any)}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-bold text-xs focus:outline-none focus:border-indigo-500"
                  >
                    <option value="DR">دكتور (DR)</option>
                    <option value="ENG">مهندس (ENG)</option>
                    <option value="MR">أستاذ (MR)</option>
                    <option value="TR">مدرب (TR)</option>
                    <option value="ACC">محاسب (ACC)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-indigo-900 dark:text-amber-300 font-black mb-1">الكود *</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      required
                      value={formData.code || ''}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase().trim() })}
                      className="w-full bg-white dark:bg-slate-900 border border-indigo-300 dark:border-amber-500/50 rounded-xl px-3 py-2 text-indigo-800 dark:text-amber-300 font-mono font-black text-sm tracking-widest text-center focus:outline-none focus:border-indigo-500"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const nextC = generateNextTrainerCode(formData.prefix || 'TR', trainers);
                        setFormData({ ...formData, code: nextC });
                      }}
                      className="px-3 py-2 bg-amber-100 hover:bg-amber-200 dark:bg-amber-500/20 text-amber-900 dark:text-amber-200 rounded-xl font-black text-[11px] shrink-0 border border-amber-300 dark:border-amber-500/30 border-b-2 border-b-amber-400 active:translate-y-px cursor-pointer"
                      title="إعادة توليد الكود"
                    >
                      توليد
                    </button>
                  </div>
                </div>
              </div>

              {/* Basic Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">الاسم *</label>
                  <input
                    type="text"
                    required
                    placeholder="الاسم الكامل"
                    value={formData.name ?? ''}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">التخصص *</label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: برمجة / محاسبة"
                    value={formData.specialty ?? ''}
                    onChange={(e) => setFormData({ ...formData, specialty: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">رقم الهاتف *</label>
                  <input
                    type="text"
                    required
                    placeholder="010XXXXXXXX"
                    value={formData.phone ?? ''}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-bold mb-1">البريد الإلكتروني</label>
                  <input
                    type="email"
                    placeholder="example@domain.com"
                    value={formData.email ?? ''}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">الرقم القومي</label>
                  <input
                    type="text"
                    placeholder="14 رقم قومي"
                    value={formData.nationalId ?? ''}
                    onChange={(e) => setFormData({ ...formData, nationalId: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">المؤهل</label>
                  <input
                    type="text"
                    placeholder="مثال: بكالوريوس"
                    value={formData.qualification ?? ''}
                    onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">الفرع *</label>
                  <select
                    value={formData.branchId ?? ''}
                    onChange={(e) => setFormData({ ...formData, branchId: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                  >
                    {(formData.portalRole === 'collector' || formData.prefix === 'ACC') && (
                      <option value="all">جميع الفروع</option>
                    )}
                    {(branches || []).map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">تاريخ التعاقد</label>
                  <input
                    type="date"
                    value={formData.contractDate ?? ''}
                    onChange={(e) => setFormData({ ...formData, contractDate: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-amber-300 font-bold mb-1">كلمة مرور البوابة (اختياري)</label>
                <input
                  type="text"
                  placeholder="فارغ = الدخول برقم الهاتف أول مرة"
                  value={formData.portalPassword ?? ''}
                  onChange={(e) => setFormData({ ...formData, portalPassword: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-amber-500/40 rounded-xl px-3 py-2 text-slate-900 dark:text-white font-mono focus:outline-none focus:border-indigo-500"
                />
              </div>

              {(formData.portalRole === 'collector' || formData.prefix === 'ACC') && (
                <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/40 text-emerald-900 dark:text-emerald-200 text-[11px]">
                  يدخل المحاسب من نفس بوابة المدرب بكوده (<span className="font-mono font-black">{formData.code || 'ACC01'}</span>) وتظهر له الشاشة المالية فقط.
                </div>
              )}

              {/* Commission System (Hidden for accountant accounts) */}
              {!(formData.portalRole === 'collector' || formData.prefix === 'ACC') && (
                <div className="bg-amber-50/80 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 p-3 rounded-2xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-black text-amber-900 dark:text-amber-300 text-xs">العمولة</span>
                    <span className="text-[10px] bg-amber-200/70 dark:bg-amber-500/20 text-amber-900 dark:text-amber-200 px-2 py-0.5 rounded-full font-bold">
                      افتراضي 50%
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">الطريقة</label>
                      <select
                        value={formData.commissionType ?? 'percentage'}
                        onChange={(e) => setFormData({ ...formData, commissionType: e.target.value })}
                        className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100"
                      >
                        <option value="percentage">نسبة مئوية (%)</option>
                        <option value="per_trainee">لكل متدرب (ج.م)</option>
                        <option value="per_hour">بالساعة (ج.م)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-amber-900 dark:text-amber-300 font-bold mb-1">
                        {formData.commissionType === 'percentage'
                          ? 'النسبة (%)'
                          : formData.commissionType === 'per_hour'
                          ? 'الأجر/ساعة (ج.م)'
                          : 'لكل متدرب (ج.م)'}
                      </label>
                      <input
                        type="number"
                        required
                        min={0}
                        value={formData.commissionValue ?? 50}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setFormData({ ...formData, commissionValue: val, commissionRate: val });
                        }}
                        className="w-full bg-white dark:bg-slate-800 border border-amber-400 dark:border-amber-500 rounded-xl px-3 py-2 text-amber-900 dark:text-amber-300 font-mono font-black text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-bold mb-1">ملاحظات</label>
                <textarea
                  rows={2}
                  placeholder="ملاحظات اختيارية..."
                  value={formData.notes ?? ''}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
            </form>

            {/* Fixed Sticky Footer */}
            <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900 flex items-center gap-2 shrink-0">
              <button
                type="submit"
                form="add-trainer-form"
                className={`flex-1 py-2.5 text-xs sm:text-sm font-black rounded-xl border-b-4 active:border-b-0 active:translate-y-0.5 shadow-sm cursor-pointer transition-all ${
                  formData.portalRole === 'collector' || formData.prefix === 'ACC'
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-800'
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white border-indigo-800'
                }`}
              >
                {formData.portalRole === 'collector' || formData.prefix === 'ACC' ? 'حفظ المحاسب' : 'حفظ المدرب'}
              </button>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="px-4 py-2.5 bg-white dark:bg-slate-800 hover:bg-slate-100 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 border-b-2 border-b-slate-300 rounded-xl font-bold text-xs cursor-pointer transition-all"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ----------------- MODAL: Edit Trainer ----------------- */}
      {isEditModalOpen && activeTrainer && (
        <div
          className="fixed inset-0 z-[250] flex items-center justify-center p-2.5 sm:p-5 bg-slate-950/55 backdrop-blur-xs overflow-hidden"
          onClick={() => setIsEditModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl sm:rounded-3xl shadow-2xl max-w-xl w-full text-slate-900 dark:text-slate-100 flex flex-col max-h-[82dvh] sm:max-h-[88dvh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Fixed Header */}
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-l from-blue-50 via-white to-indigo-50/70 dark:from-blue-950/40 dark:via-slate-900 dark:to-slate-900 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-blue-600 text-white border-b-2 border-blue-800 flex items-center justify-center shrink-0">
                  <Edit className="w-4 h-4" />
                </div>
                <h3 className="font-black text-sm text-slate-900 dark:text-white truncate">
                  تعديل: {activeTrainer.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                aria-label="إغلاق"
                className="w-8 h-8 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 border-b-2 border-b-rose-300 active:translate-y-px flex items-center justify-center cursor-pointer shrink-0 transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <form
              id="edit-trainer-form"
              onSubmit={handleSaveEditTrainer}
              className="p-3.5 sm:p-5 overflow-y-auto overscroll-contain flex-1 min-h-0 space-y-3 text-xs"
            >
              {/* Photo Upload Section */}
              <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-700/70 flex items-center gap-3">
                <div className="relative group shrink-0">
                  {formData.photoUrl ? (
                    <img
                      src={formData.photoUrl}
                      alt="صورة"
                      onError={() => setFormData((prev: any) => ({ ...prev, photoUrl: '' }))}
                      className="w-14 h-14 rounded-2xl object-cover border-2 border-blue-400 shadow-sm"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-2xl bg-white dark:bg-slate-700 border-2 border-dashed border-slate-300 dark:border-slate-600 flex items-center justify-center text-slate-400">
                      <User className="w-6 h-6" />
                    </div>
                  )}
                </div>

                <div className="flex-1 space-y-1.5 min-w-0">
                  <label className="block text-slate-800 dark:text-slate-200 font-bold text-xs">الصورة الشخصية</label>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-xs cursor-pointer border-b-2 border-blue-800 active:translate-y-px shadow-xs transition-all">
                      <Upload className="w-3.5 h-3.5" />
                      <span>رفع صورة</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleImageFileUpload}
                      />
                    </label>
                    {formData.photoUrl && (
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, photoUrl: '' })}
                        className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 border-b-2 text-xs font-bold cursor-pointer transition-all"
                      >
                        حذف
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Prefix & Auto Generated Code */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-blue-50/60 dark:bg-slate-950/60 p-3 rounded-2xl border border-blue-200/80 dark:border-blue-500/30">
                <div>
                  <label className="block text-blue-900 dark:text-blue-300 font-black mb-1">اللقب / النوع *</label>
                  <select
                    value={formData.prefix || 'TR'}
                    onChange={(e) => handlePrefixSelect(e.target.value as any)}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-bold text-xs focus:outline-none focus:border-blue-500"
                  >
                    <option value="DR">دكتور (DR)</option>
                    <option value="ENG">مهندس (ENG)</option>
                    <option value="MR">أستاذ (MR)</option>
                    <option value="TR">مدرب (TR)</option>
                    <option value="ACC">محاسب (ACC)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-blue-900 dark:text-blue-300 font-black mb-1">الكود *</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      required
                      value={formData.code || ''}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase().trim() })}
                      className="w-full bg-white dark:bg-slate-900 border border-blue-300 dark:border-blue-500/50 rounded-xl px-3 py-2 text-blue-800 dark:text-blue-300 font-mono font-black text-sm tracking-widest text-center focus:outline-none focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const nextC = generateNextTrainerCode(formData.prefix || 'TR', trainers);
                        setFormData({ ...formData, code: nextC });
                      }}
                      className="px-3 py-2 bg-blue-100 hover:bg-blue-200 dark:bg-blue-500/20 text-blue-900 dark:text-blue-200 rounded-xl font-black text-[11px] shrink-0 border border-blue-300 dark:border-blue-500/30 border-b-2 border-b-blue-400 active:translate-y-px cursor-pointer"
                      title="إعادة توليد الكود"
                    >
                      توليد
                    </button>
                  </div>
                </div>
              </div>

              {/* Basic Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">الاسم *</label>
                  <input
                    type="text"
                    required
                    value={formData.name ?? ''}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">التخصص *</label>
                  <input
                    type="text"
                    required
                    value={formData.specialty ?? ''}
                    onChange={(e) => setFormData({ ...formData, specialty: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">رقم الهاتف *</label>
                  <input
                    type="text"
                    required
                    value={formData.phone ?? ''}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-bold mb-1">البريد الإلكتروني</label>
                  <input
                    type="email"
                    value={formData.email ?? ''}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">الرقم القومي</label>
                  <input
                    type="text"
                    placeholder="14 رقم قومي"
                    value={formData.nationalId ?? ''}
                    onChange={(e) => setFormData({ ...formData, nationalId: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">المؤهل</label>
                  <input
                    type="text"
                    value={formData.qualification ?? ''}
                    onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">الفرع *</label>
                  <select
                    value={formData.branchId ?? ''}
                    onChange={(e) => setFormData({ ...formData, branchId: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                  >
                    {(formData.portalRole === 'collector' || formData.prefix === 'ACC') && (
                      <option value="all">جميع الفروع</option>
                    )}
                    {(branches || []).map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">الحالة</label>
                  <select
                    value={formData.status ?? 'active'}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                  >
                    <option value="active">نشط</option>
                    <option value="inactive">غير نشط</option>
                  </select>
                </div>
              </div>

              {/* Commission System (Hidden for accountant accounts) */}
              {!(formData.portalRole === 'collector' || formData.prefix === 'ACC') && (
                <div className="bg-amber-50/80 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 p-3 rounded-2xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-black text-amber-900 dark:text-amber-300 text-xs">العمولة</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">الطريقة</label>
                      <select
                        value={formData.commissionType ?? 'percentage'}
                        onChange={(e) => setFormData({ ...formData, commissionType: e.target.value })}
                        className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100"
                      >
                        <option value="percentage">نسبة مئوية (%)</option>
                        <option value="per_trainee">لكل متدرب (ج.م)</option>
                        <option value="per_hour">بالساعة (ج.م)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-amber-900 dark:text-amber-300 font-bold mb-1">
                        {formData.commissionType === 'percentage'
                          ? 'النسبة (%)'
                          : formData.commissionType === 'per_hour'
                          ? 'الأجر/ساعة (ج.م)'
                          : 'لكل متدرب (ج.م)'}
                      </label>
                      <input
                        type="number"
                        required
                        min={0}
                        value={formData.commissionValue ?? 50}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setFormData({ ...formData, commissionValue: val, commissionRate: val });
                        }}
                        className="w-full bg-white dark:bg-slate-800 border border-amber-400 dark:border-amber-500 rounded-xl px-3 py-2 text-amber-900 dark:text-amber-300 font-mono font-black text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-bold mb-1">ملاحظات</label>
                <textarea
                  rows={2}
                  value={formData.notes ?? ''}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-blue-500"
                />
              </div>
            </form>

            {/* Fixed Sticky Footer */}
            <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900 flex items-center gap-2 shrink-0">
              <button
                type="submit"
                form="edit-trainer-form"
                className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-black text-xs sm:text-sm rounded-xl border-b-4 border-blue-800 active:border-b-0 active:translate-y-0.5 shadow-sm cursor-pointer transition-all"
              >
                حفظ التعديلات
              </button>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="px-4 py-2.5 bg-white dark:bg-slate-800 hover:bg-slate-100 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 border-b-2 border-b-slate-300 rounded-xl font-bold text-xs cursor-pointer transition-all"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ----------------- MODAL: Trainer Settlement ----------------- */}
      {isSettlementModalOpen && activeTrainer && (
        <div
          className="fixed inset-0 z-[250] flex items-center justify-center p-2.5 sm:p-5 bg-slate-950/55 backdrop-blur-xs overflow-hidden"
          onClick={() => setIsSettlementModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl sm:rounded-3xl shadow-2xl max-w-lg w-full text-slate-900 dark:text-slate-100 flex flex-col max-h-[82dvh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-l from-emerald-50 via-white to-teal-50/70 dark:from-emerald-950/40 dark:via-slate-900 dark:to-slate-900 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white border-b-2 border-emerald-800 flex items-center justify-center shrink-0">
                  <DollarSign className="w-4 h-4" />
                </div>
                <h3 className="font-black text-sm text-slate-900 dark:text-white">صرف مستحقات</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsSettlementModalOpen(false)}
                aria-label="إغلاق"
                className="w-8 h-8 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 border-b-2 border-b-rose-300 active:translate-y-px flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              id="trainer-settlement-form"
              onSubmit={handleSaveSettlement}
              className="p-4 overflow-y-auto overscroll-contain flex-1 min-h-0 space-y-3 text-xs"
            >
              <div className="bg-emerald-50/70 dark:bg-slate-800/80 p-3 rounded-xl border border-emerald-200 dark:border-slate-700">
                <p className="text-slate-900 dark:text-slate-200 font-black">{activeTrainer.name}</p>
                <p className="text-slate-600 dark:text-slate-400 mt-1">
                  المستحق: <span className="font-mono font-bold text-slate-900 dark:text-slate-200">{activeTrainer.totalEarnings || 0} ج.م</span> | المتبقي: <span className="font-mono font-black text-amber-700 dark:text-amber-400">{activeTrainer.remainingDues || 0} ج.م</span>
                </p>
              </div>

              <div>
                <label className="block text-emerald-800 dark:text-emerald-400 font-bold mb-1">المبلغ (ج.م) *</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={settlementAmount}
                  onChange={(e) => setSettlementAmount(Number(e.target.value))}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-emerald-400 dark:border-emerald-500 rounded-xl px-3 py-2 text-emerald-900 dark:text-emerald-300 font-mono font-black text-base focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">طريقة الصرف</label>
                <select
                  value={settlementMethod}
                  onChange={(e) => setSettlementMethod(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100"
                >
                  <option value="cash">نقداً</option>
                  <option value="vodafone_cash">فودافون كاش</option>
                  <option value="instapay">انستاباي</option>
                  <option value="bank_transfer">تحويل بنكي</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-bold mb-1">ملاحظات</label>
                <input
                  type="text"
                  value={settlementNotes}
                  onChange={(e) => setSettlementNotes(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100"
                />
              </div>
            </form>

            <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900 flex items-center gap-2 shrink-0">
              <button
                type="submit"
                form="trainer-settlement-form"
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs sm:text-sm rounded-xl border-b-4 border-emerald-800 active:border-b-0 active:translate-y-0.5 shadow-sm cursor-pointer transition-all"
              >
                تأكيد الصرف
              </button>
              <button
                type="button"
                onClick={() => setIsSettlementModalOpen(false)}
                className="px-4 py-2.5 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 border-b-2 border-b-slate-300 rounded-xl font-bold text-xs cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ----------------- MODAL: Trainer Personal Schedule ----------------- */}
      {isScheduleModalOpen && activeTrainer && (
        <div className="fixed inset-0 z-[250] flex items-center justify-center p-2.5 sm:p-5 bg-slate-950/55 backdrop-blur-xs overflow-hidden">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl max-w-4xl w-full text-slate-900 dark:text-slate-100 max-h-[84dvh] flex flex-col overflow-hidden" dir="rtl">

            {/* Fixed Header */}
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-600/20 border border-indigo-200 dark:border-indigo-500/40 flex items-center justify-center text-indigo-700 dark:text-indigo-400 shrink-0">
                  <Calendar className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-black text-sm sm:text-base text-slate-900 dark:text-slate-100 truncate">
                    جدول الحصص: {activeTrainer.name}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {activeTrainer.specialty} • <span className="font-mono text-slate-700 dark:text-slate-300">{activeTrainer.phone}</span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsScheduleModalOpen(false)}
                aria-label="إغلاق"
                className="w-8 h-8 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-rose-600 dark:text-slate-300 border border-rose-200 dark:border-slate-700 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-3.5 sm:p-4 overflow-y-auto overscroll-contain flex-1 min-h-0 space-y-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between text-xs bg-indigo-50/70 dark:bg-slate-800/60 p-3 rounded-xl border border-indigo-100 dark:border-slate-700/80 gap-2.5">
                <span className="font-bold text-indigo-800 dark:text-amber-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-500 dark:text-amber-400 shrink-0" />
                  الجدول الأسبوعي للمدرب
                </span>

                <div className="flex flex-wrap items-center gap-2 justify-between sm:justify-end">
                  <select
                    value={scheduleSortOrder}
                    onChange={(e: any) => setScheduleSortOrder(e.target.value)}
                    className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-bold px-2.5 py-1.5 rounded-xl text-xs focus:outline-none focus:border-indigo-500 transition-all cursor-pointer"
                  >
                    <option value="time-asc">التوقيت: من المبكر للمتأخر</option>
                    <option value="time-desc">التوقيت: من المتأخر للمبكر</option>
                    <option value="group-name">أبجدي حسب المجموعة</option>
                  </select>
                  <span className="font-mono font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 px-2.5 py-1.5 rounded-xl shrink-0">
                    {trainerScheduleSlots.length} محاضرة
                  </span>
                </div>
              </div>

              {/* Timetable Table Grid */}
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-950/60">
                <table className="w-full text-right border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800 font-bold">
                      <th className="p-2.5 border-l border-slate-200 dark:border-slate-800 w-24 text-center">اليوم</th>
                      <th className="p-2.5 border-l border-slate-200 dark:border-slate-800 text-center">المجموعة والدورة</th>
                      <th className="p-2.5 border-l border-slate-200 dark:border-slate-800 w-40 text-center">التوقيت</th>
                      <th className="p-2.5 border-l border-slate-200 dark:border-slate-800 w-28 text-center">القاعة</th>
                      <th className="p-2.5 w-16 text-center">حذف</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
                    {['السبت', 'الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'].map(day => {
                      const daySlots = trainerScheduleSlots.filter(s => {
                        const normS = s.dayOfWeek === 'الاثنين' ? 'الإثنين' : (s.dayOfWeek === 'الاحد' ? 'الأحد' : (s.dayOfWeek === 'الاربعاء' ? 'الأربعاء' : s.dayOfWeek));
                        const normD = day === 'الاثنين' ? 'الإثنين' : (day === 'الاحد' ? 'الأحد' : (day === 'الاربعاء' ? 'الأربعاء' : day));
                        return normS === normD;
                      }).sort((a, b) => {
                        if (scheduleSortOrder === 'time-asc') {
                          return timeToMinutes(a.startTime) - timeToMinutes(b.startTime);
                        } else if (scheduleSortOrder === 'time-desc') {
                          return timeToMinutes(b.startTime) - timeToMinutes(a.startTime);
                        } else {
                          return (a.groupName || '').localeCompare(b.groupName || '', 'ar');
                        }
                      });
                      if (daySlots.length === 0) {
                        return (
                          <tr key={day} className="hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors">
                            <td className="p-2.5 border-l border-slate-200 dark:border-slate-800 font-bold text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/40 text-center">
                              {day}
                            </td>
                            <td colSpan={4} className="p-2.5 text-center text-slate-400 dark:text-slate-600 text-xs">
                              لا توجد حصص مجدولة
                            </td>
                          </tr>
                        );
                      }

                      return daySlots.map((slot, idx) => (
                        <tr key={slot.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/80 transition-colors">
                          {idx === 0 && (
                            <td
                              rowSpan={daySlots.length}
                              className="p-2.5 border-l border-slate-200 dark:border-slate-800 font-black text-amber-700 dark:text-amber-300 bg-amber-50/70 dark:bg-slate-900/60 text-center align-middle"
                            >
                              <div className="space-y-1">
                                <div>{day}</div>
                                <span className="text-[10px] bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 px-2 py-0.5 rounded-full font-mono">
                                  {daySlots.length} حصة
                                </span>
                              </div>
                            </td>
                          )}
                          <td className="p-2.5 border-l border-slate-200 dark:border-slate-800">
                            <div className="font-bold text-slate-900 dark:text-slate-100 text-xs sm:text-sm">{slot.groupName}</div>
                            <div className="text-[11px] text-indigo-700 dark:text-indigo-300 mt-0.5">{slot.courseName}</div>
                          </td>
                          <td className="p-2.5 border-l border-slate-200 dark:border-slate-800 text-center">
                            <div className="inline-block bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-200 dark:border-indigo-500/40 px-2.5 py-1 rounded-xl text-indigo-800 dark:text-indigo-200 font-mono font-bold text-[11px]">
                              {formatTimeAMPM(slot.startTime)} ➔ {formatTimeAMPM(slot.endTime)}
                            </div>
                          </td>
                          <td className="p-2.5 border-l border-slate-200 dark:border-slate-800 text-center">
                            <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-500/30 px-2 py-1 rounded-lg inline-block">
                              {slot.roomName}
                            </span>
                          </td>
                          <td className="p-2.5 text-center">
                            <button
                              type="button"
                              onClick={async () => {
                                if (!confirm('هل أنت متأكد من حذف هذه المحاضرة من جدول المدرب؟')) return;
                                try {
                                  await fetch(`/api/lab-schedules/${encodeURIComponent(slot.id)}`, {
                                    method: 'DELETE',
                                    headers: getStaffAuthHeaders(false)
                                  });
                                  const res = await fetch('/api/lab-schedules', {
                                    headers: getStaffAuthHeaders(false)
                                  });
                                  const data = await res.json();
                                  setTrainerScheduleSlots(data.filter((s: any) => s.trainerId === activeTrainer?.id || s.trainerName === activeTrainer?.name));
                                } catch (e) {
                                  console.error(e);
                                }
                              }}
                              className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition-all cursor-pointer"
                              title="حذف المحاضرة"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ));
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Sticky Footer */}
            <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSendTrainerScheduleWhatsApp(activeTrainer, trainerScheduleSlots)}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs border-b-4 border-emerald-800 active:border-b-0 active:translate-y-0.5 shadow-sm cursor-pointer transition-all"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>واتساب</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs border-b-4 border-indigo-800 active:border-b-0 active:translate-y-0.5 shadow-sm cursor-pointer transition-all"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>طباعة</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => setIsScheduleModalOpen(false)}
                className="px-4 py-2 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 border-b-2 border-b-slate-300 font-bold text-xs rounded-xl cursor-pointer transition-all"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
      <ShareTrainerRegistrationModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
      />
      <TrainerPortalModal
        isOpen={isTrainerPortalModalOpen}
        onClose={() => setIsTrainerPortalModalOpen(false)}
        trainer={activeTrainer}
        trainersList={trainers}
        showToast={showToast}
      />
      <TrainerAttestationsManagerModal
        isOpen={isAttestationsModalOpen}
        onClose={() => setIsAttestationsModalOpen(false)}
        trainer={activeTrainer}
        allTrainers={trainers}
        branches={branches}
        onShowToast={showToast}
      />
      <SubstituteTrainerModal
        isOpen={isSubstituteModalOpen}
        onClose={() => setIsSubstituteModalOpen(false)}
        trainers={trainers}
        groups={substituteGroupsList}
        mode="admin"
        onShowToast={showToast}
      />

      {/* ----------------- MODAL: Password Reset for Trainer ----------------- */}
      {isPasswordResetModalOpen && passwordResetTrainer && (
        <div
          className="fixed inset-0 z-[250] flex items-center justify-center p-2.5 sm:p-5 bg-slate-950/55 backdrop-blur-xs overflow-hidden"
          onClick={() => setIsPasswordResetModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl sm:rounded-3xl shadow-2xl max-w-md w-full text-slate-900 dark:text-slate-100 animate-in fade-in zoom-in-95 flex flex-col max-h-[82dvh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-l from-amber-50 via-white to-indigo-50/70 dark:from-amber-950/30 dark:via-slate-900 dark:to-slate-900 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-400 text-slate-950 border-b-2 border-amber-600 flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" />
                </div>
                <h3 className="font-black text-sm text-slate-900 dark:text-white">كلمة المرور</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsPasswordResetModalOpen(false)}
                aria-label="إغلاق"
                className="w-8 h-8 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 border-b-2 border-b-rose-300 active:translate-y-px flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              id="trainer-pwd-form"
              onSubmit={handleSavePasswordReset}
              className="p-4 overflow-y-auto overscroll-contain flex-1 min-h-0 space-y-3 text-xs"
            >
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-1">
                <span className="font-black text-slate-900 dark:text-slate-200 block">{passwordResetTrainer.name}</span>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  الكود: <span className="font-mono text-indigo-700 dark:text-amber-300 font-bold">{passwordResetTrainer.code || '—'}</span> | الهاتف: <span className="font-mono text-slate-800 dark:text-slate-200">{passwordResetTrainer.phone}</span>
                </p>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5">
                  كلمة المرور الجديدة
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={passwordResetValue}
                    onChange={(e) => setPasswordResetValue(e.target.value)}
                    placeholder="أدخل كلمة المرور..."
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-amber-400 dark:border-amber-500/50 rounded-xl px-3 py-2 text-slate-900 dark:text-white font-mono font-bold text-sm focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const phoneVal = String(passwordResetTrainer.phone || '').trim();
                      setPasswordResetValue(phoneVal);
                    }}
                    className="px-3 py-2 bg-amber-100 hover:bg-amber-200 dark:bg-slate-800 text-amber-900 dark:text-amber-300 rounded-xl font-black shrink-0 border border-amber-300 dark:border-amber-500/30 border-b-2 text-[11px] cursor-pointer"
                  >
                    الهاتف
                  </button>
                </div>
              </div>
            </form>

            <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900 flex items-center gap-2 shrink-0">
              <button
                type="submit"
                form="trainer-pwd-form"
                disabled={isSavingPasswordReset}
                className="flex-1 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm rounded-xl border-b-4 border-amber-600 active:border-b-0 active:translate-y-0.5 shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {isSavingPasswordReset && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>حفظ</span>
              </button>
              <button
                type="button"
                onClick={() => setIsPasswordResetModalOpen(false)}
                className="px-4 py-2.5 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 border-b-2 border-b-slate-300 rounded-xl font-bold text-xs cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
