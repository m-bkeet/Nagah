import React, { useState } from 'react';
import { Disc, Play, RotateCcw, X, Award, Users } from 'lucide-react';

interface WheelOfFortuneProps {
  isOpen: boolean;
  onClose: () => void;
}

export const WheelOfFortuneModal: React.FC<WheelOfFortuneProps> = ({ isOpen, onClose }) => {
  const [items, setItems] = useState<string[]>([
    'أحمد محمد',
    'فاطمة علي',
    'محمود حسن',
    'سارة أحمد',
    'خالد عبد الله',
    'ريم خالد',
    'عمر فاروق',
    'نور الهدى'
  ]);
  const [newItem, setNewItem] = useState('');
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);
  const [rotation, setRotation] = useState(0);

  if (!isOpen) return null;

  const handleSpin = () => {
    if (items.length === 0 || spinning) return;
    setSpinning(true);
    setWinner(null);

    const randomAngle = 1800 + Math.floor(Math.random() * 360);
    setRotation(randomAngle);

    setTimeout(() => {
      const winningIndex = Math.floor(Math.random() * items.length);
      setWinner(items[winningIndex]);
      setSpinning(false);
    }, 3000);
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.trim()) return;
    setItems([...items, newItem.trim()]);
    setNewItem('');
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-6 font-sans" dir="rtl">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-3xl rounded-3xl shadow-2xl p-6 flex flex-col md:flex-row gap-6 text-white relative">
        <button 
          onClick={onClose}
          className="absolute top-6 left-6 text-slate-400 hover:text-white p-2 rounded-xl bg-slate-800"
        >
          <X size={18} />
        </button>

        {/* Wheel Section */}
        <div className="flex-1 flex flex-col items-center justify-center">
          <h2 className="text-base font-bold mb-4 flex items-center gap-2">
            <Disc className="text-purple-400 animate-spin" size={20} />
            <span>عجلة الحظ والقرعة التفاعلية</span>
          </h2>

          <div className="relative w-64 h-64 md:w-80 md:h-80 flex items-center justify-center">
            <div 
              className="w-full h-full rounded-full border-8 border-purple-600 bg-slate-950 flex items-center justify-center shadow-[0_0_30px_rgba(147,51,234,0.3)] transition-all duration-[3000ms] cubic-bezier(0.15, 0.85, 0.15, 1)"
              style={{ transform: `rotate(${rotation}deg)` }}
            >
              <div className="text-center p-4">
                <Disc size={64} className="mx-auto text-purple-500 opacity-80" />
              </div>
            </div>

            {/* Pointer */}
            <div className="absolute -top-3 w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-t-[24px] border-t-amber-400 drop-shadow-md" />
          </div>

          <div className="mt-6 flex items-center gap-3">
            <button
              onClick={handleSpin}
              disabled={spinning || items.length === 0}
              className="px-6 py-3 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 font-bold rounded-2xl shadow-lg flex items-center gap-2 transition-all cursor-pointer"
            >
              <Play size={18} />
              <span>{spinning ? 'جاري السحب...' : 'تدوير العجلة'}</span>
            </button>
          </div>

          {winner && (
            <div className="mt-4 bg-emerald-600/20 border border-emerald-500/50 px-6 py-3 rounded-2xl flex items-center gap-3 animate-bounce">
              <Award className="text-emerald-400" size={24} />
              <div>
                <span className="text-xs text-emerald-300 block">الفائز المحظوظ:</span>
                <span className="text-lg font-bold text-white">{winner}</span>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar Items Management */}
        <div className="w-full md:w-72 border-t md:border-t-0 md:border-r border-slate-800 md:pr-6 flex flex-col">
          <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
            <Users size={16} className="text-blue-400" />
            <span>قائمة المشاركين ({items.length})</span>
          </h3>

          <form onSubmit={handleAddItem} className="flex gap-2 mb-4">
            <input
              type="text"
              value={newItem}
              onChange={(e) => setNewItem(e.target.value)}
              placeholder="إضافة اسم جديد..."
              className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
            />
            <button type="submit" className="px-3 py-2 bg-blue-600 hover:bg-blue-500 text-xs font-bold rounded-xl">إضافة</button>
          </form>

          <div className="flex-1 overflow-y-auto space-y-1.5 max-h-72 pr-1">
            {items.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between bg-slate-950/60 px-3 py-2 rounded-xl border border-slate-800 text-xs">
                <span>{item}</span>
                <button
                  onClick={() => setItems(items.filter((_, i) => i !== idx))}
                  className="text-slate-500 hover:text-red-400"
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
