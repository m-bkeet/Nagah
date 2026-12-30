import React, { useState, useRef } from 'react';
import { ZoomIn, Eye, Sparkles, Laptop, Lock, Unlock, RefreshCw, Share2 } from 'lucide-react';
import { LabDevice } from '../types/deviceTypes';

interface MagnifierInspectionViewProps {
  device: LabDevice;
  allDevices: LabDevice[];
  onSelectDevice: (deviceId: string) => void;
  onTriggerActionNotice: (msg: string) => void;
}

export const MagnifierInspectionView: React.FC<MagnifierInspectionViewProps> = ({
  device,
  allDevices,
  onSelectDevice,
  onTriggerActionNotice
}) => {
  const [isMagnifierActive, setIsMagnifierActive] = useState<boolean>(true);
  const [magnifierZoom, setMagnifierZoom] = useState<number>(2.5);
  const [magnifierPos, setMagnifierPos] = useState<{ x: number; y: number }>({ x: 200, y: 140 });
  const screenRef = useRef<HTMLDivElement>(null);

  const handleMouseMoveOverScreen = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isMagnifierActive || !screenRef.current) return;
    const rect = screenRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setMagnifierPos({ x, y });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 font-sans" dir="rtl">
      {/* Main Inspection Screen */}
      <div className="lg:col-span-2 bg-[#0f172a] p-5 rounded-2xl border border-slate-800 shadow-2xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <ZoomIn size={20} className="text-amber-400" />
            <div>
              <h2 className="text-sm font-black text-white">
                فحص شاشة الطالب بالعدسة المكبرة الخفية (Silent Magnifier):
              </h2>
              <span className="text-xs font-mono text-purple-300">{device.name} ({device.id})</span>
            </div>
          </div>

          {/* Zoom Level Switcher */}
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-slate-900 rounded-xl border border-slate-800 p-1">
              <span className="text-[10px] text-slate-400 px-2 font-bold">مستوى التكبير:</span>
              {[2, 2.5, 3].map((z) => (
                <button
                  key={z}
                  onClick={() => setMagnifierZoom(z)}
                  className={`px-2.5 py-1 text-xs font-mono font-black rounded-lg transition-colors ${
                    magnifierZoom === z
                      ? 'bg-amber-500 text-slate-950 font-black shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {z}x
                </button>
              ))}
            </div>

            <button
              onClick={() => setIsMagnifierActive(!isMagnifierActive)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                isMagnifierActive
                  ? 'bg-amber-500 text-slate-950 font-black shadow-lg shadow-amber-950/40'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Eye size={14} />
              <span>{isMagnifierActive ? 'العدسة نشطة' : 'تفعيل العدسة'}</span>
            </button>
          </div>
        </div>

        {/* Feature Banner */}
        <div className="p-3 bg-amber-950/40 border border-amber-800/60 rounded-xl text-amber-200 text-xs flex items-center gap-2.5">
          <Sparkles size={18} className="text-amber-400 shrink-0" />
          <span>
            <strong>عدسة الفحص المستقلة:</strong> حرك الماوس فوق كود الطالب لتكبير الحروف والأخطاء البرمجية بوضوح تام دون أن يظهر ذلك على شاشة الطالب المحلية إطلاقاً.
          </span>
        </div>

        {/* Screen Canvas Area */}
        <div
          ref={screenRef}
          onMouseMove={handleMouseMoveOverScreen}
          className="p-6 bg-slate-950 rounded-2xl relative min-h-[380px] border border-slate-800 overflow-hidden cursor-crosshair select-none text-left font-mono text-xs text-slate-300"
          dir="ltr"
        >
          {/* Windows IDE UI Preview */}
          <div className="flex items-center justify-between text-slate-500 border-b border-slate-800 pb-2 text-[11px]">
            <span>c:\nagah_academy\projects\{device.currentStudent?.studentCode || 'student'}_exercise.py</span>
            <span className="text-amber-400">{device.ipAddress}</span>
          </div>

          <div className="my-4 space-y-1.5 text-emerald-400 leading-relaxed">
            <p><span className="text-purple-400"># Nagah Windows Agent Inspection Feed</span></p>
            <p><span className="text-purple-400">import</span> tensorflow <span className="text-purple-400">as</span> tf</p>
            <p><span className="text-purple-400">from</span> nagah_ai.models <span className="text-purple-400">import</span> DeepVisionModel</p>
            <br />
            <p><span className="text-purple-400">def</span> <span className="text-amber-300">evaluate_student_algorithm</span>(dataset):</p>
            <p className="pl-4">model = DeepVisionModel(layers=<span className="text-amber-400">128</span>, activation=<span className="text-sky-300">'relu'</span>)</p>
            <p className="pl-4">results = model.fit(dataset, epochs=<span className="text-amber-400">50</span>, batch_size=<span className="text-amber-400">32</span>)</p>
            <p className="pl-4"><span className="text-purple-400">if</span> results.accuracy &gt;= <span className="text-amber-400">0.95</span>:</p>
            <p className="pl-8"><span className="text-sky-300">print</span>(<span className="text-amber-300">"✓ Certificate Requirements Met!"</span>)</p>
            <p className="pl-8"><span className="text-purple-400">return</span> <span className="text-amber-400">True</span></p>
          </div>

          {/* Floating Circular Magnifier Lens */}
          {isMagnifierActive && (
            <div
              style={{
                left: `${magnifierPos.x - 80}px`,
                top: `${magnifierPos.y - 80}px`,
              }}
              className="absolute w-44 h-44 rounded-full border-2 border-amber-400 bg-slate-900/95 shadow-2xl pointer-events-none flex flex-col items-center justify-center p-3 text-center overflow-hidden ring-4 ring-amber-400/20 z-30"
            >
              <span className="text-[9px] font-black text-amber-300 block mb-1">عدسة مكبرة ({magnifierZoom}x)</span>
              <p className="text-[13px] font-mono text-emerald-300 font-black">
                results.accuracy &gt;= 0.95
              </p>
              <span className="text-[8px] text-slate-400 mt-1">Silent Inspection Lens</span>
            </div>
          )}
        </div>
      </div>

      {/* Device Selector Side Column */}
      <div className="space-y-4">
        <div className="bg-[#0f172a] p-4 rounded-2xl border border-slate-800 shadow-xl space-y-3">
          <h3 className="text-xs font-black text-white flex items-center gap-2">
            <Laptop size={16} className="text-purple-400" />
            <span>اختر جهاز الطالب للفحص:</span>
          </h3>

          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {allDevices.map((d) => (
              <button
                key={d.id}
                onClick={() => onSelectDevice(d.id)}
                className={`w-full p-2.5 rounded-xl border text-right transition-all cursor-pointer flex items-center justify-between text-xs ${
                  device.id === d.id
                    ? 'bg-purple-950/80 border-purple-500 text-white font-bold'
                    : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <div className="truncate">
                  <span className="block font-bold">{d.name}</span>
                  {d.currentStudent && (
                    <span className="text-[10px] text-amber-300 font-mono">
                      {d.currentStudent.studentCode} - {d.currentStudent.studentName}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-mono text-slate-400">{d.ipAddress}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Direct Screen Commands */}
        <div className="bg-[#0f172a] p-4 rounded-2xl border border-slate-800 shadow-xl space-y-3">
          <h3 className="text-xs font-black text-white">أوامر التحكم الفوري بالشاشة:</h3>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              onClick={() => onTriggerActionNotice(`🔒 تم قفل شاشة ${device.name}`)}
              className="p-2.5 bg-slate-900 hover:bg-slate-800 text-amber-300 rounded-xl border border-slate-800 font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Lock size={14} /> قفل الشاشة
            </button>
            <button
              onClick={() => onTriggerActionNotice(`🔓 تم فتح شاشة ${device.name}`)}
              className="p-2.5 bg-slate-900 hover:bg-slate-800 text-emerald-300 rounded-xl border border-slate-800 font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Unlock size={14} /> فتح الشاشة
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
