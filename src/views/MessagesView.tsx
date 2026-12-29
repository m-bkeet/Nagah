import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useCenter } from '../context/CenterContext';
import { api } from '../services/api';
import { getStaffAuthHeaders } from '../utils/authHeaders';
import { buildStructuredGroupOptgroups } from '../utils/groupHierarchy';
import {
  MessageSquare,
  Send,
  Smartphone,
  FileText,
  Search,
  Inbox,
  Check,
  CheckCheck,
  RefreshCw,
  Globe,
  ArrowRight,
  Trash2,
  Activity,
  Users,
  BookOpen,
  Award,
  Bell,
  Clock,
  GraduationCap,
  LogIn,
  LogOut,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { Trainee, Group } from '../types';

interface MessagesViewProps {
  onNavigate?: (view: string) => void;
}

interface ActivityDashboardData {
  dateCairo: string;
  counts: {
    uniqueLoginsToday: number;
    totalLoginEventsToday: number;
    exitsToday: number;
    attendanceToday: number;
    homeworksToday: number;
    pendingHomeworks: number;
    examsToday: number;
    pointsToday: number;
    messagesToday: number;
    unreadMessages: number;
    unreadNotifications: number;
    totalTrainees: number;
    totalTrainers: number;
  };
  recentLogins: Array<{
    id: string;
    type: string;
    actorRole: string;
    actorName: string;
    actorCode?: string;
    detail: string;
    timestamp: string;
  }>;
  pendingHomeworks: Array<{
    id: string;
    traineeName: string;
    traineeCode?: string;
    title: string;
    status: string;
    score?: number;
    submittedAt: string;
  }>;
  recentHomeworks: Array<{
    id: string;
    traineeName: string;
    traineeCode?: string;
    title: string;
    status: string;
    score?: number;
    submittedAt: string;
  }>;
  timeline: Array<{
    id: string;
    type: string;
    actorRole: string;
    actorName: string;
    actorCode?: string;
    detail: string;
    timestamp: string;
    linkView?: string;
  }>;
  trainers: Array<{
    id: string;
    name: string;
    code?: string;
    phone?: string;
    unreadCount: number;
  }>;
}

export const MessagesView: React.FC<MessagesViewProps> = ({ onNavigate }) => {
  const {
    activeBranchId,
    showToast,
    refreshKey,
    trainees: ctxTrainees,
    groups: ctxGroups,
    trainers: ctxTrainers,
    unreadNotifsCount,
    markNotificationsRead,
    clearAllNotifications
  } = useCenter();

  const [activeSubTab, setActiveSubTab] = useState<'dashboard' | 'inbox' | 'send'>('inbox');
  const [trainees, setTrainees] = useState<Trainee[]>(() => {
    const list = ctxTrainees || [];
    return activeBranchId !== 'all' ? list.filter(t => t.branchId === activeBranchId) : list;
  });
  const [groups, setGroups] = useState<Group[]>(() => {
    const list = ctxGroups || [];
    return activeBranchId !== 'all' ? list.filter(g => g.branchId === activeBranchId) : list;
  });
  const trainers = ctxTrainers || [];

  useEffect(() => {
    if (ctxTrainees && ctxTrainees.length > 0) {
      const filteredT = activeBranchId !== 'all' ? ctxTrainees.filter(t => t.branchId === activeBranchId) : ctxTrainees;
      setTrainees(filteredT);
      if (filteredT.length > 0 && !selectedTraineeId) setSelectedTraineeId(filteredT[0].id);
    }
  }, [ctxTrainees, activeBranchId]);

  useEffect(() => {
    if (ctxGroups && ctxGroups.length > 0) {
      const filteredG = activeBranchId !== 'all' ? ctxGroups.filter(g => g.branchId === activeBranchId) : ctxGroups;
      setGroups(filteredG);
      if (filteredG.length > 0 && !selectedGroupId) setSelectedGroupId(filteredG[0].id);
    }
  }, [ctxGroups, activeBranchId]);

  // Send Composer State
  const [selectedTarget, setSelectedTarget] = useState<'single' | 'parent' | 'trainer' | 'group' | 'all'>('single');
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');
  const [selectedTraineeId, setSelectedTraineeId] = useState<string>('');
  const [selectedTrainerId, setSelectedTrainerId] = useState<string>('');
  const [channel, setChannel] = useState<'portal' | 'whatsapp'>('portal');
  const [messageText, setMessageText] = useState('');
  const [isSendingComposer, setIsSendingComposer] = useState(false);

  // Inbox & Portal Messages State
  const [portalMessages, setPortalMessages] = useState<any[]>([]);
  const [isLoadingInbox, setIsLoadingInbox] = useState(false);
  const [inboxFilter, setInboxFilter] = useState<'all' | 'unread' | 'parent' | 'student' | 'trainer'>('all');
  const [inboxSearch, setInboxSearch] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [confirmDeleteThreadId, setConfirmDeleteThreadId] = useState<string | null>(null);
  const [confirmClearNotifsDash, setConfirmClearNotifsDash] = useState(false);

  // Activity Dashboard State (100% local zero-quota)
  const [activityData, setActivityData] = useState<ActivityDashboardData | null>(null);
  const [isLoadingActivity, setIsLoadingActivity] = useState(false);

  // Active chat state
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [sendWaToo, setSendWaToo] = useState(false);
  const [isSendingChat, setIsSendingChat] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (trainers.length > 0 && !selectedTrainerId) {
      setSelectedTrainerId(trainers[0].id);
    }
  }, [trainers, selectedTrainerId]);

  const formatSafeTime = (dateValue: any) => {
    if (!dateValue) return '';
    const d = new Date(dateValue);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleTimeString('ar-EG', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', hour12: true });
  };

  const formatSafeDateTime = (dateValue: any) => {
    if (!dateValue) return '';
    const d = new Date(dateValue);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleString('ar-EG', {
      timeZone: 'Africa/Cairo',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const formatRelTime = (iso?: string) => {
    if (!iso) return '';
    const t = new Date(iso).getTime();
    if (Number.isNaN(t)) return '';
    const diffMin = Math.floor((Date.now() - t) / 60000);
    if (diffMin < 1) return 'الآن';
    if (diffMin < 60) return `منذ ${diffMin} د`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `منذ ${diffHr} س`;
    return `منذ ${Math.floor(diffHr / 24)} ي`;
  };

  const templates = [
    {
      title: 'ترحيب بالمتدرب',
      text: 'أهلاً بك يا {name} في مركز النجاح للتدريب والاستشارات. كود المتدرب الخاص بك هو: {code}. بالتوفيق!'
    },
    {
      title: 'إشعار سداد مالي',
      text: 'عزيزي ولي أمر المتدرب {name}، تم استلام دفعة مالية بنجاح وتسجيل سند القبض في حسابك بمركز النجاح.'
    },
    {
      title: 'تنبيه غياب متدرب',
      text: 'عزيزي ولي أمر المتدرب {name}، نود إحاطتكم بتسجيل غياب الطالب اليوم عن مجموعة {group}. يرجى التواصل مع الإدارة.'
    },
    {
      title: 'جاهزية الشهادة',
      text: 'مبارك يا {name}! شهادتك المعتمدة لاجتياز {course} جاهزة للاستلام بكود التحقق: {code}.'
    }
  ];

  const loadData = async () => {
    try {
      const [tRes, gRes] = await Promise.all([api.getTrainees(), api.getGroups()]);
      const validT = Array.isArray(tRes) ? tRes : [];
      const validG = Array.isArray(gRes) ? gRes : [];
      const filteredT = activeBranchId !== 'all' ? validT.filter(t => t.branchId === activeBranchId) : validT;
      const filteredG = activeBranchId !== 'all' ? validG.filter(g => g.branchId === activeBranchId) : validG;
      setTrainees(filteredT);
      setGroups(filteredG);
      if (filteredT.length > 0 && !selectedTraineeId) setSelectedTraineeId(filteredT[0].id);
      if (filteredG.length > 0 && !selectedGroupId) setSelectedGroupId(filteredG[0].id);
    } catch {}
  };

  const loadInboxMessages = async () => {
    setIsLoadingInbox(true);
    try {
      const res = await fetch('/api/messages/all-portal', {
        headers: getStaffAuthHeaders(false)
      });
      if (res.ok) {
        const data = await res.json();
        setPortalMessages(Array.isArray(data) ? data : []);
      } else {
        showToast('تعذر تحميل الرسائل من الخادم', 'error');
      }
    } catch {
      showToast('خطأ في الاتصال عند جلب الرسائل', 'error');
    } finally {
      setIsLoadingInbox(false);
    }
  };

  const loadActivityDashboard = async () => {
    setIsLoadingActivity(true);
    try {
      const res = await fetch('/api/messages/activity-dashboard', {
        headers: getStaffAuthHeaders(false)
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.success) setActivityData(data);
      }
    } catch {} finally {
      setIsLoadingActivity(false);
    }
  };

  useEffect(() => {
    if (!ctxTrainees || ctxTrainees.length === 0) {
      loadData();
    }
    loadInboxMessages();
    loadActivityDashboard();
  }, [activeBranchId, refreshKey]);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeChatId, portalMessages]);

  const navigateSafe = (view?: string) => {
    if (!view) return;
    if (onNavigate) {
      onNavigate(view);
      return;
    }
    window.dispatchEvent(new CustomEvent('nagah-navigate', { detail: view }));
  };

  const applyTemplate = (t: string) => {
    setMessageText(t);
    showToast('تم إدراج القالب في نص الرسالة', 'info');
  };

  const applyTemplateToChat = (text: string) => {
    if (!activeChat) return;
    const personalized = text
      .replace('{name}', activeChat.traineeName || activeChat.displayName)
      .replace('{code}', activeChat.traineeCode || activeChat.trainerCode || '')
      .replace('{course}', activeChat.courseName || 'الدورة')
      .replace('{group}', activeChat.groupName || 'المجموعة');
    setChatInput(personalized);
  };

  const openWhatsApp = (phone: string, text?: string) => {
    const cleanPhone = String(phone || '').replace(/[^0-9]/g, '');
    if (!cleanPhone) {
      showToast('لا يوجد رقم هاتف مسجل', 'warning');
      return;
    }
    const fullPhone = cleanPhone.startsWith('2') ? cleanPhone : '2' + cleanPhone;
    const url = text
      ? `https://wa.me/${fullPhone}?text=${encodeURIComponent(text)}`
      : `https://wa.me/${fullPhone}`;
    window.open(url, '_blank');
  };

  const handleSend = async () => {
    if (!messageText.trim()) {
      showToast('يرجى كتابة نص الرسالة أولاً', 'warning');
      return;
    }
    setIsSendingComposer(true);
    try {
      if (selectedTarget === 'trainer') {
        const targetTr = trainers.find((tr) => tr.id === selectedTrainerId);
        if (!targetTr) {
          showToast('يرجى اختيار المدرب أولاً', 'warning');
          return;
        }
        if (channel === 'whatsapp') {
          openWhatsApp(targetTr.phone || '', messageText);
          showToast(`تم فتح واتساب للمدرب (${targetTr.name})`, 'success');
        } else {
          const res = await fetch('/api/messages/send-portal-message', {
            method: 'POST',
            headers: getStaffAuthHeaders(true),
            body: JSON.stringify({
              trainerId: targetTr.id,
              recipientId: targetTr.id,
              recipientType: 'trainer',
              message: messageText.trim(),
              senderName: 'إدارة مركز النجاح',
              senderRole: 'admin'
            })
          });
          if (!res.ok) throw new Error('فشل إرسال الرسالة');
          showToast(`تم إرسال الرسالة إلى بوابة المدرب (${targetTr.name})`, 'success');
          setMessageText('');
          loadInboxMessages();
          loadActivityDashboard();
        }
        return;
      }

      if (selectedTarget === 'single' || selectedTarget === 'parent') {
        const targetTrainee = trainees.find(t => t.id === selectedTraineeId);
        if (!targetTrainee) return;
        const finalMsg = messageText
          .replace('{name}', targetTrainee.fullName)
          .replace('{code}', targetTrainee.code)
          .replace('{course}', targetTrainee.courseName || 'الدورة')
          .replace('{group}', targetTrainee.groupName || 'المجموعة');

        if (channel === 'whatsapp') {
          const phone = selectedTarget === 'parent'
            ? (targetTrainee.parentPhone || targetTrainee.phone)
            : targetTrainee.phone;
          openWhatsApp(phone || '', finalMsg);
          showToast(`تم فتح واتساب لـ (${targetTrainee.fullName})`, 'success');
        } else {
          const res = await fetch('/api/messages/send-portal-message', {
            method: 'POST',
            headers: getStaffAuthHeaders(true),
            body: JSON.stringify({
              traineeId: targetTrainee.id,
              recipientType: selectedTarget === 'parent' ? 'parent' : 'student',
              message: finalMsg,
              senderName: 'إدارة مركز النجاح',
              senderRole: 'admin'
            })
          });
          if (!res.ok) throw new Error('فشل إرسال الرسالة');
          showToast(`تم إرسال الرسالة بنجاح إلى (${targetTrainee.fullName})`, 'success');
          setMessageText('');
          loadInboxMessages();
          loadActivityDashboard();
        }
        return;
      }

      const targetList = selectedTarget === 'group'
        ? trainees.filter(t => t.groupId === selectedGroupId)
        : trainees;

      if (targetList.length === 0) {
        showToast('لا يوجد طلاب في القائمة المستهدفة', 'warning');
        return;
      }

      if (channel === 'portal') {
        let sentCount = 0;
        for (const t of targetList) {
          const finalMsg = messageText
            .replace('{name}', t.fullName)
            .replace('{code}', t.code)
            .replace('{course}', t.courseName || 'الدورة')
            .replace('{group}', t.groupName || 'المجموعة');
          const res = await fetch('/api/messages/send-portal-message', {
            method: 'POST',
            headers: getStaffAuthHeaders(true),
            body: JSON.stringify({
              traineeId: t.id,
              recipientType: 'student',
              message: finalMsg,
              senderName: 'إدارة مركز النجاح',
              senderRole: 'admin'
            })
          });
          if (res.ok) sentCount++;
        }
        showToast(`تم تسليم الرسالة إلى بوابات (${sentCount}) متدرب بنجاح`, 'success');
        setMessageText('');
        loadInboxMessages();
        loadActivityDashboard();
      } else {
        openWhatsApp(targetList[0].phone || '', messageText.replace('{name}', targetList[0].fullName).replace('{code}', targetList[0].code));
        showToast('تم فتح واتساب لأول طالب في القائمة', 'info');
      }
    } catch {
      showToast('حدث خطأ أثناء إرسال الرسالة', 'error');
    } finally {
      setIsSendingComposer(false);
    }
  };

  const handleSelectChat = async (thread: any) => {
    setActiveChatId(thread.threadId);
    setConfirmDeleteThreadId(null);
    // Optimistically zero unread badge in UI immediately
    setPortalMessages(prev =>
      prev.map(m => {
        if (!m) return m;
        if (thread.isTrainerThread) {
          if (m.trainerId === thread.trainerId && !m.traineeId && m.senderRole !== 'admin') {
            return { ...m, read: true, isRead: true };
          }
          return m;
        }
        if ((m.traineeId === thread.traineeId || (thread.traineeCode && m.traineeCode === thread.traineeCode)) && m.senderRole !== 'admin') {
          return { ...m, read: true, isRead: true };
        }
        return m;
      })
    );
    try {
      await fetch('/api/messages/mark-as-read', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({
          threadId: thread.threadId,
          traineeId: thread.isTrainerThread ? undefined : thread.traineeId,
          traineeCode: thread.isTrainerThread ? undefined : thread.traineeCode,
          trainerId: thread.isTrainerThread ? thread.trainerId : undefined
        })
      });
      loadActivityDashboard();
    } catch {}
  };

  const handleMarkAllMessagesRead = async () => {
    setPortalMessages(prev => prev.map(m => ({ ...m, read: true, isRead: true })));
    try {
      const res = await fetch('/api/messages/mark-as-read', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({ markAll: true })
      });
      if (res.ok) {
        showToast('تم تصفير عداد الرسائل غير المقروءة بنجاح', 'success');
        loadActivityDashboard();
      } else {
        showToast('تعذر تصفير العداد من الخادم', 'error');
      }
    } catch {
      showToast('خطأ في الاتصال بالخادم', 'error');
    }
  };

  const handleClearAllMessages = async () => {
    try {
      const res = await fetch('/api/messages/clear-all', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({ clearNotifications: true })
      });
      if (res.ok) {
        setPortalMessages([]);
        setActiveChatId(null);
        setConfirmClearAll(false);
        showToast('تم مسح وتصفير كافة الرسائل بنجاح', 'success');
        loadActivityDashboard();
      } else {
        showToast('فشل مسح الرسائل — تأكد من الصلاحيات', 'error');
      }
    } catch {
      showToast('خطأ في الاتصال بالخادم', 'error');
    }
  };

  const handleDeleteThread = async (threadId: string) => {
    if (!threadId) return;
    try {
      const res = await fetch(`/api/messages/thread/${encodeURIComponent(threadId)}`, {
        method: 'DELETE',
        headers: getStaffAuthHeaders(false)
      });
      if (res.ok) {
        setPortalMessages(prev =>
          prev.filter(m => {
            if (!m) return false;
            if (threadId.startsWith('trainer:')) {
              const tId = threadId.slice(8);
              return !(m.trainerId === tId && !m.traineeId);
            }
            return m.traineeId !== threadId && m.traineeCode !== threadId && m.recipientId !== threadId;
          })
        );
        if (activeChatId === threadId) setActiveChatId(null);
        setConfirmDeleteThreadId(null);
        showToast('تم حذف المحادثة بنجاح', 'success');
        loadActivityDashboard();
      } else {
        showToast('فشل حذف المحادثة', 'error');
      }
    } catch {
      showToast('خطأ في الاتصال بالخادم', 'error');
    }
  };

  const handleSendChatMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!chatInput.trim() || !activeChat) return;

    setIsSendingChat(true);
    try {
      const finalMsg = chatInput.trim();
      const payload = activeChat.isTrainerThread
        ? {
            trainerId: activeChat.trainerId,
            recipientId: activeChat.trainerId,
            recipientType: 'trainer',
            message: finalMsg,
            messageType: 'reply',
            senderName: 'إدارة مركز النجاح',
            senderRole: 'admin'
          }
        : {
            traineeId: activeChat.traineeId,
            recipientType: activeChat.messages[activeChat.messages.length - 1]?.portalSource === 'parent' ? 'parent' : 'student',
            message: finalMsg,
            messageType: 'reply',
            senderName: 'إدارة مركز النجاح',
            senderRole: 'admin'
          };

      const res = await fetch('/api/messages/send-portal-message', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        showToast('تم إرسال الرد بنجاح', 'success');
        setChatInput('');
        await loadInboxMessages();
        loadActivityDashboard();
        if (sendWaToo && activeChat.phone) {
          openWhatsApp(activeChat.phone, finalMsg);
        }
      } else {
        showToast('فشل إرسال الرد', 'error');
      }
    } catch {
      showToast('خطأ في الاتصال بالخادم', 'error');
    } finally {
      setIsSendingChat(false);
    }
  };

  const unreadMessagesTotal = useMemo(
    () => portalMessages.filter(m => m && m.senderRole !== 'admin' && !(m.read === true || m.isRead === true)).length,
    [portalMessages]
  );

  // Unified WhatsApp-style grouping (Students/Parents + Direct Trainers)
  const chatGroups = useMemo(() => {
    const groupsMap: Record<string, any> = {};

    portalMessages.forEach(msg => {
      if (!msg) return;
      const isTrainerThread =
        Boolean(msg.trainerId && !msg.traineeId) ||
        (msg.senderRole === 'trainer' && !msg.traineeId) ||
        (msg.recipientType === 'trainer' && !msg.traineeId);

      if (isTrainerThread) {
        const trId = msg.trainerId || msg.recipientId || 'general';
        const tr = trainers.find((item) => item.id === trId);
        const keyId = `trainer:${tr?.id || trId}`;
        if (!groupsMap[keyId]) {
          groupsMap[keyId] = {
            threadId: keyId,
            isTrainerThread: true,
            trainerId: tr?.id || trId,
            trainerCode: tr?.code || '',
            traineeId: '',
            traineeName: '',
            traineeCode: '',
            displayName: tr?.name || msg.trainerName || msg.senderName || 'مدرب',
            parentName: 'مدرب معتمد',
            phone: tr?.phone || '',
            groupName: '',
            courseName: '',
            avatarColor: 'bg-indigo-500 text-white',
            messages: [],
            unreadCount: 0,
            lastMessageTime: new Date(0)
          };
        }
        groupsMap[keyId].messages.push(msg);
        if (msg.senderRole !== 'admin' && !(msg.read === true || msg.isRead === true)) {
          groupsMap[keyId].unreadCount += 1;
        }
        const rawDate = msg.createdAt || msg.date;
        if (rawDate) {
          const msgTime = new Date(rawDate);
          if (!isNaN(msgTime.getTime()) && msgTime > groupsMap[keyId].lastMessageTime) {
            groupsMap[keyId].lastMessageTime = msgTime;
          }
        }
        return;
      }

      const targetT = trainees.find(t => t.id === msg.traineeId || (t.code && t.code === msg.traineeCode));
      const keyId = targetT?.id || msg.traineeId || msg.traineeCode || ('general-' + (msg.traineeName || 'student'));
      if (!groupsMap[keyId]) {
        groupsMap[keyId] = {
          threadId: keyId,
          isTrainerThread: false,
          trainerId: '',
          traineeId: keyId,
          traineeName: targetT?.fullName || msg.traineeName || 'متدرب',
          traineeCode: targetT?.code || msg.traineeCode || '',
          displayName: targetT?.parentName || msg.parentName || targetT?.fullName || msg.traineeName || 'ولي الأمر',
          parentName: targetT?.parentName || msg.parentName || 'ولي الأمر',
          phone: targetT?.parentPhone || targetT?.phone || '',
          groupName: targetT?.groupName || '',
          courseName: targetT?.courseName || '',
          avatarColor: targetT?.status === 'active' ? 'bg-amber-500 text-slate-950' : 'bg-slate-600 text-white',
          messages: [],
          unreadCount: 0,
          lastMessageTime: new Date(0)
        };
      }
      groupsMap[keyId].messages.push(msg);
      if (msg.senderRole !== 'admin' && !(msg.read === true || msg.isRead === true)) {
        groupsMap[keyId].unreadCount += 1;
      }
      const rawDate = msg.createdAt || msg.date;
      if (rawDate) {
        const msgTime = new Date(rawDate);
        if (!isNaN(msgTime.getTime()) && msgTime > groupsMap[keyId].lastMessageTime) {
          groupsMap[keyId].lastMessageTime = msgTime;
        }
      }
    });

    return Object.values(groupsMap)
      .map((g: any) => {
        g.messages.sort((a: any, b: any) => {
          const tA = (a.createdAt || a.date) ? new Date(a.createdAt || a.date).getTime() : 0;
          const tB = (b.createdAt || b.date) ? new Date(b.createdAt || b.date).getTime() : 0;
          return (isNaN(tA) ? 0 : tA) - (isNaN(tB) ? 0 : tB);
        });
        return g;
      })
      .filter((g: any) => {
        if (inboxFilter === 'unread' && g.unreadCount === 0) return false;
        if (inboxFilter === 'trainer' && !g.isTrainerThread) return false;
        if (inboxFilter === 'parent') {
          if (g.isTrainerThread) return false;
          const hasParent = g.messages.some((m: any) => m.portalSource === 'parent' || m.recipientType === 'parent' || m.senderRole === 'parent');
          if (!hasParent) return false;
        }
        if (inboxFilter === 'student') {
          if (g.isTrainerThread) return false;
          const hasStudent = g.messages.some((m: any) => m.portalSource === 'student' || m.recipientType === 'student' || m.senderRole === 'student');
          if (!hasStudent) return false;
        }
        if (inboxSearch) {
          const q = inboxSearch.toLowerCase();
          const fields = [g.displayName, g.traineeName, g.parentName, g.traineeCode, g.trainerCode].join(' ').toLowerCase();
          const matchesMsg = g.messages.some((m: any) => (m.message || m.content || m.text || m.title || '').toLowerCase().includes(q));
          if (!fields.includes(q) && !matchesMsg) return false;
        }
        return true;
      })
      .sort((a: any, b: any) => b.lastMessageTime.getTime() - a.lastMessageTime.getTime());
  }, [portalMessages, trainees, trainers, inboxFilter, inboxSearch]);

  const activeChat = useMemo(() => {
    if (!activeChatId) return null;
    return chatGroups.find(g => g.threadId === activeChatId) || null;
  }, [chatGroups, activeChatId]);

  const openTrainerChat = (trainerId: string) => {
    setSelectedTarget('trainer');
    setSelectedTrainerId(trainerId);
    const existing = chatGroups.find(g => g.threadId === `trainer:${trainerId}`);
    if (existing) {
      setActiveSubTab('inbox');
      handleSelectChat(existing);
    } else {
      setActiveSubTab('send');
      setChannel('portal');
    }
  };

  return (
    <div className="space-y-4" dir="rtl">
      {/* Header & Tabs */}
      <div className="bg-white/95 dark:bg-slate-900/90 border border-slate-200 dark:border-amber-500/30 p-4 rounded-2xl shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <div className="p-2 bg-amber-500/15 text-amber-600 dark:text-amber-400 rounded-xl border border-amber-500/20">
              <MessageSquare className="w-5 h-5" />
            </div>
            <span>مركز الرسائل ومتابعة نشاط المنصة</span>
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            تواصل مع الطلاب وأولياء الأمور والمدربين وتابع دخول اليوم والواجبات لحظياً (حفظ محلي بدون استهلاك كوتا)
          </p>
        </div>

        {/* Clean 3-tab switcher */}
        <div className="flex items-center bg-slate-100 dark:bg-slate-950 p-1 rounded-xl border border-slate-200 dark:border-slate-800 shrink-0 gap-1 overflow-x-auto">
          <button
            type="button"
            onClick={() => { setActiveSubTab('dashboard'); loadActivityDashboard(); }}
            className={`px-3 py-2 rounded-lg font-bold text-xs flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
              activeSubTab === 'dashboard'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>متابعة اليوم</span>
            {(activityData?.counts.pendingHomeworks || 0) > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-purple-600 text-white text-[9px] font-black">
                {activityData?.counts.pendingHomeworks}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => { setActiveSubTab('inbox'); loadInboxMessages(); }}
            className={`px-3 py-2 rounded-lg font-bold text-xs flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
              activeSubTab === 'inbox'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Inbox className="w-4 h-4" />
            <span>المحادثات</span>
            {unreadMessagesTotal > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-black">
                {unreadMessagesTotal}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('send')}
            className={`px-3 py-2 rounded-lg font-bold text-xs flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
              activeSubTab === 'send'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Send className="w-4 h-4" />
            <span>إرسال جديد</span>
          </button>
        </div>
      </div>

      {/* TAB 1: ZERO-QUOTA DAILY ACTIVITY DASHBOARD */}
      {activeSubTab === 'dashboard' && (
        <div className="space-y-4">
          {/* Quick Action Strip */}
          <div className="flex items-center justify-between gap-2 flex-wrap bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
              <Clock className="w-4 h-4 text-amber-500" />
              <span>تاريخ اليوم: <strong className="font-mono text-slate-900 dark:text-white">{activityData?.dateCairo || '—'}</strong></span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-bold">
                محلي • 0 كوتا
              </span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {unreadNotifsCount > 0 && (
                <button
                  type="button"
                  onClick={async () => {
                    await markNotificationsRead();
                    loadActivityDashboard();
                    showToast('تم تصفير عداد الجرس بالكامل', 'success');
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-[11px] font-bold cursor-pointer"
                >
                  تصفير الجرس ({unreadNotifsCount})
                </button>
              )}
              {confirmClearNotifsDash ? (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={async () => {
                      await clearAllNotifications();
                      setConfirmClearNotifsDash(false);
                      loadActivityDashboard();
                      showToast('تم مسح جميع إشعارات الجرس', 'success');
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-rose-600 text-white text-[11px] font-black cursor-pointer"
                  >
                    تأكيد المسح
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearNotifsDash(false)}
                    className="px-2 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-bold cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClearNotifsDash(true)}
                  className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-900/50 text-[11px] font-bold cursor-pointer"
                >
                  مسح إشعارات الجرس
                </button>
              )}
              <button
                type="button"
                onClick={loadActivityDashboard}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                title="تحديث لوحة المتابعة"
              >
                <RefreshCw className={`w-4 h-4 ${isLoadingActivity ? 'animate-spin text-amber-500' : ''}`} />
              </button>
            </div>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <div className="bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-900/50 rounded-2xl p-3.5 shadow-sm">
              <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400">
                <span className="text-[11px] font-bold">دخول اليوم</span>
                <LogIn className="w-4 h-4" />
              </div>
              <p className="text-2xl font-black text-slate-900 dark:text-white mt-1 font-mono">
                {activityData?.counts.uniqueLoginsToday ?? 0}
              </p>
              <p className="text-[10px] text-slate-500 mt-0.5">
                إجمالي الحركات: {activityData?.counts.totalLoginEventsToday ?? 0} • خروج: {activityData?.counts.exitsToday ?? 0}
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-purple-200 dark:border-purple-900/50 rounded-2xl p-3.5 shadow-sm">
              <div className="flex items-center justify-between text-purple-600 dark:text-purple-400">
                <span className="text-[11px] font-bold">واجبات اليوم</span>
                <BookOpen className="w-4 h-4" />
              </div>
              <p className="text-2xl font-black text-slate-900 dark:text-white mt-1 font-mono">
                {activityData?.counts.homeworksToday ?? 0}
              </p>
              <p className="text-[10px] text-purple-600 dark:text-purple-400 font-bold mt-0.5">
                بانتظار المراجعة: {activityData?.counts.pendingHomeworks ?? 0}
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900/50 rounded-2xl p-3.5 shadow-sm">
              <div className="flex items-center justify-between text-blue-600 dark:text-blue-400">
                <span className="text-[11px] font-bold">اختبارات اليوم</span>
                <Award className="w-4 h-4" />
              </div>
              <p className="text-2xl font-black text-slate-900 dark:text-white mt-1 font-mono">
                {activityData?.counts.examsToday ?? 0}
              </p>
              <p className="text-[10px] text-slate-500 mt-0.5">
                حضور اليوم: {activityData?.counts.attendanceToday ?? 0}
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/50 rounded-2xl p-3.5 shadow-sm">
              <div className="flex items-center justify-between text-rose-600 dark:text-rose-400">
                <span className="text-[11px] font-bold">رسائل غير مقروءة</span>
                <MessageSquare className="w-4 h-4" />
              </div>
              <p className="text-2xl font-black text-slate-900 dark:text-white mt-1 font-mono">
                {unreadMessagesTotal}
              </p>
              <p className="text-[10px] text-slate-500 mt-0.5">
                رسائل اليوم: {activityData?.counts.messagesToday ?? 0}
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/50 rounded-2xl p-3.5 shadow-sm">
              <div className="flex items-center justify-between text-amber-600 dark:text-amber-400">
                <span className="text-[11px] font-bold">إشعارات الجرس</span>
                <Bell className="w-4 h-4" />
              </div>
              <p className="text-2xl font-black text-slate-900 dark:text-white mt-1 font-mono">
                {unreadNotifsCount}
              </p>
              <p className="text-[10px] text-slate-500 mt-0.5">
                المدربون: {activityData?.counts.totalTrainers ?? trainers.length} • الطلاب: {activityData?.counts.totalTrainees ?? trainees.length}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Timeline */}
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-amber-500" />
                  <span>أحدث أنشطة المنصة (دخول / خروج / واجبات / اختبارات / رسائل)</span>
                </h3>
              </div>
              <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                {(!activityData || activityData.timeline.length === 0) ? (
                  <p className="text-xs text-slate-500 py-8 text-center">لا توجد أنشطة مسجلة بعد — ستظهر فوراً مع أي دخول أو واجب أو رسالة.</p>
                ) : (
                  activityData.timeline.map((ev) => {
                    const roleColor =
                      ev.actorRole === 'trainer' ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                      : ev.actorRole === 'parent' ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : ev.actorRole === 'admin' ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      : 'bg-blue-500/15 text-blue-700 dark:text-blue-300';
                    const roleLabel =
                      ev.actorRole === 'trainer' ? 'مدرب'
                      : ev.actorRole === 'parent' ? 'ولي أمر'
                      : ev.actorRole === 'admin' ? 'إدارة'
                      : 'طالب';
                    const icon =
                      ev.type === 'login' ? <LogIn className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      : ev.type === 'exit' ? <LogOut className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                      : ev.type === 'homework' ? <BookOpen className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                      : ev.type === 'exam' ? <Award className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                      : ev.type === 'message' ? <MessageSquare className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      : <CheckCircle2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />;

                    return (
                      <div key={ev.id} className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
                        <div className="mt-0.5">{icon}</div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-black text-slate-900 dark:text-white">{ev.actorName}</span>
                            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${roleColor}`}>{roleLabel}</span>
                            {ev.actorCode && <span className="text-[10px] font-mono text-slate-500">{ev.actorCode}</span>}
                            <span className="text-[10px] text-slate-400 mr-auto font-mono">{formatRelTime(ev.timestamp)} • {formatSafeDateTime(ev.timestamp)}</span>
                          </div>
                          <p className="text-[11px] text-slate-700 dark:text-slate-300 mt-0.5 leading-relaxed">{ev.detail}</p>
                        </div>
                        {ev.linkView && (
                          <button
                            type="button"
                            onClick={() => navigateSafe(ev.linkView)}
                            className="text-[10px] font-bold text-amber-700 dark:text-amber-400 hover:underline shrink-0 cursor-pointer"
                          >
                            فتح
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right Column: Homeworks + Trainers Direct Contact */}
            <div className="space-y-4">
              {/* Trainers quick chat */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2.5 shadow-sm">
                <h3 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4 text-indigo-500" />
                  <span>التواصل المباشر مع المدربين</span>
                </h3>
                <div className="space-y-1.5">
                  {(activityData?.trainers || trainers.map(t => ({ id: t.id, name: t.name, code: t.code, phone: t.phone, unreadCount: 0 }))).map((tr) => (
                    <div key={tr.id} className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{tr.name}</p>
                        {tr.code && <p className="text-[10px] font-mono text-slate-500">{tr.code}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => openTrainerChat(tr.id)}
                        className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold shrink-0 cursor-pointer flex items-center gap-1"
                      >
                        <span>مراسلة</span>
                        {tr.unreadCount > 0 && (
                          <span className="bg-rose-500 text-white px-1 rounded-full text-[9px]">{tr.unreadCount}</span>
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Latest Homeworks */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2.5 shadow-sm">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-purple-500" />
                    <span>آخر الواجبات الواصلة</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => navigateSafe('homeworks')}
                    className="text-[10px] font-bold text-purple-600 dark:text-purple-400 hover:underline cursor-pointer"
                  >
                    كل الواجبات ←
                  </button>
                </div>
                <div className="space-y-1.5 max-h-56 overflow-y-auto">
                  {(!activityData || activityData.recentHomeworks.length === 0) ? (
                    <p className="text-[11px] text-slate-500 text-center py-4">لا توجد واجبات مسلّمة حالياً</p>
                  ) : (
                    activityData.recentHomeworks.slice(0, 8).map((hw) => (
                      <div key={hw.id} className="p-2 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-black text-slate-900 dark:text-white truncate">{hw.traineeName}</span>
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full shrink-0 ${
                            hw.status === 'graded'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          }`}>
                            {hw.status === 'graded' ? `تم التصحيح${hw.score !== undefined ? ` (${hw.score})` : ''}` : 'بانتظار المراجعة'}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-600 dark:text-slate-400 mt-0.5 truncate">{hw.title}</p>
                        {hw.submittedAt && (
                          <p className="text-[9px] text-slate-400 font-mono mt-0.5">{formatSafeDateTime(hw.submittedAt)}</p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: UNIFIED WHATSAPP-STYLE INBOX (Students / Parents / Trainers) */}
      {activeSubTab === 'inbox' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50/70 dark:bg-slate-900/70 p-3 rounded-3xl border border-slate-200 dark:border-slate-800 h-[660px] overflow-hidden shadow-xl">
          {/* Threads Sidebar */}
          <div className={`md:col-span-1 bg-white dark:bg-slate-950 rounded-2xl flex flex-col h-full overflow-hidden border border-slate-200 dark:border-slate-800 shadow-md ${activeChatId ? 'hidden md:flex' : 'flex'}`}>
            <div className="p-3 border-b border-slate-200 dark:border-slate-800 space-y-2.5 bg-slate-50/90 dark:bg-slate-900/60">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-slate-900 dark:text-slate-100">المحادثات ({chatGroups.length})</span>
                <div className="flex items-center gap-1 flex-wrap justify-end">
                  {unreadMessagesTotal > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllMessagesRead}
                      className="px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-[10px] font-bold cursor-pointer"
                      title="تصفير عداد غير المقروء مع بقاء الرسائل"
                    >
                      تصفير العداد
                    </button>
                  )}
                  {portalMessages.length > 0 && (
                    confirmClearAll ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={handleClearAllMessages}
                          className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-black cursor-pointer"
                        >
                          تأكيد المسح
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClearAll(false)}
                          className="px-1.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-bold cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmClearAll(true)}
                        className="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/40 text-[10px] font-bold cursor-pointer"
                        title="مسح كافة الرسائل والمحادثات"
                      >
                        مسح الكل
                      </button>
                    )
                  )}
                  <button
                    type="button"
                    onClick={loadInboxMessages}
                    className="p-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 cursor-pointer"
                    title="تحديث الرسائل"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoadingInbox ? 'animate-spin text-amber-500' : ''}`} />
                  </button>
                </div>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5" />
                <input
                  type="text"
                  value={inboxSearch}
                  onChange={(e) => setInboxSearch(e.target.value)}
                  placeholder="بحث باسم الطالب، ولي الأمر، المدرب..."
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl pr-9 pl-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex gap-1 flex-wrap">
                {([
                  { id: 'all', label: 'الكل' },
                  { id: 'unread', label: `جديد (${unreadMessagesTotal})` },
                  { id: 'parent', label: 'ولي أمر' },
                  { id: 'student', label: 'طالب' },
                  { id: 'trainer', label: 'مدربين' }
                ] as const).map(f => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setInboxFilter(f.id)}
                    className={`flex-1 min-w-[52px] py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                      inboxFilter === f.id
                        ? 'bg-amber-500 text-slate-950 font-black'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200/80 dark:border-slate-700/50'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60 p-1">
              {chatGroups.length === 0 ? (
                <div className="p-8 text-center space-y-2">
                  <Inbox className="w-10 h-10 text-slate-400 dark:text-slate-600 mx-auto" />
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">لا توجد محادثات تطابق الفلترة حالياً.</p>
                </div>
              ) : (
                chatGroups.map((group) => {
                  const lastMsg = group.messages[group.messages.length - 1];
                  const isLastMsgAdmin = lastMsg?.senderRole === 'admin';
                  return (
                    <button
                      type="button"
                      key={group.threadId}
                      onClick={() => handleSelectChat(group)}
                      className={`w-full flex items-start gap-2.5 p-3 rounded-xl transition-all text-right cursor-pointer ${
                        activeChatId === group.threadId
                          ? 'bg-amber-50 dark:bg-amber-500/15 border-r-4 border-amber-500'
                          : 'hover:bg-slate-100/70 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="relative shrink-0 mt-0.5">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-black ${group.avatarColor}`}>
                          {String(group.displayName || 'م').substring(0, 2)}
                        </div>
                        {group.unreadCount > 0 && (
                          <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-500 text-white font-mono text-[9px] font-bold flex items-center justify-center border border-white dark:border-slate-900">
                            {group.unreadCount}
                          </span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1.5">
                          <h4 className="font-bold text-xs text-slate-900 dark:text-slate-100 truncate">
                            {group.displayName}
                          </h4>
                          <span className="text-[10px] text-slate-500 font-mono shrink-0">
                            {formatSafeTime(lastMsg?.createdAt || lastMsg?.date)}
                          </span>
                        </div>
                        <p className={`text-[10px] mt-0.5 truncate font-bold ${group.isTrainerThread ? 'text-indigo-600 dark:text-indigo-400' : 'text-amber-700 dark:text-amber-400'}`}>
                          {group.isTrainerThread ? 'مدرب معتمد' : `طالب: ${group.traineeName}${group.traineeCode ? ` (${group.traineeCode})` : ''}`}
                        </p>
                        <p className="text-[10px] text-slate-600 dark:text-slate-300 mt-1 truncate flex items-center gap-1">
                          {isLastMsgAdmin && (
                            <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5 shrink-0 font-bold">
                              <CheckCheck className="w-3 h-3" />
                              أنت:
                            </span>
                          )}
                          <span className="truncate">{lastMsg?.message || lastMsg?.content || lastMsg?.text || lastMsg?.title || 'رسالة'}</span>
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Active Chat Panel */}
          <div className={`md:col-span-2 bg-white dark:bg-slate-900 rounded-2xl flex flex-col h-full overflow-hidden border border-slate-200 dark:border-slate-800 shadow-md ${activeChatId ? 'flex' : 'hidden md:flex'}`}>
            {activeChat ? (
              <div className="flex flex-col h-full overflow-hidden">
                <div className="p-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => setActiveChatId(null)}
                      className="md:hidden p-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-xs shrink-0 ${activeChat.avatarColor}`}>
                      {String(activeChat.displayName || 'م').substring(0, 2)}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-black text-xs text-slate-900 dark:text-slate-100 truncate">
                        {activeChat.displayName}
                      </h4>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {activeChat.isTrainerThread ? 'محادثة مباشرة مع المدرب' : `الطالب: ${activeChat.traineeName} ${activeChat.traineeCode ? `(${activeChat.traineeCode})` : ''}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {activeChat.phone && (
                      <button
                        type="button"
                        onClick={() => openWhatsApp(activeChat.phone)}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-600 dark:bg-emerald-600/20 dark:hover:bg-emerald-600 text-emerald-700 dark:text-emerald-300 hover:text-white text-[10px] font-bold border border-emerald-300 dark:border-emerald-500/30 cursor-pointer"
                      >
                        <Smartphone className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">واتساب</span>
                      </button>
                    )}
                    {confirmDeleteThreadId === activeChat.threadId ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDeleteThread(activeChat.threadId)}
                          className="px-2 py-1.5 rounded-xl bg-rose-600 text-white text-[10px] font-black cursor-pointer"
                        >
                          تأكيد الحذف
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteThreadId(null)}
                          className="px-2 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-bold cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteThreadId(activeChat.threadId)}
                        className="px-2 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-600 dark:bg-rose-950/40 text-rose-600 hover:text-white dark:text-rose-400 text-[10px] font-bold border border-rose-200 dark:border-rose-900/40 cursor-pointer flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">حذف</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-100/40 dark:bg-slate-900/30">
                  {activeChat.messages.map((msg: any) => {
                    const isAdmin = msg.senderRole === 'admin';
                    return (
                      <div key={msg.id} className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}>
                        <div className={`max-w-[85%] rounded-2xl p-3 shadow-sm border space-y-1 ${
                          isAdmin
                            ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-300 dark:border-amber-500/30 rounded-tr-none'
                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 rounded-tl-none'
                        }`}>
                          <div className="flex items-center justify-between gap-4 border-b border-slate-200/80 dark:border-slate-700/40 pb-1 text-[9px] text-slate-500 dark:text-slate-400 font-bold">
                            <span>
                              {isAdmin
                                ? `الإدارة: ${msg.senderName || 'المركز'}`
                                : msg.senderRole === 'trainer'
                                ? `المدرب: ${msg.senderName || ''}`
                                : msg.senderRole === 'system'
                                ? (msg.sender || 'تقرير تلقائي')
                                : `${msg.portalSource === 'parent' ? 'ولي الأمر' : 'الطالب'}: ${msg.senderName || ''}`}
                            </span>
                            <span className="font-mono">{formatSafeDateTime(msg.createdAt || msg.date)}</span>
                          </div>
                          <p className="text-xs leading-relaxed whitespace-pre-wrap text-slate-900 dark:text-slate-100">
                            {msg.message || msg.content || msg.text || msg.title || ''}
                          </p>
                          {isAdmin && (
                            <div className="flex items-center justify-end text-[9px] text-slate-500 gap-0.5 pt-0.5">
                              {msg.read ? <CheckCheck className="w-3.5 h-3.5 text-cyan-500" /> : <Check className="w-3.5 h-3.5" />}
                              <span>{msg.read ? 'تمت القراءة' : 'تم الإرسال'}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={chatEndRef} />
                </div>

                <div className="p-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 space-y-2">
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {templates.map((tpl, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => applyTemplateToChat(tpl.text)}
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-bold shrink-0 cursor-pointer flex items-center gap-1"
                      >
                        <FileText className="w-3 h-3 text-amber-500" />
                        <span>{tpl.title}</span>
                      </button>
                    ))}
                  </div>
                  <form onSubmit={handleSendChatMessage} className="flex gap-2">
                    <div className="flex-1 flex items-center gap-2 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-1.5 focus-within:border-amber-500">
                      <input
                        type="text"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder={`اكتب ردك لـ ${activeChat.displayName}...`}
                        className="w-full bg-transparent text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
                        disabled={isSendingChat}
                      />
                      {activeChat.phone && (
                        <label className="flex items-center gap-1 text-[9px] font-bold text-emerald-700 dark:text-emerald-400 shrink-0 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={sendWaToo}
                            onChange={(e) => setSendWaToo(e.target.checked)}
                            className="w-3 h-3"
                          />
                          <span>واتساب</span>
                        </label>
                      )}
                    </div>
                    <button
                      type="submit"
                      disabled={isSendingChat || !chatInput.trim()}
                      className="px-4 py-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 rounded-xl font-black text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      <span>إرسال</span>
                    </button>
                  </form>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-3">
                <MessageSquare className="w-12 h-12 text-amber-500/70" />
                <h3 className="font-black text-sm text-slate-900 dark:text-slate-200">اختر محادثة لعرضها والرد عليها</h3>
                <p className="text-xs text-slate-500 max-w-sm">
                  يمكنك مراسلة الطلاب وأولياء الأمور والمدربين من هنا مباشرة، أو فتح تبويب "إرسال جديد" لبدء محادثة جديدة.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: SEND COMPOSER (Student / Parent / Trainer / Group / All) */}
      {activeSubTab === 'send' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-lg space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1">المستلم:</label>
                <select
                  value={selectedTarget}
                  onChange={(e: any) => setSelectedTarget(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-bold"
                >
                  <option value="single">طالب محدد</option>
                  <option value="parent">ولي أمر طالب</option>
                  <option value="trainer">مدرب معتمد (مباشر)</option>
                  <option value="group">مجموعة كاملة</option>
                  <option value="all">جميع الطلاب النشطين</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-800 dark:text-slate-200 mb-1">القناة:</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setChannel('portal')}
                    className={`py-2 rounded-xl font-bold text-xs flex items-center justify-center gap-1 border cursor-pointer ${
                      channel === 'portal'
                        ? 'bg-amber-500 border-amber-400 text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>داخل البوابة</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setChannel('whatsapp')}
                    className={`py-2 rounded-xl font-bold text-xs flex items-center justify-center gap-1 border cursor-pointer ${
                      channel === 'whatsapp'
                        ? 'bg-emerald-600 border-emerald-500 text-white'
                        : 'bg-slate-100 dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>واتساب</span>
                  </button>
                </div>
              </div>
            </div>

            {selectedTarget === 'trainer' && (
              <div>
                <label className="block font-bold text-xs text-slate-800 dark:text-slate-200 mb-1">اختر المدرب:</label>
                <select
                  value={selectedTrainerId}
                  onChange={(e) => setSelectedTrainerId(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 font-bold"
                >
                  {trainers.map((tr) => (
                    <option key={tr.id} value={tr.id}>{tr.name} {tr.code ? `(${tr.code})` : ''}</option>
                  ))}
                </select>
              </div>
            )}

            {(selectedTarget === 'single' || selectedTarget === 'parent') && (
              <div>
                <label className="block font-bold text-xs text-slate-800 dark:text-slate-200 mb-1">اختر الطالب:</label>
                <select
                  value={selectedTraineeId}
                  onChange={(e) => setSelectedTraineeId(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 font-bold"
                >
                  {trainees.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName} — ولي الأمر: {t.parentName || 'غير مسجل'} ({t.code})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {selectedTarget === 'group' && (
              <div>
                <label className="block font-bold text-xs text-slate-800 dark:text-slate-200 mb-1">اختر المجموعة:</label>
                <select
                  value={selectedGroupId}
                  onChange={(e) => setSelectedGroupId(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 font-bold"
                >
                  {buildStructuredGroupOptgroups(groups).map((sec) => (
                    <optgroup key={sec.key} label={`── ${sec.label} ──`}>
                      {sec.groups.map((g) => (
                        <option key={g.id} value={g.id}>{g.name}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
            )}

            <div>
              <textarea
                rows={5}
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="اكتب نص الرسالة هنا..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={isSendingComposer}
                onClick={handleSend}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-black text-xs shadow-md cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{isSendingComposer ? 'جاري الإرسال...' : 'إرسال الآن'}</span>
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-lg space-y-2.5">
            <h3 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-amber-500" />
              <span>قوالب جاهزة</span>
            </h3>
            {templates.map((tpl, idx) => (
              <button
                type="button"
                key={idx}
                onClick={() => applyTemplate(tpl.text)}
                className="w-full text-right p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-amber-500 transition-all cursor-pointer"
              >
                <p className="font-bold text-xs text-slate-900 dark:text-white">{tpl.title}</p>
                <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{tpl.text}</p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
