import React, { useState, useRef, useEffect } from 'react';
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  Monitor,
  Edit3,
  MessageSquare,
  Users,
  Copy,
  Check,
  Share2,
  PhoneOff,
  Radio,
  Sparkles,
  Maximize2,
  Trash2,
  PenTool,
  Eraser,
  Palette
} from 'lucide-react';
import { Group, Trainer } from '../../types';
import { api } from '../../services/api';
import { ProjectorAudioControlBar } from './ProjectorAudioControlBar';
import { buildStructuredGroupOptgroups } from '../../utils/groupHierarchy';

interface LiveLectureStudioProps {
  trainer: Trainer;
  activeGroup: Group | null;
  groups: Group[];
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const LiveLectureStudio: React.FC<LiveLectureStudioProps> = ({
  trainer,
  activeGroup,
  groups,
  onShowToast
}) => {
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(activeGroup || groups[0] || null);
  const [isLiveActive, setIsLiveActive] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [activeTool, setActiveTool] = useState<'video' | 'whiteboard'>('video');
  const [meetingUrl, setMeetingUrl] = useState('');
  const [whiteboardNotes, setWhiteboardNotes] = useState('');
  const [isSavingLiveState, setIsSavingLiveState] = useState(false);

  // Whiteboard drawing state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawColor, setDrawColor] = useState('#f59e0b');
  const [brushSize, setBrushSize] = useState(3);
  const [isEraser, setIsEraser] = useState(false);

  // Live Chat
  const defaultSystemMessage = {
    sender: 'إدارة القاعة',
    text: 'تم تجهيز قاعة البث المباشر. عند بدء البث سيظهر إشعار الانضمام والدردشة في بوابة طلاب المجموعة فوراً.',
    time: 'جاهز',
    isTrainer: false
  };
  const [chatMessages, setChatMessages] = useState<Array<{ sender: string; text: string; time: string; isTrainer: boolean }>>([
    defaultSystemMessage
  ]);
  const [chatInput, setChatInput] = useState('');

  // Media Stream
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const screenVideoRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  const [copiedLink, setCopiedLink] = useState(false);

  const studentJoinLink = `${window.location.origin}/?view=public_student_portal&group=${selectedGroup?.id || 'live'}&joinLecture=true`;

  const broadcastSync = (groupId: string) => {
    try {
      const ch = new BroadcastChannel('nagah_sync');
      ch.postMessage({ type: 'live_lecture_update', groupId, timestamp: Date.now() });
      ch.close();
    } catch {}
  };

  useEffect(() => {
    if (!selectedGroup?.id) return;
    let cancelled = false;
    api.getLiveLecture(selectedGroup.id)
      .then((res) => {
        if (cancelled || !res?.liveLecture) return;
        const ll = res.liveLecture;
        setIsLiveActive(!!ll.isLive);
        setMeetingUrl(ll.meetingUrl || '');
        setWhiteboardNotes(ll.whiteboardNotes || '');
        setChatMessages(
          Array.isArray(ll.chatMessages) && ll.chatMessages.length > 0
            ? ll.chatMessages
            : [defaultSystemMessage]
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [selectedGroup?.id]);

  const startMediaStream = async () => {
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: isVideoEnabled,
          audio: isAudioEnabled
        });
        mediaStreamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }
    } catch (err: any) {
      console.warn('Media stream access limited:', err);
    }
  };

  const stopMediaStream = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const handleStartLive = async () => {
    if (!selectedGroup?.id) {
      onShowToast('يرجى اختيار المجموعة أولاً', 'error');
      return;
    }
    setIsSavingLiveState(true);
    setIsLiveActive(true);
    await startMediaStream();
    try {
      const res = await api.updateLiveLecture(selectedGroup.id, {
        isLive: true,
        title: `محاضرة مباشرة — ${selectedGroup.name}`,
        trainerName: trainer.name || 'المدرب',
        groupName: selectedGroup.name,
        meetingUrl: meetingUrl.trim(),
        whiteboardNotes: whiteboardNotes.trim()
      });
      if (res?.liveLecture?.chatMessages?.length) {
        setChatMessages(res.liveLecture.chatMessages);
      }
      broadcastSync(selectedGroup.id);
      onShowToast('تم فتح البث المباشر وحفظه في بوابات طلاب المجموعة!', 'success');
    } catch (err: any) {
      onShowToast(err?.message || 'تعذر حفظ حالة البث على الخادم', 'error');
    } finally {
      setIsSavingLiveState(false);
    }
  };

  const handleEndLive = async () => {
    stopMediaStream();
    setIsLiveActive(false);
    setIsScreenSharing(false);
    if (selectedGroup?.id) {
      try {
        await api.updateLiveLecture(selectedGroup.id, {
          isLive: false,
          meetingUrl: meetingUrl.trim(),
          whiteboardNotes: whiteboardNotes.trim()
        });
        broadcastSync(selectedGroup.id);
      } catch {}
    }
    onShowToast('تم إنهاء البث المباشر وحفظ سجل الجلسة.', 'info');
  };

  const handleSaveRoomDetails = async () => {
    if (!selectedGroup?.id) return;
    setIsSavingLiveState(true);
    try {
      await api.updateLiveLecture(selectedGroup.id, {
        isLive: isLiveActive,
        title: `محاضرة مباشرة — ${selectedGroup.name}`,
        trainerName: trainer.name || 'المدرب',
        groupName: selectedGroup.name,
        meetingUrl: meetingUrl.trim(),
        whiteboardNotes: whiteboardNotes.trim()
      });
      broadcastSync(selectedGroup.id);
      onShowToast('تم تحديث رابط الاجتماع وملخص السبورة للطلاب', 'success');
    } catch (err: any) {
      onShowToast(err?.message || 'تعذر حفظ تفاصيل القاعة', 'error');
    } finally {
      setIsSavingLiveState(false);
    }
  };

  const handleToggleVideo = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getVideoTracks().forEach(track => {
        track.enabled = !isVideoEnabled;
      });
    }
    setIsVideoEnabled(!isVideoEnabled);
  };

  const handleToggleAudio = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getAudioTracks().forEach(track => {
        track.enabled = !isAudioEnabled;
      });
    }
    setIsAudioEnabled(!isAudioEnabled);
  };

  const handleToggleScreenShare = async () => {
    if (!isScreenSharing) {
      try {
        if (navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) {
          const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
          if (screenVideoRef.current) {
            screenVideoRef.current.srcObject = screenStream;
          }
          setIsScreenSharing(true);
          onShowToast('تمت مشاركة شاشة المعمل بنجاح!', 'success');

          screenStream.getVideoTracks()[0].onended = () => {
            setIsScreenSharing(false);
          };
        }
      } catch (err) {
        console.warn('Screen share cancelled');
      }
    } else {
      setIsScreenSharing(false);
    }
  };

  const handleCopyJoinLink = () => {
    navigator.clipboard.writeText(meetingUrl.trim() || studentJoinLink);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
    onShowToast('تم نسخ رابط انضمام الطلاب لقاعة المحاضرة!', 'success');
  };

  const handleShareWhatsApp = () => {
    const linkToShare = meetingUrl.trim() || studentJoinLink;
    const text = `السلام عليكم، رابط انضمام محاضرة اليوم (${selectedGroup?.name || 'المجموعة'}) بمركز النجاح للتدريب والاستشارات: ${linkToShare}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanText = chatInput.trim();
    if (!cleanText || !selectedGroup?.id) return;

    setChatInput('');
    try {
      const res = await api.sendLiveLectureChat(selectedGroup.id, {
        sender: trainer.name || 'المدرب',
        text: cleanText,
        isTrainer: true
      });
      if (res?.liveLecture?.chatMessages) {
        setChatMessages(res.liveLecture.chatMessages);
      }
      broadcastSync(selectedGroup.id);
    } catch {
      setChatMessages(prev => [
        ...prev,
        {
          sender: trainer.name || 'المدرب',
          text: cleanText,
          time: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
          isTrainer: true
        }
      ]);
    }
  };

  // Canvas Whiteboard Event Handlers
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = isEraser ? '#0f172a' : drawColor;
    ctx.lineWidth = isEraser ? brushSize * 4 : brushSize;
    ctx.lineCap = 'round';
    setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearWhiteboard = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    onShowToast('تم مسح السبورة الذكية', 'info');
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-red-100 dark:bg-red-500/20 border border-red-200 dark:border-red-500/30 flex items-center justify-center text-red-600 dark:text-red-400 shrink-0">
            <Radio className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              قاعة البث المباشر والمحاضرات الرقمية
              {isLiveActive && (
                <span className="text-xs bg-red-600 text-white px-2.5 py-0.5 rounded-md font-black">
                  LIVE ON AIR
                </span>
              )}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              تفعيل البث لطلاب المجموعة مع رابط الاجتماع، ملاحظات السبورة، والدردشة المحفوظة في بوابة الطالب
            </p>
          </div>
        </div>

        {/* Group Selector & Live Toggle */}
        <div className="flex items-center gap-3">
          <select
            value={selectedGroup?.id || ''}
            onChange={(e) => {
              const g = groups.find(grp => grp.id === e.target.value);
              setSelectedGroup(g || null);
            }}
            className="bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
          >
            {buildStructuredGroupOptgroups(groups).map((sec) => (
              <optgroup key={sec.key} label={`── ${sec.label} ──`}>
                {sec.groups.map((g) => (
                  <option key={g.id} value={g.id}>{g.name} ({g.grade || 'مجموعة'})</option>
                ))}
              </optgroup>
            ))}
          </select>

          {!isLiveActive ? (
            <button
              onClick={handleStartLive}
              disabled={isSavingLiveState}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-black text-xs shadow-lg shadow-red-600/30 transition-all active:scale-95 disabled:opacity-60 cursor-pointer"
            >
              <Radio className="w-4 h-4" />
              <span>{isSavingLiveState ? 'جاري التفعيل...' : 'بدء البث الحي'}</span>
            </button>
          ) : (
            <button
              onClick={handleEndLive}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-slate-800 dark:hover:bg-slate-700 border border-red-300 dark:border-red-500/40 text-red-700 dark:text-red-400 font-bold text-xs transition-all cursor-pointer"
            >
              <PhoneOff className="w-4 h-4" />
              <span>إنهاء البث</span>
            </button>
          )}
        </div>
      </div>

      {/* Direct HDMI & Screen Microphone Audio Projection */}
      <ProjectorAudioControlBar />

      {/* Shareable Student Link + External Meeting & Whiteboard Notes Box */}
      <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl space-y-3 shadow-sm">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 truncate w-full sm:w-auto">
            <Share2 className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="font-bold text-slate-900 dark:text-white shrink-0">رابط انضمام الطلاب:</span>
            <span className="text-slate-500 dark:text-slate-400 font-mono text-[11px] truncate">{meetingUrl.trim() || studentJoinLink}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleCopyJoinLink}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold transition-all cursor-pointer"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedLink ? 'تم النسخ' : 'نسخ الرابط'}</span>
            </button>

            <button
              onClick={handleShareWhatsApp}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
            >
              <span>إرسال واتساب 💬</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800/80">
          <div className="md:col-span-5">
            <input
              type="url"
              value={meetingUrl}
              onChange={(e) => setMeetingUrl(e.target.value)}
              placeholder="رابط Zoom / Google Meet اختياري (يظهر للطلاب عند التفعيل)"
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>
          <div className="md:col-span-5">
            <input
              type="text"
              value={whiteboardNotes}
              onChange={(e) => setWhiteboardNotes(e.target.value)}
              placeholder="ملاحظات السبورة أو موضوع المحاضرة المباشر..."
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="button"
              onClick={handleSaveRoomDetails}
              disabled={isSavingLiveState}
              className="w-full py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition-all cursor-pointer disabled:opacity-60"
            >
              حفظ للطلاب
            </button>
          </div>
        </div>
      </div>

      {/* Live Stage & Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Stage (Video or Whiteboard) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden relative min-h-[420px] flex flex-col items-center justify-center shadow-sm">
            {/* Tool Switcher */}
            <div className="absolute top-4 right-4 z-20 flex items-center gap-2 bg-white/90 dark:bg-slate-950/80 backdrop-blur-md p-1.5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
              <button
                onClick={() => setActiveTool('video')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTool === 'video' ? 'bg-amber-500 text-slate-950' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                كاميرا المعمل
              </button>
              <button
                onClick={() => setActiveTool('whiteboard')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTool === 'whiteboard' ? 'bg-amber-500 text-slate-950' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                السبورة التفاعلية ✏️
              </button>
            </div>

            {/* Video Canvas */}
            {activeTool === 'video' ? (
              <div className="w-full h-full min-h-[420px] bg-slate-100 dark:bg-slate-950 flex items-center justify-center relative">
                {isLiveActive && isVideoEnabled ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover rounded-3xl"
                  />
                ) : (
                  <div className="text-center space-y-3 p-8">
                    <div className="w-20 h-20 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-500">
                      <VideoOff className="w-10 h-10" />
                    </div>
                    <div className="text-sm font-bold text-slate-800 dark:text-slate-300">
                      {isLiveActive ? 'الكاميرا مغلقة حالياً' : 'قاعة البث غير مفعلة الآن'}
                    </div>
                    <p className="text-xs text-slate-500 max-w-sm">
                      اضغط على &quot;بدء البث الحي&quot; بالأعلى لتشغيل كاميرا المعمل والتواصل المباشر مع الطلاب
                    </p>
                  </div>
                )}

                {/* Screen Sharing Picture-in-Picture */}
                {isScreenSharing && (
                  <div className="absolute bottom-4 left-4 w-48 h-32 rounded-2xl border-2 border-amber-500 bg-black overflow-hidden shadow-2xl">
                    <video ref={screenVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
                    <span className="absolute top-1 right-1 text-[9px] bg-amber-500 text-slate-950 px-1.5 py-0.5 rounded font-black">
                      شاشة المعمل
                    </span>
                  </div>
                )}
              </div>
            ) : (
              /* Whiteboard Canvas */
              <div className="w-full h-full min-h-[420px] bg-slate-50 dark:bg-slate-950 flex flex-col justify-between p-4 relative">
                {/* Whiteboard Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-slate-900 p-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 z-10 shadow-xs">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setIsEraser(false)}
                      className={`p-2 rounded-xl transition-all cursor-pointer ${!isEraser ? 'bg-amber-500 text-slate-950' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}`}
                      title="قلم الشرح"
                    >
                      <PenTool className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setIsEraser(true)}
                      className={`p-2 rounded-xl transition-all cursor-pointer ${isEraser ? 'bg-amber-500 text-slate-950' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}`}
                      title="ممحاة"
                    >
                      <Eraser className="w-4 h-4" />
                    </button>

                    {/* Colors */}
                    <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-950 px-2 py-1 rounded-xl border border-slate-200 dark:border-slate-800">
                      {['#f59e0b', '#3b82f6', '#10b981', '#ef4444', '#ffffff'].map(c => (
                        <button
                          key={c}
                          onClick={() => { setDrawColor(c); setIsEraser(false); }}
                          style={{ backgroundColor: c }}
                          className={`w-5 h-5 rounded-full border-2 transition-transform cursor-pointer ${drawColor === c && !isEraser ? 'scale-125 border-slate-800 dark:border-white' : 'border-slate-300 dark:border-transparent'}`}
                        />
                      ))}
                    </div>

                    {/* Thickness */}
                    <select
                      value={brushSize}
                      onChange={(e) => setBrushSize(Number(e.target.value))}
                      className="bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-white text-xs border border-slate-300 dark:border-slate-800 rounded-xl px-2 py-1.5"
                    >
                      <option value={2}>خط رفيع</option>
                      <option value={4}>خط متوسط</option>
                      <option value={8}>خط عريض</option>
                    </select>
                  </div>

                  <button
                    onClick={clearWhiteboard}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-500/30 text-xs font-bold transition-all cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>مسح السبورة</span>
                  </button>
                </div>

                {/* Canvas */}
                <canvas
                  ref={canvasRef}
                  width={800}
                  height={380}
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  className="w-full h-80 bg-slate-950 rounded-2xl cursor-crosshair border border-slate-300 dark:border-slate-800 my-2"
                />
              </div>
            )}
          </div>

          {/* Bottom Stream Control Bar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl flex items-center justify-center gap-3 shadow-sm">
            <button
              onClick={handleToggleVideo}
              className={`p-3.5 rounded-2xl font-bold transition-all cursor-pointer ${
                isVideoEnabled ? 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700' : 'bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-400 border border-red-300 dark:border-red-500/40'
              }`}
              title="تشغيل/إيقاف الكاميرا"
            >
              {isVideoEnabled ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
            </button>

            <button
              onClick={handleToggleAudio}
              className={`p-3.5 rounded-2xl font-bold transition-all cursor-pointer ${
                isAudioEnabled ? 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700' : 'bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-400 border border-red-300 dark:border-red-500/40'
              }`}
              title="تشغيل/إيقاف الميكروفون"
            >
              {isAudioEnabled ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
            </button>

            <button
              onClick={handleToggleScreenShare}
              className={`flex items-center gap-2 px-5 py-3.5 rounded-2xl font-bold text-xs transition-all cursor-pointer ${
                isScreenSharing ? 'bg-amber-500 text-slate-950 font-black' : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Monitor className="w-5 h-5" />
              <span>{isScreenSharing ? 'إيقاف مشاركة الشاشة' : 'مشاركة شاشة المعمل (Screen Share)'}</span>
            </button>
          </div>
        </div>

        {/* Live Chat Box */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 flex flex-col justify-between h-[520px] shadow-sm">
          <div>
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                دردشة القاعة التفاعلية
              </h3>
              <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                متصل
              </span>
            </div>

            {/* Chat List */}
            <div className="space-y-3 overflow-y-auto max-h-[360px] py-4 pr-1">
              {chatMessages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-2xl text-xs space-y-1 ${
                    msg.isTrainer
                      ? 'bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 mr-4'
                      : 'bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 ml-4'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`font-bold ${msg.isTrainer ? 'text-amber-800 dark:text-amber-400' : 'text-slate-700 dark:text-slate-300'}`}>
                      {msg.sender}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">{msg.time}</span>
                  </div>
                  <p className="text-slate-800 dark:text-slate-200">{msg.text}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Chat Input */}
          <form onSubmit={handleSendMessage} className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="اكتب رسالة أو توجيه للطلاب..."
              className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-all shadow-md cursor-pointer"
            >
              إرسال
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
