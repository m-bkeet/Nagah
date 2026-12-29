import React, { useState } from 'react';
import { 
  Bell, 
  X, 
  CheckCircle2, 
  Clock, 
  FileText, 
  CreditCard, 
  BookOpen, 
  Sparkles,
  Check
} from 'lucide-react';
import { PortalNotificationItem, StudentPortalTab } from '../types/studentPortalTypes';
import { MOCK_PORTAL_NOTIFICATIONS } from '../data/mockStudentPortalData';
import { useToast } from '../../../core/notifications/ToastContext';

interface NotificationsCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateTab: (tab: StudentPortalTab) => void;
}

export const NotificationsCenterModal: React.FC<NotificationsCenterModalProps> = ({
  isOpen,
  onClose,
  onNavigateTab
}) => {
  const { showToast } = useToast();
  const [notifications, setNotifications] = useState<PortalNotificationItem[]>(MOCK_PORTAL_NOTIFICATIONS);

  if (!isOpen) return null;

  const handleMarkAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    showToast('✓ تم تحديد جميع الإشعارات كمقروءة', 'info');
  };

  const handleNotificationClick = (item: PortalNotificationItem) => {
    setNotifications(prev => prev.map(n => n.id === item.id ? { ...n, isRead: true } : n));
    if (item.actionTab) {
      onNavigateTab(item.actionTab);
      onClose();
    }
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md" dir="rtl">
      <div className="bg-[#0f172a] border border-slate-700 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in-95" dir="rtl">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-[#131c31]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">مركز الإشعارات والتنبيهات الأكاديمية</h3>
                {unreadCount > 0 && (
                  <span className="text-[10px] bg-rose-600 text-white font-bold px-2 py-0.5 rounded-full">
                    {unreadCount} جديد
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">تحديثات الدرجات، المحاضرات، والمستجدات المالية</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Notifications List */}
        <div className="p-5 max-h-[420px] overflow-y-auto space-y-3">
          {notifications.map((item) => (
            <div 
              key={item.id}
              onClick={() => handleNotificationClick(item)}
              className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 ${
                !item.isRead
                  ? 'bg-indigo-950/40 border-amber-500/50 shadow-md ring-1 ring-amber-400/20'
                  : 'bg-[#131c31] border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 shrink-0 mt-0.5">
                {item.category === 'GRADE' && <Sparkles className="w-4 h-4 text-emerald-400" />}
                {item.category === 'SCHEDULE' && <Clock className="w-4 h-4 text-amber-400" />}
                {item.category === 'RESOURCE' && <BookOpen className="w-4 h-4 text-indigo-400" />}
                {item.category === 'FINANCE' && <CreditCard className="w-4 h-4 text-rose-400" />}
                {item.category === 'SYSTEM' && <FileText className="w-4 h-4 text-slate-300" />}
              </div>

              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-white truncate">{item.titleArabic}</h4>
                  <span className="text-[10px] text-slate-400">{item.timestampArabic}</span>
                </div>
                <p className="text-xs text-slate-300">{item.bodyArabic}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-[#131c31] flex items-center justify-between">
          <button
            onClick={handleMarkAllAsRead}
            className="text-xs text-slate-400 hover:text-amber-400 font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>تحديد الكل كمقروء</span>
          </button>

          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl cursor-pointer"
          >
            إغلاق
          </button>
        </div>

      </div>
    </div>
  );
};
