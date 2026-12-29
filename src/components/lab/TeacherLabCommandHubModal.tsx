import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Monitor,
  MonitorUp,
  MonitorOff,
  Wifi,
  WifiOff,
  Lock,
  Unlock,
  MousePointer2,
  Keyboard,
  Hand,
  Send,
  FolderSync,
  Link2,
  ShieldAlert,
  Play,
  RefreshCw,
  CheckCircle2,
  Maximize2,
  Minimize2,
  LayoutGrid,
  Rows3,
  BookOpen,
  Download,
  Eye,
  ChevronRight,
  ChevronLeft,
  Power,
  RotateCcw,
  Moon,
  Zap,
  Upload,
  FolderDown,
  Package,
  MessageSquare,
  ZoomIn,
  AlertTriangle,
  Cloud,
  CloudOff,
  Crosshair,
  Sparkles,
  Radio,
  Focus,
  Flame,
  Mic,
  MicOff,
  Camera,
  Tv,
  Users
} from 'lucide-react';
import { LogoUpdateProgressRing } from '../LogoUpdateProgressRing';
import { connectLabWebSocket, LabWsConnection } from '../../utils/labRealtimeClient';
import {
  LabInnovationsDrawer,
  ConfusionStateSnapshot,
  PortfolioSnapshotItem,
  LabSeatSummary
} from './LabInnovationsDrawer';

interface TeacherLabCommandHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeBranchId?: string;
  onToast?: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}

function getTrainerTokenHeaders(): Record<string, string> {
  const token =
    typeof window !== 'undefined'
      ? localStorage.getItem('nagah_auth_token') ||
        localStorage.getItem('token') ||
        sessionStorage.getItem('nagah_trainer_portal_token') ||
        localStorage.getItem('nagah_trainer_portal_token') ||
        ''
      : '';
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

const APPROVED_APPS = [
  { id: 'vscode', label: 'VS Code', executable: 'code.exe' },
  { id: 'python', label: 'Python IDLE', executable: 'python.exe' },
  { id: 'scratch', label: 'Scratch Desktop', executable: 'Scratch 3.exe' },
  { id: 'chrome', label: 'Google Chrome', executable: 'chrome.exe' },
  { id: 'msedge', label: 'Microsoft Edge', executable: 'msedge.exe' },
  { id: 'winword', label: 'Microsoft Word', executable: 'winword.exe' },
  { id: 'excel', label: 'Microsoft Excel', executable: 'excel.exe' },
  { id: 'calc', label: 'الحاسبة', executable: 'calc.exe' },
  { id: 'notepad', label: 'المفكرة', executable: 'notepad.exe' }
];

const KEY_SHORTCUTS: Array<{ label: string; keys: string }> = [
  { label: 'Enter', keys: '{ENTER}' },
  { label: 'Esc', keys: '{ESC}' },
  { label: 'Backspace', keys: '{BACKSPACE}' },
  { label: 'Tab', keys: '{TAB}' },
  { label: 'Win', keys: '^{ESC}' },
  { label: 'Ctrl+C', keys: '^c' },
  { label: 'Ctrl+V', keys: '^v' },
  { label: 'Ctrl+Z', keys: '^z' },
  { label: 'Ctrl+S', keys: '^s' },
  { label: 'Ctrl+A', keys: '^a' },
  { label: 'Alt+Tab', keys: '%{TAB}' },
  { label: 'Alt+F4', keys: '%{F4}' },
  { label: 'F5', keys: '{F5}' }
];

const PACKAGE_PRESETS = [
  { label: 'Python 3.12', id: 'Python.Python.3.12' },
  { label: 'VS Code', id: 'Microsoft.VisualStudioCode' },
  { label: 'Google Chrome', id: 'Google.Chrome' },
  { label: '7-Zip', id: '7zip.7zip' },
  { label: 'Git', id: 'Git.Git' }
];

function triggerBase64Download(fileName: string, base64Content: string) {
  try {
    const cleanB64 = base64Content.includes(',') ? base64Content.split(',')[1] : base64Content;
    const bin = atob(cleanB64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const blob = new Blob([bytes], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName || 'student-file';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  } catch {
    // Fallback silent ignore
  }
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const s = String(reader.result || '');
      const idx = s.indexOf(',');
      resolve(idx >= 0 ? s.slice(idx + 1) : s);
    };
    reader.onerror = () => reject(reader.error || new Error('فشل قراءة الملف'));
    reader.readAsDataURL(file);
  });
}

function mapBrowserKeyToSendKeys(e: React.KeyboardEvent): string | null {
  if (e.ctrlKey && !e.altKey && e.key.length === 1) return `^${e.key.toLowerCase()}`;
  if (e.altKey && !e.ctrlKey && e.key.length === 1) return `%${e.key.toLowerCase()}`;
  switch (e.key) {
    case 'Enter': return '{ENTER}';
    case 'Escape': return '{ESC}';
    case 'Backspace': return '{BACKSPACE}';
    case 'Delete': return '{DELETE}';
    case 'Tab': return '{TAB}';
    case 'ArrowUp': return '{UP}';
    case 'ArrowDown': return '{DOWN}';
    case 'ArrowLeft': return '{LEFT}';
    case 'ArrowRight': return '{RIGHT}';
    case 'Home': return '{HOME}';
    case 'End': return '{END}';
    case 'PageUp': return '{PGUP}';
    case 'PageDown': return '{PGDN}';
    case ' ': return ' ';
    default:
      if (e.key.length === 1 && !e.metaKey) {
        // Escape SendKeys special chars
        return e.key.replace(/([+^%~(){}[\]])/g, '{$1}');
      }
      return null;
  }
}

export const TeacherLabCommandHubModal: React.FC<TeacherLabCommandHubModalProps> = ({
  isOpen,
  onClose,
  activeBranchId = 'global',
  onToast
}) => {
  const [devices, setDevices] = useState<any[]>([]);
  const [connectedStudents, setConnectedStudents] = useState<any[]>([]);
  const [studentScreens, setStudentScreens] = useState<any[]>([]);
  const [raisedHands, setRaisedHands] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [labIsOpen, setLabIsOpen] = useState<boolean>(true);
  const [loading, setLoading] = useState(false);

  const [layoutMode, setLayoutMode] = useState<'grid' | 'rows'>('grid');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [selectedSeatKey, setSelectedSeatKey] = useState<string | null>(null);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [remoteActive, setRemoteActive] = useState(false);
  const [remoteKeyInput, setRemoteKeyInput] = useState('');
  const [selectedApp, setSelectedApp] = useState('vscode');
  const [pushUrlInput, setPushUrlInput] = useState('');
  const [viewerUrlInput, setViewerUrlInput] = useState('');
  const [distributeFileUrl, setDistributeFileUrl] = useState('');
  const [distributeFileName, setDistributeFileName] = useState('');
  const [lessonNote, setLessonNote] = useState(() => {
    try {
      return localStorage.getItem('nagah_teacher_lesson_note') || '';
    } catch {
      return '';
    }
  });
  const [examModeActive, setExamModeActive] = useState(false);
  const [showLessonDrawer, setShowLessonDrawer] = useState(false);
  const [showProDrawer, setShowProDrawer] = useState<'none' | 'installer' | 'files' | 'power'>('none');
  const [gridZoom, setGridZoom] = useState<'sm' | 'md' | 'lg'>('md');
  const [agentWsOnlineMap, setAgentWsOnlineMap] = useState<Record<string, boolean>>({});
  const [dragOverSeatKey, setDragOverSeatKey] = useState<string | null>(null);
  const [directMessageInput, setDirectMessageInput] = useState('');
  const [collectPathInput, setCollectPathInput] = useState('');
  const [installerMode, setInstallerMode] = useState<'winget' | 'url'>('winget');
  const [installerTarget, setInstallerTarget] = useState('Python.Python.3.12');
  const [powerConfirm, setPowerConfirm] = useState<{
    action: 'restart_pc' | 'shutdown_pc' | 'sleep_pc';
    label: string;
    deviceId?: string;
    deviceLabel: string;
  } | null>(null);
  const [wolTarget, setWolTarget] = useState<{ deviceId: string; machineName: string; macAddress: string } | null>(null);
  const [fileBusy, setFileBusy] = useState(false);

  // Cloud Remote Control Opt-In Guard (OFF by default on Cloud/Vercel to protect 0% Firestore quota)
  const isCloudHost = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const h = window.location.hostname || '';
    if (!h || h === 'localhost' || h === '127.0.0.1' || h.endsWith('.local')) return false;
    if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h)) return false;
    return true;
  }, []);
  const [cloudRemoteEnabled, setCloudRemoteEnabled] = useState<boolean>(false);
  const [cloudToggleBusy, setCloudToggleBusy] = useState<boolean>(false);
  const [activeScene, setActiveScene] = useState<'free' | 'explain' | 'exam' | 'calm'>('free');

  // Trainer Screen Broadcast (WebRTC HD P2P Video + Live Cursor/Laser + Smooth Canvas Fallback)
  const [isBroadcastingMyScreen, setIsBroadcastingMyScreen] = useState(false);
  const [pointerMode, setPointerMode] = useState<'cursor' | 'laser' | 'spotlight'>('laser');
  const [showBroadcastMonitor, setShowBroadcastMonitor] = useState(true);
  const [webrtcPeerCount, setWebrtcPeerCount] = useState(0);
  const broadcastStreamRef = useRef<MediaStream | null>(null);
  const broadcastVideoRef = useRef<HTMLVideoElement | null>(null);
  const broadcastPreviewVideoRef = useRef<HTMLVideoElement | null>(null);
  const broadcastTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const rtcPeersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const lastLaserSentAtRef = useRef<number>(0);
  const wsConnRef = useRef<LabWsConnection | null>(null);
  const lastMouseMoveAtRef = useRef<number>(0);
  const lastWheelAtRef = useRef<number>(0);
  const remoteStageRef = useRef<HTMLDivElement | null>(null);
  const pushFileInputRef = useRef<HTMLInputElement | null>(null);
  const viewerFileInputRef = useRef<HTMLInputElement | null>(null);
  const onToastRef = useRef(onToast);
  onToastRef.current = onToast;

  // 5 Innovative Lab Features State
  const [activeInnovationTool, setActiveInnovationTool] = useState<'none' | 'confusion' | 'groups' | 'portfolio'>('none');
  const [confusionState, setConfusionState] = useState<ConfusionStateSnapshot>({
    count: 0,
    entries: [],
    bySlide: {},
    updatedAt: 0
  });
  const [spotlightStudent, setSpotlightStudent] = useState<{
    studentCode: string;
    studentName: string;
    deviceId?: string;
  } | null>(null);
  const spotlightStudentRef = useRef<{ studentCode: string; studentName: string; deviceId?: string } | null>(null);
  spotlightStudentRef.current = spotlightStudent;
  const [whisperTarget, setWhisperTarget] = useState<{
    studentCode: string;
    studentName: string;
    targetPeerId?: string;
  } | null>(null);
  const whisperPcRef = useRef<RTCPeerConnection | null>(null);
  const whisperStreamRef = useRef<MediaStream | null>(null);
  const [portfolioItems, setPortfolioItems] = useState<PortfolioSnapshotItem[]>([]);
  const [portfolioCapturing, setPortfolioCapturing] = useState(false);

  // Fetch initial Cloud Remote Control opt-in status
  useEffect(() => {
    if (!isOpen) return;
    fetch('/api/lab/cloud-remote-control', { headers: getTrainerTokenHeaders() })
      .then((r) => r.json())
      .then((data) => {
        if (data?.success && typeof data.enabled === 'boolean') {
          setCloudRemoteEnabled(data.enabled);
        }
      })
      .catch(() => {});
  }, [isOpen]);

  const handleToggleCloudRemote = async () => {
    const next = !cloudRemoteEnabled;
    setCloudToggleBusy(true);
    try {
      const res = await fetch('/api/lab/cloud-remote-control', {
        method: 'POST',
        headers: getTrainerTokenHeaders(),
        body: JSON.stringify({ enabled: next })
      }).then((r) => r.json());
      if (res?.success) {
        setCloudRemoteEnabled(Boolean(res.enabled));
        onToastRef.current?.(
          res.enabled
            ? 'تم تفعيل التحكم والمزامنة السحابية يدوياً'
            : 'تم إيقاف التحكم السحابي (حماية كاملة للكوتة — المعمل المحلي يعمل مباشرة)',
          res.enabled ? 'info' : 'success'
        );
      }
    } catch {
      onToastRef.current?.('تعذر تحديث وضع التحكم السحابي', 'error');
    } finally {
      setCloudToggleBusy(false);
    }
  };

  const refreshHub = useCallback(async (force = false) => {
    if (!isOpen) return;
    if (isCloudHost && !cloudRemoteEnabled && !force) return;
    setLoading(true);
    try {
      const headers = getTrainerTokenHeaders();
      const [ovRes, qqRes, statusRes, subRes] = await Promise.all([
        fetch(`/api/lab-agents/overview?branchId=${encodeURIComponent(activeBranchId || 'all')}&refresh=1`, { headers }).then((r) => r.json()).catch(() => null),
        fetch('/api/lab/quick-question', { headers }).then((r) => r.json()).catch(() => null),
        fetch(`/api/lab/status?branchId=${encodeURIComponent(activeBranchId || 'global')}`).then((r) => r.json()).catch(() => null),
        fetch('/api/lab/submissions', { headers }).then((r) => r.json()).catch(() => null)
      ]);
      if (ovRes?.success && Array.isArray(ovRes.devices)) {
        setDevices((prev) => (ovRes.devices.length === 0 && prev.length > 0 ? prev : ovRes.devices));
      }
      if (qqRes?.success) {
        setConnectedStudents(qqRes.connectedStudents || []);
        setStudentScreens(qqRes.studentScreens || []);
        setRaisedHands(qqRes.raisedHands || []);
      }
      if (statusRes?.success && typeof statusRes.isOpen === 'boolean') {
        setLabIsOpen(statusRes.isOpen);
      }
      if (subRes?.success && Array.isArray(subRes.submissions)) {
        setSubmissions(subRes.submissions);
      }
    } finally {
      setLoading(false);
    }
  }, [isOpen, activeBranchId, isCloudHost, cloudRemoteEnabled]);

  useEffect(() => {
    if (!isOpen) return;
    if (!isCloudHost || cloudRemoteEnabled) {
      refreshHub();
    }
    const timer = window.setInterval(() => {
      if (!isCloudHost || cloudRemoteEnabled) {
        refreshHub();
      }
    }, 2500);
    const authHeader = getTrainerTokenHeaders().Authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const ws = connectLabWebSocket({
      role: 'trainer',
      token: token || undefined,
      branchId: activeBranchId && activeBranchId !== 'all' ? activeBranchId : 'global',
      onEvent: (event, data) => {
        if (event === 'lab:student_screen_frame' && (data?.studentCode || data?.deviceId)) {
          const codeU = String(data.studentCode || data.deviceId || '').toUpperCase();
          const devU = String(data.deviceId || '').toUpperCase();
          setStudentScreens((prev) => {
            const idx = prev.findIndex((s) => {
              const sc = String(s?.studentCode || '').toUpperCase();
              const sd = String(s?.deviceId || '').toUpperCase();
              return (codeU && sc === codeU) || (devU && sd === devU);
            });
            if (idx >= 0) {
              const next = [...prev];
              next[idx] = { ...next[idx], ...data };
              return next;
            }
            return [...prev, data];
          });
          // If this student is currently mirrored as Student Spotlight, auto-relay their fresh frame to all classmates!
          const curSpot = spotlightStudentRef.current;
          if (
            curSpot &&
            data.frame &&
            ((curSpot.studentCode && codeU === curSpot.studentCode.toUpperCase()) ||
              (curSpot.deviceId && devU === curSpot.deviceId.toUpperCase()))
          ) {
            wsConnRef.current?.send('trainer:spotlight_student_frame', { frame: data.frame });
          }
        } else if (event === 'lab:student_screen_stop' && (data?.studentCode || data?.deviceId)) {
          const codeU = String(data.studentCode || data.deviceId || '').toUpperCase();
          setStudentScreens((prev) =>
            prev.filter((s) => String(s?.studentCode || '').toUpperCase() !== codeU)
          );
        } else if (event === 'lab:raised_hands' && Array.isArray(data)) {
          setRaisedHands(data);
        } else if (event === 'lab:confusion_state' && data) {
          setConfusionState(data);
        } else if (event === 'lab:portfolio_snapshot_item' && data?.studentCode && data?.frame) {
          setPortfolioItems((prev) => {
            const codeU = String(data.studentCode).toUpperCase();
            const filtered = prev.filter((x) => x.studentCode.toUpperCase() !== codeU);
            return [
              ...filtered,
              {
                studentCode: codeU,
                studentName: String(data.studentName || codeU),
                frame: String(data.frame),
                capturedAt: Number(data.capturedAt) || Date.now()
              }
            ];
          });
        } else if (event === 'lab:init') {
          if (Array.isArray(data?.studentScreens)) {
            setStudentScreens(data.studentScreens);
          }
          if (data?.confusionState) {
            setConfusionState(data.confusionState);
          }
          if (Array.isArray(data?.onlineAgentDeviceIds)) {
            const nextMap: Record<string, boolean> = {};
            data.onlineAgentDeviceIds.forEach((id: string) => {
              if (id) nextMap[String(id).toUpperCase()] = true;
            });
            setAgentWsOnlineMap(nextMap);
          }
        } else if (event === 'lab:agent_ws_status' && data?.deviceId) {
          const key = String(data.deviceId).toUpperCase();
          setAgentWsOnlineMap((prev) => ({ ...prev, [key]: Boolean(data.online) }));
        } else if (event === 'lab:agent_command_result' && data?.deviceId) {
          if (data.type === 'collect_file' && data.status === 'executed' && data.diagnostics?.base64Content) {
            const fname = String(data.diagnostics.fileName || 'student-file');
            triggerBase64Download(fname, String(data.diagnostics.base64Content));
            onToastRef.current?.(`تم سحب وتنزيل الملف "${fname}" بنجاح`, 'success');
          } else if (
            data.type !== 'remote_mouse_move' &&
            data.type !== 'remote_mouse_click' &&
            data.type !== 'remote_mouse_wheel' &&
            data.type !== 'remote_key_press'
          ) {
            const isOk = data.status === 'executed';
            if (data.resultMessage) {
              onToastRef.current?.(String(data.resultMessage), isOk ? 'success' : 'error');
            }
          }
        } else if (event === 'lab:remote_input_fallback' && data?.deviceId) {
          const key = String(data.deviceId).toUpperCase();
          setAgentWsOnlineMap((prev) => ({ ...prev, [key]: false }));
        } else if (event === 'webrtc:request_stream' && data?.fromPeerId && broadcastStreamRef.current) {
          const peerId = String(data.fromPeerId);
          try {
            const existing = rtcPeersRef.current.get(peerId);
            if (existing) {
              try { existing.close(); } catch { /* ignore */ }
              rtcPeersRef.current.delete(peerId);
            }
            const pc = new RTCPeerConnection({
              iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
            });
            broadcastStreamRef.current.getTracks().forEach((track) => {
              if (broadcastStreamRef.current) pc.addTrack(track, broadcastStreamRef.current);
            });
            pc.onicecandidate = (ev) => {
              if (ev.candidate) {
                wsConnRef.current?.send('webrtc:ice', { toPeerId: peerId, candidate: ev.candidate });
              }
            };
            pc.onconnectionstatechange = () => {
              if (pc.connectionState === 'failed' || pc.connectionState === 'closed' || pc.connectionState === 'disconnected') {
                try { pc.close(); } catch { /* ignore */ }
                rtcPeersRef.current.delete(peerId);
                setWebrtcPeerCount(rtcPeersRef.current.size);
              } else if (pc.connectionState === 'connected') {
                setWebrtcPeerCount(rtcPeersRef.current.size);
              }
            };
            rtcPeersRef.current.set(peerId, pc);
            setWebrtcPeerCount(rtcPeersRef.current.size);
            pc.createOffer()
              .then((offer) => pc.setLocalDescription(offer).then(() => offer))
              .then((offer) => {
                wsConnRef.current?.send('webrtc:offer', { toPeerId: peerId, sdp: offer });
              })
              .catch(() => {
                rtcPeersRef.current.delete(peerId);
                setWebrtcPeerCount(rtcPeersRef.current.size);
              });
          } catch {
            // Canvas fallback continues automatically
          }
        } else if (event === 'webrtc:answer' && data?.fromPeerId && data?.sdp) {
          const pc = rtcPeersRef.current.get(String(data.fromPeerId));
          if (pc) {
            pc.setRemoteDescription(new RTCSessionDescription(data.sdp)).catch(() => {});
          }
        } else if (event === 'webrtc:ice' && data?.fromPeerId && data?.candidate) {
          const pc = rtcPeersRef.current.get(String(data.fromPeerId));
          if (pc) {
            pc.addIceCandidate(new RTCIceCandidate(data.candidate)).catch(() => {});
          }
        } else if (event === 'whisper:target_ready' && data) {
          if (!data.online || !data.targetPeerId) {
            onToastRef.current?.('الطالب غير متصل حالياً بالبوابة للهمس الصوتي', 'warning');
            if (whisperStreamRef.current) {
              whisperStreamRef.current.getTracks().forEach((t) => t.stop());
              whisperStreamRef.current = null;
            }
            setWhisperTarget(null);
            return;
          }
          const targetPeerId = String(data.targetPeerId);
          setWhisperTarget((prev) => (prev ? { ...prev, targetPeerId } : prev));
          if (whisperStreamRef.current) {
            try {
              if (whisperPcRef.current) {
                try { whisperPcRef.current.close(); } catch { /* ignore */ }
              }
              const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
              whisperPcRef.current = pc;
              whisperStreamRef.current.getTracks().forEach((track) => {
                if (whisperStreamRef.current) pc.addTrack(track, whisperStreamRef.current);
              });
              pc.onicecandidate = (ev) => {
                if (ev.candidate) {
                  wsConnRef.current?.send('whisper:ice', { toPeerId: targetPeerId, candidate: ev.candidate });
                }
              };
              pc.createOffer()
                .then((offer) => pc.setLocalDescription(offer).then(() => offer))
                .then((offer) => {
                  wsConnRef.current?.send('whisper:offer', { toPeerId: targetPeerId, sdp: offer });
                })
                .catch(() => {});
            } catch {
              // ignore
            }
          }
        } else if (event === 'whisper:answer' && data?.sdp && whisperPcRef.current) {
          whisperPcRef.current.setRemoteDescription(new RTCSessionDescription(data.sdp)).catch(() => {});
        } else if (event === 'whisper:ice' && data?.candidate && whisperPcRef.current) {
          whisperPcRef.current.addIceCandidate(new RTCIceCandidate(data.candidate)).catch(() => {});
        }
      }
    });
    wsConnRef.current = ws;
    return () => {
      window.clearInterval(timer);
      ws.close();
      wsConnRef.current = null;
    };
  }, [isOpen, activeBranchId, refreshHub, isCloudHost, cloudRemoteEnabled]);

  const stopTrainerBroadcast = useCallback(() => {
    if (broadcastTimerRef.current) {
      clearInterval(broadcastTimerRef.current);
      broadcastTimerRef.current = null;
    }
    rtcPeersRef.current.forEach((pc) => {
      try { pc.close(); } catch { /* ignore */ }
    });
    rtcPeersRef.current.clear();
    setWebrtcPeerCount(0);
    if (broadcastStreamRef.current) {
      broadcastStreamRef.current.getTracks().forEach((t) => t.stop());
      broadcastStreamRef.current = null;
    }
    if (broadcastVideoRef.current) {
      broadcastVideoRef.current.srcObject = null;
      broadcastVideoRef.current = null;
    }
    if (broadcastPreviewVideoRef.current) {
      broadcastPreviewVideoRef.current.srcObject = null;
    }
    setIsBroadcastingMyScreen(false);
    wsConnRef.current?.send('trainer:webrtc_announce', { active: false });
    wsConnRef.current?.send('trainer:screen_stop', {});
    fetch('/api/agent/broadcast/stop', {
      method: 'POST',
      headers: getTrainerTokenHeaders()
    }).catch(() => {});
    devices
      .filter((d) => d.status !== 'revoked')
      .forEach((d) => {
        fetch(`/api/lab-agents/${encodeURIComponent(d.deviceId)}/commands`, {
          method: 'POST',
          headers: getTrainerTokenHeaders(),
          body: JSON.stringify({ type: 'broadcast_screen_stop', payload: {} })
        }).catch(() => {});
      });
  }, [devices]);

  useEffect(() => {
    if (isBroadcastingMyScreen && broadcastPreviewVideoRef.current && broadcastStreamRef.current) {
      broadcastPreviewVideoRef.current.srcObject = broadcastStreamRef.current;
      broadcastPreviewVideoRef.current.play().catch(() => {});
    }
  }, [isBroadcastingMyScreen, showBroadcastMonitor]);

  const emitBroadcastPointer = (e: React.MouseEvent<HTMLDivElement>, clicking = false) => {
    if (!isBroadcastingMyScreen) return;
    const now = Date.now();
    if (!clicking && now - lastLaserSentAtRef.current < 32) return;
    lastLaserSentAtRef.current = now;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Number((((e.clientX - rect.left) / Math.max(1, rect.width)) * 100).toFixed(2));
    const y = Number((((e.clientY - rect.top) / Math.max(1, rect.height)) * 100).toFixed(2));
    wsConnRef.current?.send('trainer:screen_laser', {
      x: Math.max(0, Math.min(100, x)),
      y: Math.max(0, Math.min(100, y)),
      mode: pointerMode,
      clicking
    });
  };

  useEffect(() => {
    return () => {
      if (broadcastTimerRef.current) clearInterval(broadcastTimerRef.current);
      rtcPeersRef.current.forEach((pc) => {
        try { pc.close(); } catch { /* ignore */ }
      });
      rtcPeersRef.current.clear();
      if (broadcastStreamRef.current) broadcastStreamRef.current.getTracks().forEach((t) => t.stop());
      if (whisperPcRef.current) {
        try { whisperPcRef.current.close(); } catch { /* ignore */ }
        whisperPcRef.current = null;
      }
      if (whisperStreamRef.current) {
        whisperStreamRef.current.getTracks().forEach((t) => t.stop());
        whisperStreamRef.current = null;
      }
    };
  }, []);

  // ====================================================
  // 5 Innovative Lab Feature Handlers
  // ====================================================
  const stopPrivateWhisper = useCallback(() => {
    if (whisperPcRef.current) {
      try { whisperPcRef.current.close(); } catch { /* ignore */ }
      whisperPcRef.current = null;
    }
    if (whisperStreamRef.current) {
      whisperStreamRef.current.getTracks().forEach((t) => t.stop());
      whisperStreamRef.current = null;
    }
    if (whisperTarget) {
      wsConnRef.current?.send('whisper:stop', {
        studentCode: whisperTarget.studentCode,
        toPeerId: whisperTarget.targetPeerId
      });
    }
    setWhisperTarget(null);
  }, [whisperTarget]);

  const handleTogglePrivateWhisper = useCallback(
    async (studentCode: string, studentName: string) => {
      const codeU = String(studentCode || '').trim().toUpperCase();
      if (!codeU) {
        onToast?.('لا يوجد طالب مسجّل على هذا الجهاز للهمس الصوتي', 'warning');
        return;
      }
      if (whisperTarget && whisperTarget.studentCode === codeU) {
        stopPrivateWhisper();
        onToast?.(`تم إنهاء الهمس الصوتي مع ${studentName}`, 'info');
        return;
      }
      stopPrivateWhisper();
      try {
        const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        whisperStreamRef.current = audioStream;
        setWhisperTarget({ studentCode: codeU, studentName });
        wsConnRef.current?.send('whisper:start', { studentCode: codeU, trainerName: 'المدرب' });
        onToast?.(`الهمس الصوتي الفردي نشط الآن مع ${studentName} فقط 🎧`, 'success');
      } catch {
        onToast?.('يرجى السماح بصلاحية الميكروفون لبدء الهمس الصوتي الفردي', 'error');
      }
    },
    [whisperTarget, stopPrivateWhisper, onToast]
  );

  const mergedSeats = useMemo(() => {
    const handMap = new Map(raisedHands.map((h) => [String(h.studentCode || '').toUpperCase(), h]));
    const screenMap = new Map(studentScreens.map((s) => [String(s.studentCode || '').toUpperCase(), s]));
    const screenByDevMap = new Map<string, any>();
    studentScreens.forEach((s) => {
      if (s?.deviceId) {
        screenByDevMap.set(String(s.deviceId).toUpperCase(), s);
      }
    });
    const connMap = new Map(connectedStudents.map((s) => [String(s.studentCode || '').toUpperCase(), s]));

    const rows = devices.map((d) => {
      const codeUpper = String(d.currentStudentCode || '').toUpperCase();
      const devUpper = String(d.deviceId || '').toUpperCase();
      const matchedScreen =
        (codeUpper ? screenMap.get(codeUpper) : undefined) ||
        (devUpper ? screenByDevMap.get(devUpper) || screenMap.get(devUpper) : undefined);
      return {
        ...d,
        seatKey: d.deviceId,
        studentName: d.currentStudentName || connMap.get(codeUpper)?.studentName || '',
        studentCode: d.currentStudentCode || '',
        hand: codeUpper ? handMap.get(codeUpper) : undefined,
        screen: matchedScreen,
        wsConn: codeUpper ? connMap.get(codeUpper) : undefined
      };
    });

    connectedStudents.forEach((st) => {
      const codeUpper = String(st.studentCode || '').toUpperCase();
      if (!codeUpper) return;
      if (!rows.some((r) => String(r.studentCode || '').toUpperCase() === codeUpper)) {
        rows.push({
          deviceId: `WEB-${codeUpper}`,
          machineName: `متصفح الطالب (${codeUpper})`,
          branchId: st.branchId || activeBranchId,
          labName: 'جلسة ويب',
          status: st.wsOnline ? 'online' : 'offline',
          agentVersion: 'Web Kiosk',
          latencyMs: st.latencyMs,
          currentStudentCode: st.studentCode,
          currentStudentName: st.studentName,
          studentName: st.studentName,
          studentCode: st.studentCode,
          seatKey: `WEB-${codeUpper}`,
          hand: handMap.get(codeUpper),
          screen: screenMap.get(codeUpper),
          wsConn: st,
          isWebOnly: true
        });
      }
    });

    return rows;
  }, [devices, connectedStudents, studentScreens, raisedHands, activeBranchId]);

  const selectedSeat = useMemo(() => {
    if (!selectedSeatKey) return null;
    return mergedSeats.find((s) => s.seatKey === selectedSeatKey) || null;
  }, [mergedSeats, selectedSeatKey]);

  const selectedSeatIdx = useMemo(() => {
    if (!selectedSeatKey) return -1;
    return mergedSeats.findIndex((s) => s.seatKey === selectedSeatKey);
  }, [mergedSeats, selectedSeatKey]);

  const sendSignedDeviceCommand = async (
    deviceId: string,
    type: string,
    payload: Record<string, any> = {},
    silent = false
  ) => {
    if (!deviceId) return;
    if (deviceId.startsWith('WEB-')) {
      const studentCode = deviceId.replace(/^WEB-/, '').trim();
      if (type === 'notify_student' || type === 'request_screen_share') {
        try {
          const actionBody =
            type === 'notify_student'
              ? {
                  action: 'reply_student',
                  studentCode,
                  text: String(payload?.message || 'تنبيه من المدرب'),
                  branchId: activeBranchId || 'global'
                }
              : {
                  action: 'request_screen',
                  studentCode,
                  trainerName: String(payload?.trainerName || 'المدرب'),
                  branchId: activeBranchId || 'global'
                };
          const res = await fetch('/api/lab/trainer-inbox/action', {
            method: 'POST',
            headers: getTrainerTokenHeaders(),
            body: JSON.stringify(actionBody)
          }).then((r) => r.json());
          if (!silent) {
            if (res?.success) {
              onToast?.(type === 'notify_student' ? 'تم إرسال الرسالة للطالب' : 'تم إرسال طلب مشاركة الشاشة للطالب', 'success');
              refreshHub();
            } else {
              onToast?.(res?.error || 'تعذر تنفيذ الطلب', 'error');
            }
          }
        } catch {
          if (!silent) onToast?.('فشل الاتصال بالخادم', 'error');
        }
        return;
      }
      if (!silent) {
        onToast?.('هذه المحطة تعمل عبر المتصفح فقط (التحكم الكامل بالماوس والكيبورد يتطلب تشغيل وكيل Windows)', 'info');
      }
      return;
    }
    try {
      const res = await fetch(`/api/lab-agents/${encodeURIComponent(deviceId)}/commands`, {
        method: 'POST',
        headers: getTrainerTokenHeaders(),
        body: JSON.stringify({ type, payload })
      }).then((r) => r.json());
      if (!silent) {
        if (res?.success) {
          onToast?.(`تم إرسال الأمر للجهاز`, 'success');
          refreshHub();
        } else {
          onToast?.(res?.error || 'تعذر تنفيذ الأمر', 'error');
        }
      }
    } catch {
      if (!silent) onToast?.('فشل الاتصال بالخادم', 'error');
    }
  };

  const handleToggleStudentSpotlight = (seat: {
    studentCode?: string;
    studentName?: string;
    deviceId?: string;
    frame?: string;
    screen?: any;
  }) => {
    const codeU = String(seat.studentCode || '').trim().toUpperCase();
    if (!codeU) {
      onToast?.('لا يوجد طالب مسجّل على هذا الجهاز لعرض شاشته', 'warning');
      return;
    }
    if (spotlightStudent && spotlightStudent.studentCode === codeU) {
      wsConnRef.current?.send('trainer:spotlight_student_stop', {});
      setSpotlightStudent(null);
      onToast?.('تم إنهاء عرض شاشة الطالب المبدع للفصل', 'info');
      return;
    }
    const initialFrame = seat.frame || seat.screen?.frame || '';
    setSpotlightStudent({
      studentCode: codeU,
      studentName: seat.studentName || codeU,
      deviceId: seat.deviceId
    });
    wsConnRef.current?.send('trainer:spotlight_student_start', {
      studentCode: codeU,
      studentName: seat.studentName || codeU,
      deviceId: seat.deviceId,
      initialFrame
    });
    if (seat.deviceId && !String(seat.deviceId).startsWith('WEB-')) {
      sendSignedDeviceCommand(seat.deviceId, 'capture_screen', {}, true);
    }
    onToast?.(`يتم الآن بث شاشة الطالب المبدع "${seat.studentName || codeU}" للفصل كله!`, 'success');
  };

  const handleClearConfusion = () => {
    wsConnRef.current?.send('lab:confusion_clear', {});
    setConfusionState({ count: 0, entries: [], bySlide: {}, updatedAt: Date.now() });
    onToast?.('تم مسح إشارات خريطة الارتباك بنجاح', 'success');
  };

  const handleSendTierGroupMessage = (codes: string[], tierLabel: string, message: string) => {
    const text = message.trim();
    if (!codes.length || !text) return;
    codes.forEach((code) => {
      wsConnRef.current?.send('trainer:message', {
        targetStudentCode: code,
        text: `[${tierLabel}] ${text}`,
        trainerName: 'المدرب'
      });
    });
    onToast?.(`تم إرسال التوجيه إلى ${codes.length} طالب في "${tierLabel}"`, 'success');
  };

  const handleCapturePortfolioSnapshot = () => {
    setPortfolioCapturing(true);
    const requestId = `snap_${Date.now()}`;
    const harvested: PortfolioSnapshotItem[] = [];
    const seen = new Set<string>();
    mergedSeats.forEach((seat: any) => {
      const codeU = String(seat.studentCode || '').trim().toUpperCase();
      const frame = seat.screen?.frame;
      if (codeU && frame && !seen.has(codeU)) {
        seen.add(codeU);
        harvested.push({
          studentCode: codeU,
          studentName: seat.studentName || codeU,
          machineName: seat.machineName,
          frame,
          capturedAt: Date.now()
        });
      }
    });
    if (harvested.length > 0) {
      setPortfolioItems(harvested);
    }
    wsConnRef.current?.send('trainer:portfolio_snapshot_request', { requestId });
    devices
      .filter((d) => d.status === 'online')
      .forEach((d) => {
        sendSignedDeviceCommand(d.deviceId, 'capture_screen', {}, true);
      });
    window.setTimeout(() => {
      setPortfolioCapturing(false);
      onToast?.('تم التقاط لقطة الإنجاز الجماعية للمعمل — جاهزة للتنزيل أو الإرسال لأولياء الأمور', 'success');
    }, 1200);
  };

  const handleToggleTrainerBroadcast = async () => {
    if (isBroadcastingMyScreen) {
      stopTrainerBroadcast();
      onToast?.('تم إيقاف مشاركة شاشتك مع المعمل', 'info');
      return;
    }
    if (!navigator.mediaDevices?.getDisplayMedia) {
      onToast?.('المتصفح لا يدعم التقاط الشاشة في هذا الوضع — افتح عبر تطبيق سطح المكتب أو رابط آمن', 'warning');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 24, max: 30 } },
        audio: false
      });
      const video = document.createElement('video');
      video.srcObject = stream;
      video.muted = true;
      await video.play();
      broadcastStreamRef.current = stream;
      broadcastVideoRef.current = video;
      setIsBroadcastingMyScreen(true);
      setShowBroadcastMonitor(true);

      const captureFrame = (): string => {
        if (!broadcastVideoRef.current) return '';
        const v = broadcastVideoRef.current;
        const w = v.videoWidth || 1280;
        const h = v.videoHeight || 720;
        const scale = Math.min(1, 1024 / Math.max(1, w));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(w * scale));
        c.height = Math.max(1, Math.round(h * scale));
        const ctx = c.getContext('2d');
        if (!ctx) return '';
        ctx.drawImage(v, 0, 0, c.width, c.height);
        return c.toDataURL('image/jpeg', 0.62);
      };

      const initialFrame = captureFrame();
      wsConnRef.current?.send('trainer:screen_start', {
        sourceType: 'screen',
        title: 'شاشة المدرب المباشرة (فيديو حي)',
        trainerName: 'المدرب',
        broadcastToAllLab: true
      });
      wsConnRef.current?.send('trainer:webrtc_announce', {
        active: true,
        title: 'شاشة المدرب المباشرة (فيديو حي)',
        trainerName: 'المدرب'
      });
      fetch('/api/agent/broadcast/start', {
        method: 'POST',
        headers: getTrainerTokenHeaders(),
        body: JSON.stringify({
          trainerName: 'المدرب',
          title: 'شاشة المدرب المباشرة (فيديو حي)',
          sourceType: 'screen',
          initialFrame,
          broadcastToAllLab: true
        })
      }).catch(() => {});

      devices
        .filter((d) => d.status !== 'revoked')
        .forEach((d) => {
          sendSignedDeviceCommand(d.deviceId, 'broadcast_screen_start', { trainerName: 'المدرب' }, true);
        });

      let frameTick = 0;
      broadcastTimerRef.current = setInterval(() => {
        const f = captureFrame();
        if (!f) return;
        const sentWs = wsConnRef.current?.send('trainer:screen_frame', { frame: f });
        if (!sentWs || frameTick % 8 === 0) {
          fetch('/api/agent/broadcast/frame', {
            method: 'POST',
            headers: getTrainerTokenHeaders(),
            body: JSON.stringify({ frame: f })
          }).catch(() => {});
        }
        frameTick += 1;
      }, 240);

      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        stopTrainerBroadcast();
        onToast?.('توقفت مشاركة شاشتك', 'info');
      });

      onToast?.('بدأ بث شاشتك فيديو فائق السلاسة (WebRTC + مؤشر حي) لجميع الطلاب الآن', 'success');
    } catch {
      // User cancelled picker
    }
  };

  const applyClassroomScene = async (scene: 'free' | 'explain' | 'exam' | 'calm') => {
    setActiveScene(scene);
    if (scene === 'free') {
      setExamModeActive(false);
      if (!labIsOpen) await toggleAllFocusLock(false);
      onToast?.('وضع التطبيق الحر مفعّل — جميع الأجهزة مفتوحة للطلاب', 'success');
    } else if (scene === 'explain') {
      setExamModeActive(false);
      if (labIsOpen) await toggleAllFocusLock(true);
      onToast?.('وضع الشرح — تم قفل التشتيت لتركيز الطلاب على الشرح', 'info');
    } else if (scene === 'exam') {
      setExamModeActive(true);
      if (!labIsOpen) await toggleAllFocusLock(false);
      onToast?.('وضع الاختبار مفعّل — المتابعة المركّزة تعمل الآن', 'warning');
    } else if (scene === 'calm') {
      setExamModeActive(false);
      if (labIsOpen) await toggleAllFocusLock(true);
      onToast?.('وضع الهدوء — جميع الشاشات مقفلة برسالة انتظار هادئة', 'info');
    }
  };

  const openLiveViewerForSeat = (seat: any, autoEnableRemote = false) => {
    setSelectedSeatKey(seat.seatKey);
    setViewerOpen(true);
    setRemoteActive(autoEnableRemote);
    sendSignedDeviceCommand(
      seat.deviceId,
      autoEnableRemote ? 'remote_control_start' : 'request_screen_share',
      { trainerName: 'المدرب', lanLiveView: true },
      true
    );
    if (autoEnableRemote) {
      setTimeout(() => remoteStageRef.current?.focus(), 120);
    }
    if (seat.studentCode) {
      fetch('/api/lab/trainer-inbox/action', {
        method: 'POST',
        headers: getTrainerTokenHeaders(),
        body: JSON.stringify({
          action: 'request_screen',
          studentCode: seat.studentCode,
          studentName: seat.studentName || seat.studentCode,
          trainerName: 'المدرب',
          branchId: activeBranchId || 'global'
        })
      }).catch(() => {});
    }
  };

  const closeLiveViewer = () => {
    if (selectedSeat) {
      sendSignedDeviceCommand(selectedSeat.deviceId, 'remote_control_stop', {}, true);
    }
    setRemoteActive(false);
    setViewerOpen(false);
  };

  const stepSeat = (dir: -1 | 1) => {
    if (mergedSeats.length <= 1 || selectedSeatIdx < 0) return;
    if (selectedSeat) {
      sendSignedDeviceCommand(selectedSeat.deviceId, 'remote_control_stop', {}, true);
    }
    const nextIdx = (selectedSeatIdx + dir + mergedSeats.length) % mergedSeats.length;
    const nextSeat = mergedSeats[nextIdx];
    if (nextSeat) {
      setSelectedSeatKey(nextSeat.seatKey);
      sendSignedDeviceCommand(
        nextSeat.deviceId,
        remoteActive ? 'remote_control_start' : 'request_screen_share',
        { trainerName: 'المدرب', lanLiveView: true },
        true
      );
    }
  };

  const toggleAllFocusLock = async (lockAll: boolean) => {
    try {
      await fetch('/api/lab/status', {
        method: 'POST',
        headers: getTrainerTokenHeaders(),
        body: JSON.stringify({
          isOpen: !lockAll,
          branchId: activeBranchId || 'global'
        })
      });
      await Promise.all(
        devices
          .filter((d) => d.status !== 'revoked')
          .map((d) =>
            fetch(`/api/lab-agents/${encodeURIComponent(d.deviceId)}/commands`, {
              method: 'POST',
              headers: getTrainerTokenHeaders(),
              body: JSON.stringify({
                type: lockAll ? 'focus_lock' : 'focus_unlock',
                payload: { message: 'انتظر وتابع الشرح' }
              })
            }).catch(() => {})
          )
      );
      setLabIsOpen(!lockAll);
      onToast?.(lockAll ? 'تم تفعيل قفل التركيز لجميع الأجهزة' : 'تم فك قفل التركيز عن الجميع', 'success');
      refreshHub();
    } catch {
      onToast?.('تعذر تغيير حالة قفل التركيز', 'error');
    }
  };

  const handleAckHand = async (studentCode: string, studentName?: string) => {
    try {
      await fetch('/api/lab/ack-hand', {
        method: 'POST',
        headers: getTrainerTokenHeaders(),
        body: JSON.stringify({ studentCode, studentName, reply: 'تم استلام طلبك والمدرب في طريقه إليك 👍' })
      });
      onToast?.(`تم الرد على طلب مساعدة ${studentName || studentCode}`, 'success');
      refreshHub();
    } catch {
      onToast?.('تعذر إغلاق طلب المساعدة', 'error');
    }
  };

  const handlePushUrlToRoom = async (urlVal?: string) => {
    const clean = String(urlVal ?? pushUrlInput).trim();
    if (!clean) return;
    try {
      await fetch('/api/lab/push-url', {
        method: 'POST',
        headers: getTrainerTokenHeaders(),
        body: JSON.stringify({ url: clean, title: 'رابط مرسل من المدرب' })
      });
      if (urlVal === undefined) setPushUrlInput('');
      else setViewerUrlInput('');
      onToast?.('تم فتح الرابط لدى أجهزة الطلاب المتصلة', 'success');
    } catch {
      onToast?.('تعذر إرسال الرابط', 'error');
    }
  };

  const handleLaunchApp = (targetDeviceId?: string) => {
    const app = APPROVED_APPS.find((a) => a.id === selectedApp) || APPROVED_APPS[0];
    if (targetDeviceId) {
      sendSignedDeviceCommand(targetDeviceId, 'launch_approved_app', {
        executable: app.executable,
        appId: app.id
      });
      return;
    }
    devices
      .filter((d) => d.status !== 'revoked')
      .forEach((d) =>
        sendSignedDeviceCommand(d.deviceId, 'launch_approved_app', {
          executable: app.executable,
          appId: app.id
        })
      );
  };

  const handleDistributeFile = async () => {
    const cleanUrl = distributeFileUrl.trim();
    if (!cleanUrl) return;
    const fName = distributeFileName.trim() || cleanUrl.split('/').pop() || 'material';
    await Promise.all(
      devices
        .filter((d) => d.status !== 'revoked')
        .map((d) =>
          sendSignedDeviceCommand(d.deviceId, 'distribute_file', {
            fileUrl: cleanUrl,
            fileName: fName
          })
        )
    );
    setDistributeFileUrl('');
    setDistributeFileName('');
  };

  const handlePushLocalFile = async (file: File, targetDeviceId?: string) => {
    if (!file) return;
    const maxBytes = 6 * 1024 * 1024;
    if (file.size > maxBytes) {
      onToast?.('حجم الملف يتجاوز 6 ميجابايت للرفع المباشر السريع — استخدم رابطاً مباشراً للملفات الكبيرة', 'warning');
      return;
    }
    setFileBusy(true);
    try {
      const base64Content = await readFileAsBase64(file);
      const targets = targetDeviceId
        ? [targetDeviceId]
        : devices.filter((d) => d.status !== 'revoked').map((d) => d.deviceId);
      if (targets.length === 0) {
        onToast?.('لا توجد أجهزة معمل مسجلة لإرسال الملف', 'warning');
        return;
      }
      await Promise.all(
        targets.map((devId) =>
          sendSignedDeviceCommand(
            devId,
            'distribute_file',
            {
              fileName: file.name,
              base64Content,
              relativePath: `Shared/Approved Materials/${file.name}`
            },
            targets.length > 1
          )
        )
      );
      onToast?.(
        targetDeviceId
          ? `تم إرسال "${file.name}" إلى الجهاز بنجاح`
          : `تم توزيع "${file.name}" إلى ${targets.length} جهاز بالمعمل`,
        'success'
      );
    } catch {
      onToast?.('تعذر قراءة أو إرسال الملف', 'error');
    } finally {
      setFileBusy(false);
    }
  };

  const handleCollectFile = async (deviceId: string) => {
    const cleanRel = collectPathInput.trim();
    if (!cleanRel) {
      onToast?.('اكتب مسار الملف النسبي داخل مجلد الطالب (مثال: Submissions/work.py)', 'warning');
      return;
    }
    await sendSignedDeviceCommand(deviceId, 'collect_file', { relativePath: cleanRel }, false);
    onToast?.('تم إرسال طلب سحب الملف — سيبدأ التنزيل تلقائياً عند الاستجابة', 'info');
  };

  const handleInstallPackage = async (targetDeviceId?: string) => {
    const cleanTarget = installerTarget.trim();
    if (!cleanTarget) {
      onToast?.('أدخل معرّف winget أو رابط المثبّت المباشر', 'warning');
      return;
    }
    const targets = targetDeviceId
      ? [targetDeviceId]
      : devices.filter((d) => d.status !== 'revoked').map((d) => d.deviceId);
    if (targets.length === 0) {
      onToast?.('لا توجد أجهزة مستهدفة', 'warning');
      return;
    }
    await Promise.all(
      targets.map((devId) =>
        sendSignedDeviceCommand(
          devId,
          'install_package',
          { mode: installerMode, target: cleanTarget },
          targets.length > 1
        )
      )
    );
    onToast?.(
      targetDeviceId
        ? `تم إرسال أمر تثبيت (${cleanTarget}) للجهاز`
        : `تم إرسال أمر تثبيت (${cleanTarget}) إلى ${targets.length} جهاز`,
      'success'
    );
  };

  const executeConfirmedPowerAction = async () => {
    if (!powerConfirm) return;
    const { action, deviceId, label } = powerConfirm;
    setPowerConfirm(null);
    const targets = deviceId
      ? [deviceId]
      : devices.filter((d) => d.status !== 'revoked').map((d) => d.deviceId);
    if (targets.length === 0) return;
    await Promise.all(
      targets.map((devId) =>
        sendSignedDeviceCommand(devId, action, { delaySec: 10 }, targets.length > 1)
      )
    );
    onToast?.(`تم إرسال أمر "${label}" إلى ${targets.length === 1 ? 'الجهاز المحدد' : `${targets.length} جهاز`}`, 'success');
  };

  const handleSendWol = async (deviceId: string, macAddress?: string) => {
    if (!deviceId || deviceId.startsWith('WEB-')) return;
    try {
      const res = await fetch(`/api/lab-agents/${encodeURIComponent(deviceId)}/wol`, {
        method: 'POST',
        headers: getTrainerTokenHeaders(),
        body: JSON.stringify(macAddress ? { macAddress } : {})
      }).then((r) => r.json());
      if (res?.success) {
        onToast?.(`تم إرسال إشارة التشغيل عن بُعد (Wake-on-LAN) إلى ${res.macAddress}`, 'success');
        setWolTarget(null);
      } else {
        onToast?.(res?.error || 'تعذر إرسال Wake-on-LAN — تأكد من عنوان MAC', 'warning');
      }
    } catch {
      onToast?.('فشل الاتصال بالخادم لتنفيذ Wake-on-LAN', 'error');
    }
  };

  const handleSendDirectMessage = async (deviceId: string) => {
    const msg = directMessageInput.trim();
    if (!msg) return;
    await sendSignedDeviceCommand(deviceId, 'notify_student', { title: 'رسالة من المدرب', message: msg }, false);
    setDirectMessageInput('');
  };

  // Real-time <5ms remote input over persistent WebSocket with automatic HTTP fallback
  const sendRealtimeInput = (
    deviceId: string,
    type: 'remote_mouse_move' | 'remote_mouse_click' | 'remote_mouse_wheel' | 'remote_key_press',
    payload: Record<string, any>
  ) => {
    if (!deviceId || deviceId.startsWith('WEB-')) return;
    const isWsAgentUp = Boolean(agentWsOnlineMap[deviceId.toUpperCase()]);
    if (isWsAgentUp && wsConnRef.current?.send('trainer:remote_input', { deviceId, type, payload })) {
      return;
    }
    sendSignedDeviceCommand(deviceId, type, payload, true);
  };

  const sendRemoteClick = (e: React.MouseEvent<HTMLDivElement>, button: 'left' | 'right', doubleClick = false) => {
    if (!selectedSeat || !remoteActive) return;
    remoteStageRef.current?.focus();
    const rect = e.currentTarget.getBoundingClientRect();
    const xNorm = Number(((e.clientX - rect.left) / Math.max(1, rect.width)).toFixed(4));
    const yNorm = Number(((e.clientY - rect.top) / Math.max(1, rect.height)).toFixed(4));
    sendRealtimeInput(selectedSeat.deviceId, 'remote_mouse_click', { xNorm, yNorm, button, doubleClick });
  };

  const sendRemoteMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!selectedSeat || !remoteActive) return;
    const now = Date.now();
    if (now - lastMouseMoveAtRef.current < 50) return;
    lastMouseMoveAtRef.current = now;
    const rect = e.currentTarget.getBoundingClientRect();
    const xNorm = Number(((e.clientX - rect.left) / Math.max(1, rect.width)).toFixed(4));
    const yNorm = Number(((e.clientY - rect.top) / Math.max(1, rect.height)).toFixed(4));
    sendRealtimeInput(selectedSeat.deviceId, 'remote_mouse_move', { xNorm, yNorm });
  };

  const sendRemoteWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!selectedSeat || !remoteActive) return;
    e.preventDefault();
    const now = Date.now();
    if (now - lastWheelAtRef.current < 70) return;
    lastWheelAtRef.current = now;
    const rect = e.currentTarget.getBoundingClientRect();
    const xNorm = Number(((e.clientX - rect.left) / Math.max(1, rect.width)).toFixed(4));
    const yNorm = Number(((e.clientY - rect.top) / Math.max(1, rect.height)).toFixed(4));
    sendRealtimeInput(selectedSeat.deviceId, 'remote_mouse_wheel', { xNorm, yNorm, deltaY: Math.round(e.deltaY) });
  };

  const handleSendKeysText = () => {
    if (!selectedSeat || !remoteKeyInput) return;
    const escaped = remoteKeyInput.replace(/([+^%~(){}[\]])/g, '{$1}');
    sendRealtimeInput(selectedSeat.deviceId, 'remote_key_press', { keys: escaped });
    setRemoteKeyInput('');
  };

  if (!isOpen) return null;

  return (
    <div
      data-modal-fullscreen={isFullscreen ? 'true' : undefined}
      className={`fixed inset-0 z-[1040] bg-slate-950/85 backdrop-blur-md flex items-center justify-center ${
        isFullscreen ? 'p-0' : 'p-1.5 sm:p-3'
      }`}
      dir="rtl"
    >
      <div
        data-modal-fullscreen={isFullscreen ? 'true' : undefined}
        className={`w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden flex flex-col ${
          isFullscreen
            ? 'w-screen max-w-none h-[100dvh] max-h-[100dvh] rounded-none border-0'
            : 'max-w-[96vw] xl:max-w-7xl h-[94dvh] max-h-[94dvh] rounded-2xl sm:rounded-3xl'
        }`}
      >
        {/* Header Bar */}
        <div className="px-4 sm:px-5 py-3.5 bg-gradient-to-l from-slate-900 via-indigo-950 to-emerald-950 text-white flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center shrink-0">
              <Monitor className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h2 className="text-sm sm:text-lg font-black">غرفة قيادة المعمل المباشرة — تحكم كامل</h2>
              <p className="text-[11px] text-slate-300">
                أجهزة: {devices.length} · طلاب متصلون: {connectedStudents.length} · طلبات مساعدة: {raisedHands.length}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleTrainerBroadcast}
              className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow transition-all ${
                isBroadcastingMyScreen
                  ? 'bg-rose-600 hover:bg-rose-500 text-white animate-pulse'
                  : 'bg-sky-600 hover:bg-sky-500 text-white'
              }`}
            >
              {isBroadcastingMyScreen ? <MonitorOff className="w-4 h-4" /> : <MonitorUp className="w-4 h-4" />}
              <span>{isBroadcastingMyScreen ? 'إيقاف مشاركة شاشتي' : 'مشاركة شاشتي للمعمل'}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleAllFocusLock(labIsOpen)}
              className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer ${
                !labIsOpen
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
              }`}
            >
              {!labIsOpen ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              <span>{!labIsOpen ? 'فك قفل التركيز' : 'قفل التركيز'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const next = !examModeActive;
                setExamModeActive(next);
                onToast?.(next ? 'تم تفعيل وضع الاختبار للمتابعة المركّزة' : 'تم إنهاء وضع الاختبار', 'info');
              }}
              className={`px-3 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer ${
                examModeActive ? 'bg-rose-600 text-white' : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              <ShieldAlert className="w-4 h-4" />
              <span>{examModeActive ? 'الاختبار مفعّل' : 'وضع الاختبار'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowProDrawer((v) => (v === 'installer' ? 'none' : 'installer'))}
              className={`px-3 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer ${
                showProDrawer === 'installer' ? 'bg-violet-600 text-white' : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
              title="تثبيت برامج صامت عن بُعد"
            >
              <Package className="w-4 h-4 text-violet-300" />
              <span className="hidden sm:inline">تثبيت</span>
            </button>

            <button
              type="button"
              onClick={() => setShowProDrawer((v) => (v === 'power' ? 'none' : 'power'))}
              className={`px-3 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer ${
                showProDrawer === 'power' ? 'bg-rose-600 text-white' : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
              title="إدارة طاقة أجهزة المعمل"
            >
              <Power className="w-4 h-4 text-rose-300" />
              <span className="hidden sm:inline">الطاقة</span>
            </button>

            <button
              type="button"
              onClick={() => setShowLessonDrawer((v) => !v)}
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-amber-300" />
              <span className="hidden md:inline">خطة الدرس</span>
            </button>

            {layoutMode === 'grid' && (
              <div className="hidden md:flex items-center gap-1 px-2 py-1.5 rounded-xl bg-white/10 text-white" title="حجم مصغرات الشاشات">
                <ZoomIn className="w-3.5 h-3.5 text-slate-300" />
                {(['sm', 'md', 'lg'] as const).map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => setGridZoom(z)}
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-black cursor-pointer ${
                      gridZoom === z ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {z === 'sm' ? 'S' : z === 'md' ? 'M' : 'L'}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => setLayoutMode((m) => (m === 'grid' ? 'rows' : 'grid'))}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              title="تبديل عرض الشبكة / الصفوف"
            >
              {layoutMode === 'grid' ? <Rows3 className="w-4 h-4" /> : <LayoutGrid className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={handleToggleCloudRemote}
              disabled={cloudToggleBusy}
              className={`px-3 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer border transition-colors ${
                cloudRemoteEnabled
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200 hover:bg-emerald-500/30'
                  : 'bg-slate-800/80 border-slate-600 text-slate-300 hover:bg-slate-700'
              }`}
              title="التحكم السحابي للأجهزة: متوقف افتراضياً لحماية كوتة السحابة (0% استهلاك)، والمعمل المحلي يعمل مباشرة دائماً"
            >
              {cloudRemoteEnabled ? <Cloud className="w-4 h-4 text-emerald-300" /> : <CloudOff className="w-4 h-4 text-slate-400" />}
              <span className="hidden xl:inline">{cloudRemoteEnabled ? 'تحكم سحابي: مفعّل' : 'سحابي: متوقف (0% كوتة)'}</span>
            </button>

            <button
              type="button"
              onClick={() => refreshHub(true)}
              disabled={loading}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              title="تحديث"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              data-modal-fs-toggle="true"
              onClick={() => setIsFullscreen((f) => !f)}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              title={isFullscreen ? 'تصغير' : 'ملء الشاشة'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => {
                if (isBroadcastingMyScreen) stopTrainerBroadcast();
                onClose();
              }}
              className="p-2 rounded-xl bg-white/10 hover:bg-rose-600 text-white cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Classroom Scene Presets + Live Attention Pulse Bar */}
        <div className="px-4 sm:px-5 py-2 bg-slate-100/90 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-black text-slate-500 dark:text-slate-400 ml-1">مشهد الحصة:</span>
            {([
              { id: 'free', label: 'التطبيق الحر', icon: Play },
              { id: 'explain', label: 'وضع الشرح', icon: Focus },
              { id: 'exam', label: 'وضع الاختبار', icon: ShieldAlert },
              { id: 'calm', label: 'وضع الهدوء', icon: Moon }
            ] as const).map((sc) => {
              const Icon = sc.icon;
              const isAct = activeScene === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => applyClassroomScene(sc.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black flex items-center gap-1 cursor-pointer transition-colors ${
                    isAct
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{sc.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            <button
              type="button"
              onClick={() => setActiveInnovationTool((prev) => (prev === 'confusion' ? 'none' : 'confusion'))}
              className={`px-2.5 py-1 rounded-lg font-black flex items-center gap-1 cursor-pointer transition-colors ${
                confusionState.count > 0
                  ? 'bg-rose-600 text-white animate-pulse shadow-sm'
                  : activeInnovationTool === 'confusion'
                  ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200 border border-rose-300'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-rose-400'
              }`}
              title="خريطة الارتباك اللحظية (الطلاب الذين ضغطوا: مش فاهم النقطة دي)"
            >
              <Flame className="w-3.5 h-3.5" />
              <span>خريطة الارتباك</span>
              <span className="px-1.5 rounded bg-black/15 text-[10px] tabular-nums">{confusionState.count}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveInnovationTool((prev) => (prev === 'groups' ? 'none' : 'groups'))}
              className={`px-2.5 py-1 rounded-lg font-black flex items-center gap-1 cursor-pointer transition-colors ${
                activeInnovationTool === 'groups'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-indigo-400'
              }`}
              title="التقسيم التلقائي للمجموعات الذكية"
            >
              <Users className="w-3.5 h-3.5" />
              <span>مجموعات ذكية</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveInnovationTool('portfolio');
                if (portfolioItems.length === 0) handleCapturePortfolioSnapshot();
              }}
              className={`px-2.5 py-1 rounded-lg font-black flex items-center gap-1 cursor-pointer transition-colors ${
                activeInnovationTool === 'portfolio'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-emerald-400'
              }`}
              title="لقطة الإنجاز الجماعية بضغطة زر"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>لقطة المعمل</span>
            </button>

            <span className="hidden sm:inline text-slate-300 dark:text-slate-700">|</span>
            <span>متصل: <strong className="text-emerald-600 dark:text-emerald-400">{Object.values(agentWsOnlineMap).filter(Boolean).length}</strong></span>
            <span>·</span>
            <span>طلاب: <strong className="text-indigo-600 dark:text-indigo-400">{connectedStudents.length}</strong></span>
            <span>·</span>
            <span>رفع يد: <strong className={raisedHands.length > 0 ? 'text-amber-600 dark:text-amber-400' : ''}>{raisedHands.length}</strong></span>
          </div>
        </div>

        {/* Active Student Spotlight Mirror Banner */}
        {spotlightStudent && (
          <div className="px-5 py-2 bg-gradient-to-l from-amber-500 via-orange-500 to-amber-500 text-slate-950 text-xs font-black flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <Tv className="w-4 h-4 animate-pulse" />
              <span>شاشة الطالب المبدع «{spotlightStudent.studentName}» ({spotlightStudent.studentCode}) تُبث الآن مباشرة على شاشات كل الفصل!</span>
            </div>
            <button
              type="button"
              onClick={() => {
                wsConnRef.current?.send('trainer:spotlight_student_stop', {});
                setSpotlightStudent(null);
              }}
              className="px-3 py-1 rounded-lg bg-slate-950 text-white hover:bg-slate-800 text-[11px] font-black cursor-pointer"
            >
              إنهاء عرض شاشة الطالب
            </button>
          </div>
        )}

        {/* Active Private Audio Whisper Banner */}
        {whisperTarget && (
          <div className="px-5 py-2 bg-emerald-600 text-white text-xs font-black flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <Mic className="w-4 h-4 animate-pulse" />
              <span>همس صوتي فردي نشط مع الطالب «{whisperTarget.studentName}» ({whisperTarget.studentCode}) فقط — باقي المعمل لا يسمعك</span>
            </div>
            <button
              type="button"
              onClick={stopPrivateWhisper}
              className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-black flex items-center gap-1 cursor-pointer"
            >
              <MicOff className="w-3.5 h-3.5" />
              <span>إنهاء الهمس</span>
            </button>
          </div>
        )}

        {/* Cloud Quota Guard Banner (when opened on Cloud/Vercel with Cloud Remote OFF) */}
        {isCloudHost && !cloudRemoteEnabled && (
          <div className="px-5 py-2.5 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-800/60 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
            <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 font-bold">
              <CloudOff className="w-4 h-4 text-amber-600 shrink-0" />
              <span>وضع حماية الكوتة السحابية مفعّل (0% استهلاك): التحديث التلقائي للأجهزة متوقف على السحابة. لتشغيل التحكم عن بُعد من السحابة فعّل الزر عند الحاجة فقط.</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => refreshHub(true)}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 font-black cursor-pointer"
              >
                تحديث مرة واحدة
              </button>
              <button
                type="button"
                onClick={handleToggleCloudRemote}
                className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-black cursor-pointer"
              >
                تفعيل التحكم السحابي
              </button>
            </div>
          </div>
        )}

        {/* Active WebRTC HD Broadcast Banner + Interactive Live Pointer/Laser Mini-Stage */}
        {isBroadcastingMyScreen && (
          <div className="bg-slate-900 text-white border-b border-sky-500/40 shrink-0">
            <div className="px-5 py-2 bg-sky-600/95 text-white text-xs font-black flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-white" />
                <span>بث فيديو حي (WebRTC HD) لجميع الطلاب</span>
                <span className="text-[11px] font-bold text-sky-100">· مشاهدات فيديو مباشرة: {webrtcPeerCount}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-sky-100 ml-1">مؤشر الشرح:</span>
                {([
                  { id: 'cursor', label: 'ماوس حي' },
                  { id: 'laser', label: 'ليزر أحمر' },
                  { id: 'spotlight', label: 'سبوت لايت' }
                ] as const).map((pm) => (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setPointerMode(pm.id)}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-black cursor-pointer ${
                      pointerMode === pm.id ? 'bg-white text-sky-700' : 'bg-sky-700/80 text-white hover:bg-sky-800'
                    }`}
                  >
                    {pm.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setShowBroadcastMonitor((v) => !v)}
                  className="px-2.5 py-0.5 rounded-md bg-slate-950/35 hover:bg-slate-950/55 text-white text-[11px] cursor-pointer"
                >
                  {showBroadcastMonitor ? 'إخفاء المعاينة' : 'إظهار لوحة الإشارة'}
                </button>
                <button
                  type="button"
                  onClick={stopTrainerBroadcast}
                  className="px-3 py-0.5 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-[11px] cursor-pointer"
                >
                  إيقاف البث
                </button>
              </div>
            </div>
            {showBroadcastMonitor && (
              <div className="px-5 py-2.5 flex items-center justify-center bg-slate-950/80">
                <div
                  onMouseMove={(e) => emitBroadcastPointer(e, false)}
                  onMouseDown={(e) => emitBroadcastPointer(e, true)}
                  className="relative w-full max-w-md aspect-video rounded-xl overflow-hidden border border-sky-500/40 bg-black cursor-crosshair select-none shadow-lg"
                  title="حرّك الماوس أو اضغط هنا لإظهار مؤشر الليزر/الماوس والنبضات الحية على شاشات جميع الطلاب"
                >
                  <video
                    ref={broadcastPreviewVideoRef}
                    autoPlay
                    muted
                    playsInline
                    className="w-full h-full object-contain pointer-events-none"
                  />
                  <div className="absolute bottom-1.5 right-2 px-2 py-0.5 rounded bg-slate-950/75 text-[10px] font-bold text-sky-200 flex items-center gap-1 pointer-events-none">
                    <Crosshair className="w-3 h-3 text-rose-400" />
                    <span>حرّك الماوس أو انقر هنا ليظهر مؤشرك فوراً عند كل الطلاب</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Main Workspace Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
          {/* 5 Innovative Lab Tools Drawer (Confusion Heatmap / Auto-Groups / Portfolio Snapshot) */}
          <LabInnovationsDrawer
            activeTool={activeInnovationTool}
            onClose={() => setActiveInnovationTool('none')}
            confusion={confusionState}
            onClearConfusion={handleClearConfusion}
            seats={mergedSeats.map((s: any): LabSeatSummary => ({
              seatKey: s.seatKey,
              deviceId: s.deviceId,
              machineName: s.machineName,
              studentCode: s.studentCode,
              studentName: s.studentName,
              isOnline: s.status === 'online' || Boolean(agentWsOnlineMap[String(s.deviceId || '').toUpperCase()]),
              points: Number(s.wsConn?.points || 0),
              handRaised: Boolean(s.hand),
              frame: s.screen?.frame
            }))}
            onSendGroupMessage={handleSendTierGroupMessage}
            onStartWhisper={handleTogglePrivateWhisper}
            onStartSpotlight={(s) => handleToggleStudentSpotlight(s)}
            activeWhisperCode={whisperTarget?.studentCode || null}
            activeSpotlightCode={spotlightStudent?.studentCode || null}
            portfolioItems={portfolioItems}
            portfolioCapturing={portfolioCapturing}
            onCapturePortfolio={handleCapturePortfolioSnapshot}
            onToast={onToast}
          />

          {/* Quick Command Strip */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center gap-2">
              <Link2 className="w-4 h-4 text-sky-500 shrink-0" />
              <input
                value={pushUrlInput}
                onChange={(e) => setPushUrlInput(e.target.value)}
                placeholder="رابط لفتحه على أجهزة الطلاب..."
                dir="ltr"
                className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
              <button
                type="button"
                onClick={() => handlePushUrlToRoom()}
                className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-black cursor-pointer"
              >
                فتح للكل
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center gap-2">
              <FolderSync className="w-4 h-4 text-emerald-500 shrink-0" />
              <input
                value={distributeFileUrl}
                onChange={(e) => setDistributeFileUrl(e.target.value)}
                placeholder="رابط ملف أو ارفع من جهازك..."
                dir="ltr"
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
              <input
                ref={pushFileInputRef}
                type="file"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) handlePushLocalFile(f);
                }}
              />
              <button
                type="button"
                disabled={fileBusy}
                onClick={() => pushFileInputRef.current?.click()}
                className="px-2.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-black flex items-center gap-1 cursor-pointer shrink-0"
                title="رفع ملف حقيقي من جهازك وتوزيعه لجميع الأجهزة"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>ملف</span>
              </button>
              <button
                type="button"
                onClick={handleDistributeFile}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer shrink-0"
              >
                توزيع
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center gap-2">
              <Play className="w-4 h-4 text-indigo-500 shrink-0" />
              <select
                value={selectedApp}
                onChange={(e) => setSelectedApp(e.target.value)}
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold"
              >
                {APPROVED_APPS.map((a) => (
                  <option key={a.id} value={a.id}>{a.label}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => handleLaunchApp()}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black cursor-pointer shrink-0"
              >
                تشغيل للكل
              </button>
            </div>
          </div>

          {/* Remote Silent Package Installer Drawer */}
          {showProDrawer === 'installer' && (
            <div className="p-3.5 rounded-2xl bg-violet-50/80 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800/60 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-black text-violet-900 dark:text-violet-200 flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-violet-600" />
                  <span>تثبيت برنامج صامت على أجهزة المعمل (winget أو رابط .exe/.msi)</span>
                </div>
                <div className="flex items-center gap-1 bg-white dark:bg-slate-900 p-0.5 rounded-lg border border-violet-200 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setInstallerMode('winget')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-black cursor-pointer ${
                      installerMode === 'winget' ? 'bg-violet-600 text-white' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    winget ID
                  </button>
                  <button
                    type="button"
                    onClick={() => setInstallerMode('url')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-black cursor-pointer ${
                      installerMode === 'url' ? 'bg-violet-600 text-white' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    رابط مباشر
                  </button>
                </div>
              </div>
              {installerMode === 'winget' && (
                <div className="flex flex-wrap gap-1.5">
                  {PACKAGE_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setInstallerTarget(p.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                        installerTarget === p.id
                          ? 'bg-violet-600 text-white border-violet-600'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-violet-200 dark:border-slate-700'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                <input
                  value={installerTarget}
                  onChange={(e) => setInstallerTarget(e.target.value)}
                  placeholder={installerMode === 'winget' ? 'Python.Python.3.12' : 'https://.../setup.exe'}
                  dir="ltr"
                  className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-violet-300 dark:border-slate-700 text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={() => handleInstallPackage()}
                  className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-black cursor-pointer shrink-0"
                >
                  تثبيت للكل
                </button>
              </div>
            </div>
          )}

          {/* Bulk Power Controls Drawer */}
          {showProDrawer === 'power' && (
            <div className="p-3.5 rounded-2xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-800/60 flex flex-wrap items-center justify-between gap-2.5">
              <div className="text-xs font-black text-rose-900 dark:text-rose-200 flex items-center gap-1.5">
                <Power className="w-4 h-4 text-rose-600" />
                <span>أوامر الطاقة الجماعية لجميع أجهزة المعمل المسجّلة:</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    devices
                      .filter((d) => d.status !== 'revoked' && d.macAddress)
                      .forEach((d) => handleSendWol(d.deviceId, d.macAddress))
                  }
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1 cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>تشغيل الكل (WOL)</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPowerConfirm({ action: 'sleep_pc', label: 'وضع السكون', deviceLabel: 'جميع أجهزة المعمل' })
                  }
                  className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black flex items-center gap-1 cursor-pointer"
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>سكون الكل</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPowerConfirm({ action: 'restart_pc', label: 'إعادة تشغيل', deviceLabel: 'جميع أجهزة المعمل' })
                  }
                  className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>إعادة تشغيل الكل</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPowerConfirm({ action: 'shutdown_pc', label: 'إيقاف تشغيل', deviceLabel: 'جميع أجهزة المعمل' })
                  }
                  className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black flex items-center gap-1 cursor-pointer"
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>إيقاف الكل</span>
                </button>
              </div>
            </div>
          )}

          {showLessonDrawer && (
            <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 space-y-2">
              <div className="text-xs font-black text-amber-900 dark:text-amber-200">مفكرة وخطة الحصة السريعة للمدرب:</div>
              <textarea
                rows={3}
                value={lessonNote}
                onChange={(e) => {
                  setLessonNote(e.target.value);
                  try { localStorage.setItem('nagah_teacher_lesson_note', e.target.value); } catch {}
                }}
                placeholder="اكتب خطوات الدرس والتمارين التطبيقية المطلوب متابعتها بالمعمل..."
                className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-slate-700 text-xs"
              />
            </div>
          )}

          {raisedHands.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 space-y-2">
              <div className="text-xs font-black text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                <Hand className="w-4 h-4 text-amber-600" />
                <span>طابور طلبات المساعدة النشط ({raisedHands.length}):</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {raisedHands.map((h) => (
                  <div
                    key={h.studentCode}
                    className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-xs flex items-center gap-2"
                  >
                    <span className="font-black">{h.studentName}</span>
                    <span className="font-mono text-[10px] text-slate-500">({h.studentCode})</span>
                    <button
                      type="button"
                      onClick={() => handleAckHand(h.studentCode, h.studentName)}
                      className="px-2 py-0.5 rounded-lg bg-emerald-600 text-white text-[10px] font-black cursor-pointer"
                    >
                      استلام ✓
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Live Lab PCs Grid */}
          {mergedSeats.length === 0 ? (
            <div className="p-10 text-center rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-500 space-y-2">
              <Monitor className="w-10 h-10 mx-auto text-slate-400" />
              <p className="font-black text-slate-700 dark:text-slate-300">لا توجد محطات معمل متصلة حالياً</p>
              <p>بمجرد تشغيل أجهزة الطلاب أو دخول الطلاب على /lab ستظهر شاشاتهم هنا مباشرة.</p>
            </div>
          ) : (
            <div
              className={
                layoutMode === 'grid'
                  ? gridZoom === 'sm'
                    ? 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5'
                    : gridZoom === 'lg'
                    ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-4'
                    : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5'
                  : 'space-y-2.5'
              }
            >
              {mergedSeats.map((seat) => {
                const isOnline = seat.status === 'online';
                const isWsRealtime = Boolean(agentWsOnlineMap[String(seat.deviceId || '').toUpperCase()]);
                const hasHand = Boolean(seat.hand);
                const isDragOver = dragOverSeatKey === seat.seatKey;
                return (
                  <div
                    key={seat.seatKey}
                    onClick={() => openLiveViewerForSeat(seat, false)}
                    onDoubleClick={() => openLiveViewerForSeat(seat, true)}
                    onDragOver={(e) => {
                      if (!seat.isWebOnly) {
                        e.preventDefault();
                        setDragOverSeatKey(seat.seatKey);
                      }
                    }}
                    onDragLeave={() => setDragOverSeatKey((k) => (k === seat.seatKey ? null : k))}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOverSeatKey(null);
                      const f = e.dataTransfer?.files?.[0];
                      if (f && !seat.isWebOnly) handlePushLocalFile(f, seat.deviceId);
                    }}
                    className={`group rounded-2xl border p-3 cursor-pointer transition-all hover:shadow-lg ${
                      isDragOver
                        ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40 ring-2 ring-emerald-400 scale-[1.01]'
                        : hasHand
                        ? 'border-amber-400 bg-amber-50/40 dark:bg-amber-950/20 ring-2 ring-amber-400/30'
                        : selectedSeatKey === seat.seatKey
                        ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/30'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 hover:border-indigo-400'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <LogoUpdateProgressRing
                          size={36}
                          strokeWidth={2.5}
                          overrideProgress={
                            typeof seat.downloadProgressPct === 'number' && seat.downloadProgressPct > 0
                              ? seat.downloadProgressPct
                              : undefined
                          }
                          overridePhase={seat.updatePhase}
                        >
                          <div className="w-7 h-7 rounded-full bg-slate-900 text-white text-[10px] font-black flex items-center justify-center overflow-hidden">
                            {seat.studentName ? String(seat.studentName).charAt(0) : <Monitor className="w-3.5 h-3.5" />}
                          </div>
                        </LogoUpdateProgressRing>
                        <div className="min-w-0">
                          <div className="text-xs font-black text-slate-900 dark:text-white truncate">{seat.machineName}</div>
                          <div className="text-[10px] text-slate-500 truncate">
                            {seat.labName || 'المعمل'} · {seat.agentVersion || '1.5.0'}
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-black flex items-center gap-1 ${
                            isOnline ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {isOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                          <span>{isOnline ? 'متصل' : 'أوفلاين'}</span>
                        </span>
                        {isWsRealtime && (
                          <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 text-[9px] font-black flex items-center gap-0.5">
                            <Zap className="w-2.5 h-2.5" />
                            <span>مباشر</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Live Thumbnail with hover quick action overlay */}
                    <div className="aspect-video rounded-xl bg-slate-950 border border-slate-800 overflow-hidden flex items-center justify-center mb-2 relative">
                      {seat.screen?.frame ? (
                        <img src={seat.screen.frame} alt={seat.machineName} className="w-full h-full object-cover" />
                      ) : (
                        <div className="text-center text-slate-500 text-[10px] p-2">
                          <Monitor className="w-5 h-5 mx-auto mb-1 opacity-50" />
                          <span>{isOnline ? 'اضغط لفتح الفيديو والتحكم' : 'الجهاز غير متصل'}</span>
                        </div>
                      )}
                      {hasHand && (
                        <span className="absolute top-1.5 right-1.5 px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black shadow flex items-center gap-1 animate-bounce">
                          <Hand className="w-3 h-3" />
                          مساعدة
                        </span>
                      )}
                      <div className="absolute inset-0 bg-slate-950/65 opacity-0 group-hover:opacity-100 transition-opacity flex flex-wrap items-center justify-center gap-1.5 p-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openLiveViewerForSeat(seat, false);
                          }}
                          className="px-2 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[10px] font-black flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3 h-3" />
                          <span>عرض</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openLiveViewerForSeat(seat, true);
                          }}
                          className="px-2 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-black flex items-center gap-1 cursor-pointer"
                        >
                          <MousePointer2 className="w-3 h-3" />
                          <span>تحكم</span>
                        </button>
                        {seat.studentCode && (
                          <>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleStudentSpotlight(seat);
                              }}
                              className={`px-2 py-1 rounded-lg text-[10px] font-black flex items-center gap-1 cursor-pointer ${
                                spotlightStudent?.studentCode === String(seat.studentCode).toUpperCase()
                                  ? 'bg-amber-400 text-slate-950'
                                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                              }`}
                              title="عرض شاشة هذا الطالب المبدع للفصل كله"
                            >
                              <Tv className="w-3 h-3" />
                              <span>بث للفصل</span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleTogglePrivateWhisper(seat.studentCode, seat.studentName || seat.studentCode);
                              }}
                              className={`px-2 py-1 rounded-lg text-[10px] font-black flex items-center gap-1 cursor-pointer ${
                                whisperTarget?.studentCode === String(seat.studentCode).toUpperCase()
                                  ? 'bg-rose-600 text-white'
                                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                              }`}
                              title="همس صوتي فردي لهذا الطالب فقط"
                            >
                              <Mic className="w-3 h-3" />
                              <span>{whisperTarget?.studentCode === String(seat.studentCode).toUpperCase() ? 'إيقاف' : 'همس'}</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <div className="font-bold text-slate-800 dark:text-slate-200 truncate">
                        {seat.studentName ? `${seat.studentName} (${seat.studentCode})` : 'بدون طالب مسجل'}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {!isOnline && !seat.isWebOnly && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (seat.macAddress) {
                                handleSendWol(seat.deviceId, seat.macAddress);
                              } else {
                                setWolTarget({ deviceId: seat.deviceId, machineName: seat.machineName, macAddress: '' });
                              }
                            }}
                            className="px-1.5 py-0.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[9px] font-black flex items-center gap-0.5 cursor-pointer"
                            title="تشغيل الجهاز عن بُعد (Wake-on-LAN)"
                          >
                            <Zap className="w-2.5 h-2.5" />
                            <span>تشغيل</span>
                          </button>
                        )}
                        <span className="font-mono text-[10px] text-slate-500">
                          {typeof seat.latencyMs === 'number' ? `${seat.latencyMs}ms` : '—'}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Recent Student Submissions */}
          {submissions.length > 0 && (
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="text-xs font-black text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>أحدث تسليمات الطلاب ({submissions.length})</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {submissions.slice(0, 6).map((s) => (
                  <div key={s.id} className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-black truncate">{s.fileName}</div>
                      <div className="text-[10px] text-slate-500 truncate">{s.studentName || s.studentCode} · {s.transferOrigin}</div>
                    </div>
                    {s.fileUrl && (
                      <a href={s.fileUrl} target="_blank" rel="noopener noreferrer" className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-600 shrink-0">
                        <Download className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Veyon Master-Style Fullscreen Live Video Viewer & Full Remote Control Modal */}
      {viewerOpen && selectedSeat && (
        <div
          className="fixed inset-0 z-[1080] bg-slate-950/95 backdrop-blur-md flex flex-col"
          dir="rtl"
        >
          {/* Viewer Top Control Bar */}
          <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 text-white flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => stepSeat(-1)}
                disabled={mergedSeats.length <= 1}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-30 cursor-pointer"
                title="الجهاز السابق"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => stepSeat(1)}
                disabled={mergedSeats.length <= 1}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-30 cursor-pointer"
                title="الجهاز التالي"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="min-w-0 pr-1">
                <div className="text-xs sm:text-sm font-black truncate">
                  {selectedSeat.machineName}
                  {selectedSeat.studentName ? ` — ${selectedSeat.studentName} (${selectedSeat.studentCode})` : ''}
                </div>
                <div className="text-[10px] text-emerald-400 font-bold flex items-center gap-2">
                  <span>
                    {remoteActive ? 'تحكم كامل بالماوس والعجلة والكيبورد مباشر' : 'وضع المشاهدة الحية (اضغط تحكم كامل للتفاعل المباشر)'}
                  </span>
                  {agentWsOnlineMap[String(selectedSeat.deviceId || '').toUpperCase()] && (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[9px] font-black flex items-center gap-0.5">
                      <Zap className="w-2.5 h-2.5" />
                      <span>&lt;40ms LAN مباشر</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const next = !remoteActive;
                  setRemoteActive(next);
                  sendSignedDeviceCommand(
                    selectedSeat.deviceId,
                    next ? 'remote_control_start' : 'request_screen_share',
                    { trainerName: 'المدرب', lanLiveView: true }
                  );
                  if (next) setTimeout(() => remoteStageRef.current?.focus(), 80);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer ${
                  remoteActive ? 'bg-rose-600 hover:bg-rose-500 text-white' : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                }`}
              >
                <MousePointer2 className="w-3.5 h-3.5" />
                <span>{remoteActive ? 'إيقاف التحكم' : 'تحكم كامل'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  sendSignedDeviceCommand(
                    selectedSeat.deviceId,
                    selectedSeat.focusLocked ? 'focus_unlock' : 'focus_lock',
                    { message: 'انتظر وتابع الشرح' }
                  )
                }
                className="px-2.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1 cursor-pointer"
              >
                {selectedSeat.focusLocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                <span>{selectedSeat.focusLocked ? 'فك القفل' : 'قفل'}</span>
              </button>

              {!selectedSeat.isWebOnly && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      selectedSeat.macAddress
                        ? handleSendWol(selectedSeat.deviceId, selectedSeat.macAddress)
                        : setWolTarget({ deviceId: selectedSeat.deviceId, machineName: selectedSeat.machineName, macAddress: '' })
                    }
                    className="p-1.5 rounded-xl bg-emerald-600/90 hover:bg-emerald-500 text-white cursor-pointer"
                    title="تشغيل عن بُعد (Wake-on-LAN)"
                  >
                    <Zap className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPowerConfirm({ action: 'sleep_pc', label: 'وضع السكون', deviceId: selectedSeat.deviceId, deviceLabel: selectedSeat.machineName })
                    }
                    className="p-1.5 rounded-xl bg-slate-700 hover:bg-indigo-600 text-white cursor-pointer"
                    title="وضع السكون"
                  >
                    <Moon className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPowerConfirm({ action: 'restart_pc', label: 'إعادة تشغيل', deviceId: selectedSeat.deviceId, deviceLabel: selectedSeat.machineName })
                    }
                    className="p-1.5 rounded-xl bg-slate-700 hover:bg-amber-500 hover:text-slate-950 text-white cursor-pointer"
                    title="إعادة تشغيل الجهاز"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPowerConfirm({ action: 'shutdown_pc', label: 'إيقاف تشغيل', deviceId: selectedSeat.deviceId, deviceLabel: selectedSeat.machineName })
                    }
                    className="p-1.5 rounded-xl bg-slate-700 hover:bg-rose-600 text-white cursor-pointer"
                    title="إيقاف تشغيل الجهاز"
                  >
                    <Power className="w-3.5 h-3.5" />
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={handleToggleTrainerBroadcast}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer ${
                  isBroadcastingMyScreen ? 'bg-rose-600 text-white' : 'bg-sky-600 hover:bg-sky-500 text-white'
                }`}
              >
                <MonitorUp className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isBroadcastingMyScreen ? 'إيقاف البث' : 'بث شاشتي'}</span>
              </button>

              <button
                type="button"
                onClick={closeLiveViewer}
                className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-rose-600 text-white text-xs font-black flex items-center gap-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span className="hidden sm:inline">إغلاق</span>
              </button>
            </div>
          </div>

          {/* Live Video Canvas (Click, Double-Click, Right-Click, Move, Wheel, Live Keyboard, Drop-File) */}
          <div className="flex-1 min-h-0 flex items-center justify-center p-2 sm:p-3 bg-slate-950">
            <div
              ref={remoteStageRef}
              tabIndex={0}
              onClick={(e) => sendRemoteClick(e, 'left', false)}
              onDoubleClick={(e) => sendRemoteClick(e, 'left', true)}
              onContextMenu={(e) => {
                e.preventDefault();
                sendRemoteClick(e, 'right', false);
              }}
              onMouseMove={sendRemoteMouseMove}
              onWheel={sendRemoteWheel}
              onDragOver={(e) => {
                if (!selectedSeat.isWebOnly) e.preventDefault();
              }}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer?.files?.[0];
                if (f && !selectedSeat.isWebOnly) handlePushLocalFile(f, selectedSeat.deviceId);
              }}
              onKeyDown={(e) => {
                if (!remoteActive) return;
                const mapped = mapBrowserKeyToSendKeys(e);
                if (!mapped) return;
                e.preventDefault();
                sendRealtimeInput(selectedSeat.deviceId, 'remote_key_press', { keys: mapped });
              }}
              className={`relative w-full h-full max-w-[1440px] rounded-2xl bg-black border-2 overflow-hidden flex items-center justify-center outline-none ${
                remoteActive ? 'border-rose-500 cursor-crosshair' : 'border-slate-700 cursor-default'
              }`}
            >
              {selectedSeat.screen?.frame ? (
                <img
                  src={selectedSeat.screen.frame}
                  alt={selectedSeat.machineName}
                  className="w-full h-full object-contain pointer-events-none select-none"
                />
              ) : (
                <div className="text-center text-slate-400 space-y-2 p-6">
                  <Monitor className="w-12 h-12 mx-auto opacity-40" />
                  <p className="text-sm font-black">جارٍ انتظار بث الفيديو الحي من الجهاز...</p>
                  <p className="text-xs text-slate-500">تأكد من تشغيل تطبيق المعمل على جهاز الطالب واتصاله بالشبكة المحلية</p>
                </div>
              )}
              {remoteActive && (
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-rose-600/95 text-white text-[10px] font-black shadow pointer-events-none">
                  LIVE REMOTE · ماوس + عجلة + كيبورد مباشر · اسحب ملفاً لإرساله
                </span>
              )}
            </div>
          </div>

          {/* Bottom Remote Shortcuts, Files, Direct Message, App Launcher & URL Bar */}
          <div className="px-3 sm:px-4 py-2 bg-slate-900 border-t border-slate-800 text-white space-y-2 shrink-0 max-h-[34dvh] overflow-y-auto">
            <div className="flex flex-wrap items-center gap-1 justify-center">
              {KEY_SHORTCUTS.map((sc) => (
                <button
                  key={sc.label}
                  type="button"
                  disabled={!remoteActive}
                  onClick={() => sendRealtimeInput(selectedSeat.deviceId, 'remote_key_press', { keys: sc.keys })}
                  className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-indigo-600 disabled:opacity-35 text-[10px] font-mono font-bold cursor-pointer"
                >
                  {sc.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2">
              <div className="flex items-center gap-1.5">
                <Keyboard className="w-4 h-4 text-indigo-400 shrink-0" />
                <input
                  value={remoteKeyInput}
                  onChange={(e) => setRemoteKeyInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleSendKeysText(); }}
                  placeholder="إرسال نص للكيبورد..."
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={handleSendKeysText}
                  className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-black flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-amber-400 shrink-0" />
                <input
                  value={directMessageInput}
                  onChange={(e) => setDirectMessageInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleSendDirectMessage(selectedSeat.deviceId); }}
                  placeholder="رسالة على شاشة الطالب..."
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => handleSendDirectMessage(selectedSeat.deviceId)}
                  className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer shrink-0"
                >
                  إرسال
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <Play className="w-4 h-4 text-emerald-400 shrink-0" />
                <select
                  value={selectedApp}
                  onChange={(e) => setSelectedApp(e.target.value)}
                  className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs font-bold text-white"
                >
                  {APPROVED_APPS.map((a) => (
                    <option key={a.id} value={a.id}>{a.label}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => handleLaunchApp(selectedSeat.deviceId)}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-black cursor-pointer shrink-0"
                >
                  تشغيل
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <Link2 className="w-4 h-4 text-sky-400 shrink-0" />
                <input
                  value={viewerUrlInput}
                  onChange={(e) => setViewerUrlInput(e.target.value)}
                  placeholder="رابط لفتحه..."
                  dir="ltr"
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => handlePushUrlToRoom(viewerUrlInput)}
                  className="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-black cursor-pointer shrink-0"
                >
                  فتح
                </button>
              </div>
            </div>

            {!selectedSeat.isWebOnly && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1 border-t border-slate-800">
                <div className="flex items-center gap-1.5">
                  <input
                    ref={viewerFileInputRef}
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (f) handlePushLocalFile(f, selectedSeat.deviceId);
                    }}
                  />
                  <button
                    type="button"
                    disabled={fileBusy}
                    onClick={() => viewerFileInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-xs font-black flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>إرسال ملف للجهاز</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInstallPackage(selectedSeat.deviceId)}
                    className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-black flex items-center gap-1.5 cursor-pointer shrink-0"
                    title={`تثبيت: ${installerTarget}`}
                  >
                    <Package className="w-3.5 h-3.5" />
                    <span className="truncate max-w-[140px]">تثبيت {installerTarget}</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <FolderDown className="w-4 h-4 text-cyan-400 shrink-0" />
                  <input
                    value={collectPathInput}
                    onChange={(e) => setCollectPathInput(e.target.value)}
                    placeholder="سحب ملف نسبي: Submissions/work.py"
                    dir="ltr"
                    className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => handleCollectFile(selectedSeat.deviceId)}
                    className="px-2.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-black cursor-pointer shrink-0"
                  >
                    سحب وتنزيل
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Safe In-UI Power Action Confirmation Modal (no window.confirm) */}
      {powerConfirm && (
        <div className="fixed inset-0 z-[1120] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4" dir="rtl">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">تأكيد أمر {powerConfirm.label}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">سيتم التنفيذ على: {powerConfirm.deviceLabel}</p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPowerConfirm(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={executeConfirmedPowerAction}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black cursor-pointer"
              >
                تأكيد التنفيذ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Wake-on-LAN MAC Prompt Modal */}
      {wolTarget && (
        <div className="fixed inset-0 z-[1120] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4" dir="rtl">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center shrink-0">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">تشغيل عن بُعد (Wake-on-LAN)</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{wolTarget.machineName}</p>
              </div>
            </div>
            <input
              value={wolTarget.macAddress}
              onChange={(e) => setWolTarget((prev) => (prev ? { ...prev, macAddress: e.target.value } : null))}
              placeholder="AA:BB:CC:DD:EE:FF"
              dir="ltr"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-mono"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setWolTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={() => handleSendWol(wolTarget.deviceId, wolTarget.macAddress)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer"
              >
                إرسال إشارة التشغيل
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
