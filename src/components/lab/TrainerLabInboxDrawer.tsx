import React, { useState, useEffect } from 'react';
import {
  Hand,
  MessageSquare,
  Monitor,
  X,
  Check,
  Send,
  Eye,
  Trash2,
  Maximize2,
  RefreshCw
} from 'lucide-react';

export interface TrainerRaisedHand {
  studentCode: string;
  studentName: string;
  reason: string;
  raisedAt: number;
}

export interface TrainerLabMessage {
  id: string;
  fromRole: 'student' | 'trainer';
  studentCode: string;
  studentName: string;
  text: string;
  screenshot?: string;
  createdAt: number;
  acked?: boolean;
}

export interface TrainerStudentScreen {
  studentCode: string;
  studentName: string;
  frame: string;
  isLive: boolean;
  updatedAt: number;
}

interface TrainerLabInboxDrawerProps {
  isOpen: boolean;
  initialTab?: 'hands' | 'messages' | 'screens';
  onClose: () => void;
  raisedHands: TrainerRaisedHand[];
  messages: TrainerLabMessage[];
  studentScreens: TrainerStudentScreen[];
  connectedStudents: Array<{ studentCode: string; studentName: string }>;
  trainerName: string;
  onAckHand: (studentCode: string, studentName: string, reply?: string) => void;
  onReplyStudent: (studentCode: string, studentName: string, text: string) => void;
  onRequestStudentScreen: (studentCode: string) => void;
  onClearInbox: () => void;
}

export const TrainerLabInboxDrawer: React.FC<TrainerLabInboxDrawerProps> = ({
  isOpen,
  initialTab,
  onClose,
  raisedHands,
  messages,
  studentScreens,
  connectedStudents,
  onAckHand,
  onReplyStudent,
  onRequestStudentScreen,
  onClearInbox
}) => {
  const [tab, setTab] = useState<'hands' | 'messages' | 'screens'>(initialTab || 'hands');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [zoomedScreen, setZoomedScreen] = useState<TrainerStudentScreen | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (initialTab) {
      setTab(initialTab);
      return;
    }
    if (raisedHands.length > 0) setTab('hands');
    else if (studentScreens.length > 0) setTab('screens');
    else if (messages.length > 0) setTab('messages');
    else setTab('hands');
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const sendReply = (studentCode: string, studentName: string) => {
    const text = (replyDrafts[studentCode] || '').trim();
    if (!text) return;
    onReplyStudent(studentCode, studentName, text);
    setReplyDrafts((prev) => ({ ...prev, [studentCode]: '' }));
  };

  return (
    <div className="fixed inset-0 z-[180] bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4" dir="rtl">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 w-full max-w-4xl max-h-[88vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <Hand className="w-5 h-5 text-amber-500" />
            <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
              متابعة طلاب المعمل (شبكة محلية · بدون كوتا)
            </h3>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onClearInbox}
              className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-1 cursor-pointer"
              title="مسح التنبيهات والرسائل المؤقتة"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">تفريغ</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800 flex items-center gap-1.5 bg-white dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setTab('hands')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer transition-colors ${
              tab === 'hands'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            <Hand className="w-3.5 h-3.5" />
            <span>الأيدي المرفوعة ({raisedHands.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('messages')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer transition-colors ${
              tab === 'messages'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>الرسائل واللقطات ({messages.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('screens')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer transition-colors ${
              tab === 'screens'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>شاشات الطلاب ({studentScreens.length})</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50 dark:bg-slate-950/40">
          {tab === 'hands' && (
            raisedHands.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-sm font-bold">
                لا توجد أيدٍ مرفوعة حالياً في المعمل
              </div>
            ) : (
              <div className="space-y-2.5">
                {raisedHands.map((h) => (
                  <div
                    key={h.studentCode}
                    className="bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-600/40 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                        <span>✋ {h.studentName}</span>
                        <span className="text-xs font-mono text-slate-500 tabular-nums" dir="ltr">{h.studentCode}</span>
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{h.reason}</div>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => onAckHand(h.studentCode, h.studentName, 'ماشي تمام — شفت طلبك 👍')}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>ماشي 👍</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onAckHand(h.studentCode, h.studentName, 'جاي لك على الجهاز حالاً')}
                        className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black cursor-pointer"
                      >
                        جاي لك حالاً
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onRequestStudentScreen(h.studentCode);
                          setTab('screens');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 text-white text-xs font-black flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>اطلب شاشته</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {tab === 'messages' && (
            messages.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-sm font-bold">
                لا توجد رسائل أو لقطات شاشة من الطلاب بعد
              </div>
            ) : (
              <div className="space-y-3">
                {[...messages].reverse().map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-2xl p-3.5 border ${
                      m.fromRole === 'trainer'
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-2">
                        <span>{m.fromRole === 'trainer' ? `↩️ ردك على ${m.studentName}` : m.studentName}</span>
                        <span className="text-[11px] font-mono text-slate-400" dir="ltr">{m.studentCode}</span>
                      </div>
                      <span className="text-[11px] text-slate-400 tabular-nums">
                        {new Date(m.createdAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200">{m.text}</p>
                    {m.screenshot && (
                      <div className="mt-2">
                        <img
                          src={m.screenshot}
                          alt="لقطة شاشة الطالب"
                          onClick={() =>
                            setZoomedScreen({
                              studentCode: m.studentCode,
                              studentName: m.studentName,
                              frame: m.screenshot!,
                              isLive: false,
                              updatedAt: m.createdAt
                            })
                          }
                          className="max-h-48 rounded-xl border border-slate-200 cursor-zoom-in hover:opacity-95"
                        />
                      </div>
                    )}
                    {m.fromRole === 'student' && (
                      <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => onReplyStudent(m.studentCode, m.studentName, 'ماشي تمام — شفتها 👍')}
                          className="px-2.5 py-1 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-[11px] font-black cursor-pointer"
                        >
                          ماشي 👍
                        </button>
                        <input
                          type="text"
                          value={replyDrafts[m.studentCode] || ''}
                          onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [m.studentCode]: e.target.value }))}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') sendReply(m.studentCode, m.studentName);
                          }}
                          placeholder="اكتب رداً سريعاً للطالب..."
                          className="flex-1 min-w-[160px] px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => sendReply(m.studentCode, m.studentName)}
                          className="px-3 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-black flex items-center gap-1 cursor-pointer"
                        >
                          <Send className="w-3 h-3" />
                          <span>رد</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )
          )}

          {tab === 'screens' && (
            <div className="space-y-4">
              {/* Connected Students Quick Request Strip */}
              {connectedStudents.length > 0 && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3">
                  <div className="text-xs font-black text-slate-700 dark:text-slate-300 mb-2">
                    طلب مشاهدة شاشة طالب متصل بالمعمل ({connectedStudents.length}):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {connectedStudents.map((st) => (
                      <button
                        key={st.studentCode}
                        type="button"
                        onClick={() => onRequestStudentScreen(st.studentCode)}
                        className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-emerald-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{st.studentName}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {studentScreens.length === 0 ? (
                <div className="py-10 text-center text-slate-500 text-sm font-bold">
                  اضغط على اسم أي طالب أعلاه لطلب عرض شاشته، أو انتظر إرسال لقطة شاشة من الطالب
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {studentScreens.map((sc) => (
                    <div
                      key={sc.studentCode}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col"
                    >
                      <div className="px-3 py-2 bg-slate-50 dark:bg-slate-800/70 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <div className="font-black text-slate-900 dark:text-white truncate">
                            {sc.studentName} {sc.isLive ? '· بث حي' : '· لقطة شاشة'}
                          </div>
                          {sc.updatedAt > 0 && (
                            <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                              آخر تحديث: {new Date(sc.updatedAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onRequestStudentScreen(sc.studentCode)}
                            className="p-1 rounded-lg bg-sky-100 hover:bg-sky-200 dark:bg-sky-900/50 dark:hover:bg-sky-800 text-sky-800 dark:text-sky-200 cursor-pointer"
                            title="تحديث / طلب لقطة جديدة"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onReplyStudent(sc.studentCode, sc.studentName, 'ماشي تمام — شفت شاشتك 👍')}
                            className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-black cursor-pointer"
                          >
                            ماشي 👍
                          </button>
                          <button
                            type="button"
                            onClick={() => setZoomedScreen(sc)}
                            className="p-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-white cursor-pointer"
                            title="تكبير الشاشة"
                          >
                            <Maximize2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <img
                        src={sc.frame}
                        alt={sc.studentName}
                        onClick={() => setZoomedScreen(sc)}
                        className="w-full aspect-video object-contain bg-slate-950 cursor-zoom-in"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Fullscreen Zoom Modal for Student Screen */}
      {zoomedScreen && (
        <div
          className="fixed inset-0 z-[200] bg-slate-950/90 flex flex-col p-3 sm:p-6"
          onClick={() => setZoomedScreen(null)}
        >
          <div className="flex items-center justify-between text-white mb-3" onClick={(e) => e.stopPropagation()}>
            <div className="text-sm font-black flex items-center gap-2">
              <span>شاشة الطالب: {zoomedScreen.studentName} ({zoomedScreen.studentCode})</span>
              {zoomedScreen.updatedAt > 0 && (
                <span className="text-xs font-mono text-slate-300">
                  · {new Date(zoomedScreen.updatedAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onRequestStudentScreen(zoomedScreen.studentCode)}
                className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>تحديث اللقطة</span>
              </button>
              <button
                type="button"
                onClick={() => onReplyStudent(zoomedScreen.studentCode, zoomedScreen.studentName, 'ماشي تمام — ممتاز 👍')}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer"
              >
                ابعت له: ماشي 👍
              </button>
              <button
                type="button"
                onClick={() => setZoomedScreen(null)}
                className="p-2 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="flex-1 flex items-center justify-center overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <img
              src={zoomedScreen.frame}
              alt={zoomedScreen.studentName}
              className="max-w-full max-h-full object-contain rounded-xl border border-white/15"
            />
          </div>
        </div>
      )}
    </div>
  );
};
