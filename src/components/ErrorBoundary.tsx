import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
  inline?: boolean;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Application error captured gracefully:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      if (this.props.inline) {
        return (
          <div className="p-6 bg-amber-50 dark:bg-slate-900/90 border border-amber-200 dark:border-amber-900/50 rounded-2xl text-center space-y-4 my-4 shadow-sm" dir="rtl">
            <div className="w-12 h-12 bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 rounded-xl flex items-center justify-center mx-auto text-xl font-bold">
              ⚡
            </div>
            <div>
              <h3 className="text-base font-black text-slate-800 dark:text-slate-100 mb-1">
                {this.props.fallbackTitle || 'تنبيه: تعذر تحميل هذه النافذة'}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                تم عزل هذا الخطأ لحماية باقي أجزاء المنصة. يمكنك إعادة المحاولة أو الانتقال لقسم آخر.
              </p>
            </div>
            {this.state.error && (
              <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-2.5 rounded-lg text-[11px] font-mono text-rose-600 dark:text-rose-400 max-h-24 overflow-auto text-left mx-auto max-w-lg">
                {this.state.error.message || this.state.error.toString()}
              </div>
            )}
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => {
                  this.setState({ hasError: false, error: null });
                  if (this.props.onReset) this.props.onReset();
                }}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow transition-all cursor-pointer"
              >
                🔄 إعادة المحاولة
              </button>
            </div>
          </div>
        );
      }

      return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-6 text-center font-sans" dir="rtl">
          <div className="max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 rounded-2xl shadow-xl">
            <div className="w-16 h-16 bg-amber-100 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
              🛡️
            </div>
            <h2 className="text-lg font-black text-slate-800 dark:text-white mb-2">جدار الأمان والحماية الذكية للواجهة</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mb-6">
              تم حماية بياناتك ونظامك من التوقف. يمكنك استئناف العمل فوراً بنقرة واحدة.
            </p>
            {this.state.error && (
              <div className="bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3 rounded-lg text-xs font-mono text-rose-600 dark:text-rose-400 mb-6 max-h-32 overflow-auto text-left">
                {this.state.error.toString()}
              </div>
            )}
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-lg transition-all cursor-pointer"
            >
              🔄 إعادة تحميل المنصة واستئناف العمل
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

