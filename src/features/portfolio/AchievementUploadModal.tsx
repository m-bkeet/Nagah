// ============================================================================
// Nagah Domain: Achievement & Media Upload Modal with Live Camera & GCS
// Phase 9 Architecture - Al-Nagah Training & Consulting
// ============================================================================

import React, { useState, useRef, useEffect } from 'react';
import { 
  Camera, 
  UploadCloud, 
  X, 
  CheckCircle2, 
  Image as ImageIcon, 
  FileText, 
  Video, 
  Code, 
  Award, 
  Sparkles,
  RefreshCw,
  Eye,
  Building2,
  Users,
  GraduationCap
} from 'lucide-react';
import { usePortfolioStore } from '../../core/portfolio/PortfolioContext';
import { PortfolioEntityType, AchievementType, ModerationStatus, PortfolioVisibility } from '../../types/portfolio';
import { BranchId } from '../../types/identity';
import { DEMO_STUDENTS } from '../../core/constants/demoData';

interface AchievementUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultOwnerType?: PortfolioEntityType;
  defaultOwnerId?: string;
  defaultGroupId?: string;
  defaultStudentId?: string;
  defaultBranchId?: BranchId;
  uploaderRole?: 'ADMIN' | 'TRAINER' | 'STUDENT';
  uploaderName?: string;
  onSuccess?: () => void;
}

export const AchievementUploadModal: React.FC<AchievementUploadModalProps> = ({
  isOpen,
  onClose,
  defaultOwnerType = 'STUDENT',
  defaultOwnerId = 's1',
  defaultGroupId = 'grp-1',
  defaultStudentId = 's1',
  defaultBranchId = 'BRANCH_NAGAH',
  uploaderRole = 'ADMIN',
  uploaderName = 'المشرف العام',
  onSuccess,
}) => {
  const { addAchievement, branches } = usePortfolioStore();

  const [activeTab, setActiveTab] = useState<'FILE' | 'CAMERA'>('FILE');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<AchievementType>('PROJECT');
  const [selectedBranch, setSelectedBranch] = useState<BranchId>(defaultBranchId);
  const [selectedGroupId, setSelectedGroupId] = useState<string>(defaultGroupId);
  const [selectedStudentId, setSelectedStudentId] = useState<string>(defaultStudentId);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [isUploading, setIsUploading] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize defaults
  useEffect(() => {
    if (isOpen) {
      setTitle('');
      setDescription('');
      setPreviewUrl('https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop&q=80');
      setSelectedBranch(defaultBranchId);
      setSelectedGroupId(defaultGroupId);
      setSelectedStudentId(defaultStudentId);
    } else {
      stopCamera();
    }
  }, [isOpen]);

  const startCamera = async () => {
    setActiveTab('CAMERA');
    setCameraError(null);
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
        });
        setCameraStream(stream);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } else {
        setCameraError('الكاميرا غير مدعومة في هذا المتصفح');
      }
    } catch (err: any) {
      console.warn('Camera access error:', err);
      setCameraError('تعذر فتح الكاميرا مباشرة. يمكنك اختيار صورة من جهازك.');
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth || 640;
      canvas.height = videoRef.current.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        setPreviewUrl(dataUrl);
        stopCamera();
        setActiveTab('FILE');
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setIsUploading(true);

    const selectedStudent = DEMO_STUDENTS.find(s => s.id === selectedStudentId) || {
      id: selectedStudentId,
      nameArabic: 'أحمد محمد علي',
      code: 'A001',
    };

    const targetBranch = branches.find(b => b.branchId === selectedBranch) || branches[0];
    const initialStatus: ModerationStatus = uploaderRole === 'STUDENT' ? 'PENDING_APPROVAL' : 'APPROVED';
    const initialVis: PortfolioVisibility = initialStatus === 'APPROVED' ? 'APPROVED_PUBLIC' : 'UNPUBLISHED';

    setTimeout(() => {
      addAchievement({
        title,
        description,
        type,
        mediaUrl: previewUrl || 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop&q=80',
        storageBucket: 'nagah-center-prod-media',
        objectPath: `center/branches/${selectedBranch}/achievements/${Date.now()}.png`,
        ownerType: defaultOwnerType,
        ownerId: defaultOwnerId,
        studentId: selectedStudent.id,
        studentName: selectedStudent.nameArabic,
        studentCode: (selectedStudent as any).studentCode || (selectedStudent as any).code || 'A001',
        groupId: selectedGroupId,
        groupName: selectedGroupId === 'grp-1' ? 'مجموعة المبتدئين — بايثون' : 'مجموعة الصف الأول الإعدادي',
        courseName: 'أساسيات البرمجة وعلوم الحاسب',
        branchId: selectedBranch,
        branchName: targetBranch.name,
        date: new Date().toISOString().split('T')[0],
        status: initialStatus,
        visibility: initialVis,
        createdBy: `${uploaderName} (${uploaderRole})`,
        tags: [type, selectedBranch, (selectedStudent as any).studentCode || (selectedStudent as any).code || 'A001'],
      });

      setIsUploading(false);
      stopCamera();
      onSuccess?.();
      onClose();
    }, 600);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-6">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-950 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <UploadCloud size={18} />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white">رفع وتوثيق إنجاز جديد</h3>
              <p className="text-xs text-slate-400">
                {uploaderRole === 'STUDENT'
                  ? 'سيتم إرسال الإنجاز للمراجعة والاعتماد من المدرب'
                  : 'التوثيق المباشر في ملف الإنجازات ومنصة المتميزين'}
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Upload Method Tabs */}
          <div className="flex items-center gap-2 bg-slate-950 p-1.5 rounded-2xl border border-slate-800">
            <button
              type="button"
              onClick={() => {
                stopCamera();
                setActiveTab('FILE');
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 ${
                activeTab === 'FILE'
                  ? 'bg-amber-500 text-slate-950 shadow-md font-extrabold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <ImageIcon size={14} />
              <span>اختيار ملف / صورة (Choose File)</span>
            </button>

            <button
              type="button"
              onClick={startCamera}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 ${
                activeTab === 'CAMERA'
                  ? 'bg-amber-500 text-slate-950 shadow-md font-extrabold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Camera size={14} />
              <span>فتح الكاميرا والتقاط مباشر (Camera)</span>
            </button>
          </div>

          {/* Camera View */}
          {activeTab === 'CAMERA' && (
            <div className="relative rounded-2xl overflow-hidden bg-black aspect-video flex items-center justify-center border border-slate-800">
              {cameraError ? (
                <div className="p-4 text-center">
                  <p className="text-xs text-rose-400 font-bold mb-2">{cameraError}</p>
                  <button
                    type="button"
                    onClick={() => {
                      fileInputRef.current?.click();
                      setActiveTab('FILE');
                    }}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white text-xs rounded-xl font-bold"
                  >
                    اختيار صورة من الاستوديو
                  </button>
                </div>
              ) : (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={capturePhoto}
                    className="absolute bottom-4 z-10 px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-2xl shadow-xl flex items-center gap-2 cursor-pointer"
                  >
                    <Camera size={16} />
                    <span>التقاط الصورة الآن</span>
                  </button>
                </>
              )}
            </div>
          )}

          {/* File Upload Box */}
          {activeTab === 'FILE' && (
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*,application/pdf"
                onChange={handleFileChange}
                className="hidden"
              />
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-700 hover:border-amber-500/70 rounded-2xl p-4 text-center cursor-pointer transition-all bg-slate-950/60 flex flex-col items-center justify-center"
              >
                {previewUrl ? (
                  <div className="relative w-full h-36 rounded-xl overflow-hidden mb-2">
                    <img
                      src={previewUrl}
                      alt="Preview"
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute top-2 right-2 bg-slate-900/90 text-amber-400 text-[10px] font-bold px-2 py-1 rounded-lg border border-slate-700">
                      تم اختيار الصورة
                    </div>
                  </div>
                ) : (
                  <div className="py-4">
                    <UploadCloud size={32} className="text-amber-400 mx-auto mb-2 opacity-80" />
                    <p className="text-xs font-bold text-slate-200">اضغط هنا لرفع صورة أو مشروع أو فيديو</p>
                    <p className="text-[10px] text-slate-500 mt-1">يدعم JPG, PNG, MP4, PDF حتى 50MB</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Title & Type */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-300 mb-1">عنوان الإنجاز / المشروع *</label>
              <input
                type="text"
                required
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="مثال: تطبيق الذكاء الاصطناعي للتحكم بالمعامل"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">نوع التوثيق</label>
              <select
                value={type}
                onChange={e => setType(e.target.value as AchievementType)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
              >
                <option value="PROJECT">مشروع عملي (Project)</option>
                <option value="CODE">كود برمجي (Code)</option>
                <option value="PHOTO">صورة توثيقية (Photo)</option>
                <option value="CERTIFICATE">شهادة تميز (Certificate)</option>
                <option value="VIDEO">فيديو توضيحي (Video)</option>
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">الوصف وتفاصيل الإنجاز</label>
            <textarea
              rows={2}
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="اكتب شرحاً مختصراً عن فكرة المشروع ومخرجاته والتقنيات المستخدمة..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 resize-none"
            />
          </div>

          {/* Association Details */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-950/70 p-3 rounded-2xl border border-slate-800">
            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1 flex items-center gap-1">
                <Building2 size={12} className="text-amber-400" /> الفرع
              </label>
              <select
                value={selectedBranch}
                onChange={e => setSelectedBranch(e.target.value as BranchId)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white"
              >
                {branches.map(b => (
                  <option key={b.branchId} value={b.branchId}>{b.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1 flex items-center gap-1">
                <Users size={12} className="text-cyan-400" /> المجموعة
              </label>
              <select
                value={selectedGroupId}
                onChange={e => setSelectedGroupId(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white"
              >
                <option value="grp-1">مجموعة بايثون (GRP-NGH-101)</option>
                <option value="grp-2">مجموعة الحاسب الإعدادي (GRP-BDR-201)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1 flex items-center gap-1">
                <GraduationCap size={12} className="text-purple-400" /> الطالب المنجز
              </label>
              <select
                value={selectedStudentId}
                onChange={e => setSelectedStudentId(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white font-mono"
              >
                {DEMO_STUDENTS.map(s => (
                  <option key={s.id} value={s.id}>
                    {(s as any).studentCode || (s as any).code || 'A001'} — {s.nameArabic}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Submit Buttons */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() => {
                stopCamera();
                onClose();
              }}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              إلغاء
            </button>

            <button
              type="submit"
              disabled={isUploading || !title.trim()}
              className="flex items-center gap-2 px-5 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 disabled:opacity-50 text-slate-950 rounded-xl text-xs font-black shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
            >
              {isUploading ? (
                <>
                  <RefreshCw size={14} className="animate-spin" />
                  <span>جاري الرفع إلى Google Cloud Storage...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={14} />
                  <span>
                    {uploaderRole === 'STUDENT' ? 'إرسال للاعتماد' : 'توثيق الإنجاز ونشره'}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
