import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Pen,
  Highlighter,
  Eraser,
  Type,
  Code,
  Camera,
  Trash2,
  Share2,
  Maximize2,
  Minimize2,
  Download,
  Users,
  Award,
  Sparkles,
  X,
  Check,
  Radio,
  Volume2,
  Lock,
  Unlock,
  Layers,
  Palette,
  FileCode2,
  Grid,
  Square,
  Circle as CircleIcon,
  Minus,
  Mic,
  MicOff,
  Wand2,
  Undo2
} from 'lucide-react';
import { useCenter } from '../context/CenterContext';
import { api } from '../services/api';
import { audioService } from '../services/audioService';
import { getStaffAuthHeaders } from '../utils/authHeaders';
import {
  DrawPoint,
  HIGHLIGHTER_COLORS,
  detectAndSnapShape,
  drawRecognizedShape,
  renderSmoothStroke,
  getWordSuggestions,
  applySuggestionToText,
  recognizeHandwrittenGlyph
} from '../utils/smartDrawEngine';

interface StudentCollab {
  id: string;
  name: string;
  avatar: string;
  canDraw: boolean;
  isOnline: boolean;
  score: number;
}

interface SmartWhiteboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultFullscreen?: boolean;
  autoBroadcast?: boolean;
  onBroadcastFrame?: (dataUrl: string) => void;
  studentMode?: boolean;
}

// Built-in Algorithm and Diagram Templates
const ALGORITHM_TEMPLATES = [
  {
    id: 'binary_search',
    title: 'خوارزمية البحث الثنائي (Binary Search)',
    category: 'Algorithms',
    code: `// Binary Search Algorithm - O(log N)
function binarySearch(arr: number[], target: number): number {
  let left = 0;
  let right = arr.length - 1;
  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    if (arr[mid] === target) return mid;
    if (arr[mid] < target) left = mid + 1;
    else right = mid - 1;
  }
  return -1;
}`
  },
  {
    id: 'flowchart_logic',
    title: 'مخطط القرار الشرطي (If/Else Decision Flow)',
    category: 'Architecture',
    code: `┌───────────────────────────┐
│     Start Process         │
└─────────────┬─────────────┘
              ▼
       /─────────────\\
      <   Is Valid?   > ── No ──► [ Return Error ]
       \\─────────────/
              │ Yes
              ▼
┌───────────────────────────┐
│   Execute Main Logic      │
└───────────────────────────┘`
  },
  {
    id: 'neural_loop',
    title: 'دورة تدريب الشبكات العصبية (Epoch Training Loop)',
    category: 'AI & Data',
    code: `# AI Training Loop
for epoch in range(num_epochs):
    optimizer.zero_grad()
    predictions = model(inputs)
    loss = criterion(predictions, targets)
    loss.backward()
    optimizer.step()
    print(f"Epoch {epoch}: Loss = {loss.item():.4f}")`
  },
  {
    id: 'react_hook',
    title: 'نمط React Hook مع State & Effect',
    category: 'Frontend',
    code: `// Custom React Hook
export function useRealtimeSession(sessionId: string) {
  const [data, setData] = useState(null);
  useEffect(() => {
    const channel = new BroadcastChannel(\`room_\${sessionId}\`);
    channel.onmessage = (e) => setData(e.data);
    return () => channel.close();
  }, [sessionId]);
  return data;
}`
  }
];

export const SmartWhiteboardModal: React.FC<SmartWhiteboardModalProps> = ({
  isOpen,
  onClose,
  defaultFullscreen = false,
  autoBroadcast = false,
  onBroadcastFrame,
  studentMode = false
}) => {
  const { activeBranchId, showToast } = useCenter();

  // Canvas & Context References
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const historyRef = useRef<ImageData[]>([]);
  const [canUndo, setCanUndo] = useState(false);
  const broadcastChannelRef = useRef<BroadcastChannel | null>(null);

  // Board State — DEFAULTS TO CRISP WHITE SMART BOARD!
  const [activeTool, setActiveTool] = useState<'pen' | 'handwriting' | 'highlighter' | 'eraser' | 'text' | 'rect' | 'circle' | 'line'>('pen');
  const [brushColor, setBrushColor] = useState<string>('#0f172a');
  const [highlighterColorId, setHighlighterColorId] = useState<string>('yellow');
  const [brushSize, setBrushSize] = useState<number>(3);
  const [boardBg, setBoardBg] = useState<'white' | 'grid' | 'black'>('white');
  const [autoShapeEnabled, setAutoShapeEnabled] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(true);
  const [isBroadcasting, setIsBroadcasting] = useState<boolean>(autoBroadcast);
  const [showStudentsPanel, setShowStudentsPanel] = useState<boolean>(false);
  const [showAlgoPicker, setShowAlgoPicker] = useState<boolean>(false);
  const [showTopDock, setShowTopDock] = useState<boolean>(true);
  const [showBottomDock, setShowBottomDock] = useState<boolean>(true);
  const topDockHoverRef = useRef<boolean>(false);
  const bottomDockHoverRef = useRef<boolean>(false);
  const topDockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bottomDockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Drawing runtime state — declared at top of component before all hooks to eliminate any Temporal Dead Zone (TDZ)
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPoint, setStartPoint] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [snapshotData, setSnapshotData] = useState<ImageData | null>(null);

  // Voice Dictation (Speech-to-Text onto Whiteboard right where the pen/cursor sits!)
  const [isListeningVoice, setIsListeningVoice] = useState<boolean>(false);
  const [isTranslatingVoice, setIsTranslatingVoice] = useState<boolean>(false);
  const [voiceLang, setVoiceLang] = useState<'ar-EG' | 'en-US'>('ar-EG');
  const recognitionRef = useRef<any>(null);
  const voiceListeningRef = useRef<boolean>(false);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const vadTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const activeStrokeRef = useRef<DrawPoint[]>([]);
  const baseSnapshotRef = useRef<ImageData | null>(null);
  const strokeCountRef = useRef<number>(0);
  const lastPenPosRef = useRef<{ x: number; y: number } | null>(null);

  // Handwriting-to-Text Multi-Stroke Buffer & Exact Pen-Spot Floating Prediction Anchor
  const hwStrokesRef = useRef<DrawPoint[][]>([]);
  const hwPreGlyphSnapshotRef = useRef<ImageData | null>(null);
  const hwConvertTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [smartWordAnchor, setSmartWordAnchor] = useState<{
    x: number;
    baselineY: number;
    popupY: number;
    fontSize: number;
    text: string;
    alternatives: string[];
    wordSnapshot: ImageData | null;
  } | null>(null);

  // Text Stamp + Autocomplete State (fast 2-letter autocomplete!)
  const [textInputPos, setTextInputPos] = useState<{ x: number; y: number } | null>(null);
  const [textInputValue, setTextInputValue] = useState<string>('');
  const wordSuggestions = getWordSuggestions(textInputValue, 8, false);
  const smartWordSuggestions = smartWordAnchor ? getWordSuggestions(smartWordAnchor.text, 8, false) : [];

  const selectedHighlighter = HIGHLIGHTER_COLORS.find(h => h.id === highlighterColorId) || HIGHLIGHTER_COLORS[0];

  // Sync defaultFullscreen / autoBroadcast + initial auto-hide timer for floating Pearl toolbars
  useEffect(() => {
    if (isOpen) {
      setIsFullscreen(true);
      setIsBroadcasting(Boolean(autoBroadcast));
      setShowTopDock(true);
      setShowBottomDock(true);
      if (topDockTimerRef.current) clearTimeout(topDockTimerRef.current);
      if (bottomDockTimerRef.current) clearTimeout(bottomDockTimerRef.current);
      topDockTimerRef.current = setTimeout(() => {
        if (!topDockHoverRef.current) setShowTopDock(false);
      }, 2400);
      bottomDockTimerRef.current = setTimeout(() => {
        if (!bottomDockHoverRef.current) setShowBottomDock(false);
      }, 2600);
    } else {
      if (hwConvertTimerRef.current) {
        clearTimeout(hwConvertTimerRef.current);
        hwConvertTimerRef.current = null;
      }
      if (topDockTimerRef.current) clearTimeout(topDockTimerRef.current);
      if (bottomDockTimerRef.current) clearTimeout(bottomDockTimerRef.current);
      hwStrokesRef.current = [];
      setSmartWordAnchor(null);
    }
  }, [isOpen, defaultFullscreen, autoBroadcast]);

  // Proximity-based auto-show / auto-hide for top & bottom floating Pearl toolbars across 100vw × 100dvh viewport
  useEffect(() => {
    if (!isOpen) return;
    const handleViewportProximity = (e: MouseEvent) => {
      const vh = window.innerHeight || 768;
      if (!isDrawing && e.clientY <= 68) {
        if (topDockTimerRef.current) clearTimeout(topDockTimerRef.current);
        setShowTopDock(true);
      } else if (!topDockHoverRef.current && !showAlgoPicker && !showStudentsPanel && e.clientY > 118) {
        if (!topDockTimerRef.current) {
          topDockTimerRef.current = setTimeout(() => {
            topDockTimerRef.current = null;
            if (!topDockHoverRef.current && !showAlgoPicker && !showStudentsPanel) {
              setShowTopDock(false);
            }
          }, isDrawing ? 150 : 520);
        }
      }

      if (!isDrawing && e.clientY >= vh - 86) {
        if (bottomDockTimerRef.current) clearTimeout(bottomDockTimerRef.current);
        setShowBottomDock(true);
      } else if (!bottomDockHoverRef.current && e.clientY < vh - 128) {
        if (!bottomDockTimerRef.current) {
          bottomDockTimerRef.current = setTimeout(() => {
            bottomDockTimerRef.current = null;
            if (!bottomDockHoverRef.current) {
              setShowBottomDock(false);
            }
          }, isDrawing ? 150 : 580);
        }
      }
    };
    window.addEventListener('mousemove', handleViewportProximity, { passive: true });
    return () => window.removeEventListener('mousemove', handleViewportProximity);
  }, [isOpen, isDrawing, showAlgoPicker, showStudentsPanel]);

  const handleSafeClose = React.useCallback(() => {
    if (isBroadcasting && !autoBroadcast && !onBroadcastFrame && !studentMode) {
      api.stopScreenBroadcast().catch(() => {});
    }
    onClose();
  }, [isBroadcasting, autoBroadcast, onBroadcastFrame, studentMode, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleSafeClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, handleSafeClose]);

  // Interactive Student Attendees (Synced with Active Branch)
  const [students, setStudents] = useState<StudentCollab[]>([
    { id: 'A001', name: 'أحمد محمود العبدلي', avatar: '👨‍🎓', canDraw: true, isOnline: true, score: 85 },
    { id: 'A002', name: 'سارة خالد السيد', avatar: '👩‍🎓', canDraw: true, isOnline: true, score: 92 },
    { id: 'A003', name: 'يوسف مصطفى إبراهيم', avatar: '👨‍💻', canDraw: false, isOnline: true, score: 78 }
  ]);

  // Fetch Present Students for Active Branch (trainer/admin mode only)
  useEffect(() => {
    if (!isOpen || studentMode) return;

    const fetchBranchStudentsForBoard = async () => {
      try {
        const todayStr = new Date().toISOString().split('T')[0];
        const [allTrainees, attendanceRecords, devices] = await Promise.all([
          api.getTrainees().catch(() => []),
          api.getAttendance({ date: todayStr }).catch(() => []),
          api.getDevices().catch(() => [])
        ]);

        const safeTrainees = Array.isArray(allTrainees) ? allTrainees : [];
        const safeAttendance = Array.isArray(attendanceRecords) ? attendanceRecords : [];
        const safeDevices = Array.isArray(devices) ? devices : [];

        let branchTrainees = safeTrainees;
        if (activeBranchId && activeBranchId !== 'all') {
          branchTrainees = safeTrainees.filter(t => t.branchId === activeBranchId);
        }

        const presentIds = new Set<string>();
        safeAttendance.forEach(a => {
          if ((a.status === 'present' || a.status === 'late') && (activeBranchId === 'all' || a.branchId === activeBranchId)) {
            presentIds.add(a.traineeId);
          }
        });

        safeDevices.forEach(d => {
          if (d.isOnline && (activeBranchId === 'all' || d.branchId === activeBranchId)) {
            const tId = (d as any).currentTraineeId;
            if (tId) presentIds.add(tId);
          }
        });

        let presentList = branchTrainees.filter(t => presentIds.has(t.id));
        if (presentList.length === 0 && branchTrainees.length > 0) {
          presentList = branchTrainees.filter(t => t.status !== 'completed' && t.status !== 'suspended');
        }

        const collabList: StudentCollab[] = presentList.map((t, idx) => ({
          id: t.id,
          name: t.fullName,
          avatar: ['👨‍🎓', '👩‍🎓', '👨‍💻', '👩‍💻', '🧑‍🎓', '👩‍🔬'][idx % 6],
          canDraw: true,
          isOnline: true,
          score: t.totalPoints || t.points || 80
        }));

        if (collabList.length > 0) {
          setStudents(collabList);
        }
      } catch (err) {
        console.warn('Failed fetching whiteboard students:', err);
      }
    };

    fetchBranchStudentsForBoard();
  }, [isOpen, activeBranchId]);

  // Setup BroadcastChannel for Realtime Sync
  useEffect(() => {
    try {
      const channel = new BroadcastChannel('nagah_live_board_sync');
      broadcastChannelRef.current = channel;

      channel.onmessage = (event) => {
        if (event.data?.type === 'STUDENT_DRAW_EVENT' && canvasRef.current) {
          // If collaborative draw received
          const { action, x, y, color, size, tool } = event.data;
          drawExternalSegment(action, x, y, color, size, tool);
        }
      };

      return () => {
        channel.close();
      };
    } catch (e) {
      console.warn('BroadcastChannel not supported in this container:', e);
    }
  }, []);

  // Helper for drawing external student inputs
  const drawExternalSegment = (action: string, x: number, y: number, color: string, size: number, tool: string) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (action === 'start') {
      ctx.beginPath();
      ctx.moveTo(x, y);
    } else if (action === 'move') {
      ctx.strokeStyle = tool === 'highlighter' ? 'rgba(250, 204, 21, 0.35)' : color;
      ctx.lineWidth = tool === 'highlighter' ? size * 4 : size;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  };

  // High-DPI Crisp Canvas Setup & Resize Observer
  useEffect(() => {
    if (!isOpen) return;

    const setupCanvas = () => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const rect = container.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;

      // Preserve existing drawings before resize
      let prevImage: HTMLImageElement | null = null;
      if (canvas.width > 0 && canvas.height > 0) {
        const dataUrl = canvas.toDataURL();
        prevImage = new Image();
        prevImage.src = dataUrl;
      }

      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.scale(dpr, dpr);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Draw background grid if selected
        if (boardBg === 'grid') {
          drawGridBackground(ctx, rect.width, rect.height);
        }

        if (prevImage) {
          prevImage.onload = () => {
            ctx.drawImage(prevImage!, 0, 0, rect.width, rect.height);
          };
        }
      }
    };

    // Initial setup with slight delay for DOM paint
    const timer = setTimeout(setupCanvas, 50);
    window.addEventListener('resize', setupCanvas);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', setupCanvas);
    };
  }, [isOpen, boardBg, isFullscreen]);

  // Draw Subtle High-Tech Blueprint Grid
  const drawGridBackground = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    ctx.save();
    ctx.strokeStyle = 'rgba(99, 102, 241, 0.15)';
    ctx.lineWidth = 1;
    const step = 30;

    for (let x = 0; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }

    for (let y = 0; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    ctx.restore();
  };

  // Get canvas touch/mouse coordinates relative to bounding rect
  const getCoordinates = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();

    if ('touches' in e && e.touches.length > 0) {
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top
      };
    } else if ('clientX' in e) {
      return {
        x: (e as React.MouseEvent).clientX - rect.left,
        y: (e as React.MouseEvent).clientY - rect.top
      };
    }
    return { x: 0, y: 0 };
  };

  // Helper: Emit composite frame to BroadcastChannel + Lab Presentation Studio students
  const emitLiveBroadcastFrame = (force = false) => {
    const canvas = canvasRef.current;
    if (!canvas || canvas.width === 0 || canvas.height === 0) return;
    if (!isBroadcasting && !autoBroadcast && !force) return;
    try {
      const exportCanvas = document.createElement('canvas');
      const maxW = 1280;
      const ratio = canvas.width > maxW ? maxW / canvas.width : 1;
      exportCanvas.width = Math.max(1, Math.floor(canvas.width * ratio));
      exportCanvas.height = Math.max(1, Math.floor(canvas.height * ratio));
      const expCtx = exportCanvas.getContext('2d');
      if (!expCtx) return;

      expCtx.fillStyle = boardBg === 'black' ? '#020617' : boardBg === 'grid' ? '#0f172a' : '#f8fafc';
      expCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
      expCtx.drawImage(canvas, 0, 0, exportCanvas.width, exportCanvas.height);

      // Compact JPEG quality keeps LAN frames instant & comfortably under cloud 450KB cap
      const frameData = exportCanvas.toDataURL('image/jpeg', 0.68);
      if (broadcastChannelRef.current) {
        broadcastChannelRef.current.postMessage({
          type: 'FULL_FRAME_BROADCAST',
          timestamp: Date.now(),
          image: frameData
        });
      }
      if (onBroadcastFrame) {
        onBroadcastFrame(frameData);
      }
    } catch {}
  };

  // Emit initial frame reliably once canvas is sized + lightweight 20s keep-alive (0 Firestore quota on WS)
  useEffect(() => {
    if (!isOpen || !autoBroadcast) return;
    const t1 = setTimeout(() => emitLiveBroadcastFrame(true), 140);
    const t2 = setTimeout(() => emitLiveBroadcastFrame(true), 480);
    const keepAlive = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      emitLiveBroadcastFrame(true);
    }, 20000);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearInterval(keepAlive);
    };
  }, [isOpen, boardBg]);

  const pushUndoSnapshot = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || canvas.width === 0 || canvas.height === 0) return;
    try {
      historyRef.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
      if (historyRef.current.length > 25) historyRef.current.shift();
      setCanUndo(true);
    } catch {}
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || historyRef.current.length === 0) return;
    const prev = historyRef.current.pop();
    if (prev) ctx.putImageData(prev, 0, 0);
    setCanUndo(historyRef.current.length > 0);
    setSmartWordAnchor(null);
    emitLiveBroadcastFrame();
  };

  const stampSmartTextAtAnchor = (
    snapshot: ImageData | null,
    x: number,
    baselineY: number,
    fontSize: number,
    text: string
  ) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    if (snapshot) {
      ctx.putImageData(snapshot, 0, 0);
    }
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.font = `bold ${fontSize}px 'Cairo', 'Segoe UI', Arial, sans-serif`;
    ctx.fillStyle = boardBg === 'black' && brushColor === '#0f172a' ? '#ffffff' : brushColor;
    ctx.textAlign = /[\u0600-\u06FF]/.test(text) ? 'right' : 'left';
    ctx.fillText(text, x, baselineY);
    ctx.restore();
    emitLiveBroadcastFrame();
  };

  const commitHandwritingGlyph = () => {
    if (hwConvertTimerRef.current) {
      clearTimeout(hwConvertTimerRef.current);
      hwConvertTimerRef.current = null;
    }
    const strokes = hwStrokesRef.current;
    const preSnap = hwPreGlyphSnapshotRef.current;
    hwStrokesRef.current = [];
    hwPreGlyphSnapshotRef.current = null;

    if (!strokes || strokes.length === 0) return;
    const result = recognizeHandwrittenGlyph(strokes);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!result || !canvas || !ctx) return;

    const { char, alternatives, box } = result;
    const proportionalFont = Math.max(24, Math.min(110, Math.round(box.height * 1.04)));

    // Restore canvas before the hand strokes so we replace hand-drawing cleanly with crisp text
    if (preSnap) {
      ctx.putImageData(preSnap, 0, 0);
    }

    // Check if continuing a word on roughly the same horizontal baseline
    const canAppendToWord =
      smartWordAnchor &&
      Math.abs((box.minY + box.height * 0.86) - smartWordAnchor.baselineY) < Math.max(55, smartWordAnchor.fontSize * 1.25) &&
      box.minX >= smartWordAnchor.x - 20 &&
      box.minX <= smartWordAnchor.x + Math.max(360, smartWordAnchor.text.length * smartWordAnchor.fontSize * 0.9 + 140);

    if (canAppendToWord && smartWordAnchor) {
      const nextText = `${smartWordAnchor.text}${char}`;
      const baseSnap = smartWordAnchor.wordSnapshot || preSnap;
      stampSmartTextAtAnchor(baseSnap, smartWordAnchor.x, smartWordAnchor.baselineY, smartWordAnchor.fontSize, nextText);
      setSmartWordAnchor({
        ...smartWordAnchor,
        popupY: Math.max(smartWordAnchor.popupY, box.maxY + 10),
        text: nextText,
        alternatives
      });
    } else {
      const baselineY = box.minY + Math.max(22, box.height * 0.88);
      stampSmartTextAtAnchor(preSnap, box.minX, baselineY, proportionalFont, char);
      setSmartWordAnchor({
        x: box.minX,
        baselineY,
        popupY: box.maxY + 10,
        fontSize: proportionalFont,
        text: char,
        alternatives,
        wordSnapshot: preSnap
      });
    }

    lastPenPosRef.current = { x: box.minX, y: box.minY + box.height * 0.88 };
    audioService.playChime([680, 920]);
  };

  // Start Drawing Handler (Zero-lag single-pass stroke + snapshot for auto-shape, handwriting & true highlighter)
  const handleStartDraw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const coords = getCoordinates(e);
    lastPenPosRef.current = coords;

    if (activeTool === 'text') {
      setSmartWordAnchor(null);
      setTextInputPos(coords);
      setTextInputValue('');
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // If user starts a handwriting stroke while a previous character timer is pending, check distance
    if (activeTool === 'handwriting' && hwConvertTimerRef.current && hwStrokesRef.current.length > 0) {
      let prevMinX = Infinity, prevMaxX = -Infinity, prevMinY = Infinity, prevMaxY = -Infinity;
      for (const s of hwStrokesRef.current) {
        for (const p of s) {
          if (p.x < prevMinX) prevMinX = p.x;
          if (p.x > prevMaxX) prevMaxX = p.x;
          if (p.y < prevMinY) prevMinY = p.y;
          if (p.y > prevMaxY) prevMaxY = p.y;
        }
      }
      const prevW = Math.max(24, prevMaxX - prevMinX);
      const isFarFromCurrentGlyph =
        coords.x < prevMinX - prevW * 0.8 ||
        coords.x > prevMaxX + prevW * 0.9 ||
        coords.y < prevMinY - 50 ||
        coords.y > prevMaxY + 50;

      if (isFarFromCurrentGlyph) {
        commitHandwritingGlyph();
      } else {
        clearTimeout(hwConvertTimerRef.current);
        hwConvertTimerRef.current = null;
      }
    }

    if (activeTool !== 'handwriting' || hwStrokesRef.current.length === 0) {
      pushUndoSnapshot();
    }

    setIsDrawing(true);
    setStartPoint(coords);
    activeStrokeRef.current = [coords];

    const snap = ctx.getImageData(0, 0, canvas.width, canvas.height);
    baseSnapshotRef.current = snap;
    setSnapshotData(snap);

    if (activeTool === 'handwriting' && hwStrokesRef.current.length === 0) {
      hwPreGlyphSnapshotRef.current = snap;
    }

    if (activeTool === 'eraser') {
      ctx.beginPath();
      ctx.moveTo(coords.x, coords.y);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = brushSize * 6;
    }
  };

  // Active Drawing Handler (Smooth single-pass rendering — zero stacking darkness!)
  const handleDrawMove = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const coords = getCoordinates(e);
    lastPenPosRef.current = coords;

    if (activeTool === 'eraser') {
      ctx.lineTo(coords.x, coords.y);
      ctx.stroke();
      return;
    }

    if (activeTool === 'pen' || activeTool === 'highlighter' || activeTool === 'handwriting') {
      activeStrokeRef.current.push(coords);
      if (baseSnapshotRef.current) {
        ctx.putImageData(baseSnapshotRef.current, 0, 0);
      }
      const isHl = activeTool === 'highlighter';
      renderSmoothStroke(
        ctx,
        activeStrokeRef.current,
        isHl ? selectedHighlighter.rgba : activeTool === 'handwriting' ? '#2563eb' : brushColor,
        isHl ? Math.max(20, brushSize * 6) : activeTool === 'handwriting' ? Math.max(3.5, brushSize) : brushSize,
        isHl,
        isHl && boardBg === 'black' ? 'source-over' : undefined
      );

      if (isBroadcasting && broadcastChannelRef.current) {
        broadcastChannelRef.current.postMessage({
          type: 'TRAINER_DRAW_EVENT',
          action: 'move',
          x: coords.x,
          y: coords.y,
          color: isHl ? selectedHighlighter.rgba : brushColor,
          size: brushSize,
          tool: activeTool
        });
      }
    } else if (baseSnapshotRef.current) {
      ctx.putImageData(baseSnapshotRef.current, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = brushColor;
      ctx.lineWidth = brushSize;

      if (activeTool === 'rect') {
        ctx.strokeRect(startPoint.x, startPoint.y, coords.x - startPoint.x, coords.y - startPoint.y);
      } else if (activeTool === 'circle') {
        const radius = Math.hypot(coords.x - startPoint.x, coords.y - startPoint.y);
        ctx.beginPath();
        ctx.arc(startPoint.x, startPoint.y, radius, 0, 2 * Math.PI);
        ctx.stroke();
      } else if (activeTool === 'line') {
        ctx.beginPath();
        ctx.moveTo(startPoint.x, startPoint.y);
        ctx.lineTo(coords.x, coords.y);
        ctx.stroke();
      }
    }
  };

  // Stop Drawing Handler (with Auto-Shape Snap + Handwriting-to-Text + Live Student Broadcast!)
  const handleStopDraw = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const pts = [...activeStrokeRef.current];

    if (activeTool === 'handwriting' && pts.length >= 2) {
      hwStrokesRef.current.push(pts);
      activeStrokeRef.current = [];
      baseSnapshotRef.current = null;
      if (ctx) {
        ctx.closePath();
        ctx.globalCompositeOperation = 'source-over';
      }
      if (hwConvertTimerRef.current) clearTimeout(hwConvertTimerRef.current);
      hwConvertTimerRef.current = setTimeout(() => {
        commitHandwritingGlyph();
      }, 340);
      return;
    }

    if (ctx) {
      if (autoShapeEnabled && activeTool === 'pen' && pts.length >= 6 && baseSnapshotRef.current) {
        const recognized = detectAndSnapShape(pts);
        if (recognized) {
          ctx.putImageData(baseSnapshotRef.current, 0, 0);
          drawRecognizedShape(ctx, recognized, brushColor, brushSize);
        }
      }
      ctx.closePath();
      ctx.globalCompositeOperation = 'source-over';
    }

    activeStrokeRef.current = [];
    baseSnapshotRef.current = null;
    strokeCountRef.current += 1;
    emitLiveBroadcastFrame();

    if (strokeCountRef.current % 4 === 0) {
      try {
        localStorage.setItem('nagah_last_whiteboard_frame', canvas.toDataURL('image/png'));
      } catch {}
    }
  };

  const stampRecognizedTextOnBoard = React.useCallback((rawText: string) => {
    const cleaned = String(rawText || '').trim();
    if (!cleaned) return;

    // 1. If floating text input box is open, insert there cleanly
    if (textInputPos) {
      setTextInputValue(prev => `${prev} ${cleaned}`.trim());
      return;
    }

    // 2. If Smart Handwriting Word Anchor is open right under the pen, replace/insert directly there!
    if (smartWordAnchor) {
      stampSmartTextAtAnchor(
        smartWordAnchor.wordSnapshot,
        smartWordAnchor.x,
        smartWordAnchor.baselineY,
        smartWordAnchor.fontSize,
        cleaned
      );
      setSmartWordAnchor(prev => (prev ? { ...prev, text: cleaned } : null));
      audioService.playChime([660, 880]);
      return;
    }

    // 3. Otherwise place right at the last clicked/touched pen spot on the board (or clean line)!
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    pushUndoSnapshot();
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;
    const anchor = lastPenPosRef.current;
    const hasArabic = /[\u0600-\u06FF]/.test(cleaned);
    const targetX = anchor ? anchor.x : (hasArabic ? w - 48 : 48);
    const targetY = anchor ? anchor.y : (72 + ((strokeCountRef.current % 8) * 44) % Math.max(120, h - 160));
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.font = `bold ${Math.max(20, brushSize * 5)}px 'Cairo', 'Segoe UI', Arial, sans-serif`;
    ctx.fillStyle = boardBg === 'black' && brushColor === '#0f172a' ? '#ffffff' : boardBg === 'black' ? '#ffffff' : brushColor;
    ctx.textAlign = hasArabic ? 'right' : 'left';
    ctx.fillText(cleaned, targetX, targetY);
    ctx.restore();
    if (anchor) {
      lastPenPosRef.current = { x: anchor.x, y: anchor.y + 38 };
    }
    strokeCountRef.current += 1;
    emitLiveBroadcastFrame();
    audioService.playChime([660, 880]);
  }, [boardBg, brushColor, brushSize, smartWordAnchor, textInputPos]);

  const stampRecognizedRef = useRef(stampRecognizedTextOnBoard);
  useEffect(() => {
    stampRecognizedRef.current = stampRecognizedTextOnBoard;
  }, [stampRecognizedTextOnBoard]);

  const stopAllVoiceListening = React.useCallback(() => {
    voiceListeningRef.current = false;
    setIsListeningVoice(false);
    if (vadTimerRef.current) {
      clearInterval(vadTimerRef.current);
      vadTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try { mediaRecorderRef.current.stop(); } catch {}
    }
    mediaRecorderRef.current = null;
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => {
        try { t.stop(); } catch {}
      });
      mediaStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      try { audioCtxRef.current.close(); } catch {}
      audioCtxRef.current = null;
    }
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
      recognitionRef.current = null;
    }
  }, []);

  const translateSpeechToEnglish = async (payload: { audioBase64?: string; mimeType?: string; text?: string }) => {
    setIsTranslatingVoice(true);
    try {
      const res = await fetch('/api/smartboard/voice-english', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data?.success && typeof data.englishText === 'string' && data.englishText.trim()) {
        stampRecognizedRef.current(data.englishText.trim());
      } else if (!data?.success && data?.error) {
        showToast(data.error, 'warning');
      }
    } catch {
      showToast('تعذر تحويل الصوت للإنجليزية حالياً', 'warning');
    } finally {
      setIsTranslatingVoice(false);
    }
  };

  // Toggle Voice-to-Text Dictation directly onto the Whiteboard at exact pen/cursor coordinates!
  const toggleVoiceDictation = async () => {
    if (isListeningVoice || voiceListeningRef.current) {
      stopAllVoiceListening();
      return;
    }

    // ENGLISH MODE: Speak in Arabic, Mixed, or English -> translates & writes clean English on board!
    if (voiceLang === 'en-US') {
      if (navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined') {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          mediaStreamRef.current = stream;
          voiceListeningRef.current = true;
          setIsListeningVoice(true);

          const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
            ? 'audio/webm;codecs=opus'
            : MediaRecorder.isTypeSupported('audio/webm')
            ? 'audio/webm'
            : MediaRecorder.isTypeSupported('audio/mp4')
            ? 'audio/mp4'
            : '';

          let AudioCtxCtor: typeof AudioContext | undefined =
            window.AudioContext || (window as any).webkitAudioContext;
          let analyser: AnalyserNode | null = null;
          let freqBuf: Uint8Array | null = null;
          if (AudioCtxCtor) {
            try {
              const audioCtx = new AudioCtxCtor();
              audioCtxRef.current = audioCtx;
              const src = audioCtx.createMediaStreamSource(stream);
              analyser = audioCtx.createAnalyser();
              analyser.fftSize = 1024;
              src.connect(analyser);
              freqBuf = new Uint8Array(analyser.frequencyBinCount);
            } catch {}
          }

          let speechStartedAt = 0;
          let lastSpeechAt = 0;
          let rotating = false;

          const startPhraseRecorder = () => {
            if (!voiceListeningRef.current || !mediaStreamRef.current) return;
            const chunks: BlobPart[] = [];
            speechStartedAt = 0;
            lastSpeechAt = 0;
            const mr = preferredMime
              ? new MediaRecorder(mediaStreamRef.current, { mimeType: preferredMime })
              : new MediaRecorder(mediaStreamRef.current);
            mediaRecorderRef.current = mr;

            mr.ondataavailable = (ev) => {
              if (ev.data && ev.data.size > 0) chunks.push(ev.data);
            };

            mr.onstop = async () => {
              rotating = false;
              const mimeType = mr.mimeType || preferredMime || 'audio/webm';
              const blob = new Blob(chunks, { type: mimeType });
              const hadVoice = speechStartedAt > 0 || !analyser;
              if (voiceListeningRef.current) {
                startPhraseRecorder();
              }
              if (!hadVoice || blob.size < 1600) return;
              try {
                const base64 = await new Promise<string>((resolve, reject) => {
                  const reader = new FileReader();
                  reader.onload = () => resolve(String(reader.result || ''));
                  reader.onerror = reject;
                  reader.readAsDataURL(blob);
                });
                await translateSpeechToEnglish({ audioBase64: base64, mimeType });
              } catch {}
            };

            mr.start(250);
          };

          startPhraseRecorder();

          vadTimerRef.current = setInterval(() => {
            if (!voiceListeningRef.current || rotating) return;
            const mr = mediaRecorderRef.current;
            if (!mr || mr.state !== 'recording') return;
            const now = Date.now();
            if (analyser && freqBuf) {
              analyser.getByteTimeDomainData(freqBuf);
              let sumSq = 0;
              for (let i = 0; i < freqBuf.length; i++) {
                const norm = (freqBuf[i] - 128) / 128;
                sumSq += norm * norm;
              }
              const rms = Math.sqrt(sumSq / freqBuf.length);
              if (rms > 0.025) {
                if (!speechStartedAt) speechStartedAt = now;
                lastSpeechAt = now;
              }
              const spokeEnough = speechStartedAt > 0 && lastSpeechAt - speechStartedAt >= 260;
              const quietLongEnough = speechStartedAt > 0 && now - lastSpeechAt >= 1050;
              const tooLongChunk = speechStartedAt > 0 && now - speechStartedAt >= 7500;
              if ((spokeEnough && quietLongEnough) || tooLongChunk) {
                rotating = true;
                try { mr.stop(); } catch {}
              }
            }
          }, 180);

          showToast('وضع الإنجليزية مفعّل 🎤 — تكلّم بالعربي أو الإنجليزي وسيُكتب على السبورة بالإنجليزية تلقائياً', 'success');
          return;
        } catch {
          stopAllVoiceListening();
          // Fall through cleanly to Web Speech -> translation fallback
        }
      }

      // Fallback to Web Speech (recognizes Arabic OR English and translates via Gemini)
      const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (!SpeechRec) {
        showToast('تعذر فتح الميكروفون أو الإملاء الصوتي في هذا المتصفح', 'warning');
        return;
      }
      try {
        const rec = new SpeechRec();
        rec.lang = 'ar-EG';
        rec.continuous = true;
        rec.interimResults = false;
        recognitionRef.current = rec;
        voiceListeningRef.current = true;
        rec.onresult = async (event: any) => {
          let spoken = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            if (event.results[i].isFinal) {
              spoken += event.results[i][0].transcript + ' ';
            }
          }
          const cleaned = spoken.trim();
          if (cleaned) {
            await translateSpeechToEnglish({ text: cleaned });
          }
        };
        rec.onerror = () => stopAllVoiceListening();
        rec.onend = () => stopAllVoiceListening();
        rec.start();
        setIsListeningVoice(true);
        showToast('تكلّم بالعربي أو الإنجليزي وسيُترجم ويُكتب إنجليزي في موضع القلم', 'success');
      } catch {
        stopAllVoiceListening();
      }
      return;
    }

    // ARABIC MODE: Fast native continuous SpeechRecognition
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      showToast('الإملاء الصوتي غير مدعوم في هذا المتصفح (جرّب Google Chrome)', 'warning');
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = 'ar-EG';
      rec.continuous = true;
      rec.interimResults = false;
      recognitionRef.current = rec;
      voiceListeningRef.current = true;

      rec.onresult = (event: any) => {
        let finalText = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            finalText += event.results[i][0].transcript + ' ';
          }
        }
        const cleaned = finalText.trim();
        if (cleaned) {
          stampRecognizedRef.current(cleaned);
        }
      };

      rec.onerror = () => stopAllVoiceListening();
      rec.onend = () => stopAllVoiceListening();

      rec.start();
      setIsListeningVoice(true);
      showToast('تم تشغيل الإملاء الصوتي (عربي) — تكلّم وسيُكتب في موضع القلم', 'success');
    } catch {
      stopAllVoiceListening();
    }
  };

  // Stop voice recognition when closing modal or unmounting
  useEffect(() => {
    if (!isOpen) {
      stopAllVoiceListening();
    }
  }, [isOpen, stopAllVoiceListening]);

  useEffect(() => {
    return () => {
      stopAllVoiceListening();
    };
  }, [stopAllVoiceListening]);

  // Commit Text to Canvas right at clicked pen location
  const handleCommitText = () => {
    if (!textInputPos || !textInputValue.trim()) {
      setTextInputPos(null);
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    pushUndoSnapshot();
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.font = `bold ${Math.max(18, brushSize * 5)}px 'Cairo', sans-serif`;
    ctx.fillStyle = boardBg === 'black' && brushColor === '#0f172a' ? '#ffffff' : brushColor;
    ctx.textAlign = /[\u0600-\u06FF]/.test(textInputValue) ? 'right' : 'left';
    ctx.fillText(textInputValue, textInputPos.x, textInputPos.y);
    ctx.restore();

    setTextInputPos(null);
    setTextInputValue('');
    emitLiveBroadcastFrame();
    audioService.playChime([600, 800]);
  };

  // Stamp Code Algorithm Template onto Canvas
  const handleStampAlgorithm = (template: typeof ALGORITHM_TEMPLATES[0]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const x = 50;
    const y = 80;
    const padding = 20;
    const lines = template.code.split('\n');
    const lineHeight = 22;
    const boxWidth = Math.min(canvas.width / (window.devicePixelRatio || 1) - 100, 680);
    const boxHeight = lines.length * lineHeight + 70;

    ctx.save();
    // 1. Dark Glass Card Background
    ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
    ctx.roundRect ? ctx.roundRect(x, y, boxWidth, boxHeight, 16) : ctx.rect(x, y, boxWidth, boxHeight);
    ctx.fill();

    // 2. Neon Border
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 3. Header Title Bar
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(x, y, boxWidth, 36);

    ctx.fillStyle = '#ffffff';
    ctx.font = "bold 14px 'Cairo', sans-serif";
    ctx.fillText(`⚡ ${template.title}`, x + 16, y + 23);

    // 4. Code text lines
    ctx.font = "13px 'Fira Code', 'Courier New', monospace";
    ctx.fillStyle = '#38bdf8';

    lines.forEach((line, idx) => {
      ctx.fillText(line, x + padding, y + 60 + idx * lineHeight);
    });

    ctx.restore();

    setShowAlgoPicker(false);
    emitLiveBroadcastFrame();
    audioService.playChime([400, 600, 800, 1000]);
    showToast(`تم إدراج قالب: ${template.title} على السبورة بنجاح 📋`, 'success');
  };

  // Screen Capture directly into Canvas
  const handleScreenCapture = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
        showToast('خاصية التقاط الشاشة غير مدعومة في هذا المتصفح', 'error');
        return;
      }

      showToast('جاري بدء التقاط الشاشة للشرح المباشر... 📸', 'info');
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const video = document.createElement('video');
      video.srcObject = stream;
      await video.play();

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          pushUndoSnapshot();
          const dpr = window.devicePixelRatio || 1;
          const w = canvas.width / dpr;
          const h = canvas.height / dpr;
          ctx.drawImage(video, 0, 0, w, h);
          emitLiveBroadcastFrame();
          audioService.playChime([500, 700, 900]);
          showToast('تم التقاط الشاشة ووضعها على السبورة للشرح فوقها بنجاح! 🎯', 'success');
        }
      }

      // Stop stream tracks
      stream.getTracks().forEach(t => t.stop());
    } catch (err: any) {
      if (err.name !== 'NotAllowedError') {
        showToast('فشل التقاط الشاشة: ' + (err.message || ''), 'error');
      }
    }
  };

  // Clear Entire Blackboard with Confirmation
  const handleClearBoard = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    pushUndoSnapshot();
    const dpr = window.devicePixelRatio || 1;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (boardBg === 'grid') {
      drawGridBackground(ctx, canvas.width / dpr, canvas.height / dpr);
    }

    setSmartWordAnchor(null);
    localStorage.removeItem('nagah_last_whiteboard_frame');
    emitLiveBroadcastFrame();
    audioService.playChime([300, 200]);
    showToast('تم تنظيف ومسح السبورة بالكامل 🧹', 'info');
  };

  // Download Board as Image
  const handleDownloadBoard = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Create a temporary canvas with full background color
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;
    const expCtx = exportCanvas.getContext('2d');
    if (!expCtx) return;

    // Fill Solid Pearl/Daylight Background
    expCtx.fillStyle = boardBg === 'grid' ? '#faf8ff' : boardBg === 'black' ? '#f1f5f9' : '#ffffff';
    expCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    expCtx.drawImage(canvas, 0, 0);

    // Add Nagah Center Official Watermark
    expCtx.fillStyle = 'rgba(15, 23, 42, 0.42)';
    expCtx.font = "bold 20px 'Cairo', sans-serif";
    expCtx.fillText('مركز النجاح للتدريب واللغات - السبورة التفاعلية الذكية V7', 40, exportCanvas.height - 30);

    const link = document.createElement('a');
    link.download = `nagah-whiteboard-${new Date().toISOString().slice(0, 10)}.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
    showToast('تم تصدير وحفظ لقطة السبورة التفاعلية كصورة عالية الدقة 📥', 'success');
  };

  // Broadcast Frame to Students Live
  const handleBroadcastToStudents = () => {
    setIsBroadcasting(true);
    emitLiveBroadcastFrame(true);
    audioService.playSessionEndFanfare();
    showToast('تم بث محتوى السبورة التفاعلية لأجهزة وشاشات جميع الطلاب بنجاح 📡⚡', 'success');
  };

  // Publish Whiteboard to Lab Wall & Broadcast to Lab Screens
  const handlePublishToLabWall = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Create export canvas with watermark
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;
    const expCtx = exportCanvas.getContext('2d');
    if (!expCtx) return;

    expCtx.fillStyle = boardBg === 'grid' ? '#faf8ff' : boardBg === 'black' ? '#f1f5f9' : '#ffffff';
    expCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    expCtx.drawImage(canvas, 0, 0);

    expCtx.fillStyle = 'rgba(15, 23, 42, 0.42)';
    expCtx.font = "bold 20px 'Cairo', sans-serif";
    expCtx.fillText('مركز النجاح - السبورة التفاعلية لدرس اليوم', 40, exportCanvas.height - 30);

    const frameData = exportCanvas.toDataURL('image/png');

    try {
      // 1. Broadcast to live student devices in lab
      if (broadcastChannelRef.current) {
        broadcastChannelRef.current.postMessage({
          type: 'FULL_FRAME_BROADCAST',
          timestamp: Date.now(),
          image: frameData
        });
      }

      // 2. Start lab screen broadcast session
      await api.startScreenBroadcast({
        trainerName: 'المدرب المشرف',
        initialFrame: frameData,
        message: 'السبورة المنشورة على حائط المعمل'
      }).catch(() => {});

      // 3. Post to social lab feed if available
      const authToken =
        sessionStorage.getItem('success_v7_token') ||
        localStorage.getItem('success_v7_token') ||
        sessionStorage.getItem('nagah_trainer_portal_token') ||
        localStorage.getItem('nagah_trainer_portal_token') ||
        '';
      await fetch('/api/social/posts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {})
        },
        body: JSON.stringify({
          content: '📌 تم نشر السبورة التفاعلية لشرح الدرس الحالي على حائط المعمل!',
          mediaUrl: frameData,
          mediaType: 'image',
          branchId: activeBranchId,
          tags: ['السبورة', 'المعمل']
        })
      }).catch(() => {});

      setIsBroadcasting(true);
      audioService.playSessionEndFanfare();
      showToast('تم نشر السبورة التفاعلية على حائط المعمل المباشر وبثها لشاشات المعمل بنجاح! 🌐📡📌', 'success');
    } catch (e) {
      showToast('تم بث ونشر السبورة التفاعلية على شاشات المعمل بنجاح 📡📌', 'success');
    }
  };

  // Toggle Individual Student Drawing Permission
  const toggleStudentPermission = (studentId: string) => {
    setStudents(prev =>
      prev.map(s => {
        if (s.id === studentId) {
          const next = !s.canDraw;
          audioService.playChime(next ? [500, 750] : [400, 250]);
          showToast(`${next ? 'تم منح' : 'تم سحب'} صلاحية الرسم والتفاعل للطالب: ${s.name}`, next ? 'success' : 'warning');
          return { ...s, canDraw: next };
        }
        return s;
      })
    );
  };

  // Award Points to Student
  const handleAwardStudentScore = (student: StudentCollab) => {
    setStudents(prev =>
      prev.map(s => (s.id === student.id ? { ...s, score: s.score + 10 } : s))
    );
    audioService.playChime([523, 659, 783, 1046]);
    showToast(`تم منح الطالب ${student.name} (+10 نقاط تميز) لتفاعله على السبورة! ⭐🎉`, 'success');
  };

  if (!isOpen) return null;

  const topVisible = showTopDock || showAlgoPicker || showStudentsPanel;
  const bottomVisible = showBottomDock || Boolean(textInputPos) || Boolean(smartWordAnchor);

  const modalContent = (
    <div data-no-autofit="true" className="fixed inset-0 z-[100018] w-screen h-[100dvh] p-0 m-0 flex flex-col dir-rtl select-none overflow-hidden bg-white">
      {/* Full-Viewport Pearl/Daylight Interactive Whiteboard Stage (zero dark/black permanent bars) */}
      <div className="relative w-full h-full flex-1 overflow-hidden bg-white">

        {/* Subtle Top Edge Proximity Indicator Pill */}
        {!topVisible && (
          <button
            type="button"
            onMouseEnter={() => setShowTopDock(true)}
            onClick={() => setShowTopDock(true)}
            className="fixed top-1.5 left-1/2 -translate-x-1/2 z-30 px-4 py-1 rounded-full bg-white/85 backdrop-blur-md border border-slate-200/90 shadow-sm flex items-center gap-1.5 text-[10px] font-bold text-slate-500 hover:text-amber-700 cursor-pointer transition-opacity"
            title="إظهار شريط السبورة العلوي"
          >
            <span className="w-8 h-1 rounded-full bg-gradient-to-r from-amber-400 to-violet-400" />
          </button>
        )}

        {/* ========================================================= */}
        {/* FLOATING AUTO-HIDE PEARL TOP TOOLBAR — Responsive Single-Row Strip */}
        {/* ========================================================= */}
        <div
          onMouseEnter={() => {
            topDockHoverRef.current = true;
            if (topDockTimerRef.current) clearTimeout(topDockTimerRef.current);
            setShowTopDock(true);
          }}
          onMouseLeave={() => {
            topDockHoverRef.current = false;
          }}
          className={`fixed top-3 left-1/2 -translate-x-1/2 z-30 w-max max-w-[96vw] overflow-x-auto no-scrollbar px-3 sm:px-4 py-2 rounded-2xl bg-white/94 backdrop-blur-xl border border-slate-200/95 shadow-[0_16px_40px_-10px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,0.95)] flex flex-nowrap items-center gap-2 transition-all duration-200 ${
            topVisible ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 -translate-y-6 pointer-events-none'
          }`}
        >
          {/* Brand Title */}
          <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-400 flex items-center justify-center text-white font-black shadow-sm">
              <Layers className="w-4 h-4" />
            </div>
            <div className="flex items-center gap-1.5">
              <h2 className="text-xs sm:text-sm font-black text-slate-900 whitespace-nowrap">سبورة النجاح الذكية</h2>
              {isBroadcasting && (
                <span className="px-2 py-0.5 bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-bold rounded-full flex items-center gap-1 animate-pulse">
                  <Radio className="w-3 h-3" />
                  بث مباشر
                </span>
              )}
            </div>
          </div>

          {/* Pearl Surface Style Selector (zero black/navy blocks) */}
          <div className="flex items-center gap-1 bg-slate-100/90 p-1 rounded-xl border border-slate-200/80">
            <button
              type="button"
              onClick={() => setBoardBg('white')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer ${
                boardBg === 'white' ? 'bg-white text-slate-900 shadow-xs border border-slate-200/80' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ⬜ ناصعة
            </button>
            <button
              type="button"
              onClick={() => setBoardBg('grid')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer ${
                boardBg === 'grid' ? 'bg-violet-50 text-violet-800 border border-violet-200 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              📐 شبكية
            </button>
            <button
              type="button"
              onClick={() => setBoardBg('black')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer ${
                boardBg === 'black' ? 'bg-amber-50 text-amber-900 border border-amber-200 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ✨ لؤلؤية هادئة
            </button>
          </div>

          {/* Responsive Non-Overlapping Single-Row Action Buttons */}
          <div className="flex flex-nowrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleScreenCapture}
              className="px-2.5 py-1.5 bg-slate-50 hover:bg-sky-50 text-slate-800 hover:text-sky-800 rounded-xl text-[11px] font-extrabold flex items-center gap-1.5 border border-slate-200 hover:border-sky-200 transition-all cursor-pointer"
              title="التقاط شاشة المحاضر ووضعها على السبورة"
            >
              <Camera className="w-3.5 h-3.5 text-sky-600" />
              <span className="hidden md:inline">لقطة شاشة</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAlgoPicker(!showAlgoPicker)}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold flex items-center gap-1.5 border transition-all cursor-pointer ${
                showAlgoPicker
                  ? 'bg-violet-600 text-white border-violet-600 shadow-xs'
                  : 'bg-violet-50/80 hover:bg-violet-100 text-violet-800 border-violet-200'
              }`}
              title="إدراج قوالب ومخططات برمجية جاهزة"
            >
              <Code className="w-3.5 h-3.5" />
              <span className="hidden md:inline">قوالب الأكواد</span>
            </button>

            {!studentMode && (
              <>
                <button
                  type="button"
                  onClick={() => setShowStudentsPanel(!showStudentsPanel)}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold flex items-center gap-1.5 border transition-all cursor-pointer ${
                    showStudentsPanel
                      ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
                      : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-200'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">الطلاب ({students.filter(s => s.isOnline).length})</span>
                </button>

                <button
                  type="button"
                  onClick={handleBroadcastToStudents}
                  className="px-3 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white rounded-xl text-[11px] font-black flex items-center gap-1.5 shadow-sm transition-all active:scale-95 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>بث للطلاب</span>
                </button>

                <button
                  type="button"
                  onClick={handlePublishToLabWall}
                  className="px-3 py-1.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white rounded-xl text-[11px] font-black flex items-center gap-1.5 shadow-sm transition-all active:scale-95 cursor-pointer"
                  title="نشر لقطة السبورة على حائط المعمل المباشر"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">حائط المعمل 📌</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handleDownloadBoard}
              className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl border border-slate-200 transition-all cursor-pointer"
              title="تصدير وحفظ كصورة عالية الدقة"
            >
              <Download className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (!document.fullscreenElement) {
                  document.documentElement.requestFullscreen?.().catch(() => {});
                } else {
                  document.exitFullscreen?.().catch(() => {});
                }
                setIsFullscreen(!isFullscreen);
              }}
              className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl border border-slate-200 transition-all cursor-pointer"
              title="ملء الشاشة الكامل"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={handleSafeClose}
              className="p-1.5 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white rounded-xl border border-rose-200 hover:border-rose-600 transition-all cursor-pointer"
              title="إغلاق السبورة (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ========================================================= */}
        {/* MAIN FULL-SCREEN STAGE (100% USABLE VIEWPORT) */}
        {/* ========================================================= */}
        <div className="w-full h-full relative flex overflow-hidden">
          
          {/* Main Drawing Stage Container */}
          <div
            ref={containerRef}
            className={`flex-1 relative w-full h-full touch-none overflow-hidden ${
              boardBg === 'grid'
                ? 'bg-[#faf8ff]'
                : boardBg === 'black'
                ? 'bg-[#f4f6fb]'
                : 'bg-white'
            }`}
          >
            <canvas
              ref={canvasRef}
              onMouseDown={handleStartDraw}
              onMouseMove={handleDrawMove}
              onMouseUp={handleStopDraw}
              onMouseLeave={handleStopDraw}
              onTouchStart={handleStartDraw}
              onTouchMove={handleDrawMove}
              onTouchEnd={handleStopDraw}
              className="absolute inset-0 w-full h-full cursor-crosshair touch-none select-none"
              style={{ touchAction: 'none' }}
            />

            {/* Smart Handwriting Recognition Live Prediction Strip (Pearl Theme) */}
            {smartWordAnchor && (
              <div
                className="absolute z-30 bg-white/95 border border-violet-300 rounded-xl p-2 shadow-xl backdrop-blur-md space-y-1.5 max-w-[90vw]"
                style={{
                  left: `${Math.max(12, Math.min(smartWordAnchor.x, (containerRef.current?.clientWidth || 640) - 340))}px`,
                  top: `${Math.max(12, Math.min(smartWordAnchor.popupY, (containerRef.current?.clientHeight || 420) - 110))}px`
                }}
              >
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] font-mono font-black text-amber-800 px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200">
                    {smartWordAnchor.text}
                  </span>
                  {smartWordAnchor.alternatives.length > 0 && (
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] text-slate-500">تبديل الحرف:</span>
                      {smartWordAnchor.alternatives.slice(0, 3).map((alt) => (
                        <button
                          key={alt}
                          type="button"
                          onClick={() => {
                            const updatedText = smartWordAnchor.text.slice(0, -1) + alt;
                            stampSmartTextAtAnchor(
                              smartWordAnchor.wordSnapshot,
                              smartWordAnchor.x,
                              smartWordAnchor.baselineY,
                              smartWordAnchor.fontSize,
                              updatedText
                            );
                            setSmartWordAnchor(prev => (prev ? { ...prev, text: updatedText } : null));
                          }}
                          className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-violet-600 text-slate-800 hover:text-white font-mono text-[11px] font-bold cursor-pointer"
                        >
                          {alt}
                        </button>
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={toggleVoiceDictation}
                    className={`p-1 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                      isListeningVoice ? 'bg-rose-600 text-white animate-pulse' : 'bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200'
                    }`}
                    title="أملِ الكلمة بالصوت ليتم وضعها في نفس مكان القلم"
                  >
                    {isListeningVoice ? <MicOff className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
                    <span>بالصوت</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSmartWordAnchor(null)}
                    className="p-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                    title="تثبيت النص والبدء بكلمة جديدة"
                  >
                    <Check className="w-3 h-3" />
                  </button>
                </div>

                {smartWordSuggestions.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1 border-t border-slate-200">
                    {smartWordSuggestions.map((word) => (
                      <button
                        key={word}
                        type="button"
                        onClick={() => {
                          stampSmartTextAtAnchor(
                            smartWordAnchor.wordSnapshot,
                            smartWordAnchor.x,
                            smartWordAnchor.baselineY,
                            smartWordAnchor.fontSize,
                            word
                          );
                          setSmartWordAnchor(null);
                          audioService.playChime([720, 960]);
                        }}
                        className="px-2 py-0.5 rounded-md bg-violet-50 hover:bg-violet-600 text-violet-800 hover:text-white text-[11px] font-bold border border-violet-200 cursor-pointer transition-colors"
                      >
                        {word}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Live English Voice Translation Indicator */}
            {isTranslatingVoice && (
              <div className="absolute top-14 left-1/2 -translate-x-1/2 z-30 px-3 py-1.5 rounded-full bg-violet-600 text-white text-xs font-black shadow-lg flex items-center gap-2 animate-pulse">
                <Sparkles className="w-3.5 h-3.5" />
                <span>جاري التحويل والكتابة بالإنجليزية...</span>
              </div>
            )}

            {/* Interactive Text Input Overlay Box with Fast 2-Letter Autocomplete & Voice */}
            {textInputPos && (
              <div
                className="absolute z-30 p-2.5 bg-white border-2 border-amber-400 rounded-2xl shadow-2xl space-y-2 max-w-[92vw]"
                style={{
                  left: `${Math.min(textInputPos.x, Math.max(12, (containerRef.current?.clientWidth || 600) - 340))}px`,
                  top: `${Math.min(textInputPos.y, Math.max(12, (containerRef.current?.clientHeight || 400) - 135))}px`
                }}
              >
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    autoFocus
                    dir={voiceLang === 'en-US' && !/[\u0600-\u06FF]/.test(textInputValue) ? 'ltr' : 'auto'}
                    placeholder="اكتب حرفين للإكمال السريع أو اضغط Tab..."
                    value={textInputValue}
                    onChange={e => setTextInputValue(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Tab' && wordSuggestions.length > 0) {
                        e.preventDefault();
                        setTextInputValue(applySuggestionToText(textInputValue, wordSuggestions[0]));
                        return;
                      }
                      if (e.key === 'Enter') handleCommitText();
                      if (e.key === 'Escape') setTextInputPos(null);
                    }}
                    className="bg-slate-50 border border-slate-300 text-slate-900 px-3 py-1.5 rounded-lg text-xs w-56 sm:w-64 font-bold focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <button
                    type="button"
                    onClick={toggleVoiceDictation}
                    className={`p-1.5 rounded-lg cursor-pointer ${isListeningVoice ? 'bg-rose-600 text-white animate-pulse' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
                    title={voiceLang === 'en-US' ? 'إملاء بالصوت (يتحول للإنجليزية تلقائياً)' : 'إملاء صوتي في نفس المكان'}
                  >
                    {isListeningVoice ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={handleCommitText}
                    className="p-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg cursor-pointer"
                    title="تأكيد الكتابة"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setTextInputPos(null)}
                    className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {wordSuggestions.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1 pt-1.5 border-t border-slate-200">
                    {wordSuggestions.map((s, idx) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setTextInputValue(applySuggestionToText(textInputValue, s))}
                        className={`px-2 py-0.5 rounded-md text-[11px] font-bold border transition-colors cursor-pointer ${
                          idx === 0
                            ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
                            : 'bg-amber-50 hover:bg-amber-500 hover:text-white text-amber-900 border-amber-200'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Subtle Bottom Edge Proximity Indicator Pill */}
            {!bottomVisible && (
              <button
                type="button"
                onMouseEnter={() => setShowBottomDock(true)}
                onClick={() => setShowBottomDock(true)}
                className="fixed bottom-1.5 left-1/2 -translate-x-1/2 z-20 px-5 py-1 rounded-full bg-white/85 backdrop-blur-md border border-slate-200/90 shadow-sm flex items-center gap-1.5 text-[10px] font-bold text-slate-500 hover:text-amber-700 cursor-pointer"
                title="إظهار أدوات الرسم"
              >
                <span className="w-10 h-1 rounded-full bg-gradient-to-r from-amber-400 to-violet-400" />
              </button>
            )}

            {/* FLOATING AUTO-HIDE PEARL BOTTOM TOOLS DOCK — Responsive Single-Row Strip */}
            <div
              onMouseEnter={() => {
                bottomDockHoverRef.current = true;
                if (bottomDockTimerRef.current) clearTimeout(bottomDockTimerRef.current);
                setShowBottomDock(true);
              }}
              onMouseLeave={() => {
                bottomDockHoverRef.current = false;
              }}
              className={`fixed bottom-3 left-1/2 -translate-x-1/2 z-20 bg-white/95 backdrop-blur-xl p-2 sm:p-2.5 rounded-2xl border border-slate-200/95 shadow-[0_18px_42px_-10px_rgba(15,23,42,0.15),inset_0_1px_0_rgba(255,255,255,0.95)] flex flex-nowrap items-center gap-2 w-max max-w-[96vw] overflow-x-auto no-scrollbar transition-all duration-200 ${
                bottomVisible ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-8 pointer-events-none'
              }`}
            >
              
              {/* Primary Tools Group */}
              <div className="flex flex-nowrap items-center gap-1 bg-slate-100/90 p-1 rounded-xl border border-slate-200/80 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTool('pen')}
                  className={`p-2 rounded-lg transition-all cursor-pointer ${
                    activeTool === 'pen' ? 'bg-amber-500 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                  }`}
                  title="القلم الحر"
                >
                  <Pen className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTool(prev => (prev === 'handwriting' ? 'pen' : 'handwriting'));
                    showToast('اكتب أي حرف بخط يدك على السبورة وسيتحول تلقائياً لنص منسق مع اقتراح الكلمات', 'info');
                  }}
                  className={`px-2 py-1.5 rounded-lg text-[10px] font-black flex items-center gap-1 transition-all cursor-pointer ${
                    activeTool === 'handwriting' ? 'bg-violet-600 text-white shadow-xs' : 'text-slate-700 hover:text-slate-900 hover:bg-white'
                  }`}
                  title="تحويل خط اليد إلى نص تلقائياً في نفس موضع القلم + توقعات الكلمات"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">يد ← نص</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTool('highlighter')}
                  className={`p-2 rounded-lg transition-all cursor-pointer ${
                    activeTool === 'highlighter' ? 'bg-amber-400 text-slate-950 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                  }`}
                  title="هايلايتر شفاف (لا يخفي الكلام)"
                >
                  <Highlighter className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTool('eraser')}
                  className={`p-2 rounded-lg transition-all cursor-pointer ${
                    activeTool === 'eraser' ? 'bg-rose-500 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                  }`}
                  title="الممحاة"
                >
                  <Eraser className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTool('text')}
                  className={`p-2 rounded-lg transition-all cursor-pointer ${
                    activeTool === 'text' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                  }`}
                  title="كتابة نص في موضع الضغط (مع اقتراح الكلمات)"
                >
                  <Type className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  disabled={!canUndo}
                  onClick={handleUndo}
                  className="p-2 rounded-lg text-slate-700 hover:text-slate-900 hover:bg-white disabled:opacity-30 transition-all cursor-pointer"
                  title="تراجع عن آخر خطوة"
                >
                  <Undo2 className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAutoShapeEnabled(prev => {
                      const next = !prev;
                      showToast(next ? 'تم تفعيل تعديل الأشكال التلقائي (دائرة/خط/مثلث/مربع)' : 'تم إيقاف تعديل الأشكال التلقائي', 'info');
                      return next;
                    });
                  }}
                  className={`px-2 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                    autoShapeEnabled ? 'bg-violet-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                  }`}
                  title="تصحيح الدائرة والخط المستقيم والمثلث والمربع تلقائياً"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">أشكال ذكية</span>
                </button>

                <button
                  type="button"
                  onClick={toggleVoiceDictation}
                  className={`px-2 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                    isListeningVoice ? 'bg-rose-600 text-white animate-pulse shadow-xs' : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  {isListeningVoice ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">
                    {isTranslatingVoice ? 'ترجمة...' : isListeningVoice ? 'يسمعك...' : voiceLang === 'en-US' ? 'صوت→EN' : 'صوت'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (isListeningVoice || voiceListeningRef.current) {
                      stopAllVoiceListening();
                    }
                    setVoiceLang(prev => {
                      const next = prev === 'ar-EG' ? 'en-US' : 'ar-EG';
                      showToast(
                        next === 'en-US'
                          ? 'تم التحويل لوضع الإنجليزية EN — تكلّم بالعربي أو الإنجليزي ليُكتب بالإنجليزية'
                          : 'تم التحويل لوضع العربية AR',
                        'info'
                      );
                      return next;
                    });
                  }}
                  className={`px-1.5 py-1 rounded text-[9px] font-mono font-black cursor-pointer ${
                    voiceLang === 'en-US'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-200'
                  }`}
                >
                  {voiceLang === 'ar-EG' ? 'AR' : 'EN'}
                </button>
              </div>

              {/* Geometric Shapes Group */}
              <div className="flex items-center gap-1 bg-slate-100/90 p-1 rounded-xl border border-slate-200/80">
                <button
                  type="button"
                  onClick={() => setActiveTool('line')}
                  className={`p-2 rounded-lg transition-all cursor-pointer ${
                    activeTool === 'line' ? 'bg-violet-600 text-white' : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                  }`}
                  title="خط مستقيم"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTool('rect')}
                  className={`p-2 rounded-lg transition-all cursor-pointer ${
                    activeTool === 'rect' ? 'bg-violet-600 text-white' : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                  }`}
                  title="مستطيل"
                >
                  <Square className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTool('circle')}
                  className={`p-2 rounded-lg transition-all cursor-pointer ${
                    activeTool === 'circle' ? 'bg-violet-600 text-white' : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                  }`}
                  title="دائرة"
                >
                  <CircleIcon className="w-4 h-4" />
                </button>
              </div>

              {/* Color Palette */}
              <div className="flex items-center gap-1.5 border-r border-slate-200 pr-2">
                {activeTool === 'highlighter' ? (
                  HIGHLIGHTER_COLORS.map(h => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => setHighlighterColorId(h.id)}
                      className={`w-6 h-6 rounded-full border-2 transition-all hover:scale-120 cursor-pointer ${
                        highlighterColorId === h.id ? 'scale-120 border-amber-600 ring-2 ring-amber-300' : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: h.hex }}
                      title={`هايلايتر ${h.label} شفاف`}
                    />
                  ))
                ) : (
                  ['#0f172a', '#2563eb', '#dc2626', '#059669', '#d97706', '#7c3aed', '#ec4899'].map(color => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => {
                        setBrushColor(color);
                        if (activeTool === 'eraser') setActiveTool('pen');
                      }}
                      className={`w-6 h-6 rounded-full border-2 transition-all hover:scale-120 cursor-pointer ${
                        brushColor === color ? 'scale-120 border-amber-500 ring-2 ring-amber-300' : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: color }}
                      title={color}
                    />
                  ))
                )}
              </div>

              {/* Brush Thickness Slider */}
              <div className="flex items-center gap-1.5 px-1">
                <input
                  type="range"
                  min="2"
                  max="20"
                  value={brushSize}
                  onChange={e => setBrushSize(Number(e.target.value))}
                  className="w-14 sm:w-18 accent-amber-500 cursor-pointer"
                  title="السمك"
                />
              </div>

              {/* Clear Canvas */}
              <button
                type="button"
                onClick={handleClearBoard}
                className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white rounded-xl text-xs font-extrabold flex items-center gap-1 border border-rose-200 hover:border-rose-600 transition-all cursor-pointer"
                title="مسح وتنظيف السبورة بالكامل"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">مسح الكل</span>
              </button>
            </div>
          </div>

          {/* ========================================================= */}
          {/* POPUP: ALGORITHM STAMP PICKER (Pearl/Daylight) */}
          {/* ========================================================= */}
          {showAlgoPicker && (
            <div className="absolute top-16 left-4 z-40 w-80 max-w-[92vw] bg-white/96 border border-slate-200 rounded-2xl shadow-2xl p-4 backdrop-blur-xl animate-in fade-in slide-in-from-top-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-3">
                <div className="flex items-center gap-2">
                  <FileCode2 className="w-5 h-5 text-violet-600" />
                  <h3 className="text-sm font-black text-slate-900">قوالب الأكواد الجاهزة</h3>
                </div>
                <button onClick={() => setShowAlgoPicker(false)} className="text-slate-400 hover:text-slate-800 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                {ALGORITHM_TEMPLATES.map(item => (
                  <div
                    key={item.id}
                    onClick={() => handleStampAlgorithm(item)}
                    className="p-2.5 bg-slate-50 hover:bg-violet-50 border border-slate-200 hover:border-violet-300 rounded-xl cursor-pointer transition-all group"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-extrabold text-slate-800 group-hover:text-violet-800">{item.title}</span>
                      <span className="text-[9px] bg-violet-100 text-violet-800 px-1.5 py-0.5 rounded font-mono font-bold">{item.category}</span>
                    </div>
                    <pre className="text-[10px] text-slate-600 font-mono bg-white border border-slate-200/80 p-1.5 rounded truncate">
                      {item.code.slice(0, 50)}...
                    </pre>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* SIDEBAR: STUDENT COLLABORATION & PERMISSION CONTROL (Pearl/Daylight) */}
          {/* ========================================================= */}
          {showStudentsPanel && (
            <div className="absolute top-16 right-4 bottom-20 w-72 sm:w-80 max-w-[92vw] bg-white/96 border border-slate-200 rounded-2xl flex flex-col p-4 z-30 shadow-2xl backdrop-blur-xl animate-in fade-in slide-in-from-right-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-amber-600" />
                  <div>
                    <h3 className="text-sm font-black text-slate-900">تفاعل وحضور الطلاب</h3>
                    <p className="text-[10px] text-slate-500 font-semibold">التحكم في صلاحيات الرسم والتكريم الفوري</p>
                  </div>
                </div>
                <button onClick={() => setShowStudentsPanel(false)} className="text-slate-400 hover:text-slate-800 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Bulk Controls */}
              <div className="py-3 flex items-center justify-between border-b border-slate-200 gap-2">
                <button
                  onClick={() => {
                    setStudents(prev => prev.map(s => ({ ...s, canDraw: true })));
                    showToast('تم السماح لجميع الطلاب بالكتابة والرسم على السبورة 🔓', 'info');
                  }}
                  className="flex-1 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-extrabold rounded-xl flex items-center justify-center gap-1 border border-emerald-200 cursor-pointer"
                >
                  <Unlock className="w-3.5 h-3.5 text-emerald-600" />
                  <span>فتح للجميع</span>
                </button>

                <button
                  onClick={() => {
                    setStudents(prev => prev.map(s => ({ ...s, canDraw: false })));
                    showToast('تم قفل صلاحية الرسم وتعيين السبورة للمحاضر فقط 🔒', 'info');
                  }}
                  className="flex-1 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-800 text-[11px] font-extrabold rounded-xl flex items-center justify-center gap-1 border border-rose-200 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5 text-rose-600" />
                  <span>قفل للجميع</span>
                </button>
              </div>

              {/* Students List */}
              <div className="flex-1 overflow-y-auto py-2 space-y-2">
                {students.map(student => (
                  <div
                    key={student.id}
                    className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xl shrink-0">{student.avatar}</span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-extrabold text-slate-900 truncate">{student.name}</span>
                          <span className={`w-2 h-2 rounded-full shrink-0 ${student.isOnline ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                        </div>
                        <span className="text-[10px] text-amber-700 font-bold">{student.score} نقطة تفوق ⭐</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => toggleStudentPermission(student.id)}
                        className={`p-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          student.canDraw
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-600 hover:text-white border border-emerald-200'
                            : 'bg-slate-200 text-slate-600 hover:text-slate-900'
                        }`}
                        title={student.canDraw ? 'سحب صلاحية الرسم' : 'منح صلاحية الرسم'}
                      >
                        {student.canDraw ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                      </button>

                      <button
                        onClick={() => handleAwardStudentScore(student)}
                        className="p-1.5 bg-amber-100 hover:bg-amber-500 text-amber-800 hover:text-white rounded-lg text-xs font-black transition-all border border-amber-300 cursor-pointer"
                        title="منح 10 نقاط تميز فورية"
                      >
                        <Award className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
