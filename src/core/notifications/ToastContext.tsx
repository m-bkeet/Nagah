import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, Zap, X } from 'lucide-react';
import confetti from 'canvas-confetti';

export type ToastType = 'success' | 'error' | 'warning' | 'info' | 'celebrate';

export interface ToastMessage {
  id: string;
  title?: string;
  message: string;
  type: ToastType;
  duration?: number;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType, title?: string, duration?: number) => void;
  success: (message: string, title?: string) => void;
  error: (message: string, title?: string) => void;
  warning: (message: string, title?: string) => void;
  info: (message: string, title?: string) => void;
  celebrate: (message: string, title?: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

// Web Audio synthesizer for pleasant micro-feedback
const playToastTone = (type: ToastType) => {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    if (type === 'success' || type === 'celebrate') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now); // D5
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.12); // A5
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (type === 'warning' || type === 'error') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(329.63, now); // E4
      osc.frequency.exponentialRampToValueAtTime(261.63, now + 0.15); // C4
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.25);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
    }
  } catch {
    // Ignore audio autoplay restrictions
  }
};

export const ToastProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = 'info', title?: string, duration: number = 3800) => {
      const id = 'toast_' + Math.random().toString(36).substring(2, 9);
      const newToast: ToastMessage = { id, message, type, title, duration };

      playToastTone(type);
      if (type === 'celebrate') {
        confetti({ particleCount: 75, spread: 80, origin: { y: 0.8 } });
      }

      setToasts((prev) => [newToast, ...prev.slice(0, 4)]); // Keep max 5 toasts

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
    },
    [removeToast]
  );

  const success = useCallback((msg: string, title?: string) => showToast(msg, 'success', title), [showToast]);
  const error = useCallback((msg: string, title?: string) => showToast(msg, 'error', title), [showToast]);
  const warning = useCallback((msg: string, title?: string) => showToast(msg, 'warning', title), [showToast]);
  const info = useCallback((msg: string, title?: string) => showToast(msg, 'info', title), [showToast]);
  const celebrate = useCallback((msg: string, title?: string) => showToast(msg, 'celebrate', title), [showToast]);

  // Expose to window for legacy bridge components if needed
  if (typeof window !== 'undefined') {
    (window as any).nagahToast = { showToast, success, error, warning, info, celebrate };
  }

  return (
    <ToastContext.Provider value={{ showToast, success, error, warning, info, celebrate }}>
      {children}

      {/* Floating Toast Viewport */}
      <div
        id="nagah-toast-viewport"
        className="fixed bottom-5 right-5 z-[9999] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
        dir="rtl"
      >
        {toasts.map((toast) => {
          let bg = 'bg-slate-900/95 border-slate-700 text-slate-100 shadow-2xl';
          let icon = <Info className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />;

          if (toast.type === 'success') {
            bg = 'bg-[#0b1d19]/95 border-emerald-500/50 text-emerald-100 shadow-2xl shadow-emerald-950/50';
            icon = <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />;
          } else if (toast.type === 'celebrate') {
            bg = 'bg-[#1e150a]/95 border-amber-500/60 text-amber-100 shadow-2xl shadow-amber-950/50';
            icon = <Zap className="w-5 h-5 text-amber-400 fill-current shrink-0 mt-0.5" />;
          } else if (toast.type === 'error') {
            bg = 'bg-[#220c11]/95 border-rose-500/50 text-rose-100 shadow-2xl shadow-rose-950/50';
            icon = <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />;
          } else if (toast.type === 'warning') {
            bg = 'bg-[#221a08]/95 border-amber-500/50 text-amber-100 shadow-2xl shadow-amber-950/50';
            icon = <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />;
          }

          return (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-2xl border backdrop-blur-xl transition-all duration-300 transform translate-y-0 opacity-100 ${bg}`}
            >
              {icon}
              <div className="flex-1 min-w-0">
                {toast.title && <div className="text-xs font-black tracking-wide mb-0.5">{toast.title}</div>}
                <div className="text-xs font-semibold leading-relaxed break-words">{toast.message}</div>
              </div>
              <button
                onClick={() => removeToast(toast.id)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
                aria-label="Close notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    // Safe fallback if called outside provider
    return {
      showToast: (m: string) => console.log('[Toast fallback]', m),
      success: (m: string) => console.log('[Toast success]', m),
      error: (m: string) => console.error('[Toast error]', m),
      warning: (m: string) => console.warn('[Toast warning]', m),
      info: (m: string) => console.info('[Toast info]', m),
      celebrate: (m: string) => console.log('[Toast celebrate]', m),
    };
  }
  return context;
};
