// ============================================================================
// Nagah Smart AI Voice Amplifier - Smart Audio Panel (Modal / UI)
// Fully featured professional panel matching Nagah design standards
// ============================================================================

import React, { useState, useEffect, useRef } from 'react';
import { 
  Mic, 
  Volume2, 
  VolumeX, 
  Shield, 
  ShieldCheck, 
  Activity, 
  Radio, 
  Settings, 
  RefreshCw, 
  CheckCircle2, 
  AlertTriangle, 
  X, 
  Laptop, 
  Sliders, 
  Cpu, 
  Wifi, 
  Play, 
  Square,
  Zap,
  Check
} from 'lucide-react';
import { smartAudioEngine, AudioEngineOptions } from './SmartAudioEngine';
import { AudioDeviceManager, AudioDeviceInfo } from './AudioDeviceManager';
import { AudioCalibration, CalibrationStep } from './AudioCalibration';
import { ClassroomAudioRouter, StudentWorkstationAudio } from './ClassroomAudioRouter';
import { FeedbackStatus } from './FeedbackDetector';
import { useToast } from '../../core/notifications/ToastContext';

interface SmartAudioPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onStateChange?: (isActive: boolean) => void;
}

export const SmartAudioPanel: React.FC<SmartAudioPanelProps> = ({ isOpen, onClose, onStateChange }) => {
  const { celebrate, success, error, info } = useToast();

  // Engine state
  const [isActive, setIsActive] = useState(false);
  const [mode, setMode] = useState<'CLASSROOM' | 'ONLINE'>('CLASSROOM');
  const [isAdvanced, setIsAdvanced] = useState(false);

  // Devices state
  const [inputs, setInputs] = useState<AudioDeviceInfo[]>([]);
  const [outputs, setOutputs] = useState<AudioDeviceInfo[]>([]);
  const [selectedMicId, setSelectedMicId] = useState<string>('');
  const [selectedOutputId, setSelectedOutputId] = useState<string>('');

  // Audio settings
  const [volume, setVolume] = useState<number>(1.2);
  const [aiProtection, setAiProtection] = useState<boolean>(true);
  const [echoCancellation, setEchoCancellation] = useState<boolean>(true);
  const [noiseSuppression, setNoiseSuppression] = useState<boolean>(true);
  const [autoGainControl, setAutoGainControl] = useState<boolean>(true);
  const [voiceEnhancement, setVoiceEnhancement] = useState<boolean>(true);
  const [limiter, setLimiter] = useState<boolean>(true);

  // Metrics state
  const [rmsLevel, setRmsLevel] = useState<number>(0);
  const [feedbackStatus, setFeedbackStatus] = useState<FeedbackStatus>('CLEAN');
  const [latency, setLatency] = useState<number | null>(null);

  // Calibration state
  const [calibrationStep, setCalibrationStep] = useState<CalibrationStep | null>(null);
  const [calibrationMsg, setCalibrationMsg] = useState<string>('');

  // Classroom workstations
  const [workstations, setWorkstations] = useState<StudentWorkstationAudio[]>([]);
  const [isMuteAll, setIsMuteAll] = useState<boolean>(false);

  // Load devices on open
  useEffect(() => {
    if (isOpen) {
      AudioDeviceManager.requestPermissionAndEnumerate().then(({ inputs, outputs }) => {
        setInputs(inputs);
        setOutputs(outputs);
        if (inputs.length > 0 && !selectedMicId) {
          setSelectedMicId(inputs[0].deviceId);
        }
        if (outputs.length > 0 && !selectedOutputId) {
          setSelectedOutputId(outputs[0].deviceId);
        }
      });

      ClassroomAudioRouter.fetchWorkstations().then(setWorkstations);
    }
  }, [isOpen]);

  // Handle Start / Stop Amplifier
  const handleToggleEngine = async () => {
    if (isActive) {
      smartAudioEngine.stop();
      setIsActive(false);
      onStateChange?.(false);
      info('تم إيقاف مكبر الصوت الذكي مؤقتاً');
    } else {
      try {
        const options: AudioEngineOptions = {
          deviceId: selectedMicId,
          outputDeviceId: selectedOutputId,
          echoCancellation,
          noiseSuppression,
          autoGainControl,
          voiceEnhancement,
          limiter,
          volume,
          mode,
        };

        await smartAudioEngine.start(options, (metrics) => {
          setRmsLevel(metrics.rms);
          setFeedbackStatus(metrics.status);
          setLatency(metrics.latency);
        });

        setIsActive(true);
        onStateChange?.(true);
        celebrate('🎙️ مكبر الصوت الذكي يعمل بكفاءة عالية (Active & Protected)');
      } catch (err: any) {
        error('فشل تشغيل مكبر الصوت: ' + (err.message || 'تأكد من السماح للميكروفون'));
      }
    }
  };

  // Handle Emergency Mute All
  const handleEmergencyMute = async () => {
    const nextMute = !isMuteAll;
    setIsMuteAll(nextMute);
    if (nextMute) {
      smartAudioEngine.setVolume(0);
      await ClassroomAudioRouter.broadcastAudioCommand('MUTE_ALL');
      error('🔇 تم تفعيل كتم الطوارئ الشامل على أجهزة المعمل والمخرج المحلي!');
    } else {
      smartAudioEngine.setVolume(volume);
      await ClassroomAudioRouter.broadcastAudioCommand('UNMUTE_ALL');
      success('🔊 تم إلغاء كتم الطوارئ وعودة الصوت طبيعياً');
    }
  };

  // Run Calibration Wizard Step
  const handleRunCalibration = async (step: CalibrationStep) => {
    setCalibrationStep(step);
    setCalibrationMsg('جاري الاختبار والمعايرة...');
    const result = await AudioCalibration.runStep(step, selectedMicId);
    setCalibrationMsg(result.message);
    if (result.success && step < 5) {
      setTimeout(() => {
        handleRunCalibration((step + 1) as CalibrationStep);
      }, 1000);
    } else if (result.success && step === 5) {
      celebrate('🎙️ Audio System Ready - تمت المعايرة بنجاح تام');
    }
  };

  if (!isOpen) return null;

  // Render audio level bar
  const renderLevelBars = (rms: number) => {
    const totalBars = 12;
    const activeBars = Math.round((rms / 100) * totalBars);
    return (
      <div className="flex items-center gap-1 font-mono text-xs" dir="ltr">
        {Array.from({ length: totalBars }).map((_, i) => (
          <span
            key={i}
            className={`w-1.5 h-3.5 rounded-xs transition-all ${
              i < activeBars
                ? i > 9
                  ? 'bg-rose-500 animate-pulse'
                  : i > 7
                  ? 'bg-amber-400'
                  : 'bg-emerald-400'
                : 'bg-slate-800'
            }`}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6" dir="rtl">
      <div className="bg-[#0b1329] border border-slate-700/80 w-full max-w-4xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* PANEL HEADER */}
        <div className="px-6 py-4 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-2xl font-black shadow-lg ${isActive ? 'bg-emerald-500 text-slate-950 animate-pulse' : 'bg-indigo-600 text-white'}`}>
              <Mic className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black text-white">مكبر الصوت الذكي للمدرب</h2>
                <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold border ${isActive ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : 'bg-slate-800 text-slate-400 border-slate-700'}`}>
                  {isActive ? 'ACTIVE (يعمل)' : 'OFF (متوقف)'}
                </span>
              </div>
              <p className="text-xs text-slate-400">معالجة الصوت الحية (AEC, Noise Suppression, Feedback Protection, Limiter)</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsAdvanced(!isAdvanced)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${isAdvanced ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>{isAdvanced ? 'الوضع المتقدم' : 'الوضع الأساسي'}</span>
            </button>
            <button onClick={onClose} className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PANEL BODY */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-200">
          
          {/* HERO STATUS & POWER BAR */}
          <div className="bg-gradient-to-br from-indigo-950/40 via-[#121b2f] to-slate-900 p-5 rounded-2xl border border-indigo-500/30 shadow-xl flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex flex-col gap-1">
                <span className="text-xs text-slate-400 font-bold">حالة الصدى والحماية (Feedback):</span>
                <div className="flex items-center gap-2">
                  <span className={`px-3 py-1 rounded-xl text-xs font-extrabold flex items-center gap-1.5 border ${
                    feedbackStatus === 'CLEAN' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' :
                    feedbackStatus === 'RISK' ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' :
                    'bg-rose-500/20 text-rose-300 border-rose-500/40 animate-bounce'
                  }`}>
                    {feedbackStatus === 'CLEAN' && <>🟢 Clean (نقي ومستقر)</>}
                    {feedbackStatus === 'RISK' && <>🟡 Feedback Risk (تحذير صدى)</>}
                    {feedbackStatus === 'DETECTED' && <>🔴 Feedback Detected (تم تقليل الكسب تلقائياً)</>}
                  </span>
                </div>
              </div>

              <div className="hidden sm:flex flex-col gap-1 border-r border-slate-800 pr-4">
                <span className="text-xs text-slate-400 font-bold">مستوى الإشارة الحية:</span>
                {renderLevelBars(rmsLevel)}
              </div>
            </div>

            <div className="flex items-center gap-3 w-full md:w-auto">
              <button
                onClick={handleEmergencyMute}
                className={`flex-1 md:flex-none px-4 py-3 rounded-xl font-black text-xs shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  isMuteAll ? 'bg-rose-600 text-white animate-pulse' : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                }`}
              >
                <VolumeX className="w-4 h-4 text-rose-400" />
                <span>{isMuteAll ? 'إلغاء كتم الطوارئ' : '🔇 MUTE ALL'}</span>
              </button>

              <button
                onClick={handleToggleEngine}
                className={`flex-1 md:flex-none px-6 py-3 rounded-xl font-black text-xs shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  isActive ? 'bg-rose-600 hover:bg-rose-500 text-white' : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                }`}
              >
                {isActive ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isActive ? 'إيقاف مكبر الصوت' : 'تشغيل مكبر الصوت الذكي'}</span>
              </button>
            </div>
          </div>

          {/* GRID CONFIGURATION */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* COLUMN 1: HARDWARE & DEVICES */}
            <div className="space-y-4">
              <div className="bg-slate-900/80 p-4 rounded-2xl border border-slate-800 space-y-4">
                <h3 className="text-sm font-black text-amber-400 flex items-center gap-2">
                  <Mic className="w-4 h-4" />
                  <span>مصدر الصوت (Microphone Input)</span>
                </h3>

                <div className="space-y-2">
                  <label className="text-xs text-slate-400">اختر ميكروفون المدرب الحقيقي:</label>
                  <select
                    value={selectedMicId}
                    onChange={(e) => setSelectedMicId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500 font-medium"
                  >
                    {inputs.length === 0 ? (
                      <option value="">جاري اكتشاف الأجهزة الحقيقية...</option>
                    ) : (
                      inputs.map((mic) => (
                        <option key={mic.deviceId} value={mic.deviceId}>
                          {AudioDeviceManager.categorizeMicName(mic.label)}: {mic.label}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="space-y-2 pt-2">
                  <label className="text-xs text-slate-400">جهاز الإخراج (Audio Output / setSinkId):</label>
                  <select
                    value={selectedOutputId}
                    onChange={(e) => setSelectedOutputId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500 font-medium"
                  >
                    {outputs.length === 0 ? (
                      <option value="">مخرج النظام الافتراضي (System Default)</option>
                    ) : (
                      outputs.map((out) => (
                        <option key={out.deviceId} value={out.deviceId}>
                          {out.label}
                        </option>
                      ))
                    )}
                  </select>
                  {!('setSinkId' in HTMLAudioElement.prototype) && (
                    <p className="text-[10px] text-amber-400/90">
                      Output device selection is not supported by this browser. Using System Default Output.
                    </p>
                  )}
                </div>

                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">مستوى إخراج الصوت (Output Gain):</span>
                    <span className="font-mono font-bold text-amber-400">{Math.round(volume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="2.0"
                    step="0.05"
                    value={volume}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setVolume(v);
                      smartAudioEngine.setVolume(v);
                    }}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                </div>
              </div>

              {/* CLASSROOM / ONLINE MODE SELECTOR */}
              <div className="bg-slate-900/80 p-4 rounded-2xl border border-slate-800 space-y-3">
                <h3 className="text-sm font-black text-indigo-400 flex items-center gap-2">
                  <Radio className="w-4 h-4" />
                  <span>وضع التشغيل (Broadcast Mode)</span>
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setMode('CLASSROOM')}
                    className={`p-3 rounded-xl border text-xs font-extrabold transition-all flex flex-col items-center gap-1.5 cursor-pointer ${
                      mode === 'CLASSROOM' ? 'bg-indigo-600 text-white border-indigo-400 shadow-lg' : 'bg-slate-950 text-slate-400 border-slate-800 hover:bg-slate-800'
                    }`}
                  >
                    <Laptop className="w-5 h-5" />
                    <span>🎓 شرح المعمل (Classroom)</span>
                  </button>
                  <button
                    onClick={() => setMode('ONLINE')}
                    className={`p-3 rounded-xl border text-xs font-extrabold transition-all flex flex-col items-center gap-1.5 cursor-pointer ${
                      mode === 'ONLINE' ? 'bg-indigo-600 text-white border-indigo-400 shadow-lg' : 'bg-slate-950 text-slate-400 border-slate-800 hover:bg-slate-800'
                    }`}
                  >
                    <Wifi className="w-5 h-5" />
                    <span>🌐 بث عن بعد (Online)</span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {mode === 'CLASSROOM' ? 'أولوية لأقل تأخير (Low Latency) وتوجيه مباشر لسماعات القاعة ومعامل الطلاب.' : 'تكامل سلس مع فصول البث المباشر مع منع الالتقاط المزدوج (Double Capture Protection).'}
                </p>
              </div>
            </div>

            {/* COLUMN 2: AI AUDIO PROTECTION & ADVANCED SETTINGS */}
            <div className="space-y-4">
              <div className="bg-slate-900/80 p-4 rounded-2xl border border-slate-800 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-emerald-400 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4" />
                    <span>🛡️ AI Audio Protection</span>
                  </h3>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={aiProtection}
                      onChange={(e) => {
                        const val = e.target.checked;
                        setAiProtection(val);
                        setEchoCancellation(val);
                        setNoiseSuppression(val);
                        setAutoGainControl(val);
                        setVoiceEnhancement(val);
                        setLimiter(val);
                      }}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
                  </label>
                </div>

                <div className="space-y-2.5 pt-1">
                  {[
                    { label: 'إلغاء الصدى الصوتي (Echo Cancellation / AEC)', val: echoCancellation, set: setEchoCancellation },
                    { label: 'إزالة الضوضاء المحيطة (Noise Suppression)', val: noiseSuppression, set: setNoiseSuppression },
                    { label: 'التحكم التلقائي بالكسب (Automatic Gain Control)', val: autoGainControl, set: setAutoGainControl },
                    { label: 'تحسين نبرة صوت المدرب (Voice Enhancement)', val: voiceEnhancement, set: setVoiceEnhancement },
                    { label: 'محدد الذروة وحماية التشويش (Peak Limiter)', val: limiter, set: setLimiter },
                  ].map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs py-1 border-b border-slate-800/60 last:border-0">
                      <span className="text-slate-300 font-medium">{item.label}</span>
                      <input
                        type="checkbox"
                        checked={item.val}
                        onChange={(e) => item.set(e.target.checked)}
                        className="w-4 h-4 accent-emerald-500 rounded cursor-pointer"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* AUDIO CALIBRATION WIZARD */}
              <div className="bg-slate-900/80 p-4 rounded-2xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-amber-400 flex items-center gap-2">
                    <Zap className="w-4 h-4" />
                    <span>⚙️ معايرة الصوت الذكية (Audio Calibration)</span>
                  </h3>
                  <button
                    onClick={() => handleRunCalibration(1)}
                    className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs rounded-xl shadow transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>بدء المعايرة</span>
                  </button>
                </div>
                {calibrationStep && (
                  <div className="bg-slate-950 p-3 rounded-xl border border-amber-500/30 text-xs space-y-1">
                    <div className="flex items-center justify-between text-amber-300 font-bold">
                      <span>الخطوة {calibrationStep} من 5</span>
                      <span>{latency !== null ? `Latency: ${latency} ms` : 'Latency: Measuring...'}</span>
                    </div>
                    <p className="text-slate-300">{calibrationMsg}</p>
                  </div>
                )}
              </div>
            </div>

          </div>

          {/* CLASSROOM STUDENT DEVICES STATUS */}
          <div className="bg-slate-900/80 p-4 rounded-2xl border border-slate-800 space-y-3">
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-indigo-400" />
              <span>أجهزة الطلاب في المعمل (Classroom Devices & Live Routing)</span>
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {workstations.map((pc) => (
                <div key={pc.id} className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-black text-white">{pc.pcName}</span>
                    <span className={`w-2 h-2 rounded-full ${pc.status === 'ONLINE' ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
                  </div>
                  <div className="text-[11px] text-slate-300 truncate font-medium">{pc.studentName}</div>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                    <span>{pc.pingMs} ms</span>
                    <span className={pc.status === 'ONLINE' ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                      {pc.status === 'ONLINE' ? 'متصل 🟢' : 'غير متصل 🔴'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* PANEL FOOTER */}
        <div className="px-6 py-4 bg-slate-900 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0 text-xs">
          <div className="flex items-center gap-2 text-slate-400">
            <Shield className="w-4 h-4 text-emerald-400" />
            <span>خصوصية تامة: معالجة محلية حية فقط (Live Processing Only) • لا يتم حفظ أو رفع أي تسجيل صوتي.</span>
          </div>

          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl transition-all cursor-pointer"
          >
            إغلاق اللوحة
          </button>
        </div>

      </div>
    </div>
  );
};
