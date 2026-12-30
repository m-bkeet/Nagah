import React, { useState } from 'react';
import { 
  MessageSquare, 
  X, 
  Send, 
  Paperclip, 
  Sparkles, 
  CheckCheck, 
  ShieldCheck, 
  Building2, 
  Users, 
  CircleDot
} from 'lucide-react';
import { useToast } from '../../../core/notifications/ToastContext';

interface TrainerChatDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  trainerName: string;
}

interface ChatMessage {
  id: string;
  sender: 'TRAINER' | 'ADMIN' | 'SUPPORT';
  senderName: string;
  text: string;
  time: string;
  isRead: boolean;
}

export const TrainerChatDrawer: React.FC<TrainerChatDrawerProps> = ({
  isOpen,
  onClose,
  trainerName
}) => {
  const { showToast } = useToast();
  const [selectedChannel, setSelectedChannel] = useState<'MANAGEMENT' | 'ACADEMIC' | 'TECH_SUPPORT'>('MANAGEMENT');
  const [inputMsg, setInputMsg] = useState('');

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg-1',
      sender: 'ADMIN',
      senderName: 'إدارة المركز الرئيسي (د. نجاح)',
      text: 'مرحباً بك د. أحمد، نود تذكيركم بضرورة اعتماد تقييمات الأسبوع الرابع وتسجيل حضور معمل بايثون قبل نهاية اليوم.',
      time: '09:15 ص',
      isRead: true
    },
    {
      id: 'msg-2',
      sender: 'TRAINER',
      senderName: trainerName,
      text: 'أهلاً بحضرتك، تم رصد حضور المجموعة A وتصحيح التكليفات وجارٍ إنهاء رصد نقاط التميز.',
      time: '09:40 ص',
      isRead: true
    },
    {
      id: 'msg-3',
      sender: 'ADMIN',
      senderName: 'الشؤون المالية والإدارية',
      text: 'تم إصدار سند صرف مستحقات الحصص المنفذة لشهر أغسطس ويمكنك مراجعته وطباعته من تبويب المركز المالي.',
      time: '10:05 ص',
      isRead: true
    }
  ]);

  if (!isOpen) return null;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMsg.trim()) return;

    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'TRAINER',
      senderName: trainerName,
      text: inputMsg,
      time: 'الآن',
      isRead: false
    };

    setMessages(prev => [...prev, newMsg]);
    setInputMsg('');
    showToast('📨 تم إرسال رسالتك إلى إدارة المركز مباشرة.', 'success');

    // Simulate auto-reply from admin
    setTimeout(() => {
      setMessages(prev => [
        ...prev,
        {
          id: `msg-reply-${Date.now()}`,
          sender: 'ADMIN',
          senderName: 'خدمة المدربين المركزية',
          text: 'تم استلام رسالتكم وسيتم المتابعة والتأكيد فوراً. شكراً لجهودكم المتميزة!',
          time: 'الآن',
          isRead: true
        }
      ]);
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-[160] overflow-hidden bg-slate-950/60 backdrop-blur-sm animate-in fade-in">
      <div 
        className="fixed inset-y-0 left-0 max-w-full flex pl-0 sm:pl-10"
        dir="rtl"
      >
        <div className="w-screen max-w-md bg-slate-900 border-r border-slate-800 shadow-2xl flex flex-col justify-between">
          
          {/* Drawer Header */}
          <div className="p-4 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-white flex items-center gap-1.5">
                  <span>المحادثة الفورية المباشرة</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                </h3>
                <p className="text-[11px] text-slate-400">تواصل مباشر مع الإدارة والدعم الفني</p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Channel Selector */}
          <div className="p-2.5 bg-slate-900 border-b border-slate-800 flex gap-1.5">
            {[
              { id: 'MANAGEMENT', label: 'إدارة المركز', icon: Building2 },
              { id: 'ACADEMIC', label: 'المشرف الأكاديمي', icon: ShieldCheck },
              { id: 'TECH_SUPPORT', label: 'دعم المعامل', icon: Users }
            ].map(ch => {
              const Icon = ch.icon;
              const isActive = selectedChannel === ch.id;
              return (
                <button
                  key={ch.id}
                  onClick={() => setSelectedChannel(ch.id as any)}
                  className={`flex-1 py-1.5 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{ch.label}</span>
                </button>
              );
            })}
          </div>

          {/* Messages Stream */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3">
            {messages.map(msg => {
              const isMe = msg.sender === 'TRAINER';
              return (
                <div 
                  key={msg.id}
                  className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex items-center gap-1 text-[10px] text-slate-400 mb-1 px-1">
                    <span className="font-bold">{msg.senderName}</span>
                    <span>• {msg.time}</span>
                  </div>

                  <div className={`p-3.5 rounded-2xl max-w-[85%] text-xs leading-relaxed ${
                    isMe
                      ? 'bg-indigo-600 text-white rounded-br-none shadow-md shadow-indigo-600/20'
                      : 'bg-slate-950 border border-slate-800 text-slate-200 rounded-bl-none'
                  }`}>
                    {msg.text}
                  </div>

                  {isMe && (
                    <div className="flex items-center gap-1 text-[10px] text-indigo-400 mt-0.5 px-1 font-mono">
                      <CheckCheck className="w-3 h-3" />
                      <span>تم التسليم</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Message Input Box */}
          <form onSubmit={handleSend} className="p-3 bg-slate-950/90 border-t border-slate-800 flex items-center gap-2">
            <input
              type="text"
              value={inputMsg}
              onChange={(e) => setInputMsg(e.target.value)}
              placeholder="اكتب استفسارك أو تقريرك للإدارة..."
              className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />

            <button
              type="submit"
              className="p-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl cursor-pointer shadow-md shadow-indigo-600/30"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>

        </div>
      </div>
    </div>
  );
};
