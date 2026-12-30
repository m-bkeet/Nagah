import React, { useState, useEffect, useCallback } from 'react';
import { 
  Monitor, 
  Laptop, 
  Tv, 
  ZoomIn, 
  Radio, 
  Maximize2, 
  Focus,
  RefreshCw,
  Sparkles,
  ShieldCheck,
  Eye,
  Grid
} from 'lucide-react';
import { LabDevice, DeviceCommand } from '../types/deviceTypes';
import { screenApiService, ScreenFrameResponse } from '../services/screenApiService';
import { FocusScreenView } from './FocusScreenView';

interface RemoteScreenWallViewProps {
  devices: LabDevice[];
  selectedDeviceId: string;
  onSelectDevice: (deviceId: string) => void;
  onOpenMagnifier: (device: LabDevice) => void;
  onExecuteCommand?: (cmd: DeviceCommand) => void;
  selectedBranch: string;
}

export const RemoteScreenWallView: React.FC<RemoteScreenWallViewProps> = ({
  devices,
  selectedDeviceId,
  onSelectDevice,
  onOpenMagnifier,
  onExecuteCommand,
  selectedBranch
}) => {
  const [gridColumns, setGridColumns] = useState<number>(3); // 2, 3, 4
  const [screenFrames, setScreenFrames] = useState<Record<string, ScreenFrameResponse>>({});
  const [focusedDevice, setFocusedDevice] = useState<LabDevice | null>(null);
  const [focusedFrame, setFocusedFrame] = useState<ScreenFrameResponse | null>(null);
  const [isMonitoringActive, setIsMonitoringActive] = useState<boolean>(true);

  const filteredDevices = devices.filter((d) => {
    return selectedBranch === 'ALL' || d.branchId === selectedBranch;
  });

  // Activate/Deactivate Live Monitoring Session on component lifecycle
  useEffect(() => {
    if (isMonitoringActive) {
      screenApiService.startMonitoringSession({
        deviceId: '*',
        mode: 'SCREEN_WALL',
        initiatedBy: 'مدرب المعمل',
      });
    } else {
      screenApiService.stopMonitoringSession('*');
    }
    return () => {
      screenApiService.stopMonitoringSession('*');
    };
  }, [isMonitoringActive]);

  // Fetch Live Screen Frames from Backend API (Screen Wall Mode - 1 FPS Refresh)
  const loadLiveScreens = useCallback(async () => {
    if (!isMonitoringActive) return;
    const screensMap = await screenApiService.fetchAllDeviceScreens();
    if (screensMap && Object.keys(screensMap).length > 0) {
      setScreenFrames(screensMap);
    }
  }, [isMonitoringActive]);

  useEffect(() => {
    loadLiveScreens();
    const interval = setInterval(loadLiveScreens, 3000); // Poll screens every 3s for Screen Wall
    return () => clearInterval(interval);
  }, [loadLiveScreens]);

  // High Frequency Polling & FOCUS mode session when in Focus Mode (5-10 FPS)
  useEffect(() => {
    if (!focusedDevice) return;

    // Trigger FOCUS mode monitoring session for the specific device
    screenApiService.startMonitoringSession({
      deviceId: focusedDevice.id,
      mode: 'FOCUS',
      initiatedBy: 'مدرب المعمل',
    });

    const fetchFocusFrame = async () => {
      const res = await screenApiService.fetchDeviceScreen(focusedDevice.id);
      if (res.frame) {
        setFocusedFrame(res);
      }
    };

    fetchFocusFrame();
    const interval = setInterval(fetchFocusFrame, 1000); // 1 FPS Focus polling

    return () => {
      clearInterval(interval);
      screenApiService.stopMonitoringSession(focusedDevice.id);
    };
  }, [focusedDevice]);

  return (
    <div className="space-y-4 font-sans" dir="rtl">
      {/* Control Header Strip */}
      <div className="bg-[#0f172a] p-3.5 rounded-2xl border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-xl border border-emerald-500/30">
            <Radio size={18} className="animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xs font-black text-white">شبكة الشاشات الحية (Nagah Live Screen Wall Grid):</h2>
              <span className="px-2 py-0.5 bg-purple-500/20 text-purple-300 rounded-full text-[10px] font-mono font-bold border border-purple-500/30">
                1 FPS Wall Adaptive
              </span>
            </div>
            <p className="text-[10px] text-slate-400">مراقبة دقيقة ولحظية لأجهزة معامل النجاح وبدر بدون استهلاك للشبكة</p>
          </div>
        </div>

        {/* Layout & Refresh Controls */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsMonitoringActive(!isMonitoringActive)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
              isMonitoringActive
                ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-600/30'
                : 'bg-amber-600/20 text-amber-300 border-amber-500/40 hover:bg-amber-600/30'
            }`}
            title={isMonitoringActive ? 'إيقاف بث الشاشات الحية مؤقتاً' : 'تفعيل بث الشاشات الحية الآن'}
          >
            <Radio size={14} className={isMonitoringActive ? 'animate-pulse text-emerald-400' : 'text-amber-400'} />
            <span>{isMonitoringActive ? 'المراقبة نشطة (ON DEMAND)' : 'المراقبة متوقفة (IDLE)'}</span>
          </button>

          <button
            onClick={loadLiveScreens}
            className="p-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg text-xs border border-slate-800 flex items-center gap-1 transition-all cursor-pointer"
            title="تحديث الشاشات الآن"
          >
            <RefreshCw size={14} />
            <span className="text-[10px] font-bold">تحديث</span>
          </button>

          <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 px-1.5">الشبكة:</span>
            {[2, 3, 4].map((cols) => (
              <button
                key={cols}
                onClick={() => setGridColumns(cols)}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                  gridColumns === cols
                    ? 'bg-purple-600 text-white font-black shadow-md'
                    : 'bg-slate-950 text-slate-400 hover:text-white'
                }`}
              >
                {cols}x{cols}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Screen Wall Grid */}
      <div className={`grid gap-4 ${
        gridColumns === 2 ? 'grid-cols-1 md:grid-cols-2' : gridColumns === 4 ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
      }`}>
        {filteredDevices.map((dev) => {
          const isTrainer = dev.type === 'TRAINER_PC';
          const isProjector = dev.type === 'PROJECTOR';
          const screenData = screenFrames[dev.id];
          const isLiveFrame = screenData?.isLive ?? false;
          const frameObj = screenData?.frame;

          return (
            <div
              key={dev.id}
              className={`bg-[#0f172a] rounded-2xl border overflow-hidden flex flex-col justify-between group transition-all duration-200 ${
                isTrainer
                  ? 'border-indigo-500/80 shadow-indigo-950/30'
                  : isProjector
                  ? 'border-amber-500/80 shadow-amber-950/30'
                  : 'border-slate-800 hover:border-purple-500/60 shadow-xl'
              }`}
            >
              {/* Card Header */}
              <div className="p-3 bg-slate-900 flex items-center justify-between text-xs border-b border-slate-800">
                <div className="flex items-center gap-2 truncate">
                  {isTrainer && <Monitor size={16} className="text-indigo-400" />}
                  {isProjector && <Tv size={16} className="text-amber-400" />}
                  {dev.type === 'STUDENT_PC' && <Laptop size={16} className="text-purple-400" />}
                  <span className="font-extrabold text-white truncate">{dev.name}</span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className={`w-2 h-2 rounded-full ${isLiveFrame ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
                  <span className="text-[10px] font-mono text-purple-300 font-bold">{dev.id}</span>
                </div>
              </div>

              {/* Screen Canvas Preview Container */}
              <div className="p-2 bg-slate-950 aspect-video relative flex flex-col justify-between select-none overflow-hidden group">
                {frameObj?.base64Image ? (
                  <img
                    src={frameObj.base64Image}
                    alt={`Screen thumbnail for ${dev.id}`}
                    className="w-full h-full object-cover rounded-lg shadow-inner"
                  />
                ) : (
                  <div className="my-auto text-center space-y-1">
                    <Radio size={20} className="mx-auto text-slate-600 animate-pulse" />
                    <p className="text-[11px] text-slate-500 font-bold">بانتظار إطارات الشاشة...</p>
                  </div>
                )}

                {/* Status Overlay Badge */}
                <div className="absolute top-3 right-3 bg-slate-950/80 backdrop-blur-xs px-2 py-0.5 rounded-md border border-slate-800 text-[9px] font-mono font-bold text-slate-300">
                  {isLiveFrame ? 'LIVE' : `LAST (${screenData?.ageSeconds || 0}s)`}
                </div>

                {/* Hover Action Overlay */}
                <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center gap-2 z-20 p-2">
                  <button
                    onClick={() => {
                      setFocusedDevice(dev);
                      setFocusedFrame(screenData || null);
                    }}
                    className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-lg cursor-pointer transition-transform hover:scale-105"
                  >
                    <Focus size={14} />
                    <span>تركيز الشاشة (Focus)</span>
                  </button>

                  <button
                    onClick={() => onOpenMagnifier(dev)}
                    className="p-1.5 bg-slate-800 hover:bg-slate-700 text-indigo-300 rounded-xl border border-slate-700 cursor-pointer"
                    title="العدسة المكبرة"
                  >
                    <ZoomIn size={14} />
                  </button>
                </div>
              </div>

              {/* Card Footer */}
              <div className="p-2.5 bg-slate-900/80 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                <span className="truncate font-bold text-slate-200">
                  الطالب: {dev.currentStudent?.studentName || 'غير مسجل'}
                </span>
                <span className="font-mono text-emerald-400 font-bold">{dev.ipAddress}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Focus Mode Workspace Modal */}
      {focusedDevice && (
        <FocusScreenView
          device={focusedDevice}
          screenFrame={focusedFrame?.frame || null}
          isLive={focusedFrame?.isLive ?? false}
          ageSeconds={focusedFrame?.ageSeconds ?? 0}
          onClose={() => setFocusedDevice(null)}
          onOpenMagnifier={onOpenMagnifier}
          onExecuteCommand={onExecuteCommand || (() => {})}
        />
      )}
    </div>
  );
};
