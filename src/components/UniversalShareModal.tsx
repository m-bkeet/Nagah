import React, { useState } from 'react';
import {
  X,
  Share2,
  Copy,
  Check,
  QrCode,
  Printer,
  ExternalLink,
  Mail,
  MessageCircle
} from 'lucide-react';
import { NagahCircularLogo } from './brand/NagahLogo';

interface UniversalShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  shareUrl?: string;
  shareData?: {
    entityType: 'STUDENT_ID' | 'SCHEDULE' | 'CERTIFICATE' | 'RECEIPT' | 'COURSE' | 'GENERAL';
    entityId: string;
    description?: string;
  };
}

export const UniversalShareModal: React.FC<UniversalShareModalProps> = ({
  isOpen,
  onClose,
  title,
  shareUrl = window.location.href,
  shareData,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleWhatsApp = () => {
    const text = encodeURIComponent(`النجاح للتدريب والاستشارات (Nagah)\n${title}\n${shareUrl}`);
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-sm w-full p-5 space-y-4 animate-in fade-in zoom-in-95">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Share2 className="text-violet-700" size={18} />
            <h3 className="font-bold text-sm text-slate-900">مشاركة سريعة</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-1">
          <div className="text-xs font-semibold text-slate-800">{title}</div>
          <p className="text-[11px] text-slate-500">منظومة النجاح للتدريب والاستشارات</p>
        </div>

        {/* Link Copy Box */}
        <div className="flex items-center gap-2 p-1.5 rounded-lg border border-slate-200 bg-slate-50">
          <input
            type="text"
            readOnly
            value={shareUrl}
            className="flex-1 bg-transparent text-xs text-slate-700 font-mono px-2 outline-hidden truncate"
          />
          <button
            onClick={handleCopy}
            className="px-2.5 py-1 rounded-md bg-violet-700 hover:bg-violet-800 text-white text-xs font-medium flex items-center gap-1 shrink-0"
          >
            {copied ? <Check size={13} /> : <Copy size={13} />}
            <span>{copied ? 'تم النسخ' : 'نسخ'}</span>
          </button>
        </div>

        {/* Share Options Grid */}
        <div className="grid grid-cols-3 gap-2 pt-1">
          <button
            onClick={handleWhatsApp}
            className="p-2.5 rounded-xl border border-slate-200 hover:bg-emerald-50 hover:border-emerald-200 text-slate-700 hover:text-emerald-800 flex flex-col items-center gap-1.5 text-xs font-medium transition-all"
          >
            <MessageCircle size={18} className="text-emerald-600" />
            <span>واتساب</span>
          </button>
          <button
            onClick={() => window.print()}
            className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 flex flex-col items-center gap-1.5 text-xs font-medium transition-all"
          >
            <Printer size={18} className="text-slate-600" />
            <span>طباعة</span>
          </button>
          <button
            onClick={() => {
              if (navigator.share) {
                navigator.share({ title, url: shareUrl });
              } else {
                handleCopy();
              }
            }}
            className="p-2.5 rounded-xl border border-slate-200 hover:bg-violet-50 hover:border-violet-200 text-slate-700 hover:text-violet-800 flex flex-col items-center gap-1.5 text-xs font-medium transition-all"
          >
            <Share2 size={18} className="text-violet-600" />
            <span>مشاركة النظام</span>
          </button>
        </div>
      </div>
    </div>
  );
};
