import React, { useMemo, useState } from 'react';
import {
  Flame,
  Sparkles,
  Camera,
  Users,
  CheckCircle2,
  Trash2,
  Download,
  Printer,
  Send,
  Mic,
  Tv,
  X,
  Share2,
  Award,
  HelpCircle,
  Loader2
} from 'lucide-react';

export interface ConfusionEntry {
  studentCode: string;
  studentName: string;
  slideKey: string;
  ts: number;
}

export interface ConfusionStateSnapshot {
  count: number;
  entries: ConfusionEntry[];
  bySlide: Record<string, number>;
  updatedAt: number;
}

export interface PortfolioSnapshotItem {
  studentCode: string;
  studentName: string;
  machineName?: string;
  frame: string;
  capturedAt: number;
  points?: number;
}

export interface LabSeatSummary {
  seatKey: string;
  deviceId: string;
  machineName: string;
  studentCode?: string;
  studentName?: string;
  isOnline: boolean;
  points?: number;
  handRaised?: boolean;
  frame?: string;
}

interface LabInnovationsDrawerProps {
  activeTool: 'none' | 'confusion' | 'groups' | 'portfolio';
  onClose: () => void;
  confusion: ConfusionStateSnapshot;
  onClearConfusion: () => void;
  seats: LabSeatSummary[];
  onSendGroupMessage: (codes: string[], tierLabel: string, message: string) => void;
  onStartWhisper: (studentCode: string, studentName: string) => void;
  onStartSpotlight: (seat: LabSeatSummary) => void;
  activeWhisperCode: string | null;
  activeSpotlightCode: string | null;
  portfolioItems: PortfolioSnapshotItem[];
  portfolioCapturing: boolean;
  onCapturePortfolio: () => void;
  onToast?: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}

export const LabInnovationsDrawer: React.FC<LabInnovationsDrawerProps> = ({
  activeTool,
  onClose,
  confusion,
  onClearConfusion,
  seats,
  onSendGroupMessage,
  onStartWhisper,
  onStartSpotlight,
  activeWhisperCode,
  activeSpotlightCode,
  portfolioItems,
  portfolioCapturing,
  onCapturePortfolio,
  onToast
}) => {
  const [tierMessageDrafts, setTierMessageDrafts] = useState<Record<string, string>>({
    top: 'ممتاز يا أبطال! تحدي إضافي: طبّق الخطوة المتقدمة وارفع لقطة شاشة لإنجازك.',
    mid: 'أداء رائع! ركّز على تثبيت الخطوات الأساسية وجرّب السؤال التطبيقي التالي.',
    support: 'أنا معاكم خطوة بخطوة — راجعوا الملخص المبسط واضغطوا رفع اليد لأي مساعدة فورية.'
  });

  const onlineStudents = useMemo(
    () => seats.filter((s) => s.studentCode && s.isOnline),
    [seats]
  );

  const confusedCodeSet = useMemo(
    () => new Set(confusion.entries.map((e) => e.studentCode.toUpperCase())),
    [confusion.entries]
  );

  // Smart Auto-Group Differentiation (based on real live confusion signals, raised hands & points)
  const autoGroups = useMemo(() => {
    const scored = onlineStudents.map((s) => {
      const code = String(s.studentCode || '').toUpperCase();
      const isConfused = confusedCodeSet.has(code);
      const pts = Number(s.points || 0);
      return { seat: s, isConfused, pts };
    });

    const sortedByPts = [...scored].sort((a, b) => b.pts - a.pts);
    const avgPts =
      sortedByPts.length > 0
        ? sortedByPts.reduce((acc, x) => acc + x.pts, 0) / sortedByPts.length
        : 0;

    const support: LabSeatSummary[] = [];
    const top: LabSeatSummary[] = [];
    const mid: LabSeatSummary[] = [];

    sortedByPts.forEach((item, idx) => {
      if (item.isConfused || item.seat.handRaised) {
        support.push(item.seat);
      } else if (item.pts > avgPts || (avgPts === 0 && idx < Math.ceil(sortedByPts.length / 3))) {
        top.push(item.seat);
      } else {
        mid.push(item.seat);
      }
    });

    return { top, mid, support };
  }, [onlineStudents, confusedCodeSet]);

  if (activeTool === 'none') return null;

  const confusionPct =
    onlineStudents.length > 0
      ? Math.min(100, Math.round((confusion.count / onlineStudents.length) * 100))
      : confusion.count > 0
      ? 100
      : 0;

  const handleDownloadCompositePng = async () => {
    if (portfolioItems.length === 0) return;
    try {
      const cols = Math.min(3, Math.max(1, portfolioItems.length));
      const rows = Math.ceil(portfolioItems.length / cols);
      const cellW = 480;
      const cellH = 310;
      const pad = 20;
      const headerH = 74;

      const canvas = document.createElement('canvas');
      canvas.width = cols * cellW + (cols + 1) * pad;
      canvas.height = headerH + rows * cellH + (rows + 1) * pad;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.textAlign = 'right';
      const stamp = new Date().toLocaleString('ar-EG');
      ctx.fillText(`لقطة إنجاز المعمل الجماعية — ${stamp}`, canvas.width - 24, 46);

      const loadImage = (src: string) =>
        new Promise<HTMLImageElement | null>((resolve) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => resolve(null);
          img.src = src;
        });

      for (let i = 0; i < portfolioItems.length; i++) {
        const item = portfolioItems[i];
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = pad + col * (cellW + pad);
        const y = headerH + pad + row * (cellH + pad);

        ctx.fillStyle = '#1e293b';
        ctx.fillRect(x, y, cellW, cellH);

        const img = await loadImage(item.frame);
        if (img) {
          ctx.drawImage(img, x + 6, y + 6, cellW - 12, cellH - 52);
        }
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 16px system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(`${item.studentName} (${item.studentCode})`, x + cellW - 12, y + cellH - 18);
      }

      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `Lab_Portfolio_${new Date().toISOString().slice(0, 10)}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      onToast?.('تم تنزيل لوحة إنجاز المعمل كصورة PNG عالية الدقة', 'success');
    } catch {
      onToast?.('تعذر تجهيز صورة اللوحة الجماعية', 'error');
    }
  };

  const handlePrintPortfolio = () => {
    if (portfolioItems.length === 0) return;
    const w = window.open('', '_blank', 'width=1024,height=760');
    if (!w) return;
    const stamp = new Date().toLocaleString('ar-EG');
    const cardsHtml = portfolioItems
      .map(
        (item) => `
        <div style="border:1px solid #cbd5e1;border-radius:12px;overflow:hidden;background:#fff;page-break-inside:avoid;">
          <img src="${item.frame}" style="width:100%;aspect-ratio:16/9;object-fit:cover;display:block;background:#000;" />
          <div style="padding:8px 10px;display:flex;justify-content:space-between;align-items:center;font-family:sans-serif;font-size:12px;">
            <strong>${item.studentName}</strong>
            <span style="color:#475569;">${item.studentCode}</span>
          </div>
        </div>`
      )
      .join('');
    w.document.write(`
      <html dir="rtl" lang="ar">
        <head><title>ملف إنجاز المعمل — ${stamp}</title></head>
        <body style="font-family:system-ui,sans-serif;padding:18px;background:#f8fafc;">
          <h2 style="margin:0 0 6px;">توثيق إنجاز المعمل الجماعي</h2>
          <div style="color:#475569;font-size:13px;margin-bottom:14px;">التاريخ والوقت: ${stamp} · عدد الشاشات: ${portfolioItems.length}</div>
          <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:12px;">${cardsHtml}</div>
          <script>setTimeout(()=>window.print(),350);</script>
        </body>
      </html>
    `);
    w.document.close();
  };

  const handleShareStudentWhatsapp = (item: PortfolioSnapshotItem) => {
    const stamp = new Date(item.capturedAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
    const msg = `توثيق مباشر من معمل منصة نجاح:\nالطالب البطل: ${item.studentName} (${item.studentCode})\nتم التقاط لقطة عمله وتطبيقه العملي بنجاح الساعة ${stamp}. بالتوفيق دائماً!`;
    const url = `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/90 border border-indigo-200 dark:border-indigo-800/70 space-y-3 shadow-sm" dir="rtl">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2.5">
        <div className="flex items-center gap-2">
          {activeTool === 'confusion' && <Flame className="w-4 h-4 text-rose-500" />}
          {activeTool === 'groups' && <Users className="w-4 h-4 text-indigo-500" />}
          {activeTool === 'portfolio' && <Camera className="w-4 h-4 text-emerald-500" />}
          <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
            {activeTool === 'confusion' && 'خريطة الارتباك اللحظية (إشارات صامتة بدون إحراج الطالب)'}
            {activeTool === 'groups' && 'التقسيم التلقائي للمجموعات الذكية (حسب الأداء اللحظي)'}
            {activeTool === 'portfolio' && 'لقطة الإنجاز الجماعية للمعمل (ملف توثيق الحصة)'}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-lg bg-slate-200/80 dark:bg-slate-800 hover:bg-rose-500 hover:text-white text-slate-600 dark:text-slate-300 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* 1) LIVE CONFUSION HEATMAP */}
      {activeTool === 'confusion' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`px-3 py-1.5 rounded-xl text-xs font-black ${
                  confusion.count === 0
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : confusionPct >= 35
                    ? 'bg-rose-600 text-white animate-pulse'
                    : 'bg-amber-500 text-slate-950'
                }`}
              >
                {confusion.count === 0
                  ? 'الفصل فاهم ومستوعب النقطة الحالية 100%'
                  : `${confusion.count} طالب يطلبون توضيح النقطة الحالية (${confusionPct}%)`}
              </div>
              <div className="w-40 h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    confusionPct >= 35 ? 'bg-rose-500' : confusionPct > 0 ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.max(confusion.count > 0 ? 12 : 0, confusionPct)}%` }}
                />
              </div>
            </div>
            <button
              type="button"
              onClick={onClearConfusion}
              disabled={confusion.count === 0}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>تم إعادة الشرح (مسح الإشارات)</span>
            </button>
          </div>

          {confusion.entries.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {confusion.entries.map((entry) => (
                <div
                  key={entry.studentCode}
                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-rose-200 dark:border-rose-800/70 text-xs flex items-center gap-2"
                >
                  <HelpCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                  <span className="font-black text-slate-900 dark:text-white">{entry.studentName}</span>
                  <span className="font-mono text-[10px] text-slate-500">({entry.studentCode})</span>
                  <button
                    type="button"
                    onClick={() => onStartWhisper(entry.studentCode, entry.studentName)}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-black flex items-center gap-1 cursor-pointer ${
                      activeWhisperCode === entry.studentCode
                        ? 'bg-rose-600 text-white'
                        : 'bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-600 hover:text-white'
                    }`}
                    title="همس صوتي فردي لشرح النقطة لهذا الطالب فقط"
                  >
                    <Mic className="w-3 h-3" />
                    <span>{activeWhisperCode === entry.studentCode ? 'إيقاف الهمس' : 'همس صوتي'}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 2) AUTO-GROUP DIFFERENTIATION */}
      {activeTool === 'groups' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          {([
            {
              key: 'top',
              title: 'مجموعة التحدي والتميّز (متفوقون)',
              badge: 'تحدٍ إضافي',
              color: 'emerald',
              list: autoGroups.top
            },
            {
              key: 'mid',
              title: 'مجموعة التثبيت والممارسة',
              badge: 'تدريب موجّه',
              color: 'sky',
              list: autoGroups.mid
            },
            {
              key: 'support',
              title: 'مجموعة الدعم السريع (شرح مبسّط)',
              badge: 'دعم مباشر',
              color: 'amber',
              list: autoGroups.support
            }
          ] as const).map((tier) => {
            const codes = tier.list.map((s) => String(s.studentCode || '')).filter(Boolean);
            return (
              <div
                key={tier.key}
                className="p-3 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-slate-900 dark:text-white">{tier.title}</span>
                    <span className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[10px] font-black">
                      {tier.list.length} طالب
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 min-h-[34px]">
                    {tier.list.length === 0 ? (
                      <span className="text-[11px] text-slate-400">لا يوجد طلاب في هذه الفئة حالياً</span>
                    ) : (
                      tier.list.map((seat) => (
                        <span
                          key={seat.seatKey}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-900 text-[11px] font-bold text-slate-700 dark:text-slate-200"
                        >
                          <span>{seat.studentName}</span>
                          {seat.frame && (
                            <button
                              type="button"
                              onClick={() => onStartSpotlight(seat)}
                              title="عرض شاشة هذا الطالب للفصل كله"
                              className={`p-0.5 rounded cursor-pointer ${
                                activeSpotlightCode === seat.studentCode
                                  ? 'text-amber-500'
                                  : 'text-slate-400 hover:text-indigo-500'
                              }`}
                            >
                              <Tv className="w-3 h-3" />
                            </button>
                          )}
                        </span>
                      ))
                    )}
                  </div>
                </div>

                <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-slate-700/70">
                  <textarea
                    rows={2}
                    value={tierMessageDrafts[tier.key]}
                    onChange={(e) =>
                      setTierMessageDrafts((prev) => ({ ...prev, [tier.key]: e.target.value }))
                    }
                    className="w-full p-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px]"
                  />
                  <button
                    type="button"
                    disabled={codes.length === 0}
                    onClick={() => onSendGroupMessage(codes, tier.title, tierMessageDrafts[tier.key])}
                    className="w-full py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>إرسال توجيه لهذه المجموعة ({codes.length})</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 3) ONE-CLICK LAB PORTFOLIO SNAPSHOT */}
      {activeTool === 'portfolio' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-slate-600 dark:text-slate-300 font-semibold">
              التقط صورة صامتة لشاشات جميع الطلاب معاً في ثانية واحدة لتوثيق إنجاز الحصة وإرساله لولي الأمر.
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onCapturePortfolio}
                disabled={portfolioCapturing}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
              >
                {portfolioCapturing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
                <span>{portfolioCapturing ? 'جاري الالتقاط...' : 'التقاط لقطة جماعية الآن'}</span>
              </button>
              {portfolioItems.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={handleDownloadCompositePng}
                    className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>تنزيل لوحة PNG</span>
                  </button>
                  <button
                    type="button"
                    onClick={handlePrintPortfolio}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-black flex items-center gap-1 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>طباعة التقرير</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {portfolioItems.length === 0 ? (
            <div className="p-6 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500">
              اضغط «التقاط لقطة جماعية الآن» لجمع شاشات جميع الطلاب المتصلين في معرض إنجاز واحد.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {portfolioItems.map((item) => (
                <div
                  key={`${item.studentCode}-${item.capturedAt}`}
                  className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col"
                >
                  <div className="aspect-video bg-slate-950 relative overflow-hidden">
                    <img src={item.frame} alt={item.studentName} className="w-full h-full object-cover" />
                    <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-slate-950/75 text-[10px] font-mono text-emerald-300">
                      {new Date(item.capturedAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div className="p-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-black text-slate-900 dark:text-white truncate">{item.studentName}</div>
                      <div className="text-[10px] font-mono text-slate-500">{item.studentCode}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleShareStudentWhatsapp(item)}
                      className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black flex items-center gap-1 shrink-0 cursor-pointer"
                      title="إرسال توثيق إنجاز الطالب لولي الأمر عبر واتساب"
                    >
                      <Share2 className="w-3 h-3" />
                      <span>ولي الأمر</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
