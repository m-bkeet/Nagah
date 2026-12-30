import React, { useState } from 'react';
import { 
  FolderGit2, 
  UploadCloud, 
  FileText, 
  Video, 
  Link2, 
  Download, 
  ExternalLink, 
  Copy, 
  Check, 
  Radio, 
  Sparkles, 
  Layers, 
  Plus,
  Trash2
} from 'lucide-react';
import { useToast } from '../../../core/notifications/ToastContext';

interface CourseMaterialItem {
  id: string;
  unitName: string;
  title: string;
  fileType: 'PDF' | 'PPT' | 'WORD' | 'ZIP' | 'VIDEO' | 'LINK';
  fileSize: string;
  uploadDate: string;
  downloadsCount: number;
}

interface VirtualMeetingLink {
  id: string;
  title: string;
  platform: 'GOOGLE_MEET' | 'ZOOM';
  meetingUrl: string;
  schedule: string;
  isActive: boolean;
}

export const TrainerMaterialsLmsTab: React.FC = () => {
  const { showToast, celebrate, success } = useToast();

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedUnitFilter, setSelectedUnitFilter] = useState('ALL');

  // Materials List
  const [materials, setMaterials] = useState<CourseMaterialItem[]>([
    {
      id: 'mat-1',
      unitName: 'الوحدة 01: أساسيات الخوارزميات وتراكيب بايثون',
      title: 'مذكرة شرح هياكل البيانات والمصفوفات (PDF)',
      fileType: 'PDF',
      fileSize: '4.2 MB',
      uploadDate: '2026-08-15',
      downloadsCount: 38
    },
    {
      id: 'mat-2',
      unitName: 'الوحدة 01: أساسيات الخوارزميات وتراكيب بايثون',
      title: 'عرض تقديمي: الشروط والحلقات التكرارية (PowerPoint)',
      fileType: 'PPT',
      fileSize: '12.8 MB',
      uploadDate: '2026-08-18',
      downloadsCount: 29
    },
    {
      id: 'mat-3',
      unitName: 'الوحدة 02: الدوال والمكتبات القياسية',
      title: 'حزمة كود البداية والمشاريع التطبيقية (ZIP Starter Pack)',
      fileType: 'ZIP',
      fileSize: '18.4 MB',
      uploadDate: '2026-08-22',
      downloadsCount: 45
    },
    {
      id: 'mat-4',
      unitName: 'الوحدة 03: واجهات المستخدم الرسومية',
      title: 'تسجيل فيديو المحاضرة المعملية: بناء واجهات Tkinter',
      fileType: 'VIDEO',
      fileSize: '240 MB',
      uploadDate: '2026-08-25',
      downloadsCount: 52
    }
  ]);

  // Virtual Classroom Links
  const [virtualLinks, setVirtualLinks] = useState<VirtualMeetingLink[]>([
    {
      id: 'meet-1',
      title: 'غرفة البث المباشر والمحاضرات التفاعلية (Google Meet)',
      platform: 'GOOGLE_MEET',
      meetingUrl: 'https://meet.google.com/nag-ahpy-lab',
      schedule: 'كل سبت وإثنين (10:00 ص)',
      isActive: true
    },
    {
      id: 'meet-2',
      title: 'قاعة ورش العمل الإضافية ودعم المشاريع (Zoom)',
      platform: 'ZOOM',
      meetingUrl: 'https://zoom.us/j/98765432100',
      schedule: 'الخميس (06:00 م)',
      isActive: false
    }
  ]);

  const handleCopyLink = (id: string, url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    success('📋 تم نسخ رابط الغرفة الافتراضية بنجاح!');
    setTimeout(() => setCopiedId(null), 2500);
  };

  const handleSimulateUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      setIsUploading(true);

      setTimeout(() => {
        const newMat: CourseMaterialItem = {
          id: `mat-${Date.now()}`,
          unitName: 'الوحدة 03: واجهات المستخدم الرسومية',
          title: file.name,
          fileType: file.name.endsWith('.pdf') ? 'PDF' : file.name.endsWith('.zip') ? 'ZIP' : 'WORD',
          fileSize: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
          uploadDate: new Date().toISOString().slice(0, 10),
          downloadsCount: 0
        };
        setMaterials(prev => [newMat, ...prev]);
        setIsUploading(false);
        celebrate('📁 تم رفع المادة العلمية وإتاحتها لجميع طلاب المجموعة بنجاح!');
      }, 800);
    }
  };

  const filteredMaterials = selectedUnitFilter === 'ALL'
    ? materials
    : materials.filter(m => m.unitName.includes(selectedUnitFilter));

  return (
    <div className="space-y-6">
      
      {/* Header & Storage Quota */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-black text-white flex items-center gap-2">
            <FolderGit2 className="w-5 h-5 text-indigo-400" />
            <span>مستودع الحقائب والمواد العلمية (Course Materials & LMS)</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            رفع المذكرات والعروض التقديمية، وإدارة روابط البث المباشر (Zoom / Meet)
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer shadow-lg shadow-indigo-600/30 transition-all">
            <UploadCloud className="w-4 h-4" />
            <span>{isUploading ? 'جارٍ الرفع...' : 'رفع مادة علمية جديدة +'}</span>
            <input
              type="file"
              onChange={handleSimulateUpload}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Virtual Live Classroom Links Section */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-6 space-y-4 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
            <Radio className="w-4 h-4 animate-pulse" />
            <span>قاعات التدريب الافتراضية المعتمدة (Live Virtual Classes)</span>
          </div>
          <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30 font-bold">
            جاهزة للبث المباشر
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {virtualLinks.map(link => (
            <div 
              key={link.id}
              className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                  link.platform === 'GOOGLE_MEET' ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30' : 'bg-blue-500/10 text-blue-300 border border-blue-500/30'
                }`}>
                  {link.platform}
                </span>
                <span className="text-[11px] text-slate-400">{link.schedule}</span>
              </div>

              <h4 className="text-xs font-bold text-white">{link.title}</h4>
              
              <div className="p-2.5 bg-slate-900 rounded-xl border border-slate-800 flex items-center justify-between text-xs font-mono text-indigo-300">
                <span className="truncate max-w-[200px]">{link.meetingUrl}</span>
                <button
                  onClick={() => handleCopyLink(link.id, link.meetingUrl)}
                  className="text-slate-400 hover:text-white p-1 cursor-pointer"
                  title="نسخ الرابط"
                >
                  {copiedId === link.id ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <a
                  href={link.meetingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>بدء جلسة البث المباشر</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Materials Repository Filter & Cards */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h4 className="text-sm font-black text-white">المذكرات والملفات التعليمية المرفوعة ({filteredMaterials.length}):</h4>
          
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {[
              { id: 'ALL', label: 'الكل' },
              { id: 'الوحدة 01', label: 'الوحدة 01' },
              { id: 'الوحدة 02', label: 'الوحدة 02' },
              { id: 'الوحدة 03', label: 'الوحدة 03' }
            ].map(f => (
              <button
                key={f.id}
                onClick={() => setSelectedUnitFilter(f.id)}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  selectedUnitFilter === f.id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredMaterials.map(mat => (
            <div
              key={mat.id}
              className="p-5 bg-slate-900/90 border border-slate-800 hover:border-indigo-500/40 rounded-3xl space-y-3 shadow-xl transition-all"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="px-2 py-0.5 rounded-lg bg-indigo-500/10 text-indigo-300 font-mono text-[10px] font-bold border border-indigo-500/30">
                  {mat.fileType}
                </span>
                <span className="text-[10px] text-slate-400 font-mono">تاريخ الرفع: {mat.uploadDate}</span>
              </div>

              <div>
                <span className="text-[10px] text-slate-400 block">{mat.unitName}</span>
                <h5 className="text-xs sm:text-sm font-bold text-white mt-0.5">{mat.title}</h5>
              </div>

              <div className="flex items-center justify-between border-t border-slate-800/80 pt-3 text-xs text-slate-400">
                <span className="font-mono text-[11px]">{mat.fileSize} • {mat.downloadsCount} تحميلة</span>
                
                <button
                  onClick={() => showToast('📥 تم بدء تحميل الملف التعليمي', 'info')}
                  className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-amber-400" />
                  <span>تحميل الملف</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};
