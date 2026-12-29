import React from 'react';
import {
  X,
  QrCode,
  ShieldCheck,
  Printer,
  Copy,
  Check,
  ExternalLink
} from 'lucide-react';
import { NagahCircularLogo } from './brand/NagahLogo';

interface UniversalQrModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  codeText: string;
  entityType: string;
  metadata?: Record<string, string>;
}

export const UniversalQrModal: React.FC<UniversalQrModalProps> = ({
  isOpen,
  onClose,
  title,
  codeText,
  entityType,
  metadata = {},
}) => {
  const [copied, setCopied] = React.useState(false);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(codeText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-sm w-full p-5 space-y-4 animate-in fade-in zoom-in-95 text-center">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 text-right">
          <div className="flex items-center gap-2">
            <QrCode className="text-violet-700" size={18} />
            <h3 className="font-bold text-sm text-slate-900">رمز التحقق الذكي (QR)</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        {/* QR Visual Canvas / Box */}
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col items-center justify-center space-y-3">
          <div className="w-40 h-40 bg-white p-2 rounded-xl shadow-xs border border-slate-200 flex items-center justify-center relative">
            <svg viewBox="0 0 100 100" className="w-full h-full text-slate-900" fill="currentColor">
              {/* Clean decorative QR matrix simulation */}
              <rect x="0" y="0" width="28" height="28" fill="#1E1B4B" rx="2" />
              <rect x="4" y="4" width="20" height="20" fill="white" rx="1" />
              <rect x="8" y="8" width="12" height="12" fill="#1E1B4B" rx="1" />

              <rect x="72" y="0" width="28" height="28" fill="#1E1B4B" rx="2" />
              <rect x="76" y="4" width="20" height="20" fill="white" rx="1" />
              <rect x="80" y="8" width="12" height="12" fill="#1E1B4B" rx="1" />

              <rect x="0" y="72" width="28" height="28" fill="#1E1B4B" rx="2" />
              <rect x="4" y="76" width="20" height="20" fill="white" rx="1" />
              <rect x="8" y="80" width="12" height="12" fill="#1E1B4B" rx="1" />

              {/* Data Blocks */}
              <rect x="36" y="8" width="8" height="8" fill="#1E1B4B" />
              <rect x="48" y="8" width="8" height="8" fill="#1E1B4B" />
              <rect x="60" y="16" width="8" height="8" fill="#1E1B4B" />
              <rect x="36" y="24" width="8" height="8" fill="#1E1B4B" />
              <rect x="48" y="36" width="8" height="8" fill="#1E1B4B" />
              <rect x="60" y="36" width="8" height="8" fill="#1E1B4B" />
              <rect x="8" y="36" width="8" height="8" fill="#1E1B4B" />
              <rect x="20" y="48" width="8" height="8" fill="#1E1B4B" />
              <rect x="36" y="48" width="8" height="8" fill="#1E1B4B" />
              <rect x="72" y="48" width="8" height="8" fill="#1E1B4B" />
              <rect x="84" y="60" width="8" height="8" fill="#1E1B4B" />
              <rect x="36" y="60" width="8" height="8" fill="#1E1B4B" />
              <rect x="48" y="72" width="8" height="8" fill="#1E1B4B" />
              <rect x="60" y="84" width="8" height="8" fill="#1E1B4B" />
              <rect x="36" y="84" width="8" height="8" fill="#1E1B4B" />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="p-1 bg-white rounded-full shadow-xs">
                <NagahCircularLogo size={24} withShadow={false} />
              </div>
            </div>
          </div>

          <div className="space-y-0.5">
            <div className="font-bold text-xs text-slate-800">{title}</div>
            <div className="text-[10px] text-slate-500 font-mono">{codeText}</div>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs pt-1">
          <div className="flex items-center gap-1.5 text-emerald-700 font-medium">
            <ShieldCheck size={16} />
            <span>رمز رسمي موثق</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={handleCopy}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700"
              title="نسخ الكود"
            >
              {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
            </button>
            <button
              onClick={() => window.print()}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700"
              title="طباعة"
            >
              <Printer size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
