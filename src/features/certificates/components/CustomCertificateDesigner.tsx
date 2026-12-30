import React, { useState, useRef, useEffect } from 'react';
import { Upload, Move, Type, Palette, Save, Plus, Image as ImageIcon, Download, Check, Settings, Trash2, QrCode } from 'lucide-react';
import { useToast } from '../../../core/notifications/ToastContext';
import { useCenterProfile } from '../../../core/profile/CenterProfileContext';

interface CertElement {
  id: string;
  type: 'TEXT' | 'IMAGE' | 'QR';
  label: string;
  value: string;
  x: number;
  y: number;
  fontSize?: number;
  color?: string;
  fontFamily?: string;
  width?: number;
  height?: number;
}

export const CustomCertificateDesigner: React.FC = () => {
  const { profileData } = useCenterProfile();
  const { showToast } = useToast();
  const containerRef = useRef<HTMLDivElement>(null);
  
  const [backgroundUrl, setBackgroundUrl] = useState<string | null>(null);
  const [backgroundColor, setBackgroundColor] = useState<string>('#ffffff');
  
  const [elements, setElements] = useState<CertElement[]>([
    { id: 'el-name', type: 'TEXT', label: 'اسم المتدرب', value: 'أحمد محمد العلي', x: 50, y: 40, fontSize: 32, color: '#000000', fontFamily: 'Arial' },
    { id: 'el-course', type: 'TEXT', label: 'اسم الدورة', value: 'دبلوم البرمجة المتقدمة', x: 50, y: 55, fontSize: 24, color: '#333333', fontFamily: 'Arial' },
    { id: 'el-date', type: 'TEXT', label: 'التاريخ', value: '2026/08/29', x: 20, y: 80, fontSize: 16, color: '#666666', fontFamily: 'Arial' },
    { id: 'el-qr', type: 'QR', label: 'كود التحقق QR', value: 'QR_CODE_DATA', x: 80, y: 80, width: 80, height: 80 }
  ]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  // File Upload
  const handleBgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setBackgroundUrl(event.target?.result as string);
        showToast('تم رفع خلفية الشهادة بنجاح');
      };
      reader.readAsDataURL(e.target.files[0]);
    }
  };

  // Dragging logic
  const handlePointerDown = (e: React.PointerEvent, id: string) => {
    setSelectedId(id);
    setDraggingId(id);
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!draggingId || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    
    setElements(prev => prev.map(el => 
      el.id === draggingId ? { ...el, x: Math.max(0, Math.min(100, x)), y: Math.max(0, Math.min(100, y)) } : el
    ));
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    setDraggingId(null);
    (e.target as HTMLElement).releasePointerCapture(e.pointerId);
  };

  // Update selected element
  const updateSelected = (updates: Partial<CertElement>) => {
    if (!selectedId) return;
    setElements(prev => prev.map(el => el.id === selectedId ? { ...el, ...updates } : el));
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6">
      {/* Canvas Area */}
      <div className="flex-1 bg-slate-900/50 rounded-xl border border-slate-800 p-4 overflow-hidden flex flex-col">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Palette className="w-5 h-5 text-violet-400" />
            منصة تصميم الشهادات (سحب وإفلات)
          </h2>
          <div className="flex gap-2">
            <label className="cursor-pointer bg-slate-800 hover:bg-slate-700 text-white text-xs px-3 py-1.5 rounded-lg border border-slate-700 flex items-center gap-2 transition-colors">
              <Upload className="w-4 h-4" />
              رفع خلفية فارغة
              <input type="file" accept="image/*" className="hidden" onChange={handleBgUpload} />
            </label>
            <button className="bg-violet-600 hover:bg-violet-500 text-white text-xs px-3 py-1.5 rounded-lg flex items-center gap-2 transition-colors">
              <Save className="w-4 h-4" />
              حفظ التصميم
            </button>
          </div>
        </div>

        <div className="relative w-full aspect-[1.414/1] bg-slate-800 rounded-lg overflow-hidden border-2 border-dashed border-slate-600 select-none shadow-2xl" ref={containerRef} style={{ backgroundColor }}>
          {backgroundUrl && (
            <img src={backgroundUrl} alt="Background" className="absolute inset-0 w-full h-full object-cover pointer-events-none" />
          )}
          
          {!backgroundUrl && (
            <div className="absolute inset-0 flex items-center justify-center text-slate-500 flex-col gap-2 pointer-events-none">
              <ImageIcon className="w-12 h-12 opacity-50" />
              <span>ارفع صورة خلفية الشهادة للبدء</span>
            </div>
          )}

          {/* Draggable Elements */}
          {elements.map(el => (
            <div
              key={el.id}
              onPointerDown={(e) => handlePointerDown(e, el.id)}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              className={`absolute cursor-move -translate-x-1/2 -translate-y-1/2 p-1 border-2 ${selectedId === el.id ? 'border-violet-500 bg-violet-500/10' : 'border-transparent hover:border-slate-500/50'}`}
              style={{
                left: `${el.x}%`,
                top: `${el.y}%`,
                color: el.color || '#000',
                fontSize: `${(el.fontSize || 16) / 4}vw`, // responsive font size simulation
                fontFamily: el.fontFamily,
                whiteSpace: 'nowrap'
              }}
            >
              {el.type === 'TEXT' ? (
                <div className="font-bold drop-shadow-sm">{el.value}</div>
              ) : el.type === 'QR' ? (
                <div className="bg-white p-1 shadow-sm" style={{ width: el.width, height: el.height }}>
                  <QrCode className="w-full h-full text-slate-900" />
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </div>

      {/* Settings Panel */}
      <div className="w-full lg:w-80 bg-slate-900/80 rounded-xl border border-slate-800 p-4 space-y-6">
        <div>
          <h3 className="text-white font-bold mb-3 flex items-center gap-2">
            <Settings className="w-4 h-4 text-amber-400" />
            خصائص الحقل المحدد
          </h3>
          {selectedId ? (
            <div className="space-y-4">
              {(() => {
                const sel = elements.find(e => e.id === selectedId);
                if (!sel) return null;
                return (
                  <>
                    <div className="bg-slate-800/50 p-2 rounded text-xs text-slate-300 font-mono">
                      الحقل: {sel.label}
                    </div>
                    {sel.type === 'TEXT' && (
                      <>
                        <div className="space-y-1">
                          <label className="text-xs text-slate-400">النص التجريبي</label>
                          <input type="text" value={sel.value} onChange={e => updateSelected({ value: e.target.value })} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-white text-sm" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs text-slate-400">حجم الخط</label>
                          <input type="range" min="10" max="120" value={sel.fontSize} onChange={e => updateSelected({ fontSize: parseInt(e.target.value) })} className="w-full" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs text-slate-400">لون النص</label>
                          <input type="color" value={sel.color} onChange={e => updateSelected({ color: e.target.value })} className="w-full h-8 bg-transparent cursor-pointer rounded" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs text-slate-400">نوع الخط</label>
                          <select value={sel.fontFamily} onChange={e => updateSelected({ fontFamily: e.target.value })} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-white text-sm">
                            <option value="Arial">Arial</option>
                            <option value="Tahoma">Tahoma</option>
                            <option value="'Courier New', Courier, monospace">Courier</option>
                            <option value="'Times New Roman', Times, serif">Times New Roman</option>
                            <option value="'Cairo', sans-serif">Cairo (عربي)</option>
                            <option value="'Tajawal', sans-serif">Tajawal (عربي)</option>
                          </select>
                        </div>
                      </>
                    )}
                    {sel.type === 'QR' && (
                      <div className="space-y-1">
                        <label className="text-xs text-slate-400">حجم الباركود (العرض والطول)</label>
                        <input type="range" min="40" max="200" value={sel.width} onChange={e => updateSelected({ width: parseInt(e.target.value), height: parseInt(e.target.value) })} className="w-full" />
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          ) : (
            <div className="text-sm text-slate-500 text-center py-8">
              انقر على أي حقل في الشهادة لتعديل خصائصه
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-slate-800 space-y-3">
          <h3 className="text-white font-bold mb-3">إضافة حقول جديدة</h3>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => setElements([...elements, { id: `el-${Date.now()}`, type: 'TEXT', label: 'حقل نصي', value: 'نص جديد', x: 50, y: 50, fontSize: 24, color: '#000', fontFamily: 'Arial' }])} className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs py-2 rounded-lg flex items-center justify-center gap-1">
              <Type className="w-3 h-3" /> نص
            </button>
            <button onClick={() => setElements([...elements, { id: `el-qr-${Date.now()}`, type: 'QR', label: 'كود QR', value: 'QR_DATA', x: 50, y: 50, width: 80, height: 80 }])} className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs py-2 rounded-lg flex items-center justify-center gap-1">
              <QrCode className="w-3 h-3" /> QR
            </button>
          </div>
          <div className="space-y-1 mt-4">
             <label className="text-xs text-slate-400">لون الخلفية (في حال عدم رفع صورة)</label>
             <input type="color" value={backgroundColor} onChange={e => setBackgroundColor(e.target.value)} className="w-full h-8 bg-transparent cursor-pointer rounded" />
          </div>
        </div>
        <div className="pt-4 border-t border-slate-800 space-y-3">
          <h3 className="text-white font-bold mb-3 flex items-center gap-2">
            <Plus className="w-4 h-4 text-emerald-400" />
            إصدار الشهادة
          </h3>
          <div className="space-y-2">
            <input type="text" placeholder="أدخل اسم المتدرب يدوياً..." className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm" />
            <button onClick={() => showToast('تم إصدار الشهادة بنجاح!')} className="w-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs py-2 rounded-lg font-bold flex items-center justify-center gap-2">
              <Check className="w-4 h-4" /> إصدار فوري
            </button>
          </div>
          <div className="relative flex items-center py-2">
            <div className="flex-grow border-t border-slate-800"></div>
            <span className="flex-shrink-0 mx-4 text-slate-500 text-xs">أو</span>
            <div className="flex-grow border-t border-slate-800"></div>
          </div>
          <select className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm">
            <option value="">-- استيراد مجموعة / دورة --</option>
            <option value="course-1">دورة الذكاء الاصطناعي (12 متدرب)</option>
            <option value="course-2">دورة البرمجة المتقدمة (8 متدربين)</option>
          </select>
          <button onClick={() => showToast('تم بدء عملية الإصدار الجماعي')} className="w-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs py-2 rounded-lg font-bold flex items-center justify-center gap-2">
            <Download className="w-4 h-4" /> إصدار جماعي للمجموعة
          </button>
        </div>
      </div>
    </div>
  );
};
