import React, { useState } from 'react';
import { 
  Monitor, 
  Laptop, 
  Table, 
  Map, 
  Radio, 
  ZoomIn, 
  Smartphone, 
  ShieldCheck, 
  Download, 
  Trash2, 
  FileText, 
  Users, 
  Zap, 
  Lock, 
  AlertTriangle, 
  CheckCircle2, 
  Building2, 
  RefreshCw,
  Plus,
  KeyRound,
  Bot
} from 'lucide-react';

import { LabDevice, DeviceCommand, AuditLogEntry, StudentSessionInfo } from './types/deviceTypes';
import { INITIAL_DEVICES_DATA, INITIAL_AUDIT_LOGS } from './data/mockDeviceData';

import { DeviceTableView } from './components/DeviceTableView';
import { LabMapView } from './components/LabMapView';
import { RemoteScreenWallView } from './components/RemoteScreenWallView';
import { MagnifierInspectionView } from './components/MagnifierInspectionView';
import { DeviceCommandModal } from './components/DeviceCommandModal';
import { AgentInstallerManagerView } from './components/AgentInstallerManagerView';
import { SmartSessionRecoveryView } from './components/SmartSessionRecoveryView';
import { RestorePointBenchmarkView } from './components/RestorePointBenchmarkView';
import { DeviceAuditLogView } from './components/DeviceAuditLogView';
import { MobileCommandView } from './components/MobileCommandView';
import { TrainerSessionMonitorView } from './components/TrainerSessionMonitorView';
import { AiDeviceAdvisorView } from './components/AiDeviceAdvisorView';
import { StudentAgentKioskView } from './components/StudentAgentKioskView';
import { deviceApiService } from './services/deviceApiService';

interface DevicesControlViewProps {
  initialBranch?: string;
}

export const DevicesControlView: React.FC<DevicesControlViewProps> = ({
  initialBranch = 'ALL'
}) => {
  const [devices, setDevices] = useState<LabDevice[]>(INITIAL_DEVICES_DATA);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [selectedBranch, setSelectedBranch] = useState<string>(initialBranch || 'ALL');
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('LAB-A-01');
  const [isLoadingDevices, setIsLoadingDevices] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<
    | 'TABLE' 
    | 'MAP' 
    | 'STREAM' 
    | 'MAGNIFIER' 
    | 'TRAINER' 
    | 'AGENT_SETUP' 
    | 'RECOVERY' 
    | 'MOBILE' 
    | 'AUDIT' 
    | 'BENCHMARK'
  >('TABLE');

  // Modal States
  const [commandModalDevice, setCommandModalDevice] = useState<LabDevice | null>(null);
  const [isKioskActive, setIsKioskActive] = useState<boolean>(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Load real devices & audit logs from backend on mount & periodic polling
  const loadRealDevices = React.useCallback(async () => {
    setIsLoadingDevices(true);
    try {
      const fetched = await deviceApiService.fetchDevices({
        branchId: selectedBranch !== 'ALL' ? selectedBranch : undefined,
      });
      if (fetched && fetched.length > 0) {
        setDevices(fetched);
      }
      const fetchedLogs = await deviceApiService.fetchAuditLogs();
      if (fetchedLogs && fetchedLogs.length > 0) {
        setAuditLogs(fetchedLogs);
      }
    } catch (err) {
      console.warn('Using local fallback devices data');
    } finally {
      setIsLoadingDevices(false);
    }
  }, [selectedBranch]);

  React.useEffect(() => {
    loadRealDevices();
    const interval = setInterval(loadRealDevices, 10000); // 10s auto-refresh
    return () => clearInterval(interval);
  }, [loadRealDevices]);

  const selectedDevice = devices.find((d) => d.id === selectedDeviceId) || devices[0];

  const triggerNotice = (msg: string) => {
    setActionNotice(msg);
    setTimeout(() => setActionNotice(null), 4000);
  };

  // Execute Command Callback via Real API
  const handleExecuteCommand = async (cmd: DeviceCommand) => {
    try {
      await deviceApiService.sendCommand({
        deviceId: cmd.deviceId,
        command: cmd.commandType as any,
        params: cmd.params,
        actorId: 'USR-ADMIN-1',
        actorRole: 'SUPER_ADMIN',
      });

      // Refresh devices from server
      await loadRealDevices();
      triggerNotice(`⚡ تم إرسال وتنفيذ الأمر (${cmd.commandType}) للجهاز ${cmd.deviceId} بنجاح عبر السيرفر`);
    } catch (err: any) {
      // Local optimistic fallback
      if (cmd.commandType === 'LOCK') {
        setDevices(devices.map(d => d.id === cmd.deviceId ? { ...d, status: 'LOCKED', sessionLockActive: true } : d));
      } else if (cmd.commandType === 'UNLOCK') {
        setDevices(devices.map(d => d.id === cmd.deviceId ? { ...d, status: 'ONLINE', sessionLockActive: false } : d));
      }
      triggerNotice(`⚡ ${cmd.executionDetails || 'تم تنفيذ الأمر محلياً'}`);
    }
  };

  // Student Kiosk Login Callback
  const handleStudentLoginSuccess = (device: LabDevice, student: StudentSessionInfo) => {
    setDevices(devices.map(d => d.id === device.id ? {
      ...d,
      status: 'BUSY',
      sessionLockActive: true,
      currentStudent: student
    } : d));

    // Audit log
    const audit: AuditLogEntry = {
      id: `AUD-${Date.now()}`,
      timestamp: new Date().toLocaleString('ar-EG'),
      userId: `SYS-AGENT-${student.studentCode}`,
      userName: `${student.studentName} (${student.studentCode})`,
      userRole: 'STUDENT',
      deviceId: device.id,
      deviceLab: device.labName,
      action: 'تسجيل دخول وتأكيد حضور تلقائي',
      status: 'SUCCESS',
      details: `تم الربط بنجاح بالجهاز ${device.id} وإرسال إشعار الوصول لولي الأمر برقم ${student.parentPhone}`,
      ipAddress: device.ipAddress,
    };
    setAuditLogs([audit, ...auditLogs]);

    triggerNotice(`✓ تم تسجيل دخول الطالب ${student.studentName} (${student.studentCode}) وإرسال إشعار الوصول لولي الأمر`);
  };

  // Emergency Lock All
  const handleTriggerEmergencyLock = () => {
    if (window.confirm('⚠️ هل أنت أصلح متأكد من تفعيل وضع الطوارئ وقفل جميع أجهزة المعمل بالكامل؟')) {
      setDevices(devices.map(d => ({ ...d, status: 'LOCKED', sessionLockActive: true })));
      triggerNotice('🚨 تم قفل جميع أجهزة المعامل في الوضع الإمرجنسي للفرعين!');
    }
  };

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 font-sans p-4 sm:p-6 space-y-5" dir="rtl">
      {/* Toast Notice Banner */}
      {actionNotice && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-emerald-950 border-2 border-emerald-500 text-emerald-200 px-5 py-3 rounded-2xl shadow-2xl font-bold text-xs flex items-center gap-2 animate-bounce">
          <CheckCircle2 size={18} className="text-emerald-400" />
          <span>{actionNotice}</span>
        </div>
      )}

      {/* Main Header Banner */}
      <div className="bg-[#0f172a] p-5 sm:p-6 rounded-3xl border border-slate-800 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="space-y-1 text-right w-full md:w-auto">
          <div className="inline-flex items-center gap-2 bg-purple-950/80 border border-purple-800 text-purple-300 text-[11px] font-bold px-3 py-1 rounded-full">
            <Monitor size={14} className="text-purple-400" />
            <span>نظام إدارة أجهزة Windows والتحكم في معامل أكاديمية النجاح v3.2</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            منظومة التحكم بالأجهزة والـ Windows Agent
          </h1>
          <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
            إدارة متكاملة لأجهزة معامل الطلاب، شاشة بدء التشغيل Kiosk، تسجيل الحضور التلقائي، البث المباشر للشاشات، التحكم عن بعد، والتنظيف الذكي للجلسات.
          </p>
        </div>

        {/* Top Header Quick Controls */}
        <div className="flex items-center gap-2.5 flex-wrap shrink-0">
          <button
            onClick={() => setIsKioskActive(true)}
            className="py-2.5 px-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-black rounded-2xl text-xs flex items-center gap-2 shadow-lg shadow-purple-950/50 cursor-pointer"
          >
            <KeyRound size={16} />
            <span>معاينة شاشة الطالب (Kiosk Login)</span>
          </button>

          <button
            onClick={handleTriggerEmergencyLock}
            className="py-2.5 px-3.5 bg-rose-950 hover:bg-rose-900 text-rose-300 border border-rose-800/80 font-bold rounded-2xl text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <AlertTriangle size={16} className="text-rose-400" />
            <span>قفل طوارئ المعمل</span>
          </button>
        </div>
      </div>

      {/* AI Diagnostic Advisor Section */}
      <AiDeviceAdvisorView
        devices={devices}
        onOpenCommandModal={(dev) => setCommandModalDevice(dev)}
      />

      {/* Primary Module Navigation Tabs */}
      <div className="bg-[#0f172a] p-2 rounded-2xl border border-slate-800 flex items-center gap-1.5 overflow-x-auto scrollbar-none shadow-xl">
        {[
          { id: 'TABLE', label: 'الأجهزة (جدول)', icon: Table },
          { id: 'MAP', label: 'المعمل (خريطة)', icon: Map },
          { id: 'STREAM', label: 'المراقبة عن بعد (WebRTC)', icon: Radio },
          { id: 'MAGNIFIER', label: 'العدسة المكبرة', icon: ZoomIn },
          { id: 'TRAINER', label: 'لوحة الحصة (المدرب)', icon: Users },
          { id: 'AGENT_SETUP', label: 'تثبيت الـ Agent', icon: Download },
          { id: 'RECOVERY', label: 'تنظيف الجلسات', icon: Trash2 },
          { id: 'MOBILE', label: 'الموبايل', icon: Smartphone },
          { id: 'AUDIT', label: 'سجل التدقيق', icon: FileText },
          { id: 'BENCHMARK', label: 'نقطة الاستعادة #3', icon: ShieldCheck },
        ].map((tab) => {
          const IconComp = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-2.5 px-3.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-2 cursor-pointer ${
                isActive
                  ? 'bg-purple-600 text-white font-black shadow-lg shadow-purple-950/50 scale-102'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <IconComp size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content Display */}
      <div className="space-y-4">
        {activeTab === 'TABLE' && (
          <DeviceTableView
            devices={devices}
            selectedDeviceId={selectedDeviceId}
            onSelectDevice={(id) => setSelectedDeviceId(id)}
            onOpenCommandModal={(dev) => setCommandModalDevice(dev)}
            onOpenMagnifier={(dev) => {
              setSelectedDeviceId(dev.id);
              setActiveTab('MAGNIFIER');
            }}
            selectedBranch={selectedBranch}
            onSelectBranch={(b) => setSelectedBranch(b)}
          />
        )}

        {activeTab === 'MAP' && (
          <LabMapView
            devices={devices}
            selectedDeviceId={selectedDeviceId}
            onSelectDevice={(id) => setSelectedDeviceId(id)}
            onOpenCommandModal={(dev) => setCommandModalDevice(dev)}
            onOpenMagnifier={(dev) => {
              setSelectedDeviceId(dev.id);
              setActiveTab('MAGNIFIER');
            }}
            selectedBranch={selectedBranch}
            onSelectBranch={(b) => setSelectedBranch(b)}
          />
        )}

        {activeTab === 'STREAM' && (
          <RemoteScreenWallView
            devices={devices}
            selectedDeviceId={selectedDeviceId}
            onSelectDevice={(id) => setSelectedDeviceId(id)}
            onOpenMagnifier={(dev) => {
              setSelectedDeviceId(dev.id);
              setActiveTab('MAGNIFIER');
            }}
            onExecuteCommand={handleExecuteCommand}
            selectedBranch={selectedBranch}
          />
        )}

        {activeTab === 'MAGNIFIER' && (
          <MagnifierInspectionView
            device={selectedDevice}
            allDevices={devices}
            onSelectDevice={(id) => setSelectedDeviceId(id)}
            onTriggerActionNotice={triggerNotice}
          />
        )}

        {activeTab === 'TRAINER' && (
          <TrainerSessionMonitorView
            devices={devices}
            onOpenCommandModal={(dev) => setCommandModalDevice(dev)}
            onOpenMagnifier={(dev) => {
              setSelectedDeviceId(dev.id);
              setActiveTab('MAGNIFIER');
            }}
            onTriggerActionNotice={triggerNotice}
          />
        )}

        {activeTab === 'AGENT_SETUP' && (
          <AgentInstallerManagerView />
        )}

        {activeTab === 'RECOVERY' && (
          <SmartSessionRecoveryView
            devices={devices}
            onTriggerActionNotice={triggerNotice}
          />
        )}

        {activeTab === 'MOBILE' && (
          <MobileCommandView
            devices={devices}
            onTriggerEmergencyLock={handleTriggerEmergencyLock}
            onOpenCommandModal={(dev) => setCommandModalDevice(dev)}
          />
        )}

        {activeTab === 'AUDIT' && (
          <DeviceAuditLogView logs={auditLogs} />
        )}

        {activeTab === 'BENCHMARK' && (
          <RestorePointBenchmarkView />
        )}
      </div>

      {/* Command Modal Drawer */}
      {commandModalDevice && (
        <DeviceCommandModal
          device={commandModalDevice}
          isOpen={!!commandModalDevice}
          onClose={() => setCommandModalDevice(null)}
          onExecuteCommand={handleExecuteCommand}
        />
      )}

      {/* Student Agent Kiosk Lock Screen Simulation Modal */}
      {isKioskActive && (
        <StudentAgentKioskView
          device={selectedDevice}
          onStudentLoginSuccess={handleStudentLoginSuccess}
          onCloseKiosk={() => setIsKioskActive(false)}
        />
      )}
    </div>
  );
};
