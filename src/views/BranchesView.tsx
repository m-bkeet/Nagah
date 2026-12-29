import React, { useState, useEffect } from 'react';
import { useCenter } from '../context/CenterContext';
import { api } from '../services/api';
import {
  Building,
  Plus,
  Phone,
  MapPin,
  Edit,
  X,
  Trash2,
  Copy,
  AlertTriangle,
  ExternalLink,
  Share2,
  Navigation,
  UserCheck,
  ImagePlus
} from 'lucide-react';
import { Branch } from '../types';
import { BranchLabManagementPanel } from '../components/branches/BranchLabManagementPanel';

const compressBranchPhoto = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('صيغة الصورة غير مدعومة'));
      img.onload = () => {
        const maxDim = 720;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('تعذر معالجة الصورة'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });

const DEFAULT_NAGAH_MAP_URL =
  'https://www.google.com/maps/search/?api=1&query=%D9%85%D8%B1%D9%83%D8%B2+%D8%A7%D9%84%D9%86%D8%AC%D8%A7%D8%AD+%D9%84%D9%84%D8%AA%D8%AF%D8%B1%D9%8A%D8%A8+%D9%88%D8%A7%D9%84%D8%A7%D8%B3%D8%AA%D8%B4%D8%A7%D8%B1%D8%A7%D8%AA+%D9%82%D8%B1%D9%8A%D8%A9+%D8%A7%D9%84%D9%86%D8%AC%D8%A7%D8%AD+%D9%85%D8%B1%D9%83%D8%B2+%D8%A8%D8%AF%D8%B1+%D8%A7%D9%84%D8%A8%D8%AD%D9%8A%D8%B1%D8%A9';

const DEFAULT_BADR_MAP_URL =
  'https://www.google.com/maps/search/?api=1&query=%D9%85%D8%B1%D9%83%D8%B2+%D8%A7%D9%84%D9%86%D8%AC%D8%A7%D8%AD+%D9%84%D9%84%D8%AA%D8%AF%D8%B1%D9%8A%D8%A8+%D9%88%D8%A7%D9%84%D8%A7%D8%B3%D8%AA%D8%B4%D8%A7%D8%B1%D8%A7%D8%AA+%D9%85%D8%B1%D9%83%D8%B2+%D8%A8%D8%AF%D8%B1+%D8%A7%D9%84%D8%A8%D8%AD%D9%8A%D8%B1%D8%A9';

const resolveBranchMapUrl = (branch: Branch): string => {
  if (branch.mapUrl && branch.mapUrl.trim()) {
    return branch.mapUrl.trim();
  }
  const combined = `${branch.name || ''} ${branch.address || ''}`;
  if (combined.includes('النجاح')) return DEFAULT_NAGAH_MAP_URL;
  if (combined.includes('بدر')) return DEFAULT_BADR_MAP_URL;
  const query = encodeURIComponent(`مركز النجاح للتدريب والاستشارات ${branch.name || ''} ${branch.address || ''}`.trim());
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
};

const resolveBranchLocationHint = (branch: Branch): string => {
  if (branch.address && branch.address.trim()) return branch.address.trim();
  const name = branch.name || '';
  if (name.includes('النجاح')) return 'قرية النجاح، مركز بدر، محافظة البحيرة';
  if (name.includes('بدر')) return 'مركز بدر، أمام المراقبة الزراعية، محافظة البحيرة';
  return 'المقر الرئيسي للفرع';
};

export const BranchesView: React.FC = () => {
  const { showToast, refreshKey, refreshAll } = useCenter();
  const [branchList, setBranchList] = useState<Branch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [activeBranch, setActiveBranch] = useState<Branch | null>(null);

  useEffect(() => {
    try {
      if (sessionStorage.getItem('nagah_scroll_to_labs') === '1') {
        sessionStorage.removeItem('nagah_scroll_to_labs');
        const timer = setTimeout(() => {
          document.getElementById('branch-lab-management-anchor')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 250);
        return () => clearTimeout(timer);
      }
    } catch {}
  }, []);
  const [branchToDelete, setBranchToDelete] = useState<Branch | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    code: '',
    address: '',
    phone: '',
    managerName: '',
    mapUrl: '',
    imageUrl: ''
  });

  const defaultBranchNames = ['فرع النجاح الرئيسي', 'فرع بدر', 'الفرع الرئيسي'];
  const defaultAddresses = [
    'قرية النجاح، مركز بدر، محافظة البحيرة',
    'مركز بدر، أمام المراقبة الزراعية، محافظة البحيرة'
  ];

  const existingBranchNames = Array.from(new Set([...defaultBranchNames, ...branchList.map(b => b.name).filter(Boolean)]));
  const existingAddresses = Array.from(new Set([...defaultAddresses, ...branchList.map(b => b.address).filter(Boolean)]));

  useEffect(() => {
    loadBranches();
  }, [refreshKey]);

  const loadBranches = async () => {
    setIsLoading(true);
    try {
      const res = await api.getBranches();
      setBranchList(res);
    } catch (err: any) {
      showToast(err.message || 'فشل جلب الفروع', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenAdd = () => {
    setFormData({
      name: '',
      code: 'BR-' + (branchList.length + 1),
      address: '',
      phone: '',
      managerName: '',
      mapUrl: '',
      imageUrl: ''
    });
    setIsAddModalOpen(true);
  };

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('يرجى اختيار ملف صورة صالح فقط', 'warning');
      return;
    }
    try {
      const compressed = await compressBranchPhoto(file);
      setFormData((prev) => ({ ...prev, imageUrl: compressed }));
      showToast('تم تجهيز صورة الفرع بنجاح', 'success');
    } catch (err: any) {
      showToast(err?.message || 'فشل تجهيز الصورة', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      showToast('يرجى كتابة اسم الفرع', 'warning');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.createBranch(formData);
      if (res.success) {
        showToast(`تمت إضافة الفرع (${res.branch.name}) بنجاح`, 'success');
        setIsAddModalOpen(false);
        loadBranches();
        refreshAll();
      }
    } catch (err: any) {
      showToast(err.message || 'فشل إضافة الفرع', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenEdit = (b: Branch) => {
    setActiveBranch(b);
    setFormData({
      name: b.name,
      code: b.code,
      address: b.address || '',
      phone: b.phone || '',
      managerName: b.managerName || '',
      mapUrl: b.mapUrl || '',
      imageUrl: b.imageUrl || ''
    });
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBranch) return;

    setIsSubmitting(true);
    try {
      const res = await api.updateBranch(activeBranch.id, formData);
      if (res.success) {
        showToast(`تم تعديل بيانات الفرع (${res.branch.name}) بنجاح`, 'success');
        setIsEditModalOpen(false);
        loadBranches();
        refreshAll();
      }
    } catch (err: any) {
      showToast(err.message || 'فشل التعديل', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteBranch = async (b: Branch) => {
    try {
      const res = await api.deleteBranch(b.id);
      if (res.success) {
        showToast(`تم حذف الفرع (${b.name}) بنجاح`, 'success');
        setBranchToDelete(null);
        if (isEditModalOpen) setIsEditModalOpen(false);
        loadBranches();
        refreshAll();
      }
    } catch (err: any) {
      showToast(err.message || 'فشل حذف الفرع', 'error');
    }
  };

  const handleDuplicateBranch = async (b: Branch) => {
    try {
      const res = await api.duplicateBranch(b.id);
      if (res.success) {
        showToast(`تم استنساخ وتكرار الفرع بنجاح: ${res.branch.name}`, 'success');
        loadBranches();
        refreshAll();
      }
    } catch (err: any) {
      showToast(err.message || 'فشل تكرار الفرع', 'error');
    }
  };

  const handleCopyMapLink = async (b: Branch) => {
    const url = resolveBranchMapUrl(b);
    try {
      await navigator.clipboard.writeText(url);
      showToast(`تم نسخ رابط موقع (${b.name}) بنجاح`, 'success');
    } catch {
      showToast('تعذر نسخ الرابط، يمكنك فتح الخريطة مباشرة', 'warning');
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <datalist id="branch-name-suggestions">
        {existingBranchNames.map((n, i) => (
          <option key={i} value={n} />
        ))}
      </datalist>
      <datalist id="address-suggestions">
        {existingAddresses.map((a, i) => (
          <option key={i} value={a} />
        ))}
      </datalist>

      {/* Header */}
      <div className="flex items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 sm:p-5 rounded-2xl shadow-xs">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
            <Building className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>الفروع</span>
              <span className="text-[11px] sm:text-xs bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 px-2 py-0.5 rounded-full font-mono font-bold tabular-nums">
                {branchList.length}
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 hidden sm:block">
              إدارة المقرات، مواقع خرائط جوجل، والخزائن المستقلة لكل فرع
            </p>
          </div>
        </div>

        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-1.5 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-xs transition-all active:scale-95 cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>فرع جديد</span>
        </button>
      </div>

      {/* Branches Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
        {isLoading ? (
          <div className="col-span-full py-12 text-center text-slate-500 dark:text-slate-400">جاري تحميل الفروع...</div>
        ) : (
          branchList.map((b) => {
            const mapUrl = resolveBranchMapUrl(b);
            const locationText = resolveBranchLocationHint(b);
            return (
              <div
                key={b.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs hover:shadow-md hover:border-amber-400/70 dark:hover:border-amber-500/40 transition-all flex flex-col justify-between"
              >
                <div>
                  {/* Optional Manual Branch Photo Banner */}
                  {b.imageUrl && (
                    <div className="h-36 w-full overflow-hidden border-b border-slate-100 dark:border-slate-800 bg-slate-100 dark:bg-slate-800">
                      <img
                        src={b.imageUrl}
                        alt={b.name}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    </div>
                  )}

                  {/* Executive Location Header Banner */}
                  <div className="px-4 sm:px-5 pt-4 pb-3 bg-gradient-to-l from-amber-50/80 via-white to-slate-50 dark:from-amber-500/10 dark:via-slate-900 dark:to-slate-900 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-[11px] font-mono font-bold text-amber-700 dark:text-amber-300 bg-amber-100/80 dark:bg-amber-500/15 px-2 py-0.5 rounded-md border border-amber-200/80 dark:border-amber-500/25">
                        {b.code}
                      </span>
                      <span className="text-[11px] bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-500/30 font-bold">
                        نشط وفعال
                      </span>
                    </div>
                    <h3 className="font-black text-base sm:text-lg text-slate-900 dark:text-white leading-snug">
                      {b.name}
                    </h3>
                  </div>

                  {/* Branch Contact & Location Details */}
                  <div className="p-4 sm:p-5 space-y-2.5 text-xs">
                    <div className="flex items-start gap-2.5 text-slate-700 dark:text-slate-300">
                      <MapPin className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <span className="leading-relaxed font-medium">{locationText}</span>
                    </div>

                    <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                      <Phone className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span className="font-mono font-bold tabular-nums" dir="ltr">
                        {b.phone || '01001500686'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
                        <span>مدير الفرع</span>
                      </span>
                      <span className="font-bold text-slate-900 dark:text-slate-100">
                        {b.managerName || 'الإدارة المركزية'}
                      </span>
                    </div>

                    {/* Google Maps Quick Access Bar (Free-Tier Link) */}
                    <div className="pt-2 flex items-center gap-2">
                      <a
                        href={mapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-500/15 dark:hover:bg-blue-500/25 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-500/30 font-bold text-xs transition-colors"
                      >
                        <Navigation className="w-3.5 h-3.5 shrink-0" />
                        <span>فتح على خرائط جوجل</span>
                        <ExternalLink className="w-3 h-3 shrink-0 opacity-75" />
                      </a>

                      <button
                        type="button"
                        onClick={() => handleCopyMapLink(b)}
                        className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                        title="نسخ رابط الموقع للمشاركة"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="px-4 sm:px-5 py-3 bg-slate-50/80 dark:bg-slate-950/40 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-[11px] text-amber-700 dark:text-amber-400 font-bold">خزينة وحساب مستقل</span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDuplicateBranch(b)}
                      className="p-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-amber-50 dark:hover:bg-amber-500/15 text-slate-600 dark:text-slate-300 hover:text-amber-700 dark:hover:text-amber-400 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                      title="تكرار الفرع"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenEdit(b)}
                      className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 transition-colors cursor-pointer"
                      title="تعديل الفرع"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setBranchToDelete(b)}
                      className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 transition-colors cursor-pointer"
                      title="حذف الفرع"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl max-w-md w-full p-5 sm:p-6 text-slate-900 dark:text-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-4">
              <div className="flex items-center gap-2">
                <Building className="w-5 h-5 text-amber-500" />
                <h3 className="font-black text-sm">إضافة فرع جديد</h3>
              </div>
              <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBranch} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">اسم الفرع *</label>
                <input
                  type="text"
                  required
                  list="branch-name-suggestions"
                  placeholder="مثال: فرع النجاح الرئيسي"
                  value={formData.name ?? ''}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">كود الفرع</label>
                  <input
                    type="text"
                    value={formData.code ?? ''}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">هاتف الفرع</label>
                  <input
                    type="text"
                    value={formData.phone ?? ''}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="010XXXXXXXX"
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">العنوان التفصيلي</label>
                <input
                  type="text"
                  list="address-suggestions"
                  value={formData.address ?? ''}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="القرية أو الشارع، المركز، المحافظة"
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">اسم مدير الفرع</label>
                <input
                  type="text"
                  value={formData.managerName ?? ''}
                  onChange={(e) => setFormData({ ...formData, managerName: e.target.value })}
                  placeholder="اسم المسؤول عن الفرع"
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">رابط موقع الفرع على خرائط جوجل (اختياري)</label>
                <input
                  type="url"
                  dir="ltr"
                  value={formData.mapUrl ?? ''}
                  onChange={(e) => setFormData({ ...formData, mapUrl: e.target.value })}
                  placeholder="https://maps.app.goo.gl/..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono text-[11px]"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">صورة الفرع (رفع يدوي اختياري)</label>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 font-bold cursor-pointer">
                    <ImagePlus className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span>{formData.imageUrl ? 'تغيير الصورة' : 'رفع صورة من الجهاز'}</span>
                    <input type="file" accept="image/*" onChange={handlePhotoFileChange} className="hidden" />
                  </label>
                  {formData.imageUrl && (
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, imageUrl: '' })}
                      className="px-2.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 font-bold cursor-pointer"
                    >
                      إزالة
                    </button>
                  )}
                </div>
                {formData.imageUrl && (
                  <img
                    src={formData.imageUrl}
                    alt="معاينة صورة الفرع"
                    className="mt-2 h-24 w-full object-cover rounded-xl border border-slate-200 dark:border-slate-700"
                  />
                )}
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 font-bold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl shadow-xs cursor-pointer"
                >
                  {isSubmitting ? 'جاري الحفظ...' : 'حفظ الفرع'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {isEditModalOpen && activeBranch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl max-w-md w-full p-5 sm:p-6 text-slate-900 dark:text-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-4">
              <div className="flex items-center gap-2">
                <Edit className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                <h3 className="font-black text-sm">تعديل الفرع: {activeBranch.name}</h3>
              </div>
              <button onClick={() => setIsEditModalOpen(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">اسم الفرع *</label>
                <input
                  type="text"
                  required
                  list="branch-name-suggestions"
                  value={formData.name ?? ''}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">كود الفرع</label>
                  <input
                    type="text"
                    value={formData.code ?? ''}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">هاتف الفرع</label>
                  <input
                    type="text"
                    value={formData.phone ?? ''}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">العنوان التفصيلي</label>
                <input
                  type="text"
                  list="address-suggestions"
                  value={formData.address ?? ''}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">اسم مدير الفرع</label>
                <input
                  type="text"
                  value={formData.managerName ?? ''}
                  onChange={(e) => setFormData({ ...formData, managerName: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">رابط موقع الفرع على خرائط جوجل</label>
                <input
                  type="url"
                  dir="ltr"
                  value={formData.mapUrl ?? ''}
                  onChange={(e) => setFormData({ ...formData, mapUrl: e.target.value })}
                  placeholder="اتركه فارغاً لاستخدام الموقع الافتراضي أو الصق رابط خرائط جوجل"
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-mono text-[11px]"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">صورة الفرع (رفع يدوي اختياري)</label>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 font-bold cursor-pointer">
                    <ImagePlus className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <span>{formData.imageUrl ? 'تغيير الصورة' : 'رفع صورة من الجهاز'}</span>
                    <input type="file" accept="image/*" onChange={handlePhotoFileChange} className="hidden" />
                  </label>
                  {formData.imageUrl && (
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, imageUrl: '' })}
                      className="px-2.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 font-bold cursor-pointer"
                    >
                      إزالة
                    </button>
                  )}
                </div>
                {formData.imageUrl && (
                  <img
                    src={formData.imageUrl}
                    alt="معاينة صورة الفرع"
                    className="mt-2 h-24 w-full object-cover rounded-xl border border-slate-200 dark:border-slate-700"
                  />
                )}
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setBranchToDelete(activeBranch)}
                  className="px-3 py-2 bg-rose-50 dark:bg-rose-950/80 hover:bg-rose-100 dark:hover:bg-rose-900 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 rounded-xl inline-flex items-center gap-1.5 font-bold cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>حذف</span>
                </button>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditModalOpen(false)}
                    className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 font-bold cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-xs cursor-pointer"
                  >
                    {isSubmitting ? 'جاري الحفظ...' : 'حفظ التعديلات'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Branch Labs, Windows Lab Agents, Local/Cloud/Dual Policy & Unified Quota Management */}
      <div id="branch-lab-management-anchor" className="scroll-mt-20">
        <BranchLabManagementPanel branches={branchList} onToast={showToast} />
      </div>

      {/* Delete Confirmation Modal */}
      {branchToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/50 rounded-2xl shadow-2xl max-w-md w-full p-6 text-slate-900 dark:text-slate-100">
            <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400 mb-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/80 border border-rose-200 dark:border-rose-800 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-black text-base">تأكيد حذف الفرع</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">سيتم إزالة الفرع المحدد من النظام</p>
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-950/60 p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 my-4 space-y-1">
              <p>
                <strong className="text-slate-900 dark:text-slate-200">الفرع:</strong> {branchToDelete.name} ({branchToDelete.code})
              </p>
              <p>
                <strong className="text-slate-900 dark:text-slate-200">العنوان:</strong> {resolveBranchLocationHint(branchToDelete)}
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setBranchToDelete(null)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold cursor-pointer"
              >
                تراجع
              </button>
              <button
                type="button"
                onClick={() => handleDeleteBranch(branchToDelete)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>تأكيد الحذف</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
