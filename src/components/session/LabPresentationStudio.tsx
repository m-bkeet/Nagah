import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  MonitorUp,
  MonitorOff,
  FileText,
  Send,
  Link2,
  Crop,
  Sparkles,
  PenTool,
  Highlighter,
  Eraser,
  ChevronRight,
  ChevronLeft,
  Maximize2,
  Minimize2,
  Check,
  CheckCircle2,
  X,
  Trash2,
  FolderOpen,
  Award,
  Radio,
  Users,
  Plus,
  Loader2,
  Zap,
  Eye,
  Upload,
  MousePointer2,
  Undo2,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import {
  saveLocalCourseFile,
  listLocalCourseFiles,
  getLocalCourseFile,
  deleteLocalCourseFile,
  formatBytesCompact,
  LocalCourseFileMeta
} from '../../utils/labCourseLibrary';
import { connectLabWebSocket, LabWsConnection } from '../../utils/labRealtimeClient';
import { getStaffAuthHeaders } from '../../utils/authHeaders';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface LabOption {
  key: string;
  label: string;
  color: string;
}

interface LabQuestionState {
  id?: string;
  type: 'choices' | 'true_false';
  questionText: string;
  questionImage?: string;
  options: LabOption[];
  correctAnswers: string[];
  defaultPoints: number;
  revealed: boolean;
  closed: boolean;
  answers: Record<string, { studentCode: string; studentName: string; answer: string; isCorrect?: boolean }>;
}

interface LabPresentationStudioProps {
  courseId?: string;
  courseName?: string;
  groupName?: string;
  trainerName?: string;
  branchId?: string;
  presentCount?: number;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  onAwardBonusPoints?: (studentCode: string, points: number) => void;
}

const OPTION_COLORS = [
  'bg-rose-600',
  'bg-blue-600',
  'bg-amber-500',
  'bg-emerald-600',
  'bg-purple-600',
  'bg-cyan-600'
];

export const LabPresentationStudio: React.FC<LabPresentationStudioProps> = ({
  courseId = 'general',
  courseName = 'الدورة الحالية',
  groupName = '',
  trainerName = 'المحاضر',
  branchId = 'global',
  onShowToast
}) => {
  const [studioMode, setStudioMode] = useState<'screen' | 'pdf' | 'push'>('screen');
  const [wsConnected, setWsConnected] = useState(false);
  const [onlineStudents, setOnlineStudents] = useState(0);
  const wsRef = useRef<LabWsConnection | null>(null);

  // Live Screen / PowerPoint Share state
  const [isSharingScreen, setIsSharingScreen] = useState(false);
  const [isScreenFullscreen, setIsScreenFullscreen] = useState(false);
  const [shareSourceType, setShareSourceType] = useState<'screen' | 'powerpoint'>('powerpoint');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const captureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const screenDrawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isScreenDrawingRef = useRef(false);
  const relayTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // PDF Local Course Library & Slideshow Viewer
  const [courseFiles, setCourseFiles] = useState<LocalCourseFileMeta[]>([]);
  const [activeFileMeta, setActiveFileMeta] = useState<LocalCourseFileMeta | null>(null);
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [isPdfLoading, setIsPdfLoading] = useState(false);
  const [isSlideshowFullscreen, setIsSlideshowFullscreen] = useState(false);
  const [pdfZoom, setPdfZoom] = useState<number>(1);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [isNativePdfView, setIsNativePdfView] = useState<boolean>(false);
  const pdfContainerRef = useRef<HTMLDivElement | null>(null);
  const pdfCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const pushPdfInputRef = useRef<HTMLInputElement | null>(null);

  // Annotation Drawing Layer (Pointer / Pen / Highlighter / Eraser + Undo Stack)
  const [drawTool, setDrawTool] = useState<'none' | 'pen' | 'highlighter' | 'eraser'>('none');
  const [penColor, setPenColor] = useState('#ef4444');
  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawHistoryRef = useRef<ImageData[]>([]);
  const [canUndoDraw, setCanUndoDraw] = useState(false);
  const isDrawingRef = useRef(false);

  // AI Snip-to-MCQ Crop Mode
  const [isSnipMode, setIsSnipMode] = useState(false);
  const [snipSnapshot, setSnipSnapshot] = useState<string | null>(null);
  const [snipRawCrop, setSnipRawCrop] = useState<string | null>(null);
  const [attachSnipImage, setAttachSnipImage] = useState(false);
  const [snipStart, setSnipStart] = useState<{ x: number; y: number } | null>(null);
  const [snipRect, setSnipRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [isAnalyzingSnip, setIsAnalyzingSnip] = useState(false);
  const snipImgRef = useRef<HTMLImageElement | null>(null);

  // Push File / Link state
  const [linkUrl, setLinkUrl] = useState('');
  const [linkTitle, setLinkTitle] = useState('');
  const [isPushing, setIsPushing] = useState(false);

  // Active Interactive Question Launcher & Live Results
  const [showQuestionDrawer, setShowQuestionDrawer] = useState(false);
  const [draftQuestion, setDraftQuestion] = useState<LabQuestionState>({
    type: 'choices',
    questionText: '',
    questionImage: undefined,
    options: [
      { key: 'A', label: 'أ', color: OPTION_COLORS[0] },
      { key: 'B', label: 'ب', color: OPTION_COLORS[1] },
      { key: 'C', label: 'ج', color: OPTION_COLORS[2] },
      { key: 'D', label: 'د', color: OPTION_COLORS[3] }
    ],
    correctAnswers: [],
    defaultPoints: 10,
    revealed: false,
    closed: false,
    answers: {}
  });
  const [liveQuestion, setLiveQuestion] = useState<LabQuestionState | null>(null);
  const [selectedRevealKeys, setSelectedRevealKeys] = useState<string[]>([]);
  const [rewardPoints, setRewardPoints] = useState<number>(10);
  const [isSendingQuestion, setIsSendingQuestion] = useState(false);
  const [isRevealing, setIsRevealing] = useState(false);

  // Load course-level local PDF library whenever courseId changes
  const refreshCourseFiles = useCallback(async () => {
    const items = await listLocalCourseFiles(courseId || 'general');
    setCourseFiles(items);
  }, [courseId]);

  useEffect(() => {
    refreshCourseFiles();
  }, [refreshCourseFiles]);

  // Connect zero-quota WebSocket as authenticated trainer
  useEffect(() => {
    const token =
      sessionStorage.getItem('success_v7_token') ||
      localStorage.getItem('success_v7_token') ||
      sessionStorage.getItem('nagah_trainer_portal_token') ||
      localStorage.getItem('nagah_trainer_portal_token') ||
      localStorage.getItem('token') ||
      '';

    const conn = connectLabWebSocket({
      role: 'trainer',
      token,
      branchId,
      onStatusChange: setWsConnected,
      onEvent: (event, data) => {
        if (event === 'lab:init') {
          if (data?.stats?.students !== undefined) setOnlineStudents(data.stats.students);
          if (data?.quickQuestion) {
            setLiveQuestion(normalizeServerQuestion(data.quickQuestion));
          }
        } else if (event === 'lab:stats') {
          if (data?.students !== undefined) setOnlineStudents(data.students);
        } else if (event === 'lab:question') {
          setLiveQuestion(data ? normalizeServerQuestion(data) : null);
        } else if (event === 'lab:question_answer' && data?.answer) {
          setLiveQuestion((prev) => {
            if (!prev || (data.questionId && prev.id !== data.questionId)) return prev;
            return {
              ...prev,
              answers: {
                ...prev.answers,
                [data.answer.studentCode]: data.answer
              }
            };
          });
        }
      }
    });

    wsRef.current = conn;
    return () => {
      conn.close();
      wsRef.current = null;
    };
  }, [branchId]);

  // Clean up screen stream & PDF blob URL on unmount
  useEffect(() => {
    return () => {
      if (relayTimerRef.current) clearInterval(relayTimerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      if (pdfBlobUrl) URL.revokeObjectURL(pdfBlobUrl);
    };
  }, [pdfBlobUrl]);

  const normalizeServerQuestion = (q: any): LabQuestionState => ({
    id: q.id,
    type: q.type === 'true_false' ? 'true_false' : 'choices',
    questionText: q.questionText || '',
    questionImage: q.questionImage || undefined,
    options: Array.isArray(q.options) ? q.options : [],
    correctAnswers: Array.isArray(q.correctAnswers)
      ? q.correctAnswers
      : q.correctAnswer
      ? [q.correctAnswer]
      : [],
    defaultPoints: Number(q.defaultPoints ?? 10) || 10,
    revealed: Boolean(q.revealed),
    closed: Boolean(q.closed),
    answers: q.answers || {}
  });

  // Sync rendered PDF page at crisp HiDPI resolution + proper white background + optional broadcast frame
  const renderPdfPage = useCallback(
    async (doc: any, pNum: number, broadcastToLab = false) => {
      if (!doc || !pdfCanvasRef.current || isNativePdfView) return;
      try {
        const page = await doc.getPage(pNum);
        const baseViewport = page.getViewport({ scale: 1 });
        const containerW = pdfContainerRef.current?.clientWidth || 960;
        const fitW = Math.min(Math.max(containerW - 40, 320), isSlideshowFullscreen ? 1440 : 1120);
        const cssScale = (fitW / baseViewport.width) * pdfZoom;
        const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);
        const viewport = page.getViewport({ scale: cssScale });

        const canvas = pdfCanvasRef.current;
        canvas.width = Math.max(1, Math.floor(viewport.width * dpr));
        canvas.height = Math.max(1, Math.floor(viewport.height * dpr));
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.direction = 'ltr';

        await page.render({
          canvasContext: ctx,
          viewport,
          transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined
        }).promise;

        // Match annotation canvas resolution & reset history for fresh page
        if (drawCanvasRef.current) {
          drawCanvasRef.current.width = canvas.width;
          drawCanvasRef.current.height = canvas.height;
          drawHistoryRef.current = [];
          setCanUndoDraw(false);
        }

        if (broadcastToLab && wsRef.current?.isConnected()) {
          const frame = composeAnnotatedCanvasDataUrl(canvas, drawCanvasRef.current, 0.78);
          if (frame) {
            wsRef.current.send('trainer:screen_start', {
              sourceType: 'pdf',
              title: activeFileMeta?.fileName || courseName,
              trainerName,
              slideIndex: pNum,
              totalSlides: doc.numPages
            });
            wsRef.current.send('trainer:screen_frame', { frame });
          }
        }
      } catch (err) {
        console.warn('[PDF Render]', err);
      }
    },
    [isSlideshowFullscreen, isNativePdfView, pdfZoom, activeFileMeta?.fileName, courseName, trainerName]
  );

  useEffect(() => {
    if (pdfDoc && studioMode === 'pdf' && !isNativePdfView) {
      renderPdfPage(pdfDoc, pageNumber, isSharingScreen);
    }
  }, [pdfDoc, pageNumber, studioMode, isSlideshowFullscreen, isNativePdfView, pdfZoom, renderPdfPage, isSharingScreen]);

  const composeAnnotatedCanvasDataUrl = (
    baseCanvas: HTMLCanvasElement,
    overlayCanvas: HTMLCanvasElement | null,
    quality = 0.65
  ): string => {
    try {
      const out = document.createElement('canvas');
      const maxW = 1024;
      const ratio = baseCanvas.width > maxW ? maxW / baseCanvas.width : 1;
      out.width = Math.max(1, Math.floor(baseCanvas.width * ratio));
      out.height = Math.max(1, Math.floor(baseCanvas.height * ratio));
      const ctx = out.getContext('2d');
      if (!ctx) return '';
      ctx.drawImage(baseCanvas, 0, 0, out.width, out.height);
      if (overlayCanvas && overlayCanvas.width > 0 && overlayCanvas.height > 0) {
        ctx.drawImage(overlayCanvas, 0, 0, out.width, out.height);
      }
      return out.toDataURL('image/jpeg', quality);
    } catch {
      return '';
    }
  };

  // Start / Stop Live Screen or PowerPoint Window Sharing (Zero Upload! Zero Cloud!)
  const startScreenShare = async (source: 'screen' | 'powerpoint') => {
    try {
      if (!navigator.mediaDevices?.getDisplayMedia) {
        onShowToast('مشاركة الشاشة تعمل من متصفح الكمبيوتر/اللابتوب فقط', 'warning');
        return;
      }
      setShareSourceType(source);
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          frameRate: { ideal: 10, max: 15 },
          width: { ideal: 1280, max: 1920 }
        } as any,
        audio: false
      });

      streamRef.current = stream;
      setStudioMode('screen');
      setIsSharingScreen(true);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }

      wsRef.current?.send('trainer:screen_start', {
        sourceType: source,
        title: source === 'powerpoint' ? 'عرض باوربوينت مباشر' : 'شاشة المدرب المباشرة',
        trainerName
      });

      if (!captureCanvasRef.current) {
        captureCanvasRef.current = document.createElement('canvas');
      }

      if (relayTimerRef.current) clearInterval(relayTimerRef.current);
      // Relay crisp compressed frames over LAN WebSocket (~1.5 FPS — light, fast, zero quota!)
      // Composites trainer's live marker/highlighter strokes onto the video frame for students.
      relayTimerRef.current = setInterval(() => {
        const video = videoRef.current;
        const canvas = captureCanvasRef.current;
        if (!video || !canvas || video.readyState < 2) return;
        const maxW = 1024;
        const ratio = video.videoWidth > maxW ? maxW / video.videoWidth : 1;
        canvas.width = Math.max(1, Math.floor(video.videoWidth * ratio));
        canvas.height = Math.max(1, Math.floor(video.videoHeight * ratio));
        const overlay = screenDrawCanvasRef.current;
        if (overlay && (overlay.width !== video.videoWidth || overlay.height !== video.videoHeight) && video.videoWidth > 0) {
          overlay.width = video.videoWidth;
          overlay.height = video.videoHeight;
        }
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        if (overlay && overlay.width > 0 && overlay.height > 0) {
          ctx.drawImage(overlay, 0, 0, canvas.width, canvas.height);
        }
        const frame = canvas.toDataURL('image/jpeg', 0.65);
        wsRef.current?.send('trainer:screen_frame', { frame });
      }, 650);

      stream.getVideoTracks()[0].addEventListener('ended', () => {
        stopScreenShare();
      });

      onShowToast(
        source === 'powerpoint'
          ? 'تم بدء بث نافذة الباوربوينت للطلاب بدون رفع ملف!'
          : 'تم بدء مشاركة الشاشة للطلاب مباشرة!',
        'success'
      );
    } catch {
      onShowToast('تم إلغاء اختيار الشاشة أو النافذة', 'info');
    }
  };

  const stopScreenShare = () => {
    if (relayTimerRef.current) {
      clearInterval(relayTimerRef.current);
      relayTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsSharingScreen(false);
    wsRef.current?.send('trainer:screen_stop');
    onShowToast('تم إيقاف البث المباشر', 'info');
  };

  // Toggle broadcasting current PDF slide to students
  const togglePdfBroadcast = () => {
    if (!pdfDoc) {
      onShowToast('اختر ملف PDF أولاً', 'warning');
      return;
    }
    if (isSharingScreen && studioMode === 'pdf') {
      stopScreenShare();
      return;
    }
    setIsSharingScreen(true);
    renderPdfPage(pdfDoc, pageNumber, true);
    onShowToast('تم بث الشريحة الحالية لشاشات المعمل!', 'success');
  };

  // Save PDF once to Laptop IndexedDB tagged by Course
  const handleAddPdfToCourseLibrary = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      if (/\.(ppt|pptx)$/i.test(file.name)) {
        setStudioMode('screen');
        onShowToast('لعرض PowerPoint بالقلم العائم والتقاط الأسئلة تلقائياً: اضغط «بث باوربوينت» الآن أو احفظ الملف كـ PDF', 'info');
      } else {
        onShowToast('يرجى اختيار ملف PDF للعرض التفاعلي أو استخدام بث باوربوينت المباشر', 'warning');
      }
      return;
    }

    try {
      setIsPdfLoading(true);
      const savedMeta = await saveLocalCourseFile({
        courseId: courseId || 'general',
        courseName,
        fileName: file.name,
        fileType: 'pdf',
        fileSize: file.size,
        blob: file
      });
      await refreshCourseFiles();
      await openLocalPdfBlob(file, savedMeta);
      onShowToast(`تم حفظ "${file.name}" لدورة ${courseName} محلياً على جهازك`, 'success');
    } catch (err: any) {
      onShowToast(err?.message || 'تعذر حفظ الملف محلياً', 'error');
    } finally {
      setIsPdfLoading(false);
    }
  };

  const openLocalPdfBlob = async (blob: Blob, meta: LocalCourseFileMeta) => {
    setIsPdfLoading(true);
    try {
      const nextBlobUrl = URL.createObjectURL(blob);
      setPdfBlobUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return nextBlobUrl;
      });
      const buf = await blob.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({
        data: new Uint8Array(buf),
        cMapUrl: '/pdfjs/cmaps/',
        cMapPacked: true,
        standardFontDataUrl: '/pdfjs/standard_fonts/',
        wasmUrl: '/pdfjs/wasm/',
        useSystemFonts: true,
        isEvalSupported: false
      } as any);
      const doc = await loadingTask.promise;
      setPdfDoc(doc);
      setActiveFileMeta(meta);
      setTotalPages(doc.numPages);
      setPageNumber(1);
      setPdfZoom(1);
      setIsNativePdfView(false);
      setStudioMode('pdf');
      clearDrawingLayer();
    } catch {
      onShowToast('تعذر فتح ملف الـ PDF', 'error');
    } finally {
      setIsPdfLoading(false);
    }
  };

  const handleOpenSavedCourseFile = async (meta: LocalCourseFileMeta) => {
    const record = await getLocalCourseFile(meta.id);
    if (!record) {
      onShowToast('الملف غير موجود على هذا الجهاز', 'warning');
      return;
    }
    await openLocalPdfBlob(record.blob, meta);
  };

  const handleDeleteSavedCourseFile = async (id: string) => {
    await deleteLocalCourseFile(id);
    if (activeFileMeta?.id === id) {
      setPdfDoc(null);
      setActiveFileMeta(null);
      setTotalPages(0);
    }
    await refreshCourseFiles();
    onShowToast('تم حذف الملف من ذاكرة الجهاز', 'info');
  };

  // Drawing handlers on PDF canvas
  const getCanvasPoint = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>, canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height
    };
  };

  const startDraw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (drawTool === 'none' || !drawCanvasRef.current) return;
    const canvas = drawCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    try {
      drawHistoryRef.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
      if (drawHistoryRef.current.length > 20) drawHistoryRef.current.shift();
      setCanUndoDraw(true);
    } catch {}
    isDrawingRef.current = true;
    const pt = getCanvasPoint(e, canvas);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
  };

  const moveDraw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || drawTool === 'none' || !drawCanvasRef.current) return;
    const ctx = drawCanvasRef.current.getContext('2d');
    if (!ctx) return;
    const pt = getCanvasPoint(e, drawCanvasRef.current);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (drawTool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 34;
      ctx.strokeStyle = 'rgba(0,0,0,1)';
    } else if (drawTool === 'highlighter') {
      ctx.globalCompositeOperation = 'source-over';
      ctx.lineWidth = 26;
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = penColor;
    }
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const endDraw = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    if (isSharingScreen && studioMode === 'pdf' && pdfCanvasRef.current) {
      const frame = composeAnnotatedCanvasDataUrl(pdfCanvasRef.current, drawCanvasRef.current, 0.78);
      if (frame) wsRef.current?.send('trainer:screen_frame', { frame });
    }
  };

  const undoDraw = () => {
    const canvas = drawCanvasRef.current;
    if (!canvas || drawHistoryRef.current.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const prev = drawHistoryRef.current.pop();
    if (prev) ctx.putImageData(prev, 0, 0);
    setCanUndoDraw(drawHistoryRef.current.length > 0);
    if (isSharingScreen && studioMode === 'pdf' && pdfCanvasRef.current) {
      const frame = composeAnnotatedCanvasDataUrl(pdfCanvasRef.current, drawCanvasRef.current, 0.78);
      if (frame) wsRef.current?.send('trainer:screen_frame', { frame });
    }
  };

  const clearDrawingLayer = () => {
    if (drawCanvasRef.current) {
      const ctx = drawCanvasRef.current.getContext('2d');
      ctx?.clearRect(0, 0, drawCanvasRef.current.width, drawCanvasRef.current.height);
    }
    drawHistoryRef.current = [];
    setCanUndoDraw(false);
    if (isSharingScreen && studioMode === 'pdf' && pdfCanvasRef.current) {
      const frame = composeAnnotatedCanvasDataUrl(pdfCanvasRef.current, null, 0.78);
      if (frame) wsRef.current?.send('trainer:screen_frame', { frame });
    }
  };

  // Live Annotation Drawing Handlers over Shared PowerPoint / Screen Video
  const syncScreenOverlaySize = () => {
    const video = videoRef.current;
    const overlay = screenDrawCanvasRef.current;
    if (!overlay) return;
    const targetW = video?.videoWidth || 1280;
    const targetH = video?.videoHeight || 720;
    if (overlay.width !== targetW || overlay.height !== targetH) {
      overlay.width = targetW;
      overlay.height = targetH;
    }
  };

  const startScreenDraw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (drawTool === 'none' || !screenDrawCanvasRef.current) return;
    syncScreenOverlaySize();
    isScreenDrawingRef.current = true;
    const ctx = screenDrawCanvasRef.current.getContext('2d');
    if (!ctx) return;
    const pt = getCanvasPoint(e, screenDrawCanvasRef.current);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
  };

  const moveScreenDraw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isScreenDrawingRef.current || drawTool === 'none' || !screenDrawCanvasRef.current) return;
    const ctx = screenDrawCanvasRef.current.getContext('2d');
    if (!ctx) return;
    const pt = getCanvasPoint(e, screenDrawCanvasRef.current);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (drawTool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 34;
      ctx.strokeStyle = 'rgba(0,0,0,1)';
    } else if (drawTool === 'highlighter') {
      ctx.globalCompositeOperation = 'source-over';
      ctx.lineWidth = 24;
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.38)';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.lineWidth = 5;
      ctx.strokeStyle = penColor;
    }
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const endScreenDraw = () => {
    if (!isScreenDrawingRef.current) return;
    isScreenDrawingRef.current = false;
  };

  const clearScreenDrawingLayer = () => {
    if (screenDrawCanvasRef.current) {
      const ctx = screenDrawCanvasRef.current.getContext('2d');
      ctx?.clearRect(0, 0, screenDrawCanvasRef.current.width, screenDrawCanvasRef.current.height);
    }
  };

  // Capture Snapshot for AI Snip-to-MCQ from EITHER live PowerPoint/Screen (+ marker strokes) OR PDF!
  const openSnipFromActiveSource = () => {
    let dataUrl = '';
    if (studioMode === 'pdf' && pdfCanvasRef.current) {
      dataUrl = composeAnnotatedCanvasDataUrl(pdfCanvasRef.current, drawCanvasRef.current, 0.88);
    } else if (videoRef.current && videoRef.current.readyState >= 2) {
      const c = document.createElement('canvas');
      c.width = videoRef.current.videoWidth || 1280;
      c.height = videoRef.current.videoHeight || 720;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, c.width, c.height);
        if (screenDrawCanvasRef.current && screenDrawCanvasRef.current.width > 0) {
          ctx.drawImage(screenDrawCanvasRef.current, 0, 0, c.width, c.height);
        }
        dataUrl = c.toDataURL('image/png');
      }
    }
    if (!dataUrl) {
      onShowToast('افتح ملف PDF أو ابدأ مشاركة الباوربوينت أولاً لالتقاط سؤال', 'warning');
      return;
    }
    setSnipSnapshot(dataUrl);
    setSnipRect(null);
    setSnipStart(null);
    setIsSnipMode(true);
  };

  const handleSnipMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setSnipStart({ x, y });
    setSnipRect({ x, y, w: 0, h: 0 });
  };

  const handleSnipMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!snipStart) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const curX = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const curY = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
    setSnipRect({
      x: Math.min(snipStart.x, curX),
      y: Math.min(snipStart.y, curY),
      w: Math.abs(curX - snipStart.x),
      h: Math.abs(curY - snipStart.y)
    });
  };

  const handleSnipMouseUp = () => {
    setSnipStart(null);
  };

  const analyzeCroppedQuestionWithAi = async () => {
    if (!snipImgRef.current || !snipRect || snipRect.w < 24 || snipRect.h < 20) {
      onShowToast('ارسم مربعاً حول السؤال واختياراته أولاً', 'warning');
      return;
    }
    setIsAnalyzingSnip(true);
    try {
      const img = snipImgRef.current;
      const scaleX = img.naturalWidth / img.clientWidth;
      const scaleY = img.naturalHeight / img.clientHeight;
      const cropCanvas = document.createElement('canvas');
      cropCanvas.width = Math.max(1, Math.floor(snipRect.w * scaleX));
      cropCanvas.height = Math.max(1, Math.floor(snipRect.h * scaleY));
      const ctx = cropCanvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(
        img,
        snipRect.x * scaleX,
        snipRect.y * scaleY,
        snipRect.w * scaleX,
        snipRect.h * scaleY,
        0,
        0,
        cropCanvas.width,
        cropCanvas.height
      );

      // Keep cropped preview compact for both AI and student screens
      const croppedBase64 = cropCanvas.toDataURL('image/jpeg', 0.86);

      const res = await fetch('/api/ai/snip-question', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({ imageBase64: croppedBase64 })
      });
      const data = await res.json();

      if (data?.success) {
        const cleanCrop = croppedBase64.length < 380000 ? croppedBase64 : null;
        setSnipRawCrop(cleanCrop);
        // Send ONLY the clean converted question & options by default (not the raw cropped screenshot!)
        setAttachSnipImage(Boolean(data.fallback && cleanCrop));
        setDraftQuestion({
          type: data.type === 'true_false' ? 'true_false' : 'choices',
          questionText: data.fallback ? '' : (data.questionText || ''),
          questionImage: data.fallback && cleanCrop ? cleanCrop : undefined,
          options: Array.isArray(data.options) && data.options.length >= 2
            ? data.options
            : [
                { key: 'A', label: 'أ', color: OPTION_COLORS[0] },
                { key: 'B', label: 'ب', color: OPTION_COLORS[1] },
                { key: 'C', label: 'ج', color: OPTION_COLORS[2] },
                { key: 'D', label: 'د', color: OPTION_COLORS[3] }
              ],
          correctAnswers: Array.isArray(data.suggestedCorrectKeys) ? data.suggestedCorrectKeys : [],
          defaultPoints: 10,
          revealed: false,
          closed: false,
          answers: {}
        });
        setIsSnipMode(false);
        setShowQuestionDrawer(true);
        if (data.fallback) {
          onShowToast('تعذر قراءة النص تلقائياً الآن — عدّل السؤال والاختيارات ثم اضغط إرسال للمعمل', 'warning');
        } else {
          onShowToast('تم تحويل المحتوى إلى سؤال تفاعلي بنجاح ✨ — راجعه ثم اضغط إرسال للمعمل', 'success');
        }
      } else {
        throw new Error(data?.error || 'فشل تحليل الصورة');
      }
    } catch (err: any) {
      onShowToast(err?.message || 'تعذر تحويل اللقطة إلى سؤال', 'error');
    } finally {
      setIsAnalyzingSnip(false);
    }
  };

  // Launch interactive MCQ question instantly to ALL lab screens
  const handleLaunchQuestion = async () => {
    setIsSendingQuestion(true);
    try {
      const res = await fetch('/api/lab/quick-question/broadcast', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({
          type: draftQuestion.type,
          questionText: draftQuestion.questionText,
          questionImage: draftQuestion.questionImage,
          options: draftQuestion.options,
          correctAnswers: draftQuestion.correctAnswers,
          defaultPoints: draftQuestion.defaultPoints || 10
        })
      });
      const data = await res.json();
      if (data?.success && data.question) {
        setLiveQuestion(normalizeServerQuestion(data.question));
        setSelectedRevealKeys(draftQuestion.correctAnswers || []);
        setRewardPoints(draftQuestion.defaultPoints || 10);
        setShowQuestionDrawer(false);
        onShowToast('تم إطلاق السؤال فوراً على شاشات الطلاب 🚀', 'success');
      } else {
        throw new Error(data?.error || 'تعذر الإرسال');
      }
    } catch (err: any) {
      onShowToast(err?.message || 'تعذر إطلاق السؤال', 'error');
    } finally {
      setIsSendingQuestion(false);
    }
  };

  const toggleCorrectKey = (key: string) => {
    setSelectedRevealKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  // Confirm correct answer(s) (1 or multiple!) & auto-award points (default 10)
  const handleRevealAndAward = async () => {
    if (!liveQuestion) return;
    if (selectedRevealKeys.length === 0) {
      onShowToast('حدد إجابة صحيحة واحدة على الأقل (أو أكثر)', 'warning');
      return;
    }
    setIsRevealing(true);
    try {
      const res = await fetch('/api/lab/quick-question/reveal', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({
          correctAnswers: selectedRevealKeys,
          pointsToAward: rewardPoints
        })
      });
      const data = await res.json();
      if (data?.success) {
        setLiveQuestion(normalizeServerQuestion(data.question));
        onShowToast(
          `تم اعتماد الإجابة ومنح ${rewardPoints} نقطة لـ ${data.correctCount || 0} طالب صحيح 🌟`,
          'success'
        );
      } else {
        throw new Error(data?.error || 'فشل الاعتماد');
      }
    } catch (err: any) {
      onShowToast(err?.message || 'تعذر اعتماد الإجابات', 'error');
    } finally {
      setIsRevealing(false);
    }
  };

  const handleClearQuestion = async () => {
    try {
      await fetch('/api/lab/quick-question/clear', {
        method: 'POST',
        headers: getStaffAuthHeaders(true)
      });
      setLiveQuestion(null);
      setSelectedRevealKeys([]);
    } catch {}
  };

  // Push PDF file or web link to all lab students immediately
  const handlePushLink = async () => {
    const cleanUrl = linkUrl.trim();
    if (!cleanUrl) {
      onShowToast('أدخل الرابط أولاً', 'warning');
      return;
    }
    const normalized = /^https?:\/\//i.test(cleanUrl) ? cleanUrl : `https://${cleanUrl}`;
    setIsPushing(true);
    try {
      const res = await fetch('/api/agent/open-url', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({ url: normalized, title: linkTitle.trim() || normalized })
      });
      const data = await res.json();
      if (data?.success) {
        onShowToast('تم إرسال الرابط لحظياً لكل شاشات المعمل!', 'success');
        setLinkUrl('');
        setLinkTitle('');
      } else {
        throw new Error(data?.error || 'فشل الإرسال');
      }
    } catch (err: any) {
      onShowToast(err?.message || 'الرابط غير صالح', 'error');
    } finally {
      setIsPushing(false);
    }
  };

  const handlePushPdfFile = async (file: File) => {
    if (file.size > 12 * 1024 * 1024) {
      onShowToast('اختر ملفاً أصغر من 12 ميجا للبث الفوري عبر الشبكة المحلية', 'warning');
      return;
    }
    setIsPushing(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const res = await fetch('/api/agent/push-file', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({
          fileName: file.name,
          fileBase64: dataUrl,
          fileType: file.type || 'application/pdf',
          courseName,
          openImmediately: true
        })
      });
      const data = await res.json();
      if (data?.success) {
        onShowToast(`تم إرسال "${file.name}" لحظياً لأجهزة الطلاب!`, 'success');
      } else {
        throw new Error(data?.error || 'فشل إرسال الملف');
      }
    } catch (err: any) {
      onShowToast(err?.message || 'تعذر إرسال الملف', 'error');
    } finally {
      setIsPushing(false);
    }
  };

  const handlePushActiveCoursePdf = async (meta: LocalCourseFileMeta) => {
    const rec = await getLocalCourseFile(meta.id);
    if (!rec) return;
    await handlePushPdfFile(new File([rec.blob], rec.fileName, { type: 'application/pdf' }));
  };

  const totalAnswers = liveQuestion ? Object.keys(liveQuestion.answers || {}).length : 0;

  return (
    <div className="space-y-3" dir="rtl">
      {/* Top Studio Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 shadow-xs flex flex-wrap items-center justify-between gap-2.5">
        {/* 3 Clean Mode Buttons */}
        <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl overflow-x-auto">
          <button
            type="button"
            onClick={() => setStudioMode('screen')}
            className={`px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
              studioMode === 'screen'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700'
            }`}
          >
            <MonitorUp className="w-3.5 h-3.5" />
            <span>باوربوينت وشاشة</span>
          </button>
          <button
            type="button"
            onClick={() => setStudioMode('pdf')}
            className={`px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
              studioMode === 'pdf'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>PDF وشرائح</span>
          </button>
          <button
            type="button"
            onClick={() => setStudioMode('push')}
            className={`px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
              studioMode === 'push'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>ملف ورابط</span>
          </button>
        </div>

        {/* Live Status & Instant Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full border ${
              wsConnected
                ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                : 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30'
            }`}
          >
            <Radio className={`w-3 h-3 ${wsConnected ? 'animate-pulse' : ''}`} />
            <span>{wsConnected ? 'بث لحظي' : 'اتصال...'}</span>
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            <Users className="w-3.5 h-3.5" />
            <span>{onlineStudents}</span>
          </span>
          <button
            type="button"
            onClick={() => {
              setDraftQuestion({
                type: 'choices',
                questionText: '',
                questionImage: undefined,
                options: [
                  { key: 'A', label: 'أ', color: OPTION_COLORS[0] },
                  { key: 'B', label: 'ب', color: OPTION_COLORS[1] },
                  { key: 'C', label: 'ج', color: OPTION_COLORS[2] },
                  { key: 'D', label: 'د', color: OPTION_COLORS[3] }
                ],
                correctAnswers: [],
                defaultPoints: 10,
                revealed: false,
                closed: false,
                answers: {}
              });
              setShowQuestionDrawer(true);
            }}
            className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1 cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>سؤال سريع</span>
          </button>
        </div>
      </div>

      {/* MODE 1: LIVE POWERPOINT / SCREEN SHARE (ZERO UPLOAD, ZERO QUOTA!) */}
      {studioMode === 'screen' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
          <div className="p-3 sm:p-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                <MonitorUp className="w-4 h-4 text-blue-600" />
                <span>بث نافذة الباوربوينت أو الشاشة (بدون رفع)</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                اختر نافذة PowerPoint (ليس الشاشة كاملة لتفادي تكرار الماوس) — ولشرح داخل المنصة بدون تكرار ماوس احفظ الملف كـ PDF وافتح تبويب «PDF وشرائح».
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {!isSharingScreen ? (
                <>
                  <button
                    type="button"
                    onClick={() => startScreenShare('powerpoint')}
                    className="px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <MonitorUp className="w-3.5 h-3.5" />
                    <span>بث باوربوينت</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => startScreenShare('screen')}
                    className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <MonitorUp className="w-3.5 h-3.5" />
                    <span>مشاركة الشاشة</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={openSnipFromActiveSource}
                    className="px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <Crop className="w-3.5 h-3.5" />
                    <span>التقاط سؤال</span>
                  </button>
                  <button
                    type="button"
                    onClick={stopScreenShare}
                    className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <MonitorOff className="w-3.5 h-3.5" />
                    <span>إيقاف</span>
                  </button>
                </>
              )}
            </div>
          </div>

          <div
            className={`${
              isScreenFullscreen
                ? 'fixed inset-0 z-[120] bg-slate-950 flex flex-col'
                : 'relative bg-slate-950 aspect-video max-h-[58vh] w-full'
            } flex items-center justify-center overflow-hidden`}
          >
            <div className="relative w-full h-full flex items-center justify-center">
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                onLoadedMetadata={syncScreenOverlaySize}
                className={`w-full h-full object-contain ${isSharingScreen ? 'block' : 'hidden'}`}
              />
              {/* Live Transparent Marker / Annotation Canvas directly over PowerPoint / Screen Share */}
              {isSharingScreen && (
                <canvas
                  ref={screenDrawCanvasRef}
                  onMouseDown={startScreenDraw}
                  onMouseMove={moveScreenDraw}
                  onMouseUp={endScreenDraw}
                  onMouseLeave={endScreenDraw}
                  onTouchStart={startScreenDraw}
                  onTouchMove={moveScreenDraw}
                  onTouchEnd={endScreenDraw}
                  className={`absolute inset-0 w-full h-full object-contain touch-none ${
                    drawTool === 'none' ? 'pointer-events-none' : 'pointer-events-auto cursor-crosshair'
                  }`}
                />
              )}
            </div>

            {!isSharingScreen && (
              <div className="text-center px-6 py-10 space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
                  <MonitorUp className="w-6 h-6" />
                </div>
                <p className="text-sm font-black text-slate-200">جاهز للبث المباشر لشاشات المعمل</p>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  اختر نافذة PowerPoint في وضع عرض الشرائح أو الشاشة كاملة — سيظهر شريط الماركر العائم والتقاط السؤال تلقائياً فوق العرض.
                </p>
              </div>
            )}

            {isSharingScreen && (
              <>
                <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-rose-600 text-white text-[11px] font-black flex items-center gap-1.5 shadow-lg pointer-events-none">
                  <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                  <span>{shareSourceType === 'powerpoint' ? 'بث باوربوينت مباشر' : 'بث الشاشة مباشر'}</span>
                </div>

                {/* Floating Marker & Snip-to-Question Toolbar over shared PowerPoint/Screen */}
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 bg-slate-900/95 backdrop-blur-md border border-white/15 rounded-2xl px-2.5 py-1.5 shadow-2xl flex items-center gap-1.5 flex-wrap justify-center max-w-[96%]">
                  <button
                    type="button"
                    onClick={() => setDrawTool((t) => (t === 'pen' ? 'none' : 'pen'))}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer ${
                      drawTool === 'pen' ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    }`}
                    title="قلم ماركر فوق الباوربوينت"
                  >
                    <PenTool className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">قلم</span>
                  </button>
                  {drawTool === 'pen' && (
                    <div className="flex items-center gap-1 px-1">
                      {['#ef4444', '#2563eb', '#10b981', '#facc15'].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setPenColor(c)}
                          className={`w-4 h-4 rounded-full border cursor-pointer ${
                            penColor === c ? 'border-white scale-110' : 'border-slate-500'
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setDrawTool((t) => (t === 'highlighter' ? 'none' : 'highlighter'))}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer ${
                      drawTool === 'highlighter' ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    }`}
                    title="تظليل هايلايتر"
                  >
                    <Highlighter className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">تظليل</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrawTool((t) => (t === 'eraser' ? 'none' : 'eraser'))}
                    className={`p-1.5 rounded-xl cursor-pointer ${
                      drawTool === 'eraser' ? 'bg-slate-200 text-slate-950' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    }`}
                    title="ممحاة"
                  >
                    <Eraser className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={clearScreenDrawingLayer}
                    className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                  >
                    مسح
                  </button>
                  <button
                    type="button"
                    onClick={openSnipFromActiveSource}
                    className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-black text-white flex items-center gap-1 cursor-pointer"
                  >
                    <Crop className="w-3.5 h-3.5" />
                    <span>التقاط سؤال</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsScreenFullscreen((v) => !v)}
                    className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
                    title={isScreenFullscreen ? 'تصغير' : 'ملء الشاشة'}
                  >
                    {isScreenFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsScreenFullscreen(false);
                      clearScreenDrawingLayer();
                      stopScreenShare();
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-black text-white flex items-center gap-1 cursor-pointer"
                  >
                    <MonitorOff className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">إيقاف</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* MODE 2: INTERACTIVE PDF SLIDESHOW + COURSE LOCAL LIBRARY */}
      {studioMode === 'pdf' && (
        <div className="space-y-3">
          {/* Course Local Library Bar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 shadow-xs space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <FolderOpen className="w-4 h-4 text-rose-600 shrink-0" />
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate">
                    مكتبة دورة: {courseName}
                  </h3>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    محفوظة على اللابتوب محلياً (صفر كوتا) وتظهر تلقائياً لكل مجموعات نفس الدورة.
                  </p>
                </div>
              </div>
              <div>
                <input
                  ref={pdfInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={handleAddPdfToCourseLibrary}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => pdfInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>إضافة PDF</span>
                </button>
              </div>
            </div>

            {courseFiles.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {courseFiles.map((meta) => {
                  const isActive = activeFileMeta?.id === meta.id;
                  return (
                    <div
                      key={meta.id}
                      className={`shrink-0 flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs transition-colors ${
                        isActive
                          ? 'bg-rose-50 dark:bg-rose-500/15 border-rose-400 text-rose-800 dark:text-rose-200'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleOpenSavedCourseFile(meta)}
                        className="font-bold flex items-center gap-1.5 cursor-pointer max-w-[180px]"
                      >
                        <FileText className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{meta.fileName}</span>
                        <span className="text-[10px] opacity-65 shrink-0">({formatBytesCompact(meta.fileSize)})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePushActiveCoursePdf(meta)}
                        title="إرسال الملف للطلاب"
                        className="p-1 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-500/20 text-emerald-600 cursor-pointer"
                      >
                        <Send className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSavedCourseFile(meta.id)}
                        title="حذف من الجهاز"
                        className="p-1 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-500/20 text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Interactive PDF Canvas & Slideshow Mode */}
          <div
            ref={pdfContainerRef}
            className={`${
              isSlideshowFullscreen
                ? 'fixed inset-0 z-[120] bg-slate-950 p-3 flex flex-col'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs'
            }`}
          >
            {/* Clean 3-Group Presentation Studio Toolbar */}
            <div className="bg-slate-900 text-white px-3 py-2 flex flex-wrap items-center justify-between gap-2.5 border-b border-white/10">
              {/* Group 1: Navigation & Zoom */}
              <div className="flex items-center gap-1.5 bg-slate-800/80 rounded-xl p-1">
                <button
                  type="button"
                  disabled={!pdfDoc || isNativePdfView || pageNumber <= 1}
                  onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                  title="الشريحة السابقة"
                  className="p-1.5 rounded-lg hover:bg-slate-700 disabled:opacity-35 cursor-pointer transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-1 px-1 text-xs font-mono font-bold tabular-nums" dir="ltr">
                  <input
                    type="number"
                    min={1}
                    max={Math.max(1, totalPages)}
                    disabled={!pdfDoc || isNativePdfView}
                    value={pdfDoc ? pageNumber : ''}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (val >= 1 && val <= totalPages) setPageNumber(val);
                    }}
                    className="w-9 bg-slate-950/70 border border-white/15 rounded-md px-1 py-0.5 text-center text-xs focus:outline-none focus:border-amber-400"
                  />
                  <span className="text-slate-400">/ {totalPages || '—'}</span>
                </div>
                <button
                  type="button"
                  disabled={!pdfDoc || isNativePdfView || pageNumber >= totalPages}
                  onClick={() => setPageNumber((p) => Math.min(totalPages, p + 1))}
                  title="الشريحة التالية"
                  className="p-1.5 rounded-lg hover:bg-slate-700 disabled:opacity-35 cursor-pointer transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="w-px h-4 bg-white/15 mx-0.5" aria-hidden="true" />
                <button
                  type="button"
                  disabled={!pdfDoc || isNativePdfView || pdfZoom <= 0.75}
                  onClick={() => setPdfZoom((z) => Math.max(0.75, Math.round((z - 0.15) * 100) / 100))}
                  title="تصغير"
                  className="p-1.5 rounded-lg hover:bg-slate-700 disabled:opacity-35 cursor-pointer transition-colors"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11px] font-mono text-slate-300 w-9 text-center tabular-nums">
                  {Math.round(pdfZoom * 100)}%
                </span>
                <button
                  type="button"
                  disabled={!pdfDoc || isNativePdfView || pdfZoom >= 1.8}
                  onClick={() => setPdfZoom((z) => Math.min(1.8, Math.round((z + 0.15) * 100) / 100))}
                  title="تكبير"
                  className="p-1.5 rounded-lg hover:bg-slate-700 disabled:opacity-35 cursor-pointer transition-colors"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Group 2: Drawing & Annotation Tools */}
              {!isNativePdfView && (
                <div className="flex items-center gap-1 bg-slate-800/80 rounded-xl p-1 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setDrawTool('none')}
                    title="مؤشر عادي"
                    className={`px-2 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                      drawTool === 'none' ? 'bg-slate-100 text-slate-950' : 'text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    <MousePointer2 className="w-3.5 h-3.5" />
                    <span className="hidden xl:inline">مؤشر</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrawTool((t) => (t === 'pen' ? 'none' : 'pen'))}
                    title="قلم للرسم"
                    className={`px-2 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                      drawTool === 'pen' ? 'bg-rose-600 text-white' : 'text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    <PenTool className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">قلم</span>
                  </button>
                  {drawTool === 'pen' && (
                    <div className="flex items-center gap-1 px-1.5">
                      {['#ef4444', '#2563eb', '#10b981', '#facc15', '#111827'].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setPenColor(c)}
                          className={`w-4 h-4 rounded-full border cursor-pointer transition-transform ${
                            penColor === c ? 'border-white scale-115 ring-1 ring-white/50' : 'border-slate-500'
                          }`}
                          style={{ backgroundColor: c }}
                          title="اختيار لون القلم"
                        />
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setDrawTool((t) => (t === 'highlighter' ? 'none' : 'highlighter'))}
                    title="تظليل أصفر"
                    className={`px-2 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                      drawTool === 'highlighter' ? 'bg-amber-400 text-slate-950' : 'text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    <Highlighter className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">تظليل</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrawTool((t) => (t === 'eraser' ? 'none' : 'eraser'))}
                    title="ممحاة"
                    className={`px-2 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                      drawTool === 'eraser' ? 'bg-slate-200 text-slate-950' : 'text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    <Eraser className="w-3.5 h-3.5" />
                    <span className="hidden lg:inline">ممحاة</span>
                  </button>
                  <button
                    type="button"
                    disabled={!canUndoDraw}
                    onClick={undoDraw}
                    title="تراجع عن آخر خطوة"
                    className="p-1.5 rounded-lg text-slate-200 hover:bg-slate-700 disabled:opacity-30 cursor-pointer transition-colors"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={clearDrawingLayer}
                    title="مسح كل الرسومات"
                    className="px-2 py-1.5 rounded-lg text-slate-200 hover:bg-rose-600/30 hover:text-rose-200 text-xs font-bold cursor-pointer transition-colors"
                  >
                    مسح
                  </button>
                </div>
              )}

              {/* Group 3: AI Snip, Native Fidelity Toggle, Broadcast, Fullscreen */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {!isNativePdfView && (
                  <button
                    type="button"
                    onClick={openSnipFromActiveSource}
                    className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-black text-white flex items-center gap-1.5 cursor-pointer transition-colors"
                    title="حدد أي جزء من الشريحة لتحويله تلقائياً إلى سؤال للطلاب"
                  >
                    <Crop className="w-3.5 h-3.5" />
                    <span>التقاط سؤال</span>
                  </button>
                )}
                {pdfBlobUrl && (
                  <button
                    type="button"
                    onClick={() => setIsNativePdfView((v) => !v)}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors border ${
                      isNativePdfView
                        ? 'bg-sky-600 border-sky-400 text-white'
                        : 'bg-slate-800 border-white/10 text-slate-200 hover:bg-slate-700'
                    }`}
                    title="التبديل إلى عارض المتصفح الأصلي لعرض الخطوط والجداول كما هي تماماً"
                  >
                    {isNativePdfView ? 'وضع القلم' : 'عرض أصلي'}
                  </button>
                )}
                {!isNativePdfView && (
                  <button
                    type="button"
                    onClick={togglePdfBroadcast}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer transition-colors ${
                      isSharingScreen && studioMode === 'pdf'
                        ? 'bg-rose-600 hover:bg-rose-500 text-white'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    }`}
                  >
                    <Radio className="w-3.5 h-3.5" />
                    <span>{isSharingScreen && studioMode === 'pdf' ? 'إيقاف البث' : 'بث للطلاب'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsSlideshowFullscreen((v) => !v)}
                  className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white cursor-pointer transition-colors"
                  title={isSlideshowFullscreen ? 'خروج من ملء الشاشة' : 'تكبير ملء الشاشة'}
                >
                  {isSlideshowFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Canvas Stage — Explicit dir="ltr" so mixed English/HTML/Arabic glyphs NEVER scramble or invert! */}
            <div className="relative bg-slate-100 dark:bg-slate-950 flex-1 min-h-[420px] overflow-auto flex items-start justify-center p-3 sm:p-5">
              {isPdfLoading && (
                <div className="absolute inset-0 bg-slate-950/60 flex items-center justify-center z-20 text-white gap-2 text-xs font-bold">
                  <Loader2 className="w-5 h-5 animate-spin text-amber-400" />
                  <span>جاري فتح الشريحة بدقة عالية...</span>
                </div>
              )}
              {pdfDoc && isNativePdfView && pdfBlobUrl ? (
                <iframe
                  src={pdfBlobUrl}
                  title={activeFileMeta?.fileName || 'PDF'}
                  className={`w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white ${
                    isSlideshowFullscreen ? 'h-[calc(100vh-88px)]' : 'h-[72vh]'
                  }`}
                />
              ) : pdfDoc ? (
                <div dir="ltr" className="relative shadow-xl rounded-lg overflow-hidden bg-white inline-block border border-slate-200 dark:border-slate-700">
                  <canvas ref={pdfCanvasRef} className="block" />
                  <canvas
                    ref={drawCanvasRef}
                    onMouseDown={startDraw}
                    onMouseMove={moveDraw}
                    onMouseUp={endDraw}
                    onMouseLeave={endDraw}
                    onTouchStart={startDraw}
                    onTouchMove={moveDraw}
                    onTouchEnd={endDraw}
                    className={`absolute inset-0 w-full h-full touch-none ${drawTool !== 'none' ? 'cursor-crosshair pointer-events-auto' : 'pointer-events-none'}`}
                  />
                </div>
              ) : (
                <div className="text-center py-16 px-4 space-y-2 my-auto">
                  <FileText className="w-12 h-12 text-slate-400 mx-auto" />
                  <p className="text-sm font-black text-slate-700 dark:text-slate-200">افتح كتاب PDF أو عرض شرائح</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                    اضغط «إضافة PDF» لعرض الشرائح بدقة كاملة مع القلم والتظليل والتقاط الأسئلة والبث اللحظي لكل أجهزة المعمل ({courseName}).
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODE 3: INSTANT PUSH FILE / LINK TO LAB STUDENTS */}
      {studioMode === 'push' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Push Link Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3">
            <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
              <Link2 className="w-4 h-4 text-emerald-600" />
              <span>إرسال رابط لكل المعمل</span>
            </h3>
            <input
              type="text"
              placeholder="عنوان مختصر (اختياري)"
              value={linkTitle}
              onChange={(e) => setLinkTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <input
              type="url"
              dir="ltr"
              placeholder="https://example.com"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="button"
              disabled={isPushing}
              onClick={handlePushLink}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {isPushing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>إرسال الرابط فوراً</span>
            </button>
          </div>

          {/* Push PDF Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3">
            <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
              <Upload className="w-4 h-4 text-indigo-600" />
              <span>إرسال ملف PDF للطلاب</span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              يُبث الملف مباشرةً بالذاكرة اللحظية لأجهزة المعمل (بدون حفظ على قاعدة البيانات) ليفتحه الطالب فوراً.
            </p>
            <input
              ref={pushPdfInputRef}
              type="file"
              accept="application/pdf,image/*,.pdf"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) handlePushPdfFile(file);
              }}
              className="hidden"
            />
            <button
              type="button"
              disabled={isPushing}
              onClick={() => pushPdfInputRef.current?.click()}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>اختيار ملف وإرساله</span>
            </button>
            {courseFiles.length > 0 && (
              <div className="pt-1 space-y-1">
                <p className="text-[10px] font-bold text-slate-400">أو أرسل من مكتبة {courseName}:</p>
                <div className="flex flex-wrap gap-1.5">
                  {courseFiles.slice(0, 4).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handlePushActiveCoursePdf(m)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 dark:bg-slate-800 dark:hover:bg-indigo-500/20 text-[11px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer flex items-center gap-1 max-w-[180px]"
                    >
                      <FileText className="w-3 h-3 text-indigo-500 shrink-0" />
                      <span className="truncate">{m.fileName}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* LIVE QUESTION CONTROL & MULTI-CORRECT AUTO-POINTS BAR */}
      {liveQuestion && (
        <div className="bg-gradient-to-l from-indigo-950 via-slate-900 to-slate-950 text-white border border-indigo-500/40 rounded-2xl p-3.5 sm:p-4 shadow-lg space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Zap className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="text-xs sm:text-sm font-black truncate">
                {liveQuestion.questionText || 'سؤال مباشر على شاشات الطلاب'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-black text-amber-300">
                الإجابات: {totalAnswers}
              </span>
              <button
                type="button"
                onClick={handleClearQuestion}
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
              >
                إغلاق
              </button>
            </div>
          </div>

          {liveQuestion.questionImage && (
            <img
              src={liveQuestion.questionImage}
              alt="السؤال"
              className="max-h-32 rounded-xl border border-white/15 bg-white object-contain"
            />
          )}

          {/* Choose 1 OR MULTIPLE correct answers */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {liveQuestion.options.map((opt) => {
              const count = Object.values(liveQuestion.answers || {}).filter(
                (a) => String(a.answer).toUpperCase() === opt.key.toUpperCase()
              ).length;
              const isSelected = selectedRevealKeys.includes(opt.key);
              const isConfirmed =
                liveQuestion.revealed &&
                (liveQuestion.correctAnswers || []).some(
                  (k) => String(k).toUpperCase() === opt.key.toUpperCase()
                );

              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => toggleCorrectKey(opt.key)}
                  className={`p-2.5 rounded-xl border-2 text-right transition-all cursor-pointer flex items-center justify-between gap-2 ${
                    isConfirmed
                      ? 'bg-emerald-600/30 border-emerald-400'
                      : isSelected
                      ? 'bg-amber-500/20 border-amber-400'
                      : 'bg-white/5 border-white/15 hover:border-white/40'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-black flex items-center gap-1">
                      <span>{opt.key}</span>
                      {(isSelected || isConfirmed) && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                    </div>
                    <div className="text-[11px] text-slate-300 truncate">{opt.label}</div>
                  </div>
                  <span className="text-sm font-mono font-black text-amber-300 shrink-0">{count}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <Award className="w-4 h-4 text-amber-400" />
              <span className="text-[11px] font-bold text-slate-300">النقاط:</span>
              {[5, 10, 15, 20].map((pts) => (
                <button
                  key={pts}
                  type="button"
                  onClick={() => setRewardPoints(pts)}
                  className={`px-2 py-0.5 rounded-lg text-[11px] font-black cursor-pointer ${
                    rewardPoints === pts ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-slate-200'
                  }`}
                >
                  {pts}
                </button>
              ))}
              <input
                type="number"
                min={0}
                max={100}
                value={rewardPoints}
                onChange={(e) => setRewardPoints(Math.max(0, Number(e.target.value) || 0))}
                className="w-14 px-2 py-0.5 rounded-lg bg-slate-800 border border-white/20 text-xs font-mono text-center text-white"
              />
            </div>

            <button
              type="button"
              disabled={isRevealing}
              onClick={handleRevealAndAward}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer"
            >
              {isRevealing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Eye className="w-3.5 h-3.5" />}
              <span>اعتماد ومنح النقاط ({rewardPoints})</span>
            </button>
          </div>
        </div>
      )}

      {/* AI SNIP-TO-MCQ FULLSCREEN CROPPER MODAL */}
      {isSnipMode && snipSnapshot && (
        <div className="fixed inset-0 z-[150] bg-slate-950/95 flex flex-col p-3 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-white pb-3">
            <div className="flex items-center gap-2">
              <Crop className="w-5 h-5 text-purple-400" />
              <span className="text-sm font-black">ارسم مربعاً حول السؤال والاختيارات لتحويله فوراً</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isAnalyzingSnip || !snipRect || snipRect.w < 24}
                onClick={analyzeCroppedQuestionWithAi}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
              >
                {isAnalyzingSnip ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>تحويل لسؤال</span>
              </button>
              <button
                type="button"
                onClick={() => setIsSnipMode(false)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto flex items-center justify-center">
            <div
              onMouseDown={handleSnipMouseDown}
              onMouseMove={handleSnipMouseMove}
              onMouseUp={handleSnipMouseUp}
              onMouseLeave={handleSnipMouseUp}
              onTouchStart={(e) => {
                const t = e.touches[0];
                if (!t) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const x = t.clientX - rect.left;
                const y = t.clientY - rect.top;
                setSnipStart({ x, y });
                setSnipRect({ x, y, w: 0, h: 0 });
              }}
              onTouchMove={(e) => {
                if (!snipStart) return;
                const t = e.touches[0];
                if (!t) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const curX = Math.max(0, Math.min(rect.width, t.clientX - rect.left));
                const curY = Math.max(0, Math.min(rect.height, t.clientY - rect.top));
                setSnipRect({
                  x: Math.min(snipStart.x, curX),
                  y: Math.min(snipStart.y, curY),
                  w: Math.abs(curX - snipStart.x),
                  h: Math.abs(curY - snipStart.y)
                });
              }}
              onTouchEnd={handleSnipMouseUp}
              className="relative inline-block select-none touch-none cursor-crosshair max-w-full"
            >
              <img
                ref={snipImgRef}
                src={snipSnapshot}
                alt="لقطة الشريحة"
                draggable={false}
                className="max-h-[78vh] w-auto rounded-lg border border-white/20"
              />
              {snipRect && snipRect.w > 2 && snipRect.h > 2 && (
                <div
                  className="absolute border-2 border-purple-400 bg-purple-500/20 pointer-events-none rounded-sm"
                  style={{
                    left: snipRect.x,
                    top: snipRect.y,
                    width: snipRect.w,
                    height: snipRect.h
                  }}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* QUESTION LAUNCHER MODAL (AFTER AI SNIP OR QUICK CREATE) */}
      {showQuestionDrawer && (
        <div className="fixed inset-0 z-[140] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-4 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-purple-600" />
                <span>إطلاق سؤال تفاعلي للمعمل</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowQuestionDrawer(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {snipRawCrop && (
              <label className="flex items-center gap-2 text-[11px] font-bold text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={attachSnipImage}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setAttachSnipImage(checked);
                    setDraftQuestion((prev) => ({
                      ...prev,
                      questionImage: checked ? snipRawCrop : undefined
                    }));
                  }}
                  className="rounded border-slate-300"
                />
                <span>إرفاق صورة اللقطة مع السؤال (اختياري للرسومات)</span>
              </label>
            )}

            {draftQuestion.questionImage && (
              <img
                src={draftQuestion.questionImage}
                alt="لقطة السؤال"
                className="max-h-36 w-full object-contain rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50"
              />
            )}

            <textarea
              rows={2}
              placeholder="رأس السؤال..."
              value={draftQuestion.questionText}
              onChange={(e) => setDraftQuestion((prev) => ({ ...prev, questionText: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            />

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                <span>الاختيارات (يمكن تحديد أكثر من إجابة صحيحة الآن أو بعد الإجابة):</span>
                <button
                  type="button"
                  onClick={() =>
                    setDraftQuestion((prev) => ({
                      ...prev,
                      type: prev.type === 'true_false' ? 'choices' : 'true_false',
                      options:
                        prev.type === 'true_false'
                          ? [
                              { key: 'A', label: 'أ', color: OPTION_COLORS[0] },
                              { key: 'B', label: 'ب', color: OPTION_COLORS[1] },
                              { key: 'C', label: 'ج', color: OPTION_COLORS[2] },
                              { key: 'D', label: 'د', color: OPTION_COLORS[3] }
                            ]
                          : [
                              { key: 'A', label: 'صح', color: 'bg-emerald-600' },
                              { key: 'B', label: 'خطأ', color: 'bg-rose-600' }
                            ],
                      correctAnswers: []
                    }))
                  }
                  className="text-purple-600 dark:text-purple-400 cursor-pointer"
                >
                  {draftQuestion.type === 'true_false' ? 'اختيار من متعدد' : 'صح / خطأ'}
                </button>
              </div>
              {draftQuestion.options.map((opt, idx) => {
                const isCorrect = draftQuestion.correctAnswers.includes(opt.key);
                return (
                  <div key={opt.key} className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setDraftQuestion((prev) => ({
                          ...prev,
                          correctAnswers: isCorrect
                            ? prev.correctAnswers.filter((k) => k !== opt.key)
                            : [...prev.correctAnswers, opt.key]
                        }))
                      }
                      className={`w-7 h-7 rounded-lg text-xs font-black shrink-0 cursor-pointer border ${
                        isCorrect
                          ? 'bg-emerald-600 text-white border-emerald-500'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {isCorrect ? <Check className="w-3.5 h-3.5 mx-auto" /> : opt.key}
                    </button>
                    <input
                      type="text"
                      value={opt.label}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraftQuestion((prev) => ({
                          ...prev,
                          options: prev.options.map((o, i) => (i === idx ? { ...o, label: val } : o))
                        }));
                      }}
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                <span>النقاط التلقائية:</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={draftQuestion.defaultPoints}
                  onChange={(e) =>
                    setDraftQuestion((prev) => ({
                      ...prev,
                      defaultPoints: Math.max(0, Number(e.target.value) || 0)
                    }))
                  }
                  className="w-16 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-center font-mono"
                />
              </div>
              <button
                type="button"
                disabled={isSendingQuestion}
                onClick={handleLaunchQuestion}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer"
              >
                {isSendingQuestion ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                <span>إرسال للمعمل</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
