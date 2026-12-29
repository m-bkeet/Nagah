import React, { useState } from 'react';
import { 
  X, 
  Copy, 
  ExternalLink, 
  Check, 
  Globe, 
  Server, 
  Database, 
  Cpu, 
  Link as LinkIcon,
  ShieldCheck,
  Search
} from 'lucide-react';
import { getSystemLinks, SystemLinkItem } from '../core/services/systemLinks';

interface SystemLinksModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SystemLinksModal: React.FC<SystemLinksModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  if (!isOpen) return null;

  const links = getSystemLinks();

  const handleCopy = (id: string, url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const filteredLinks = links.filter((item) => {
    const matchesCategory = selectedCategory === 'ALL' || item.category === selectedCategory;
    const matchesSearch = 
      item.nameArabic.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.nameEnglish.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.url.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const getStatusBadge = (status: SystemLinkItem['status']) => {
    switch (status) {
      case 'VERIFIED_LIVE':
        return <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-mono text-[10px] font-bold">LIVE VERIFIED</span>;
      case 'CONFIGURED':
        return <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 font-mono text-[10px] font-bold">CONFIGURED</span>;
      case 'EXTERNAL_REQUIRED':
        return <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 font-mono text-[10px] font-bold">EXTERNAL REQ</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full bg-slate-700 text-slate-400 font-mono text-[10px] font-bold">NOT CONFIGURED</span>;
    }
  };

  const getCategoryIcon = (category: SystemLinkItem['category']) => {
    switch (category) {
      case 'FRONTEND': return <Globe className="w-4 h-4 text-cyan-400" />;
      case 'CLOUD_RUN': return <Server className="w-4 h-4 text-indigo-400" />;
      case 'SUPABASE': return <Database className="w-4 h-4 text-emerald-400" />;
      case 'API': return <Cpu className="w-4 h-4 text-amber-400" />;
      case 'AGENT': return <ShieldCheck className="w-4 h-4 text-rose-400" />;
      default: return <LinkIcon className="w-4 h-4 text-slate-400" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200" dir="rtl">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-900/90">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center text-xl font-bold shadow-[0_0_15px_rgba(245,158,11,0.2)]">
              🔗
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-slate-100">
                مركز روابط النظام الرسمية
              </h2>
              <p className="text-xs text-slate-400">
                دليل الروابط الحقيقية لمنصة النجاح للتدريب والاستشارات (Nagah System Links Registry)
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="p-4 border-b border-slate-800 bg-slate-950/50 flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="البحث بالاسم أو الرابط..."
              className="w-full pl-3 pr-9 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-hidden focus:border-amber-500 transition-colors"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
            {['ALL', 'FRONTEND', 'CLOUD_RUN', 'SUPABASE', 'API', 'AGENT'].map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors shrink-0 cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-amber-500 text-slate-950 shadow-xs'
                    : 'bg-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
              >
                {cat === 'ALL' ? 'الكل' : cat}
              </button>
            ))}
          </div>
        </div>

        {/* Links List */}
        <div className="p-6 overflow-y-auto space-y-3.5 flex-1 divide-y divide-slate-800/50">
          {filteredLinks.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-xs">
              لم يتم العثور على روابط تطابق البحث المحدد.
            </div>
          ) : (
            filteredLinks.map((item) => (
              <div 
                key={item.id} 
                className="pt-3.5 first:pt-0 flex flex-col md:flex-row md:items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-800/40 hover:bg-slate-800/80 border border-slate-700/50 transition-all"
              >
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="p-1.5 rounded-lg bg-slate-900 border border-slate-700 shrink-0">
                      {getCategoryIcon(item.category)}
                    </div>
                    <h3 className="font-bold text-slate-100 text-sm">
                      {item.nameArabic}
                    </h3>
                    <span className="text-[11px] text-slate-400 font-mono">
                      ({item.nameEnglish})
                    </span>
                    {getStatusBadge(item.status)}
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed">
                    {item.descriptionArabic}
                  </p>

                  <div className="flex items-center gap-2 pt-1 font-mono text-xs text-amber-300/90 truncate max-w-xl">
                    <span className="truncate">{item.url}</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                  <button
                    onClick={() => handleCopy(item.id, item.url)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-700/80 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-colors cursor-pointer active:scale-95"
                    title="نسخ الرابط"
                  >
                    {copiedId === item.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">تم النسخ</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>نسخ</span>
                      </>
                    )}
                  </button>

                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95"
                  >
                    <span>فتح</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>جميع الروابط موثقة ومطابقة لمعمارية Google Cloud Run و Supabase</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold transition-colors cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
