import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Upload,
  FileText,
  Image as ImageIcon,
  Sparkles,
  CheckCircle2,
  Trash2,
  Plus,
  Share2,
  Copy,
  Check,
  QrCode,
  Clock,
  Award,
  AlertCircle,
  ExternalLink,
  BookOpen,
  Users,
  Eye,
  Camera,
  RotateCcw,
  RefreshCw,
  Video,
  VideoOff,
  CheckSquare,
  Maximize2,
  Minimize2
} from 'lucide-react';
import QRCode from 'qrcode';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { api } from '../services/api';
import { normalizeBroadcastGradeKey } from '../utils/broadcastScope';
import { Course, Group, Exam } from '../types';
import { ICT_CURRICULUM_DATA } from '../data/ictCurriculumQuestions';
import { getStaffAuthHeaders } from '../utils/labSecurity';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const normalizePdfDataUrl = (dataUrl: string): string => {
  if (!dataUrl) return '';
  if (dataUrl.startsWith('data:application/pdf')) return dataUrl;
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx !== -1 && dataUrl.startsWith('data:')) {
    return `data:application/pdf;base64,${dataUrl.slice(commaIdx + 1)}`;
  }
  return dataUrl;
};

const formatFileSizeLabel = (bytes?: number): string => {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

interface AIExamUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  courses: Course[];
  groups: Group[];
  initialCourseId?: string;
  initialGroupId?: string;
  onExamCreated?: (newExam: Exam) => void;
  onBroadcastToLab?: (exam: Exam) => void;
}

export interface ExtractedQuestionDraft {
  id: string;
  questionNumber: number;
  questionType: 'mcq' | 'true_false' | 'fill_blanks' | 'short_answer';
  questionText: string;
  questionTranslationAr?: string;
  sourceRef?: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  marks: number;
}

export const AIExamUploadModal: React.FC<AIExamUploadModalProps> = ({
  isOpen,
  onClose,
  courses,
  groups,
  initialCourseId,
  initialGroupId,
  onExamCreated,
  onBroadcastToLab
}) => {
  // Step navigation: 'upload' -> 'review' -> 'success'
  const [step, setStep] = useState<'upload' | 'review' | 'success'>('upload');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Step 1: Upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [isPdf, setIsPdf] = useState<boolean>(false);
  const [pdfMeta, setPdfMeta] = useState<{ numPages: number; extractedText: string; pageImages: string[] } | null>(null);
  const [pdfStartPage, setPdfStartPage] = useState<number>(1);
  const [pdfEndPage, setPdfEndPage] = useState<number>(15);
  const pdfBufferRef = useRef<ArrayBuffer | null>(null);
  const [isPreparingFile, setIsPreparingFile] = useState<boolean>(false);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);
  const [selectedCourseId, setSelectedCourseId] = useState<string>(initialCourseId || courses[0]?.id || '');
  const [selectedGroupId, setSelectedGroupId] = useState<string>(initialGroupId || '');
  const [targetLanguage, setTargetLanguage] = useState<'auto' | 'en' | 'ar'>('auto');
  const [customInstructions, setCustomInstructions] = useState<string>('');
  const [isExtracting, setIsExtracting] = useState<boolean>(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [uploadedBooks, setUploadedBooks] = useState<
    Array<{ id: string; title: string; url: string; source: string; fileName: string }>
  >([]);
  const [loadingUploadedBookId, setLoadingUploadedBookId] = useState<string | null>(null);

  // Camera & Capture Settings states
  const [isLiveCameraActive, setIsLiveCameraActive] = useState<boolean>(false);
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [captureMirror, setCaptureMirror] = useState<boolean>(false);
  const [captureDocFilter, setCaptureDocFilter] = useState<boolean>(false);
  const [captureQuality, setCaptureQuality] = useState<'hd' | 'standard'>('hd');
  const [captureTimerSec, setCaptureTimerSec] = useState<0 | 3>(0);
  const [captureCountdown, setCaptureCountdown] = useState<number>(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Step 2: Review & Edit state
  const [examTitle, setExamTitle] = useState<string>('');
  const [examLanguage, setExamLanguage] = useState<'ar' | 'en'>('ar');
  const [durationMinutes, setDurationMinutes] = useState<number>(30);
  const [passingMarks, setPassingMarks] = useState<number>(60);
  const [shuffleQuestions, setShuffleQuestions] = useState<boolean>(false);
  const [shuffleOptions, setShuffleOptions] = useState<boolean>(false);
  const [instructions, setInstructions] = useState<string>('يرجى قراءة الأسئلة بعناية والإجابة بدقة قبل انتهاء الوقت المحدد.');
  const [questions, setQuestions] = useState<ExtractedQuestionDraft[]>([]);
  const [extractedWordBank, setExtractedWordBank] = useState<string[]>([]);
  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [publishError, setPublishError] = useState<string | null>(null);

  // Step 3: Success state
  const [createdExam, setCreatedExam] = useState<Exam | null>(null);
  const [shareUrl, setShareUrl] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');
  const [isBroadcastingLab, setIsBroadcastingLab] = useState<boolean>(false);
  const [labBroadcastDone, setLabBroadcastDone] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      if (initialGroupId) {
        setSelectedGroupId(initialGroupId);
        const g = groups.find(gr => gr.id === initialGroupId);
        if (g?.courseId) setSelectedCourseId(g.courseId);
      } else if (initialCourseId) {
        setSelectedCourseId(initialCourseId);
      } else if (courses.length > 0 && !selectedCourseId) {
        setSelectedCourseId(courses[0].id);
      }
      setSelectedFile(null);
      setFilePreview(null);
      setPdfMeta(null);
      pdfBufferRef.current = null;
      setPdfStartPage(1);
      setPdfEndPage(15);
      setIsPdf(false);
      setQuestions([]);
      setExtractedWordBank([]);
      setExamTitle('');
      setStep('upload');
      setPublishError(null);
      setLabBroadcastDone(false);

      // Collect already-uploaded Books & PDFs from Courses, Center Library (/api/materials), and Lab Shared Files
      let active = true;
      (async () => {
        const list: Array<{ id: string; title: string; url: string; source: string; fileName: string }> = [];
        const seenUrls = new Set<string>();
        const pushBook = (id: string, title: string, url: string, source: string, fileName?: string) => {
          const cleanUrl = String(url || '').trim();
          if (!cleanUrl || seenUrls.has(cleanUrl)) return;
          seenUrls.add(cleanUrl);
          list.push({
            id,
            title: String(title || fileName || 'كتاب PDF').trim(),
            url: cleanUrl,
            source,
            fileName: String(fileName || `${title || 'book'}.pdf`).trim()
          });
        };

        (courses || []).forEach((c: any) => {
          const mats = Array.isArray(c?.materials) ? c.materials : [];
          mats.forEach((m: any, idx: number) => {
            const u = m?.url || m?.fileUrl || m?.fileBase64 || '';
            if (u && (String(m?.type || '').toLowerCase().includes('pdf') || /\.pdf(\?|$)/i.test(u) || u.startsWith('data:application/pdf') || u.startsWith('/api/media/'))) {
              pushBook(`course:${c.id}:${idx}`, m.title || m.name || c.name, u, c.name || 'مادة دورة', m.fileName || m.title);
            }
          });
        });

        try {
          const matRes = await fetch('/api/materials');
          if (matRes.ok) {
            const mats = await matRes.json().catch(() => []);
            if (Array.isArray(mats)) {
              mats.forEach((m: any, idx: number) => {
                const u = m?.file_url || m?.url || m?.fileUrl || '';
                if (u && (/\.pdf(\?|$)/i.test(u) || String(m?.file_type || '').toLowerCase().includes('pdf') || u.startsWith('/api/media/'))) {
                  pushBook(`lib:${m.id || idx}`, m.title || m.name || 'كتاب مكتبة', u, m.group_name || 'مكتبة المركز', m.file_name || m.title);
                }
              });
            }
          }
        } catch {}

        try {
          const pulseRes = await fetch('/api/kiosk/pulse');
          if (pulseRes.ok) {
            const pulseJson = await pulseRes.json().catch(() => null);
            const shared = Array.isArray(pulseJson?.pushedFilesList) ? pulseJson.pushedFilesList : [];
            shared.forEach((sf: any, idx: number) => {
              const u = sf?.fileUrl || sf?.fileBase64 || '';
              if (u && (/\.pdf$/i.test(String(sf?.fileName || '')) || String(sf?.fileType || '').includes('pdf'))) {
                pushBook(`lab:${sf.id || idx}`, sf.fileName || 'ملف المعمل', u, sf.courseName || 'ملفات المعمل', sf.fileName);
              }
            });
          }
        } catch {}

        if (active) setUploadedBooks(list.slice(0, 24));
      })();
      return () => { active = false; };
    }
  }, [isOpen, initialCourseId, initialGroupId, groups, courses]);

  const stopLiveCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsLiveCameraActive(false);
  }, []);

  // Clean up camera on unmount or close
  useEffect(() => {
    return () => {
      stopLiveCamera();
    };
  }, [stopLiveCamera]);

  if (!isOpen) return null;

  // Memory-safe image & PDF file processor
  const processUploadedFile = async (file: File, isPdfFile: boolean): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const resultStr = (e.target?.result as string) || '';
        if (!resultStr || isPdfFile) {
          resolve(isPdfFile ? normalizePdfDataUrl(resultStr) : resultStr);
          return;
        }

        const img = new Image();
        img.onload = () => {
          const maxDim = 1600;
          let width = img.width;
          let height = img.height;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL('image/jpeg', 0.85));
          } else {
            resolve(resultStr);
          }
        };
        img.onerror = () => resolve(resultStr);
        img.src = resultStr;
      };
      reader.onerror = () => resolve('');
      reader.readAsDataURL(file);
    });
  };

  // Extract text & (when scanned) JPEG page images specifically for [startPage .. endPage]
  const extractPdfPageRangeFromBuffer = async (
    buffer: ArrayBuffer,
    startPage: number,
    endPage: number
  ): Promise<{ numPages: number; extractedText: string; pageImages: string[] }> => {
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer.slice(0)) });
    const pdfDoc = await loadingTask.promise;
    const numPages = pdfDoc.numPages || 0;
    const safeStart = Math.max(1, Math.min(numPages || 1, Math.floor(startPage || 1)));
    const safeEnd = Math.max(safeStart, Math.min(numPages || safeStart, Math.floor(endPage || safeStart), safeStart + 24));
    const pageLines: string[] = [];

    for (let pageNo = safeStart; pageNo <= safeEnd; pageNo++) {
      const page = await pdfDoc.getPage(pageNo);
      const textContent = await page.getTextContent();
      const rows = new Map<number, Array<{ str: string; x: number }>>();
      for (const rawItem of textContent.items as any[]) {
        const str = typeof rawItem?.str === 'string' ? rawItem.str : '';
        if (!str.trim()) continue;
        const transform = Array.isArray(rawItem?.transform) ? rawItem.transform : [1, 0, 0, 1, 0, 0];
        const yKey = Math.round((transform[5] || 0) / 3) * 3;
        const xVal = Number(transform[4]) || 0;
        if (!rows.has(yKey)) rows.set(yKey, []);
        rows.get(yKey)!.push({ str, x: xVal });
      }
      const sortedYs = Array.from(rows.keys()).sort((a, b) => b - a);
      const lines = sortedYs
        .map(y => {
          const chunks = rows.get(y)!;
          const joined = chunks.map(c => c.str).join(' ');
          const hasArabic = /[\u0600-\u06FF]/.test(joined);
          chunks.sort((a, b) => (hasArabic ? b.x - a.x : a.x - b.x));
          return chunks.map(c => c.str).join(' ').replace(/\s+/g, ' ').trim();
        })
        .filter(Boolean);
      if (lines.length > 0) {
        pageLines.push(`--- Page ${pageNo} ---\n${lines.join('\n')}`);
      }
    }

    const extractedText = pageLines.join('\n\n').trim();
    const pageImages: string[] = [];

    // If selected pages have little or no selectable text (scanned book/paper), render chosen pages as JPEGs (up to 8)
    if (extractedText.replace(/\s+/g, '').length < 40 && numPages > 0) {
      const maxRenderEnd = Math.min(safeEnd, safeStart + 7);
      for (let pageNo = safeStart; pageNo <= maxRenderEnd; pageNo++) {
        const page = await pdfDoc.getPage(pageNo);
        const viewport = page.getViewport({ scale: 1.5 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          await page.render({ canvasContext: ctx, viewport, canvas } as any).promise;
          pageImages.push(canvas.toDataURL('image/jpeg', 0.82));
        }
      }
    }

    await loadingTask.destroy();
    return { numPages, extractedText, pageImages };
  };

  // Extract PDF text in-browser and initialize page range selector
  const inspectPdfInBrowser = async (
    file: File
  ): Promise<{ numPages: number; extractedText: string; pageImages: string[] }> => {
    try {
      const buffer = await file.arrayBuffer();
      pdfBufferRef.current = buffer;
      const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer.slice(0)) });
      const pdfDoc = await loadingTask.promise;
      const numPages = pdfDoc.numPages || 0;
      await loadingTask.destroy();
      const defaultEnd = Math.max(1, Math.min(numPages || 15, 15));
      setPdfStartPage(1);
      setPdfEndPage(defaultEnd);
      return await extractPdfPageRangeFromBuffer(buffer, 1, defaultEnd);
    } catch (err) {
      console.warn('Client-side PDF pre-inspection fell back to server parser:', err);
      return { numPages: 0, extractedText: '', pageImages: [] };
    }
  };

  const handleSelectedExamFile = async (file: File) => {
    setExtractError(null);
    setSelectedFile(file);
    setPdfMeta(null);
    pdfBufferRef.current = null;
    setIsPreparingFile(true);

    const isPdfFile = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    setIsPdf(isPdfFile);

    try {
      const [processed, parsedPdfMeta] = await Promise.all([
        processUploadedFile(file, isPdfFile),
        isPdfFile ? inspectPdfInBrowser(file) : Promise.resolve(null)
      ]);
      setFilePreview(processed);
      if (parsedPdfMeta) {
        setPdfMeta(parsedPdfMeta);
      }
    } finally {
      setIsPreparingFile(false);
    }
  };

  // Handle standard file select (images / PDF)
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await handleSelectedExamFile(file);
    e.target.value = '';
  };

  // Load an already-uploaded PDF book from the center library or lab straight into the exam extractor
  const handleSelectUploadedBook = async (book: { id: string; title: string; url: string; fileName: string }) => {
    if (loadingUploadedBookId) return;
    setLoadingUploadedBookId(book.id);
    setExtractError(null);
    try {
      const resp = await fetch(book.url);
      if (!resp.ok) {
        throw new Error('تعذر تحميل الكتاب المرفوع من السيرفر');
      }
      const blob = await resp.blob();
      const safeName = book.fileName.toLowerCase().endsWith('.pdf') ? book.fileName : `${book.title}.pdf`;
      const file = new File([blob], safeName, { type: blob.type || 'application/pdf' });
      await handleSelectedExamFile(file);
      if (!examTitle.trim()) {
        setExamTitle(`اختبار من كتاب: ${book.title.replace(/\.pdf$/i, '')}`);
      }
    } catch (err: any) {
      setExtractError(err?.message || 'تعذر فتح الكتاب المرفوع — يمكنك رفعه مباشرة من جهازك.');
    } finally {
      setLoadingUploadedBookId(null);
    }
  };

  // Handle drag-and-drop file upload
  const handleFileDrop = async (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (!file) return;
    await handleSelectedExamFile(file);
  };

  // Handle native camera capture (phone/tablet camera)
  const handleCameraCapture = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setExtractError(null);
    setSelectedFile(file);
    setIsPdf(false);
    setPdfMeta(null);

    const processed = await processUploadedFile(file, false);
    setFilePreview(processed);
    e.target.value = '';
  };

  // Live in-browser camera controls
  const startLiveCamera = async (qualityOverride?: 'hd' | 'standard') => {
    setCameraError(null);
    const qMode = qualityOverride || captureQuality;
    const idealW = qMode === 'hd' ? 1920 : 1280;
    const idealH = qMode === 'hd' ? 1080 : 720;
    try {
      setIsLiveCameraActive(true);
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: cameraFacing, width: { ideal: idealW }, height: { ideal: idealH } }
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
      }

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err: any) {
      console.warn('Live camera access error, falling back to native camera input:', err);
      setIsLiveCameraActive(false);
      setCameraError('لم نتمكن من تشغيل الكاميرا المباشرة، جاري فتح كاميرا الجهاز فوراً...');
      setTimeout(() => {
        cameraInputRef.current?.click();
      }, 300);
    }
  };

  const toggleCameraFacing = async () => {
    stopLiveCamera();
    setCameraFacing(prev => (prev === 'environment' ? 'user' : 'environment'));
    setTimeout(() => {
      startLiveCamera();
    }, 200);
  };

  const capturePhotoFromLiveCamera = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || (captureQuality === 'hd' ? 1920 : 1280);
    canvas.height = video.videoHeight || (captureQuality === 'hd' ? 1080 : 720);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.save();
      if (captureDocFilter) {
        ctx.filter = 'grayscale(1) contrast(1.45) brightness(1.06)';
      }
      if (captureMirror) {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      ctx.restore();
      const jpegQuality = captureQuality === 'hd' ? 0.94 : 0.82;
      const dataUrl = canvas.toDataURL('image/jpeg', jpegQuality);
      setFilePreview(dataUrl);
      setSelectedFile(new File([dataUrl], 'camera-exam-capture.jpg', { type: 'image/jpeg' }));
      setIsPdf(false);
      stopLiveCamera();
    }
  };

  const handleTimedExamCapture = () => {
    if (captureCountdown > 0) return;
    if (captureTimerSec === 0) {
      capturePhotoFromLiveCamera();
      return;
    }
    setCaptureCountdown(captureTimerSec);
    let left = captureTimerSec;
    const iv = window.setInterval(() => {
      left -= 1;
      if (left <= 0) {
        window.clearInterval(iv);
        setCaptureCountdown(0);
        capturePhotoFromLiveCamera();
      } else {
        setCaptureCountdown(left);
      }
    }, 1000);
  };

  // Quick preset loader (1-click authentic curriculum test)
  const handleLoadCurriculumPreset = (pkgId: string) => {
    const pkg = ICT_CURRICULUM_DATA.find(p => p.id === pkgId) || ICT_CURRICULUM_DATA[0];
    if (!pkg) return;

    // Set matching course if found
    const matchingCourse = courses.find(c =>
      c.name.includes(pkg.grade) ||
      (pkgId === 'ict-sec2-baccalaureate-en' && (c.name.toUpperCase().includes('S2') || c.code === 'CRS-796' || (c.grade || '').includes('الثاني الثانوي'))) ||
      (pkg.language === 'en' && pkgId !== 'ict-sec2-baccalaureate-en' && (c.name.toLowerCase().includes('لغات') || c.name.toLowerCase().includes('languages')))
    );
    if (matchingCourse) {
      setSelectedCourseId(matchingCourse.id);
    }

    const titlePrefix = pkg.language === 'en' ? 'Official Curriculum Exam - ' : 'اختبار مادة تكنولوجيا المعلومات والاتصالات - ';
    setExamTitle(`${titlePrefix}${pkg.grade}`);
    setDurationMinutes(pkgId === 'ict-sec2-baccalaureate-en' ? 40 : 30);
    setPassingMarks(60);

    const mappedQuestions: ExtractedQuestionDraft[] = pkg.questions.map((q, idx) => ({
      id: `draft-preset-${idx}-${Date.now()}`,
      questionNumber: idx + 1,
      questionType: q.questionType as any,
      questionText: q.questionText,
      options: q.options || (q.questionType === 'true_false' ? ['صح', 'خطأ'] : []),
      correctAnswer: q.correctAnswer,
      explanation: q.explanation || '',
      marks: q.marks || 10
    }));

    const presetBank = Array.from(
      new Set(
        mappedQuestions
          .filter(q => q.questionType === 'fill_blanks')
          .flatMap(q => [...(q.options || []), q.correctAnswer])
          .map(w => String(w || '').trim())
          .filter(Boolean)
      )
    );
    setExtractedWordBank(presetBank);
    setQuestions(mappedQuestions);
    setStep('review');
  };

  // Trigger AI & PDF extraction
  const handleStartExtraction = async () => {
    if (!filePreview && !customInstructions.trim()) {
      setExtractError('يرجى التقاط صورة بالكاميرا أو رفع ملف PDF أو كتابة نص الأسئلة.');
      return;
    }

    setIsExtracting(true);
    setExtractError(null);

    try {
      const selectedCourse = courses.find(c => c.id === selectedCourseId);
      const bookTitle = selectedFile?.name ? selectedFile.name.replace(/\.pdf$/i, '') : undefined;

      let effectiveExtractedText = isPdf && pdfMeta?.extractedText ? pdfMeta.extractedText : undefined;
      let effectivePageImages = isPdf && pdfMeta?.pageImages?.length ? pdfMeta.pageImages : undefined;
      let effectiveStartPage: number | undefined = undefined;
      let effectiveEndPage: number | undefined = undefined;

      if (isPdf && pdfBufferRef.current && pdfMeta?.numPages) {
        const safeStart = Math.max(1, Math.min(pdfMeta.numPages, Number(pdfStartPage) || 1));
        const safeEnd = Math.max(safeStart, Math.min(pdfMeta.numPages, Number(pdfEndPage) || safeStart));
        effectiveStartPage = safeStart;
        effectiveEndPage = safeEnd;
        const sliced = await extractPdfPageRangeFromBuffer(pdfBufferRef.current, safeStart, safeEnd);
        effectiveExtractedText = sliced.extractedText || undefined;
        effectivePageImages = sliced.pageImages?.length ? sliced.pageImages : undefined;
      }

      const hasSlicedPayload = Boolean((effectiveExtractedText && effectiveExtractedText.length >= 40) || (effectivePageImages && effectivePageImages.length > 0));

      const res = await api.extractExamQuestionsWithAI({
        // Avoid sending full giant book PDF binary when the chosen page range text/images were already extracted cleanly
        imageBase64: isPdf && hasSlicedPayload ? undefined : (filePreview || undefined),
        mimeType: isPdf ? 'application/pdf' : 'image/jpeg',
        textPrompt: customInstructions,
        courseName: selectedCourse?.name,
        targetLanguage,
        extractedText: effectiveExtractedText,
        pageImages: effectivePageImages,
        startPage: effectiveStartPage,
        endPage: effectiveEndPage,
        bookTitle
      });

      if (res.success && res.data) {
        const d = res.data;
        const detectedLang: 'ar' | 'en' =
          d.language === 'en' ||
          targetLanguage === 'en' ||
          /[a-zA-Z]{6,}/.test(d.questions?.[0]?.questionText || '')
            ? 'en'
            : 'ar';
        setExamLanguage(detectedLang);
        const pageSuffix = effectiveStartPage && effectiveEndPage ? ` (ص ${effectiveStartPage} - ${effectiveEndPage})` : '';
        setExamTitle(d.title || `اختبار ${bookTitle || selectedCourse?.name || 'تكنولوجيا المعلومات'}${pageSuffix}`);
        setDurationMinutes(d.suggestedDurationMinutes || 30);
        setPassingMarks(d.passingMarks || 60);

        // Normalize questions into drafts
        const mappedQuestions: ExtractedQuestionDraft[] = (d.questions || []).map((q: any, idx: number) => {
          let qType: ExtractedQuestionDraft['questionType'] = 'mcq';
          if (q.questionType === 'true_false') qType = 'true_false';
          else if (q.questionType === 'fill_blanks') qType = 'fill_blanks';
          else if (q.questionType === 'short_answer') {
            qType = /(\.{3,}|_{2,}|…{2,})/.test(String(q.questionText || '')) ? 'fill_blanks' : 'short_answer';
          }

          let opts: string[] = [];
          if (Array.isArray(q.options) && q.options.length > 0) {
            opts = q.options.map((o: any) => String(o).trim());
          } else if (qType === 'true_false') {
            opts = detectedLang === 'en' ? ['True', 'False'] : ['صح', 'خطأ'];
          }

          let correct = String(q.correctAnswer || '').trim();
          if (qType === 'true_false' && !correct) {
            correct = opts[0] || (detectedLang === 'en' ? 'True' : 'صح');
          } else if (qType === 'mcq' && opts.length > 0 && !opts.includes(correct)) {
            correct = opts[0];
          }

          const fallbackSourceRef = effectiveStartPage && effectiveEndPage
            ? `${bookTitle ? `${bookTitle} — ` : ''}ص ${effectiveStartPage}${effectiveEndPage > effectiveStartPage ? `-${effectiveEndPage}` : ''}`
            : bookTitle || undefined;

          return {
            id: 'draft-q-' + idx + '-' + Date.now(),
            questionNumber: idx + 1,
            questionType: qType,
            questionText: q.questionText || `سؤال ${idx + 1}`,
            questionTranslationAr: q.questionTranslationAr ? String(q.questionTranslationAr).trim() : undefined,
            sourceRef: q.sourceRef ? String(q.sourceRef).trim() : fallbackSourceRef,
            options: opts,
            correctAnswer: correct,
            explanation: q.explanation || '',
            marks: Number(q.marks) || 10
          };
        });

        if (mappedQuestions.length === 0) {
          setExtractError('لم يتم العثور على أسئلة واضحة داخل الملف المرفق. تأكد من أن ملف PDF نصي أو واضح القراءة.');
          return;
        }

        const collectedBank = Array.from(
          new Set(
            [
              ...(Array.isArray(d.wordBank) ? d.wordBank : []),
              ...mappedQuestions
                .filter(q => q.questionType === 'fill_blanks')
                .flatMap(q => [
                  ...(q.options || []),
                  q.correctAnswer && q.correctAnswer.length <= 55 ? q.correctAnswer.split('|')[0].trim() : ''
                ])
            ]
              .map(w => String(w || '').trim())
              .filter(w => w && w !== '-' && w !== '—' && w.length <= 55)
          )
        );
        if (collectedBank.length > 0) {
          mappedQuestions.forEach(q => {
            if (q.questionType === 'fill_blanks' && (!q.options || q.options.length === 0)) {
              q.options = [...collectedBank];
            }
          });
        }

        setExtractedWordBank(collectedBank);
        setQuestions(mappedQuestions);
        setStep('review');
      } else {
        setExtractError('لم نتمكن من قراءة محتوى الاختبار، يرجى التأكد من وضوح الصورة وسنقوم باستخراج الأسئلة فوراً.');
      }
    } catch (err: any) {
      console.error('Error extracting exam with AI:', err);
      setExtractError(err.message || 'حدث خطأ أثناء معالجة الملف، يرجى المحاولة مجدداً.');
    } finally {
      setIsExtracting(false);
    }
  };

  // Add question manually in review step
  const handleAddNewQuestion = () => {
    const nextNum = questions.length + 1;
    const newQ: ExtractedQuestionDraft = {
      id: 'draft-q-' + nextNum + '-' + Date.now(),
      questionNumber: nextNum,
      questionType: 'mcq',
      questionText: `سؤال جديد ${nextNum}`,
      options: ['الخيار الأول', 'الخيار الثاني', 'الخيار الثالث', 'الخيار الرابع'],
      correctAnswer: 'الخيار الأول',
      explanation: '',
      marks: 10
    };
    setQuestions([...questions, newQ]);
  };

  // Delete question
  const handleDeleteQuestion = (id: string) => {
    setQuestions(questions.filter(q => q.id !== id));
  };

  // Update question option
  const handleUpdateOption = (qId: string, optIndex: number, newValue: string) => {
    setQuestions(
      questions.map(q => {
        if (q.id !== qId) return q;
        const newOpts = [...q.options];
        const oldVal = newOpts[optIndex];
        newOpts[optIndex] = newValue;
        let newCorrect = q.correctAnswer;
        if (newCorrect === oldVal) {
          newCorrect = newValue;
        }
        return { ...q, options: newOpts, correctAnswer: newCorrect };
      })
    );
  };

  // Calculate total marks dynamically
  const calculatedTotalMarks = questions.reduce((sum, q) => sum + (Number(q.marks) || 0), 0);

  // Publish exam & generate direct link
  const handlePublishExam = async () => {
    setPublishError(null);
    if (!examTitle.trim()) {
      setPublishError('يرجى إدخال عنوان الاختبار.');
      return;
    }
    if (questions.length === 0) {
      setPublishError('يجب أن يحتوي الاختبار على سؤال واحد على الأقل.');
      return;
    }

    setIsPublishing(true);

    try {
      const selectedCourse = courses.find(c => c.id === selectedCourseId);
      const selectedGroup = groups.find(g => g.id === selectedGroupId);
      const effectiveWordBank = Array.from(
        new Set(
          [
            ...extractedWordBank,
            ...questions
              .filter(q => q.questionType === 'fill_blanks' || /(\.{3,}|_{2,}|…{2,})/.test(q.questionText || ''))
              .flatMap(q => [
                ...(q.options || []),
                q.correctAnswer && q.correctAnswer.length <= 55 ? q.correctAnswer.split('|')[0].trim() : ''
              ])
          ]
            .map(w => String(w || '').trim())
            .filter(w => w && w !== '-' && w !== '—' && w.length <= 55)
        )
      );

      const res = await api.createFullExam({
        exam: {
          title: examTitle.trim(),
          courseId: selectedCourseId,
          groupId: selectedGroupId || undefined,
          durationMinutes: Number(durationMinutes) || 30,
          totalMarks: calculatedTotalMarks || 100,
          passingMarks: Number(passingMarks) || 60,
          instructions: instructions.trim(),
          language: examLanguage,
          grade: selectedCourse?.grade || (selectedGroup as any)?.grade,
          wordBank: effectiveWordBank.length > 0 ? effectiveWordBank : undefined,
          paperStyle: 'nagah_official',
          policy: {
            shuffleQuestions,
            shuffleOptions,
            instantResults: true,
            issueCertificateOnPass: true
          },
          status: 'ongoing'
        },
        questions: questions.map(q => {
          const isFill = q.questionType === 'fill_blanks' || (q.questionType === 'short_answer' && /(\.{3,}|_{2,}|…{2,})/.test(q.questionText || ''));
          return {
            questionType: isFill ? 'fill_blanks' : q.questionType,
            questionText: q.questionText,
            questionTranslationAr: q.questionTranslationAr,
            sourceRef: q.sourceRef,
            options: isFill && (!q.options || q.options.length === 0) ? effectiveWordBank : q.options,
            correctAnswer: q.correctAnswer,
            explanation: q.explanation,
            marks: q.marks
          };
        })
      });

      if (res.success && res.exam) {
        const publishedExam = res.exam;
        setCreatedExam(publishedExam);

        const origin = window.location.origin;
        const directExamUrl = `${origin}/?view=interactive-exam&examId=${publishedExam.id}`;
        setShareUrl(directExamUrl);

        try {
          const qr = await QRCode.toDataURL(directExamUrl, {
            width: 240,
            margin: 1,
            color: { dark: '#1e3a8a', light: '#ffffff' }
          });
          setQrCodeDataUrl(qr);
        } catch (e) {}

        if (onExamCreated) {
          onExamCreated(publishedExam);
        }

        setStep('success');
      } else {
        setPublishError('حدث خطأ أثناء حفظ الاختبار، يرجى المحاولة مجدداً.');
      }
    } catch (err: any) {
      console.error('Error publishing exam:', err);
      setPublishError(err.message || 'فشل نشر الاختبار');
    } finally {
      setIsPublishing(false);
    }
  };

  // Broadcast newly published exam directly to all Lab screens
  const handleBroadcastExamToLab = async () => {
    if (!createdExam) return;
    setIsBroadcastingLab(true);
    try {
      const targetGroupId = selectedGroupId || createdExam.groupId || '';
      const targetGroupObj = targetGroupId ? groups.find(g => g.id === targetGroupId) : undefined;
      const targetCourseId = targetGroupObj?.courseId || createdExam.courseId || selectedCourseId || '';
      const targetCourseObj = targetCourseId ? courses.find(c => c.id === targetCourseId) : undefined;
      const targetGradeLabel =
        (targetGroupObj as any)?.gradeLevel ||
        (targetCourseObj as any)?.gradeLevel ||
        (createdExam as any)?.gradeLabel ||
        (createdExam as any)?.grade ||
        targetCourseObj?.name ||
        targetGroupObj?.name ||
        '';
      const targetGradeKey = normalizeBroadcastGradeKey(`${targetGradeLabel} ${targetGroupObj?.name || ''} ${targetCourseObj?.name || ''}`);
      const res = await fetch('/api/lab/active-activity/broadcast', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({
          title: createdExam.title,
          platform: 'NagahExam',
          examId: createdExam.id,
          groupId: targetGroupId || undefined,
          groupName: targetGroupObj?.name || undefined,
          courseId: targetCourseId || undefined,
          courseName: targetCourseObj?.name || undefined,
          gradeKey: targetGradeKey || undefined,
          gradeLabel: targetGradeLabel || undefined,
          url: `/?view=interactive-exam&examId=${createdExam.id}`,
          gamePin: createdExam.id,
          shuffleQuestions,
          shuffleOptions
        })
      });
      const json = await res.json();
      if (json.success) {
        setLabBroadcastDone(true);
        if (onBroadcastToLab) onBroadcastToLab(createdExam);
      }
    } catch {
      setPublishError('تعذر إرسال إشارة البث لأجهزة المعمل');
    } finally {
      setIsBroadcastingLab(false);
    }
  };

  // Copy link
  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  // Share WhatsApp
  const handleShareWhatsApp = () => {
    const course = courses.find(c => c.id === (createdExam?.courseId || selectedCourseId));
    const text = `🌟 *دعوة للاختبار التفاعلي الذكي* 📝\n\n📌 *الاختبار:* ${createdExam?.title || examTitle}\n📚 *المادة:* ${course?.name || 'تكنولوجيا المعلومات والاتصالات'}\n⏱️ *المدة:* ${createdExam?.durationMinutes || durationMinutes} دقيقة\n🎯 *الدرجة الكلية:* ${createdExam?.totalMarks || calculatedTotalMarks} درجة\n\nاضغط على الرابط أدناه، واكتب كود الطالب للبدء فوراً وتصلك النتيجة والشهادة فور الاجتياز:\n🔗 ${shareUrl}\n\nمع تمنياتنا بالتوفيق والتميز 🌟\n*مركز النجاح للتدريب والاستشارات*`;
    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    window.open(waUrl, '_blank');
  };

  const modalContent = (
    <div
      data-modal-fullscreen={isFullscreen ? 'true' : undefined}
      className={`fixed inset-0 z-[135] bg-slate-950/75 backdrop-blur-md flex items-center justify-center ${
        isFullscreen ? 'p-0' : 'p-1.5 sm:p-4'
      }`}
      dir="rtl"
    >
      <div
        data-modal-fullscreen={isFullscreen ? 'true' : undefined}
        className={`bg-white dark:bg-slate-900 w-full shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden transition-all duration-150 ${
          isFullscreen
            ? 'w-screen h-[100dvh] max-w-none rounded-none border-0'
            : 'max-w-[96vw] xl:max-w-7xl h-[94dvh] rounded-2xl sm:rounded-3xl'
        }`}
      >

        {/* Hidden Camera & File Inputs */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="image/png,image/jpeg,image/webp,application/pdf,.pdf"
          className="hidden"
        />
        <input
          type="file"
          ref={cameraInputRef}
          onChange={handleCameraCapture}
          accept="image/*"
          capture="environment"
          className="hidden"
        />

        {/* Header */}
        <div className="shrink-0 px-4 sm:px-6 py-3.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center shadow-inner shrink-0">
              <Sparkles className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h2 className="font-black text-base sm:text-xl leading-tight truncate">
                {step === 'upload' && 'تصوير ورفع ورقة الاختبار أو كتاب PDF لتحويلها لاختبار تفاعلي 📸📄'}
                {step === 'review' && 'مراجعة وتعديل أسئلة الاختبار التفاعلي 📝'}
                {step === 'success' && 'تم توليد الاختبار ورابط المشاركة بنجاح! 🎉'}
              </h2>
              <p className="text-xs sm:text-sm text-blue-100 mt-0.5 truncate">
                {step === 'upload' && 'اختر من الكتب المرفوعة، أو ارفع PDF، أو التقط صورة بالهاتف وسيُجهَّز الاختبار فوراً'}
                {step === 'review' && `تم تجهيز ${questions.length} سؤال، يمكنك معاينة وتعديل أي سؤال وإضافة بدائل قبل النشر`}
                {step === 'success' && 'أرسل الرابط للطلاب أو جربه بنفسك فوراً في وضع الطالب'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-modal-fs-toggle="true"
              onClick={() => setIsFullscreen(v => !v)}
              className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-black flex items-center gap-1.5 cursor-pointer"
              title={isFullscreen ? 'تصغير للوضع العادي' : 'تكبير لملء الشاشة بالكامل'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              <span>{isFullscreen ? 'حجم عادي' : 'ملء الشاشة'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                stopLiveCamera();
                onClose();
              }}
              className="p-2 text-white/80 hover:text-white hover:bg-white/15 rounded-xl transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain custom-scrollbar p-4 sm:p-6 space-y-5">

          {/* ==================================================== */}
          {/* STEP 1: UPLOAD & CAMERA CAPTURE                      */}
          {/* ==================================================== */}
          {step === 'upload' && (
            <div className="space-y-6">
              {/* Course & Group Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                    <span>الدورة / الصف الدراسي المستهدف *</span>
                  </label>
                  <select
                    value={selectedCourseId}
                    onChange={e => setSelectedCourseId(e.target.value)}
                    className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold"
                  >
                    {courses.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.code || 'عام'})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-purple-600" />
                    <span>المجموعة / الجروب (اختياري)</span>
                  </label>
                  <select
                    value={selectedGroupId}
                    onChange={e => setSelectedGroupId(e.target.value)}
                    className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 font-medium"
                  >
                    <option value="">كافة المجموعات (رابط عام لجميع الطلاب)</option>
                    {groups
                      .filter(g => !selectedCourseId || g.courseId === selectedCourseId)
                      .map(g => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              {/* Live WebCam Viewfinder (if active) */}
              {isLiveCameraActive ? (
                <div className="relative rounded-3xl overflow-hidden border-2 border-blue-500 bg-slate-950 flex flex-col items-center justify-center p-3 shadow-2xl animate-in zoom-in-95 space-y-2.5">
                  <div className="relative w-full max-w-lg aspect-video bg-black rounded-2xl overflow-hidden shadow-inner flex items-center justify-center">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      style={{
                        transform: captureMirror ? 'scaleX(-1)' : undefined,
                        filter: captureDocFilter ? 'grayscale(1) contrast(1.45) brightness(1.06)' : undefined
                      }}
                      className="w-full h-full object-cover transition-all"
                    />

                    {captureCountdown > 0 && (
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-20">
                        <span className="text-6xl font-black text-amber-300 animate-ping">{captureCountdown}</span>
                      </div>
                    )}

                    {/* Document Guideline Overlay */}
                    <div className="absolute inset-4 border-2 border-dashed border-amber-400/80 rounded-xl pointer-events-none flex flex-col justify-between p-3">
                      <span className="text-[10px] font-bold text-amber-300 bg-slate-900/80 px-2 py-0.5 rounded self-start">
                        ضع ورقة الاختبار داخل المستطيل
                      </span>
                      <span className="text-[10px] font-bold text-white/80 bg-slate-900/80 px-2 py-0.5 rounded self-center">
                        احرص على وضوح الإضاءة والنصوص
                      </span>
                    </div>
                  </div>

                  {/* Compact Capture Settings ("إعداد التصوير") */}
                  <div className="flex flex-wrap items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-2xl bg-slate-900/90 border border-slate-700 text-[11px] font-bold text-slate-200">
                    <span className="text-amber-300 font-black px-1">إعداد التصوير:</span>
                    <button
                      type="button"
                      onClick={() => setCaptureDocFilter((v) => !v)}
                      className={`px-2 py-1 rounded-lg cursor-pointer transition-colors ${
                        captureDocFilter ? 'bg-amber-400 text-slate-950 font-black' : 'bg-slate-800 hover:bg-slate-700'
                      }`}
                    >
                      تحسين المستند
                    </button>
                    <button
                      type="button"
                      onClick={() => setCaptureMirror((v) => !v)}
                      className={`px-2 py-1 rounded-lg cursor-pointer transition-colors ${
                        captureMirror ? 'bg-sky-500 text-white font-black' : 'bg-slate-800 hover:bg-slate-700'
                      }`}
                    >
                      عكس أفقي
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const nextQ = captureQuality === 'hd' ? 'standard' : 'hd';
                        setCaptureQuality(nextQ);
                        stopLiveCamera();
                        setTimeout(() => startLiveCamera(nextQ), 180);
                      }}
                      className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 cursor-pointer"
                    >
                      {captureQuality === 'hd' ? 'دقة عالية HD' : 'دقة قياسية'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCaptureTimerSec((t) => (t === 0 ? 3 : 0))}
                      className={`px-2 py-1 rounded-lg cursor-pointer transition-colors ${
                        captureTimerSec === 3 ? 'bg-emerald-600 text-white font-black' : 'bg-slate-800 hover:bg-slate-700'
                      }`}
                    >
                      {captureTimerSec === 3 ? 'مؤقت 3ث' : 'التقاط فوري'}
                    </button>
                  </div>

                  {/* Camera Control Toolbar */}
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={toggleCameraFacing}
                      className="p-3 bg-slate-800 hover:bg-slate-700 text-white rounded-full transition-colors cursor-pointer shadow-md"
                      title="تبديل الكاميرا (أمامية/خلفية)"
                    >
                      <RefreshCw className="w-5 h-5" />
                    </button>

                    <button
                      type="button"
                      disabled={captureCountdown > 0}
                      onClick={handleTimedExamCapture}
                      className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-extrabold rounded-2xl flex items-center gap-2 shadow-lg shadow-emerald-500/30 active:scale-95 transition-all cursor-pointer text-sm disabled:opacity-60"
                    >
                      <Camera className="w-5 h-5 text-amber-200" />
                      <span>{captureCountdown > 0 ? `جاري الالتقاط (${captureCountdown})...` : 'التقاط صورة الاختبار الآن 📸'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={stopLiveCamera}
                      className="p-3 bg-red-600/80 hover:bg-red-600 text-white rounded-full transition-colors cursor-pointer shadow-md"
                      title="إلغاء الكاميرا"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              ) : (
                /* Primary Capture & Upload Action Panel — Side-by-Side Horizontal Grid */
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {/* Button 1: File Upload (Photos & PDF with Drag & Drop) */}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragOver(true);
                      }}
                      onDragLeave={() => setIsDragOver(false)}
                      onDrop={handleFileDrop}
                      className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center justify-center gap-2 text-center group cursor-pointer shadow-sm hover:shadow-md ${
                        isDragOver
                          ? 'border-indigo-500 bg-indigo-100/80 dark:bg-indigo-900/40 scale-[1.01] border-dashed'
                          : 'border-blue-400 bg-blue-50/60 dark:bg-blue-950/20 hover:bg-blue-100/70 dark:hover:bg-blue-900/30'
                      }`}
                    >
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-500 to-indigo-500 text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                        <Upload className="w-6 h-6" />
                      </div>
                      <p className="font-black text-blue-950 dark:text-blue-200 text-sm sm:text-base">
                        رفع صورة أو ملف PDF 📁
                      </p>
                      <span className="px-3.5 py-1.5 bg-blue-600 text-white text-xs font-black rounded-xl shadow-sm">
                        {isPreparingFile ? 'جاري قراءة الملف...' : 'تصفح أو اسحب PDF هنا'}
                      </span>
                    </button>

                    {/* Button 2: Native Mobile / Tablet Camera Capture */}
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="p-4 rounded-2xl border-2 border-emerald-400 bg-emerald-50/60 dark:bg-emerald-950/20 hover:bg-emerald-100/70 dark:hover:bg-emerald-900/30 transition-all flex flex-col items-center justify-center gap-2 text-center group cursor-pointer shadow-sm hover:shadow-md"
                    >
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-500 text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                        <Camera className="w-6 h-6 text-amber-200" />
                      </div>
                      <p className="font-black text-emerald-950 dark:text-emerald-200 text-sm sm:text-base">
                        تصوير بكاميرا الهاتف 📸
                      </p>
                      <span className="px-3.5 py-1.5 bg-emerald-600 text-white text-xs font-black rounded-xl shadow-sm">
                        التقاط ورقة الامتحان
                      </span>
                    </button>

                    {/* Button 3: Live Webcam Scanner */}
                    <button
                      type="button"
                      onClick={startLiveCamera}
                      className="p-4 rounded-2xl border-2 border-purple-400 bg-purple-50/60 dark:bg-purple-950/20 hover:bg-purple-100/70 dark:hover:bg-purple-900/30 transition-all flex flex-col items-center justify-center gap-2 text-center group cursor-pointer shadow-sm hover:shadow-md"
                    >
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-500 to-violet-600 text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                        <Video className="w-6 h-6" />
                      </div>
                      <p className="font-black text-purple-950 dark:text-purple-200 text-sm sm:text-base">
                        كاميرا اللابتوب المباشرة 🎥
                      </p>
                      <span className="px-3.5 py-1.5 bg-purple-600 text-white text-xs font-black rounded-xl shadow-sm">
                        تشغيل الماسح الحي
                      </span>
                    </button>
                  </div>

                  {/* Pick from Already-Uploaded Books & Lab PDFs */}
                  {uploadedBooks.length > 0 && (
                    <div className="p-4 bg-indigo-50/70 dark:bg-indigo-950/30 rounded-2xl border border-indigo-200 dark:border-indigo-800/70 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-black text-indigo-950 dark:text-indigo-200">
                          <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                          <span>أو اختر كتاباً / ملزمة مرفوعة مسبقاً في المنصة ({uploadedBooks.length})</span>
                        </div>
                        <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                          بنقرة واحدة يقرأ الكتاب ويستخرج الأسئلة
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-0.5">
                        {uploadedBooks.map((book) => (
                          <button
                            key={book.id}
                            type="button"
                            disabled={Boolean(loadingUploadedBookId)}
                            onClick={() => handleSelectUploadedBook(book)}
                            className="p-2.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-indigo-100/70 dark:hover:bg-indigo-900/40 border border-indigo-200/80 dark:border-slate-700 text-right flex items-center justify-between gap-2 cursor-pointer transition-colors disabled:opacity-60"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <FileText className="w-4 h-4 text-rose-500 shrink-0" />
                              <div className="min-w-0">
                                <div className="text-xs font-black text-slate-900 dark:text-white truncate">
                                  {book.title}
                                </div>
                                <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 truncate">
                                  {book.source}
                                </div>
                              </div>
                            </div>
                            <span className="text-[10px] font-black text-indigo-600 dark:text-indigo-300 shrink-0">
                              {loadingUploadedBookId === book.id ? 'جاري التحميل...' : 'اختيار'}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Selected File / Captured Photo Preview + Book Page-Range Selector */}
                  {filePreview && (
                    <div className="space-y-3 animate-in fade-in">
                      <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div className="flex items-center gap-3 w-full sm:w-auto">
                          <div className="w-12 h-12 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-md">
                            {isPdf ? <FileText className="w-6 h-6" /> : <ImageIcon className="w-6 h-6" />}
                          </div>
                          <div className="overflow-hidden">
                            <p className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                              <span className="truncate">{selectedFile?.name || 'صورة الاختبار الملتقطة'}</span>
                              {selectedFile?.size ? (
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-200/60 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200 shrink-0">
                                  {formatFileSizeLabel(selectedFile.size)}
                                </span>
                              ) : null}
                            </p>
                            <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-0.5">
                              {isPdf
                                ? pdfMeta?.numPages
                                  ? `كتاب / ملف PDF (${pdfMeta.numPages} صفحة) — حدّد نطاق الصفحات بالأسفل لاستخراج الأسئلة ✅`
                                  : 'مستند PDF تم تجهيزه وجاهز للاستخراج والتحويل'
                                : 'تم التقاط الصورة بنجاح وجاهزة للاستخراج والتوليد'}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {!isPdf && filePreview && (
                            <div className="w-16 h-12 rounded-lg overflow-hidden border border-emerald-400 shadow-sm shrink-0">
                              <img src={filePreview} alt="Preview" className="w-full h-full object-cover" />
                            </div>
                          )}
                          <button
                            onClick={() => {
                              setSelectedFile(null);
                              setFilePreview(null);
                              setPdfMeta(null);
                              pdfBufferRef.current = null;
                              setIsPdf(false);
                            }}
                            className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl transition-colors cursor-pointer text-xs font-bold flex items-center gap-1"
                          >
                            <Trash2 className="w-4 h-4" />
                            <span>إلغاء</span>
                          </button>
                        </div>
                      </div>

                      {isPdf && pdfMeta?.numPages && pdfMeta.numPages > 0 && (
                        <div className="p-3.5 bg-indigo-50/90 dark:bg-indigo-950/35 border border-indigo-300 dark:border-indigo-700/70 rounded-2xl flex flex-wrap items-center justify-between gap-3">
                          <div className="space-y-0.5">
                            <div className="text-xs font-black text-indigo-950 dark:text-indigo-200 flex items-center gap-1.5">
                              <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                              <span>تحديد صفحات الكتاب المطلوبة للاختبار (إجمالي {pdfMeta.numPages} صفحة)</span>
                            </div>
                            <p className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                              اختر «من صفحة» و«إلى صفحة» ليقوم النظام بتكوين أو استخراج الاختبار من هذه الصفحات فقط.
                            </p>
                          </div>
                          <div className="flex items-center gap-2 bg-white dark:bg-slate-900 px-3 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 shadow-2xs">
                            <label className="text-xs font-black text-slate-700 dark:text-slate-200">من صفحة:</label>
                            <input
                              type="number"
                              min={1}
                              max={pdfMeta.numPages}
                              value={pdfStartPage}
                              onChange={e => {
                                const val = Math.max(1, Math.min(pdfMeta.numPages, Number(e.target.value) || 1));
                                setPdfStartPage(val);
                                if (pdfEndPage < val) setPdfEndPage(val);
                              }}
                              className="w-16 p-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-center text-xs font-black tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                            <label className="text-xs font-black text-slate-700 dark:text-slate-200 mr-1">إلى صفحة:</label>
                            <input
                              type="number"
                              min={pdfStartPage}
                              max={pdfMeta.numPages}
                              value={pdfEndPage}
                              onChange={e => {
                                const val = Math.max(pdfStartPage, Math.min(pdfMeta.numPages, Number(e.target.value) || pdfStartPage));
                                setPdfEndPage(val);
                              }}
                              className="w-16 p-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-center text-xs font-black tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {cameraError && (
                    <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-300 text-amber-800 dark:text-amber-300 rounded-xl text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{cameraError}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Direct 1-Click Curriculum Test Presets (For Zero Friction & Direct Testing) */}
              <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700/80 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <span>أو اختر نموذج اختبار تكنولوجيا جاهز فوراً (منهج وزارة التربية والتعليم المصرية):</span>
                  </div>
                  <span className="text-[10px] bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded-full font-bold">
                    تجربة فورية بنقرة واحدة ⚡
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleLoadCurriculumPreset('ict-primary-6-ar')}
                    className="p-2.5 bg-white dark:bg-slate-900 hover:bg-blue-50 dark:hover:bg-blue-950/40 border border-slate-200 dark:border-slate-700 hover:border-blue-400 rounded-xl text-right transition-all text-xs cursor-pointer shadow-sm group"
                  >
                    <div className="font-bold text-slate-900 dark:text-white group-hover:text-blue-600 flex items-center justify-between">
                      <span>الصف السادس (عربي)</span>
                      <span className="text-[10px] text-emerald-600 font-bold">10 أسئلة ✅</span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">
                      الشبكات والمحولات، HTML، أمن سيبراني، Excel
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleLoadCurriculumPreset('ict-primary-6-en')}
                    className="p-2.5 bg-white dark:bg-slate-900 hover:bg-purple-50 dark:hover:bg-purple-950/40 border border-slate-200 dark:border-slate-700 hover:border-purple-400 rounded-xl text-right transition-all text-xs cursor-pointer shadow-sm group"
                  >
                    <div className="font-bold text-slate-900 dark:text-white group-hover:text-purple-600 flex items-center justify-between">
                      <span>Grade 6 (Languages لغات)</span>
                      <span className="text-[10px] text-purple-600 font-bold">English 🇬🇧</span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">
                      Switches, Modems, HTML tags, MFA, Cloud
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleLoadCurriculumPreset('ict-sec2-baccalaureate-en')}
                    className="p-2.5 bg-white dark:bg-slate-900 hover:bg-amber-50 dark:hover:bg-amber-950/40 border border-slate-200 dark:border-slate-700 hover:border-amber-400 rounded-xl text-right transition-all text-xs cursor-pointer shadow-sm group"
                  >
                    <div className="font-bold text-slate-900 dark:text-white group-hover:text-amber-600 flex items-center justify-between">
                      <span>٢ ثانوي بكالوريا (لغات)</span>
                      <span className="text-[10px] text-amber-600 font-bold">14 سؤال 2027 🎓</span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">
                      AI Ethics, TLS/MFA/Zero Trust, Web APIs, CRAP & PDCA
                    </p>
                  </button>
                </div>
              </div>

              {/* Target Language Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    لغة الاختبار والورقة المرفوعة
                  </label>
                  <select
                    value={targetLanguage}
                    onChange={e => setTargetLanguage(e.target.value as 'auto' | 'en' | 'ar')}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="auto">كشف تلقائي ذكي (عربي أو إنجليزي لغات)</option>
                    <option value="en">English / لغات (True & False, Choose, Complete, Answer)</option>
                    <option value="ar">اللغة العربية (صح وخطأ، اختيار، أكمل، مقالي)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    ملاحظات أو توجيهات إضافية (اختياري)
                  </label>
                  <input
                    type="text"
                    value={customInstructions}
                    onChange={e => setCustomInstructions(e.target.value)}
                    placeholder="مثال: ركز على الأقسام الأربعة أو اكتب تعليمات خاصة..."
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  />
                </div>
              </div>

              {/* Error banner */}
              {extractError && (
                <div className="p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-2xl flex items-center gap-3 text-red-700 dark:text-red-300 text-xs">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <p>{extractError}</p>
                </div>
              )}

              {/* Extract action button */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleStartExtraction}
                  disabled={isExtracting || (!filePreview && !customInstructions.trim())}
                  className={`w-full py-4 rounded-2xl text-white font-extrabold text-sm shadow-xl flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    isExtracting || (!filePreview && !customInstructions.trim())
                      ? 'bg-slate-400 dark:bg-slate-700 cursor-not-allowed opacity-70'
                      : 'bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-blue-500/25 active:scale-[0.99]'
                  }`}
                >
                  <Sparkles className={`w-5 h-5 ${isExtracting ? 'animate-spin' : 'text-amber-300'}`} />
                  <span>
                    {isExtracting
                      ? 'جاري فحص الورقة واستخراج الأسئلة وصياغة الاختبار التفاعلي...'
                      : 'تحويل الورقة لاختبار تفاعلي برابط فوري للطلاب ⚡'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* ==================================================== */}
          {/* STEP 2: REVIEW & EDIT EXTRACTED QUESTIONS            */}
          {/* ==================================================== */}
          {step === 'review' && (
            <div className="space-y-6">
              {/* Exam Settings Bar */}
              <div className="bg-slate-50 dark:bg-slate-800/80 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      عنوان الاختبار التفاعلي
                    </label>
                    <input
                      type="text"
                      value={examTitle}
                      onChange={e => setExamTitle(e.target.value)}
                      className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-blue-500" />
                      <span>المدة (بالدقائق)</span>
                    </label>
                    <input
                      type="number"
                      value={durationMinutes}
                      onChange={e => setDurationMinutes(Number(e.target.value))}
                      className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                      <Award className="w-3.5 h-3.5 text-amber-500" />
                      <span>إجمالي الدرجات المحسوبة</span>
                    </label>
                    <input
                      type="text"
                      disabled
                      value={`مجموع الأسئلة الحالي: ${calculatedTotalMarks} درجة`}
                      className="w-full p-2.5 bg-slate-100 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      <span>درجة النجاح المطلوبة</span>
                    </label>
                    <input
                      type="number"
                      value={passingMarks}
                      onChange={e => setPassingMarks(Number(e.target.value))}
                      className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold text-emerald-600"
                    />
                  </div>
                </div>

                {/* Anti-Cheat Shuffling Settings */}
                <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-200 dark:border-slate-700/70 text-xs font-bold">
                  <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={shuffleQuestions}
                      onChange={e => setShuffleQuestions(e.target.checked)}
                      className="w-4 h-4 accent-indigo-600 rounded"
                    />
                    <span>🔀 تبديل ترتيب الأسئلة عشوائياً لكل طالب (لمنع الغش)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={shuffleOptions}
                      onChange={e => setShuffleOptions(e.target.checked)}
                      className="w-4 h-4 accent-indigo-600 rounded"
                    />
                    <span>🔀 تبديل ترتيب الاختيارات عشوائياً لكل طالب</span>
                  </label>
                </div>

                {publishError && (
                  <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl text-xs text-red-700 dark:text-red-300 font-bold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{publishError}</span>
                  </div>
                )}
              </div>

              {/* Questions List Header & Section Breakdown */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-slate-900 dark:text-white text-base">
                      الأسئلة المستخرجة ({questions.length} سؤال)
                    </h3>
                    <span className="text-xs bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 px-2.5 py-0.5 rounded-full font-bold">
                      جاهزة للتشغيل التفاعلي ✅
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddNewQuestion}
                    className="px-3 py-1.5 bg-blue-50 dark:bg-blue-900/30 hover:bg-blue-100 text-blue-600 dark:text-blue-300 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة سؤال جديد</span>
                  </button>
                </div>

                {/* Section Type Breakdown */}
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300">
                    True & False / صواب وخطأ: {questions.filter(q => q.questionType === 'true_false').length}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300">
                    Choose / اختيار من متعدد: {questions.filter(q => q.questionType === 'mcq').length}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300">
                    Complete / أكمل: {questions.filter(q => q.questionType === 'fill_blanks').length}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300">
                    Answer / مقالي: {questions.filter(q => q.questionType === 'short_answer').length}
                  </span>
                </div>

                {/* Shared Word Bank Editor for Complete Questions */}
                {questions.some(q => q.questionType === 'fill_blanks') && (
                  <div className="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-300 dark:border-amber-800 space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-xs font-black text-amber-900 dark:text-amber-300">
                        🧩 بنك كلمات سؤال أكمل (يسحبها الطالب ويضعها في الفراغات):
                      </span>
                      <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400">
                        افصل الكلمات بفاصلة ( , )
                      </span>
                    </div>
                    <input
                      type="text"
                      value={
                        extractedWordBank.length > 0
                          ? extractedWordBank.join(', ')
                          : Array.from(
                              new Set(
                                questions
                                  .filter(q => q.questionType === 'fill_blanks')
                                  .flatMap(q => [...(q.options || []), q.correctAnswer])
                                  .map(w => String(w || '').trim())
                                  .filter(Boolean)
                              )
                            ).join(', ')
                      }
                      onChange={e => {
                        const list = e.target.value
                          .split(/[،,|]+/)
                          .map(s => s.trim())
                          .filter(Boolean);
                        setExtractedWordBank(list);
                        setQuestions(prev =>
                          prev.map(item =>
                            item.questionType === 'fill_blanks' ? { ...item, options: list } : item
                          )
                        );
                      }}
                      placeholder="مثال: Wi-Fi, ports, Router, Smart gloves"
                      className="w-full p-2.5 bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white"
                    />
                  </div>
                )}
              </div>

              {/* Questions Cards */}
              <div className="space-y-4">
                {questions.map((q, qIdx) => (
                  <div
                    key={q.id}
                    className="p-4 sm:p-5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm space-y-3"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-700">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
                          {qIdx + 1}
                        </span>
                        <select
                          value={q.questionType}
                          onChange={e => {
                            const newType = e.target.value as ExtractedQuestionDraft['questionType'];
                            setQuestions(
                              questions.map(item =>
                                item.id === q.id
                                  ? {
                                      ...item,
                                      questionType: newType,
                                      options:
                                        newType === 'true_false'
                                          ? examLanguage === 'en'
                                            ? ['True', 'False']
                                            : ['صح', 'خطأ']
                                          : item.options
                                    }
                                  : item
                              )
                            );
                          }}
                          className="px-2.5 py-1 bg-slate-100 dark:bg-slate-700 border-none rounded-lg text-xs font-bold"
                        >
                          <option value="mcq">اختيار من متعدد (MCQ)</option>
                          <option value="true_false">صواب أو خطأ</option>
                          <option value="fill_blanks">أكمل الفراغ</option>
                          <option value="short_answer">سؤال مقالي / قصير</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1 text-xs">
                          <span className="text-slate-500">الدرجة:</span>
                          <input
                            type="number"
                            value={q.marks}
                            onChange={e => {
                              const m = Number(e.target.value);
                              setQuestions(questions.map(item => (item.id === q.id ? { ...item, marks: m } : item)));
                            }}
                            className="w-14 p-1 bg-slate-100 dark:bg-slate-700 rounded-lg text-center font-bold text-xs"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteQuestion(q.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Question text textarea */}
                    <div>
                      <textarea
                        value={q.questionText}
                        onChange={e => {
                          const val = e.target.value;
                          setQuestions(questions.map(item => (item.id === q.id ? { ...item, questionText: val } : item)));
                        }}
                        rows={2}
                        className="w-full p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="نص السؤال..."
                      />
                    </div>

                    {/* Options (for MCQ & True/False) */}
                    {(q.questionType === 'mcq' || q.questionType === 'true_false') && (
                      <div className="space-y-2 pt-1">
                        <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                          الخيارات (حدد الدائرة أمام الخيار الصحيح نموذجياً):
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt, optIdx) => (
                            <div
                              key={optIdx}
                              className={`flex items-center gap-2 p-2 rounded-xl border transition-all ${
                                q.correctAnswer === opt
                                  ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-400 text-emerald-900 dark:text-emerald-300 font-bold'
                                  : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              <input
                                type="radio"
                                name={`correct-${q.id}`}
                                checked={q.correctAnswer === opt}
                                onChange={() => {
                                  setQuestions(questions.map(item => (item.id === q.id ? { ...item, correctAnswer: opt } : item)));
                                }}
                                className="text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                              />
                              <input
                                type="text"
                                value={opt}
                                onChange={e => handleUpdateOption(q.id, optIdx, e.target.value)}
                                className="flex-1 bg-transparent border-none text-xs focus:outline-none"
                              />
                              {q.correctAnswer === opt && (
                                <span className="text-[10px] bg-emerald-600 text-white px-1.5 py-0.5 rounded font-bold">
                                  صحيح ✔️
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Short Answer / Fill Blanks correct answer */}
                    {(q.questionType === 'short_answer' || q.questionType === 'fill_blanks') && (
                      <div className="pt-1">
                        <label className="block text-[11px] font-bold text-slate-500 mb-1">الإجابة النموذجية الصحيحة:</label>
                        <input
                          type="text"
                          value={q.correctAnswer}
                          onChange={e => {
                            const val = e.target.value;
                            setQuestions(questions.map(item => (item.id === q.id ? { ...item, correctAnswer: val } : item)));
                          }}
                          className="w-full p-2 bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-300 dark:border-emerald-800 rounded-xl text-xs font-bold text-emerald-800 dark:text-emerald-300"
                          placeholder="الإجابة الصحيحة المعتمدة..."
                        />
                      </div>
                    )}

                    {/* Explanation */}
                    <div className="pt-1">
                      <input
                        type="text"
                        value={q.explanation}
                        onChange={e => {
                          const val = e.target.value;
                          setQuestions(questions.map(item => (item.id === q.id ? { ...item, explanation: val } : item)));
                        }}
                        className="w-full p-2 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/60 rounded-xl text-xs text-slate-500"
                        placeholder="شرح أو تعليل الإجابة النموذجية (يظهر للطالب بعد التسليم)..."
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Bottom Actions Bar */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setStep('upload')}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  العودة للورقة والتصوير ↩️
                </button>

                <button
                  type="button"
                  onClick={handlePublishExam}
                  disabled={isPublishing || questions.length === 0}
                  className="w-full sm:w-auto px-8 py-3 bg-gradient-to-r from-emerald-600 via-teal-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700 text-white font-extrabold text-sm rounded-xl shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-all"
                >
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>{isPublishing ? 'جاري نشر الاختبار التفاعلي...' : 'اعتماد ونشر الاختبار للطلاب الآن 🚀'}</span>
                </button>
              </div>
            </div>
          )}

          {/* ==================================================== */}
          {/* STEP 3: SUCCESS & SHARING                            */}
          {/* ==================================================== */}
          {step === 'success' && (
            <div className="space-y-6 text-center py-4">
              <div className="w-16 h-16 rounded-3xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <CheckCircle2 className="w-9 h-9" />
              </div>

              <div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white">
                  تم توليد الاختبار التفاعلي بنجاح! 🌟
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  الاختبار: <strong className="text-slate-900 dark:text-white">{createdExam?.title}</strong> ({questions.length} سؤال • {createdExam?.totalMarks} درجة)
                </p>
              </div>

              {/* Direct Link Box */}
              <div className="max-w-xl mx-auto p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300 text-right">
                  رابط دخول الطلاب المباشر للاختبار:
                </p>
                <div className="flex items-center gap-2 bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-200 dark:border-slate-700">
                  <input
                    type="text"
                    readOnly
                    value={shareUrl}
                    className="flex-1 bg-transparent border-none text-xs font-mono text-slate-700 dark:text-slate-300 focus:outline-none px-2"
                  />
                  <button
                    onClick={handleCopyLink}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedLink ? 'تم النسخ!' : 'نسخ الرابط'}</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleBroadcastExamToLab}
                    disabled={isBroadcastingLab || labBroadcastDone}
                    className={`px-5 py-2.5 rounded-xl text-xs font-black flex items-center gap-2 shadow-lg transition-all cursor-pointer ${
                      labBroadcastDone
                        ? 'bg-emerald-700 text-white'
                        : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white shadow-indigo-500/25'
                    }`}
                  >
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    <span>
                      {labBroadcastDone
                        ? '✅ تم إرسال الاختبار لشاشات المعمل بنجاح!'
                        : isBroadcastingLab
                        ? 'جاري الإرسال للمعمل...'
                        : '🚀 بث الاختبار لشاشات المعمل الآن'}
                    </span>
                  </button>

                  <button
                    onClick={handleShareWhatsApp}
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md transition-colors cursor-pointer"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>مشاركة عبر واتساب (WhatsApp) 💬</span>
                  </button>

                  <a
                    href={shareUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 text-slate-950 rounded-xl text-xs font-extrabold flex items-center gap-2 shadow-md transition-colors cursor-pointer"
                  >
                    <Eye className="w-4 h-4" />
                    <span>معاينة وتجربة الاختبار كطالب 🎓</span>
                  </a>
                </div>
              </div>

              {/* QR Code */}
              {qrCodeDataUrl && (
                <div className="flex flex-col items-center justify-center gap-2 pt-2">
                  <div className="p-3 bg-white rounded-2xl shadow-md border border-slate-200">
                    <img src={qrCodeDataUrl} alt="QR Code" className="w-36 h-36" />
                  </div>
                  <span className="text-[11px] text-slate-500 font-medium">
                    امسح رمز الاستجابة السريعة (QR) بكاميرا الموبايل لفتح الاختبار مباشرة
                  </span>
                </div>
              )}

              {/* Finish Button */}
              <div className="pt-4">
                <button
                  onClick={onClose}
                  className="px-8 py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-md transition-colors cursor-pointer"
                >
                  تم، إغلاق والعودة لقائمة الاختبارات
                </button>
              </div>
            </div>
          )}

        </div>

        {/* Always-Visible Sticky Footer on Step 1 so the CTA is reachable at any zoom level */}
        {step === 'upload' && (
          <div className="shrink-0 px-4 sm:px-6 py-3 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-300">
              {selectedFile
                ? `✅ جاهز: ${selectedFile.name}`
                : 'اختر كتاباً مرفوعاً أو ارفع PDF / صورة أو اختر نموذج منهج جاهز بالأعلى'}
            </p>
            <button
              type="button"
              onClick={handleStartExtraction}
              disabled={isExtracting || (!filePreview && !customInstructions.trim())}
              className={`px-6 py-3 rounded-2xl text-white font-black text-sm shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${
                isExtracting || (!filePreview && !customInstructions.trim())
                  ? 'bg-slate-400 dark:bg-slate-700 cursor-not-allowed opacity-70'
                  : 'bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-blue-500/25 active:scale-[0.99]'
              }`}
            >
              <Sparkles className={`w-5 h-5 ${isExtracting ? 'animate-spin' : 'text-amber-300'}`} />
              <span>
                {isExtracting
                  ? 'جاري استخراج الأسئلة...'
                  : 'تحويل الورقة لاختبار تفاعلي ⚡'}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
