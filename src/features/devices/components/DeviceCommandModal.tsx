import React, { useState } from 'react';
import { 
  X, 
  Zap, 
  Lock, 
  Unlock, 
  RefreshCw, 
  Power, 
  Send, 
  Trash2, 
  Play, 
  Square, 
  ShieldCheck, 
  AlertTriangle, 
  Radio, 
  CheckCircle2, 
  HelpCircle,
  FileText
} from 'lucide-react';
import { LabDevice, CommandType, CommandStatus, DeviceCommand } from '../types/deviceTypes';

interface DeviceCommandModalProps {
  device: LabDevice;
  isOpen: boolean;
  onClose: () => void;
  onExecuteCommand: (command: DeviceCommand) => void;
}

export const DeviceCommandModal: React.FC<DeviceCommandModalProps> = ({
  device,
  isOpen,
  onClose,
  onExecuteCommand
}) => {
  const [selectedAction, setSelectedAction] = useState<CommandType>('LOCK');
  const [messageInput, setMessageInput] = useState<string>('تنبيه من المدرب: يرجى التركيز في الشرح الآن 📢');
  const [appInput, setAppInput] = useState<string>('VS Code (code.exe)');
  const [isSending, setIsSending] = useState<boolean>(false);
  const [executedLog, setExecutedLog] = useState<DeviceCommand | null>(null);

  if (!isOpen) return null;

  const handleSendCommand = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSending(true);

    const newCmd: DeviceCommand = {
      id: `CMD-${Math.floor(1000 + Math.random() * 9000)}`,
      deviceId: device.id,
      deviceName: device.name,
      commandType: selectedAction,
      params: { message: messageInput, app: appInput },
      status: 'EXECUTED',
      requestedBy: 'المدير العام (Nagah Admin)',
      requestedRole: 'SUPER_ADMIN',
      timestamp: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
      ackTimestamp: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
      executionDetails: `تم تنفيذ الأمر (${selectedAction}) بنجاح على الجهاز ${device.id}`,
    };

    setTimeout(() => {
      setIsSending(false);
      setExecutedLog(newCmd);
      onExecuteCommand(newCmd);
    }, 1000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 font-sans" dir="rtl">
      <div className="w-full max-w-xl bg-[#0f172a] rounded-3xl border-2 border-purple-500/50 shadow-2xl p-6 space-y-5 animate-fadeIn">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-purple-950/80 rounded-2xl border border-purple-800 text-purple-400">
              <Zap size={22} />
            </div>
            <div>
              <h2 className="text-base font-black text-white">مركز أوامر الجهاز الموحد (Command Center)</h2>
              <p className="text-xs text-slate-400 font-mono">
                {device.name} ({device.id}) • IP: {device.ipAddress}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white rounded-xl border border-slate-800 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Action Selection Tabs */}
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {[
            { id: 'LOCK', label: 'قفل الجهاز', icon: Lock },
            { id: 'UNLOCK', label: 'إلغاء القفل', icon: Unlock },
            { id: 'RESTART', label: 'إعادة التشغيل', icon: RefreshCw },
            { id: 'SHUTDOWN', label: 'إيقاف التشغيل', icon: Power },
            { id: 'SEND_MESSAGE', label: 'إرسال تنبيه', icon: Send },
            { id: 'CLEAN_SESSION', label: 'تنظيف الجلسة', icon: Trash2 },
            { id: 'OPEN_APP', label: 'تشغيل برنامج', icon: Play },
            { id: 'ENTER_EXAM_MODE', label: 'وضع الاختبار', icon: ShieldCheck },
          ].map((act) => {
            const IconComp = act.icon;
            const isSelected = selectedAction === act.id;
            return (
              <button
                key={act.id}
                type="button"
                onClick={() => setSelectedAction(act.id as CommandType)}
                className={`p-3 rounded-2xl border text-right transition-all cursor-pointer flex flex-col justify-between h-20 ${
                  isSelected
                    ? 'bg-purple-600 border-purple-400 text-white font-black shadow-lg shadow-purple-950/50 scale-102'
                    : 'bg-slate-950/80 border-slate-800 text-slate-300 hover:bg-slate-900'
                }`}
              >
                <IconComp size={18} className={isSelected ? 'text-amber-300' : 'text-purple-400'} />
                <span className="text-xs font-bold">{act.label}</span>
              </button>
            );
          })}
        </div>

        {/* Dynamic Action Parameters */}
        <form onSubmit={handleSendCommand} className="space-y-4 bg-slate-950 p-4 rounded-2xl border border-slate-800">
          {selectedAction === 'SEND_MESSAGE' && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300">نص الرسالة المنبثقة على شاشة الطالب:</label>
              <input
                type="text"
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-purple-500"
              />
            </div>
          )}

          {selectedAction === 'OPEN_APP' && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300">التطبيق المسموح بتشغيله:</label>
              <select
                value={appInput}
                onChange={(e) => setAppInput(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-purple-500 font-bold"
              >
                <option value="VS Code (code.exe)">VS Code (code.exe)</option>
                <option value="Python IDLE (idle.exe)">Python IDLE (idle.exe)</option>
                <option value="Google Chrome (chrome.exe)">Google Chrome (chrome.exe)</option>
                <option value="Scratch 3 (scratch.exe)">Scratch 3 (scratch.exe)</option>
              </select>
            </div>
          )}

          {/* Action Confirmation & Authorization */}
          <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
            <span className="flex items-center gap-1.5">
              <Radio size={14} className="text-emerald-400" />
              <span>ترخيص الأمان: <strong className="text-emerald-400">Super Admin Authorized</strong></span>
            </span>

            <button
              type="submit"
              disabled={isSending}
              className="py-3 px-6 bg-purple-600 hover:bg-purple-500 text-white font-black rounded-xl text-xs flex items-center gap-2 shadow-xl shadow-purple-950/50 cursor-pointer disabled:opacity-50"
            >
              {isSending ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>جاري إرسال الأمر وتوثيق النتيجة...</span>
                </>
              ) : (
                <>
                  <Zap size={16} />
                  <span>إرسال الأمر للجهاز فوراً</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Execution Log Callback Result */}
        {executedLog && (
          <div className="p-3 bg-emerald-950/60 border border-emerald-800/80 rounded-2xl text-emerald-200 text-xs flex items-start gap-2.5 animate-fadeIn">
            <CheckCircle2 size={18} className="text-emerald-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <strong className="block text-emerald-300 font-bold">تم توثيق تنفيذ الأمر بنجاح</strong>
              <p className="text-[11px] text-slate-300">{executedLog.executionDetails} - كود التتبع: {executedLog.id}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
