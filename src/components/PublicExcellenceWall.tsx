import React, { useState, useEffect, useRef } from 'react';
import {
  ThumbsUp,
  MessageCircle,
  Share2,
  Send,
  Award,
  CheckCircle2,
  X,
  Trophy,
  Medal,
  ShieldCheck,
  Palette,
  Camera,
  Home,
  ExternalLink,
  Copy,
  Megaphone,
  UserCheck,
  Edit3,
  Check,
  Star,
  Plus,
  Image as ImageIcon,
  RefreshCw
} from 'lucide-react';
import { getResolvedTraineePhoto, getEffectiveCenterLogo, handleLogoError } from '../utils/centerLogo';
import { getStaffAuthHeaders } from '../utils/authHeaders';

export interface WallPost {
  id: string;
  authorName: string;
  authorRole: 'visitor' | 'student' | 'parent' | 'trainer' | 'admin';
  authorCode?: string;
  authorPhoto?: string;
  type?: 'certificate' | 'ceremony' | 'notice' | 'user_post';
  tag?: string;
  content: string;
  imageUrl?: string;
  certificateData?: {
    id?: string;
    serialNumber?: string;
    verifyUrl?: string;
    issueDate?: string;
    certificateTitle?: string;
    certificateText?: string;
    awardTitle?: string;
    grade?: string;
    traineeName?: string;
    traineeCode?: string;
    traineePhoto?: string;
    courseName?: string;
    trainerName?: string;
    managerName?: string;
    pointsEarned?: number;
  };
  likesCount: number;
  commentsCount: number;
  comments?: Array<{
    id: string;
    authorName: string;
    text: string;
    createdAt: string;
  }>;
  createdAt: string;
}

export interface WallChampion {
  id: string;
  rank: number;
  name: string;
  code: string;
  points: number;
  groupName?: string;
  courseName?: string;
  photoUrl?: string;
  photoDriveFileId?: string;
}

export interface WallProfileSettings {
  coverTheme: string;
  coverImage?: string;
  tagline?: string;
  accentColor?: string;
}

export interface WallUserContext {
  role: 'admin' | 'trainer' | 'student' | 'parent' | 'visitor';
  name: string;
  code?: string;
  photo?: string;
  subtitle?: string;
  points?: number;
  groupName?: string;
}

interface PublicExcellenceWallProps {
  currentUser?: WallUserContext | null;
  mode?: 'public' | 'admin' | 'student' | 'parent' | 'trainer';
  centerName?: string;
  centerLogo?: string;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  onOpenLoginModal?: () => void;
  onBackHome?: () => void;
  onProfileUpdated?: (patch: { photoUrl?: string; coverImage?: string; coverTheme?: string; bio?: string }) => void;
}

const COVER_THEMES: Record<string, { label: string; gradient: string; accent: string; ring: string; button: string }> = {
  emerald: {
    label: 'زمردي',
    gradient: 'from-emerald-700 via-teal-600 to-emerald-900',
    accent: 'text-emerald-600 dark:text-emerald-400',
    ring: 'ring-emerald-500/40',
    button: 'bg-emerald-600 hover:bg-emerald-500 text-white'
  },
  indigo: {
    label: 'ملكي',
    gradient: 'from-indigo-700 via-blue-700 to-slate-900',
    accent: 'text-indigo-600 dark:text-indigo-400',
    ring: 'ring-indigo-500/40',
    button: 'bg-indigo-600 hover:bg-indigo-500 text-white'
  },
  amber: {
    label: 'ذهبي',
    gradient: 'from-amber-500 via-orange-600 to-amber-800',
    accent: 'text-amber-600 dark:text-amber-400',
    ring: 'ring-amber-500/40',
    button: 'bg-amber-500 hover:bg-amber-400 text-slate-950'
  },
  slate: {
    label: 'ليلي',
    gradient: 'from-slate-800 via-slate-900 to-zinc-950',
    accent: 'text-slate-700 dark:text-slate-300',
    ring: 'ring-slate-500/40',
    button: 'bg-slate-800 hover:bg-slate-700 text-white'
  },
  rose: {
    label: 'عنابي',
    gradient: 'from-rose-700 via-pink-700 to-slate-900',
    accent: 'text-rose-600 dark:text-rose-400',
    ring: 'ring-rose-500/40',
    button: 'bg-rose-600 hover:bg-rose-500 text-white'
  }
};

function formatTimeAgo(dateStr: string): string {
  try {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'الآن';
    if (mins < 60) return `منذ ${mins} د`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `منذ ${hours} س`;
    const days = Math.floor(hours / 24);
    if (days === 1) return 'أمس';
    if (days < 7) return `منذ ${days} أيام`;
    return new Date(dateStr).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' });
  } catch {
    return '';
  }
}

const ChampionAvatar: React.FC<{ champion: WallChampion }> = ({ champion }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const photo = getResolvedTraineePhoto(champion);

  if (photo && !imgFailed) {
    return (
      <img
        src={photo}
        alt={champion.name}
        onError={() => setImgFailed(true)}
        className="w-11 h-11 sm:w-12 sm:h-12 rounded-full object-cover border-2 border-white dark:border-slate-800 shadow-sm mx-auto"
      />
    );
  }

  // Sleek Trophy/Medal fallback for ranks 1, 2, 3 when no photo exists
  if (champion.rank === 1) {
    return (
      <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-600 text-slate-950 flex items-center justify-center shadow-md border-2 border-amber-100 mx-auto">
        <Trophy className="w-5 h-5 sm:w-6 sm:h-6" />
      </div>
    );
  }
  if (champion.rank === 2) {
    return (
      <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br from-slate-200 via-slate-300 to-slate-500 text-slate-900 flex items-center justify-center shadow-md border-2 border-white mx-auto">
        <Medal className="w-5 h-5 sm:w-6 sm:h-6" />
      </div>
    );
  }
  return (
    <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br from-orange-300 via-amber-600 to-orange-800 text-white flex items-center justify-center shadow-md border-2 border-orange-200 mx-auto">
      <Medal className="w-5 h-5 sm:w-6 sm:h-6" />
    </div>
  );
};

export const PublicExcellenceWall: React.FC<PublicExcellenceWallProps> = ({
  currentUser,
  mode = 'public',
  centerName: propCenterName,
  centerLogo: propCenterLogo,
  onShowToast,
  onBackHome,
  onProfileUpdated
}) => {
  const [posts, setPosts] = useState<WallPost[]>([]);
  const [champions, setChampions] = useState<WallChampion[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [serverCenterName, setServerCenterName] = useState<string>('النجاح للتدريب والاستشارات');
  const [serverCenterLogo, setServerCenterLogo] = useState<string>('/logo.png');

  // Personal / Center Profile Customization
  const profileStorageKey = `nagah_wall_profile_${mode}_${currentUser?.code || 'main'}`;
  const [wallSettings, setWallSettings] = useState<WallProfileSettings>(() => {
    try {
      const saved = localStorage.getItem(profileStorageKey);
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      coverTheme: mode === 'student' ? 'indigo' : mode === 'trainer' ? 'slate' : mode === 'parent' ? 'amber' : 'emerald',
      coverImage: '',
      tagline: 'معمل ومنصة التدريب وتكنولوجيا المعلومات ICT واللغات'
    };
  });
  const [showCustomizeModal, setShowCustomizeModal] = useState<boolean>(false);
  const [draftTagline, setDraftTagline] = useState<string>(wallSettings.tagline || '');
  const [draftTheme, setDraftTheme] = useState<string>(wallSettings.coverTheme || 'emerald');
  const [draftCoverImg, setDraftCoverImg] = useState<string>(wallSettings.coverImage || '');
  const [localAvatarUrl, setLocalAvatarUrl] = useState<string>(currentUser?.photo || '');
  const [isUploadingAvatar, setIsUploadingAvatar] = useState<boolean>(false);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  // Create Post State
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [postContent, setPostContent] = useState<string>('');
  const [postImage, setPostImage] = useState<string>('');
  const [isCompressingImage, setIsCompressingImage] = useState<boolean>(false);
  const postImageInputRef = useRef<HTMLInputElement>(null);
  const [postAuthorCode, setPostAuthorCode] = useState<string>(currentUser?.code || '');
  const [postAuthorName, setPostAuthorName] = useState<string>(currentUser?.name || '');
  const [postRole, setPostRole] = useState<'admin' | 'trainer' | 'student' | 'parent' | 'visitor'>(
    currentUser?.role || (mode === 'admin' ? 'admin' : mode === 'trainer' ? 'trainer' : mode === 'student' ? 'student' : mode === 'parent' ? 'parent' : 'student')
  );
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Filter state
  const [feedFilter, setFeedFilter] = useState<'all' | 'certificates' | 'posts'>('all');

  // Likes & Comments state
  const [likedPostsMap, setLikedPostsMap] = useState<Record<string, boolean>>({});
  const [expandedCommentsMap, setExpandedCommentsMap] = useState<Record<string, boolean>>({});
  const [commentInputMap, setCommentInputMap] = useState<Record<string, string>>({});

  const effectiveCenterName = propCenterName || serverCenterName || 'النجاح للتدريب والاستشارات';
  const effectiveCenterLogo = getEffectiveCenterLogo(propCenterLogo || serverCenterLogo);
  const theme = COVER_THEMES[wallSettings.coverTheme] || COVER_THEMES.emerald;

  useEffect(() => {
    if (currentUser?.name) setPostAuthorName(currentUser.name);
    if (currentUser?.code) setPostAuthorCode(currentUser.code);
    if (currentUser?.role) setPostRole(currentUser.role);
    if (currentUser?.photo !== undefined) setLocalAvatarUrl(currentUser.photo || '');
  }, [currentUser?.name, currentUser?.code, currentUser?.role, currentUser?.photo]);

  useEffect(() => {
    fetchPosts(false);
  }, []);

  const fetchPosts = async (fresh = false) => {
    try {
      if (fresh) setIsRefreshing(true);
      else setIsLoading(true);
      const res = await fetch(fresh ? '/api/wall/posts?fresh=1' : '/api/wall/posts');
      const data = await res.json();
      if (data.success) {
        if (Array.isArray(data.posts)) setPosts(data.posts);
        if (Array.isArray(data.topChampions)) setChampions(data.topChampions.slice(0, 3));
        if (data.centerName) setServerCenterName(data.centerName);
        if (data.centerLogo) setServerCenterLogo(data.centerLogo);
        if (data.wallSettings) {
          if (mode === 'public' || mode === 'admin') {
            setWallSettings(data.wallSettings);
            setDraftTagline(data.wallSettings.tagline || '');
            setDraftTheme(data.wallSettings.coverTheme || 'emerald');
            setDraftCoverImg(data.wallSettings.coverImage || '');
          } else {
            // In trainer/student/parent portal: keep personal cover if customized, otherwise inherit live center cover
            setWallSettings(prev => {
              const hasPersonalCover = Boolean(prev.coverImage);
              return hasPersonalCover ? prev : { ...prev, ...data.wallSettings };
            });
          }
        }
        // Pull synced avatar from cloud if available
        if (data.profiles) {
          if (mode === 'trainer' && currentUser?.code) {
            // Already resolved per post author and passed via currentUser.photo
          } else if (mode === 'student' && currentUser?.code) {
            const p = data.profiles.trainees?.[String(currentUser.code).toUpperCase()];
            if (p?.photoUrl) setLocalAvatarUrl(p.photoUrl);
            if (p?.coverImage) setWallSettings(prev => ({ ...prev, coverImage: p.coverImage }));
            if (p?.coverTheme) setWallSettings(prev => ({ ...prev, coverTheme: p.coverTheme }));
          }
        }
        if (fresh) {
          onShowToast('تم تحديث النجاح بوك من السحابة', 'success');
        }
      }
    } catch {
      if (fresh) onShowToast('تعذر الاتصال لتحديث المنشورات', 'error');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleSaveProfileCustomization = async () => {
    const updated: WallProfileSettings = {
      coverTheme: draftTheme,
      coverImage: draftCoverImg,
      tagline: draftTagline.trim() || 'معمل ومنصة التدريب وتكنولوجيا المعلومات ICT واللغات',
      accentColor: draftTheme
    };
    setWallSettings(updated);
    try {
      localStorage.setItem(profileStorageKey, JSON.stringify(updated));
    } catch {}

    if (mode === 'admin') {
      try {
        const res = await fetch('/api/wall/settings', {
          method: 'POST',
          headers: getStaffAuthHeaders(true),
          body: JSON.stringify(updated)
        });
        const data = await res.json();
        if (!res.ok) {
          onShowToast(data.error || 'يرجى التأكد من تسجيل دخول الإدارة', 'warning');
          setShowCustomizeModal(false);
          return;
        }
        if (data.wallSettings) setWallSettings(data.wallSettings);
        onShowToast(data.synced ? 'تم حفظ الغلاف ومزامنته على جميع الأجهزة' : 'تم حفظ الغلاف محلياً', 'success');
      } catch {
        onShowToast('تعذر حفظ الغلاف سحابياً', 'warning');
      }
      setShowCustomizeModal(false);
      return;
    }

    if (mode === 'trainer' || mode === 'student' || mode === 'parent') {
      try {
        const res = await fetch('/api/wall/profile-customize', {
          method: 'POST',
          headers: getWallPostHeaders(),
          body: JSON.stringify({
            coverTheme: draftTheme,
            coverImage: draftCoverImg,
            bio: draftTagline.trim()
          })
        });
        const data = await res.json();
        if (res.ok && data.success) {
          if (data.profile?.coverImage !== undefined) {
            setWallSettings(prev => ({ ...prev, coverImage: data.profile.coverImage }));
          }
          onProfileUpdated?.(data.profile || {});
          onShowToast(data.synced ? 'تم حفظ المظهر ومزامنته فوراً' : 'تم الحفظ', 'success');
        } else {
          onShowToast(data.error || 'تم الحفظ محلياً فقط', 'warning');
        }
      } catch {
        onShowToast('تم الحفظ محلياً فقط', 'warning');
      }
    }
    setShowCustomizeModal(false);
  };

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onShowToast('يرجى اختيار ملف صورة فقط', 'warning');
      return;
    }
    setIsUploadingAvatar(true);
    try {
      const compressed = await compressWallImage(file, 512);
      const res = await fetch('/api/wall/profile-customize', {
        method: 'POST',
        headers: getWallPostHeaders(),
        body: JSON.stringify({ photoUrl: compressed })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const savedUrl = data.profile?.photoUrl || compressed;
        setLocalAvatarUrl(savedUrl);
        onProfileUpdated?.({ photoUrl: savedUrl });
        // Update author avatar immediately across visible posts
        setPosts(prev => prev.map(p => {
          const sameUser = (currentUser?.code && p.authorCode === currentUser.code) ||
            (currentUser?.name && p.authorName === currentUser.name);
          return sameUser ? { ...p, authorPhoto: savedUrl } : p;
        }));
        onShowToast(data.synced ? 'تم تحديث صورتك الشخصية ومزامنتها فوراً' : 'تم تحديث صورتك الشخصية', 'success');
      } else {
        onShowToast(data.error || 'تعذر حفظ الصورة الشخصية', 'error');
      }
    } catch (err: any) {
      onShowToast(err?.message || 'تعذر رفع الصورة الشخصية', 'error');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const compressWallImage = (file: File, maxDim = 1080): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('تعذر قراءة الصورة'));
      reader.onload = () => {
        const src = String(reader.result || '');
        const img = new Image();
        img.onerror = () => reject(new Error('ملف الصورة غير صالح'));
        img.onload = () => {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            const ratio = Math.min(maxDim / width, maxDim / height);
            width = Math.max(1, Math.round(width * ratio));
            height = Math.max(1, Math.round(height * ratio));
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) return reject(new Error('تعذر ضغط الصورة'));
          ctx.drawImage(img, 0, 0, width, height);
          let out = canvas.toDataURL('image/jpeg', 0.8);
          if (out.length > 520000) {
            out = canvas.toDataURL('image/jpeg', 0.62);
          }
          if (out.length > 560000) {
            const c2 = document.createElement('canvas');
            c2.width = Math.round(width * 0.75);
            c2.height = Math.round(height * 0.75);
            const ctx2 = c2.getContext('2d');
            if (ctx2) {
              ctx2.drawImage(img, 0, 0, c2.width, c2.height);
              out = c2.toDataURL('image/jpeg', 0.58);
            }
          }
          resolve(out);
        };
        img.src = src;
      };
      reader.readAsDataURL(file);
    });

  const handlePostImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onShowToast('يرجى اختيار ملف صورة فقط', 'warning');
      return;
    }
    setIsCompressingImage(true);
    try {
      const compressed = await compressWallImage(file, 1080);
      setPostImage(compressed);
      setShowCreateModal(true);
    } catch (err: any) {
      onShowToast(err?.message || 'تعذر تجهيز الصورة', 'error');
    } finally {
      setIsCompressingImage(false);
    }
  };

  const handleCoverFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onShowToast('يرجى اختيار صورة صالحة', 'warning');
      return;
    }
    try {
      const compressed = await compressWallImage(file, 1280);
      setDraftCoverImg(compressed);
    } catch {
      onShowToast('تعذر تجهيز صورة الغلاف', 'error');
    }
  };

  const getWallPostHeaders = (): Record<string, string> => {
    if (mode === 'admin' || mode === 'trainer') {
      return getStaffAuthHeaders(true);
    }
    const studentTok = sessionStorage.getItem('nagah_student_portal_token') || localStorage.getItem('nagah_student_portal_token') || '';
    const parentTok = sessionStorage.getItem('nagah_parent_portal_token') || localStorage.getItem('nagah_parent_portal_token') || '';
    const token = mode === 'student' ? studentTok : mode === 'parent' ? parentTok : '';
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    };
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalContent = postContent.trim() || (postImage ? '📸 مشاركة صورة' : '');
    if (!finalContent) {
      onShowToast('اكتب نص المنشور أو اختر صورة أولاً', 'warning');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/wall/posts', {
        method: 'POST',
        headers: getWallPostHeaders(),
        body: JSON.stringify({
          authorCode: postAuthorCode,
          authorName: postAuthorName || (mode === 'admin' ? effectiveCenterName : ''),
          authorPhoto: currentUser?.photo || '',
          authorRole: postRole,
          content: finalContent,
          imageUrl: postImage || undefined
        })
      });
      const data = await res.json();
      if (data.success && data.post) {
        setPosts(prev => [data.post, ...prev]);
        setPostContent('');
        setPostImage('');
        setShowCreateModal(false);
        onShowToast(data.synced ? 'تم النشر والمزامنة السحابية فوراً' : 'تم النشر على النجاح بوك', 'success');
      } else {
        throw new Error(data.error || 'فشل النشر');
      }
    } catch (err: any) {
      onShowToast(err.message || 'تعذر النشر', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLike = async (postId: string) => {
    const alreadyLiked = Boolean(likedPostsMap[postId]);
    setLikedPostsMap(prev => ({ ...prev, [postId]: !alreadyLiked }));
    setPosts(prev =>
      prev.map(p =>
        p.id === postId
          ? { ...p, likesCount: Math.max(0, (p.likesCount || 0) + (alreadyLiked ? -1 : 1)) }
          : p
      )
    );
    try {
      await fetch('/api/wall/like', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId })
      });
    } catch {}
  };

  const handleAddComment = async (postId: string) => {
    const text = (commentInputMap[postId] || '').trim();
    if (!text) return;
    const authorName =
      currentUser?.name ||
      localStorage.getItem('nagah_visitor_name') ||
      (mode === 'admin' ? 'إدارة المركز' : 'متابع');
    setCommentInputMap(prev => ({ ...prev, [postId]: '' }));
    try {
      const res = await fetch('/api/wall/comment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId, authorName, text })
      });
      const data = await res.json();
      const newComment = data.comment || {
        id: `c-${Date.now()}`,
        authorName,
        text,
        createdAt: new Date().toISOString()
      };
      setPosts(prev =>
        prev.map(p =>
          p.id === postId
            ? {
                ...p,
                comments: [...(p.comments || []), newComment],
                commentsCount: (p.commentsCount || 0) + 1
              }
            : p
        )
      );
    } catch {
      onShowToast('تعذر إرسال التعليق', 'error');
    }
  };

  const copyTextSafe = (text: string, label: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text)
        .then(() => onShowToast(label, 'success'))
        .catch(() => {
          try {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
            onShowToast(label, 'success');
          } catch {
            onShowToast('تعذر نسخ الرابط تلقائياً', 'warning');
          }
        });
    } else {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        onShowToast(label, 'success');
      } catch {
        onShowToast('تعذر نسخ الرابط تلقائياً', 'warning');
      }
    }
  };

  const getWallShareUrl = () => {
    const origin = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
      ? 'https://ngah.vercel.app'
      : window.location.origin;
    return `${origin}/`;
  };

  const handleShareUrl = (url: string, label = 'تم نسخ رابط النجاح بوك') => {
    const fullUrl = url.startsWith('http') ? url : `${window.location.origin}${url}`;
    if (navigator.share) {
      navigator.share({ title: `${effectiveCenterName} — النجاح بوك`, url: fullUrl })
        .catch(() => copyTextSafe(fullUrl, label));
    } else {
      copyTextSafe(fullUrl, label);
    }
  };

  const filteredPosts = posts.filter(p => {
    if (feedFilter === 'certificates') return p.type === 'certificate';
    if (feedFilter === 'posts') return p.type !== 'certificate';
    return true;
  });

  const canCustomize = mode === 'admin' || mode === 'student' || mode === 'trainer' || mode === 'parent';
  const profileTitle = mode === 'admin' || mode === 'public'
    ? effectiveCenterName
    : (currentUser?.name || effectiveCenterName);
  const profileSubtitle = mode === 'admin' || mode === 'public'
    ? (wallSettings.tagline || 'معمل ومنصة التدريب وتكنولوجيا المعلومات ICT واللغات')
    : [currentUser?.subtitle, currentUser?.groupName, currentUser?.code].filter(Boolean).join(' · ') || 'عضو في النجاح بوك';
  const profileAvatar = mode === 'admin' || mode === 'public'
    ? effectiveCenterLogo
    : (localAvatarUrl || currentUser?.photo || '');
  const canEditAvatar = mode === 'trainer' || mode === 'student' || mode === 'parent';

  return (
    <div className="w-full max-w-2xl mx-auto space-y-3 pb-6" dir="rtl">
      {/* 1. PROFILE COVER HEADER (Inside Portals & Admin — Facebook-style Personal/Center Page) */}
      {mode !== 'public' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          {/* Cover Area */}
          <div className={`relative h-28 sm:h-36 w-full bg-gradient-to-l ${theme.gradient} overflow-hidden`}>
            {wallSettings.coverImage && (
              <img
                src={wallSettings.coverImage}
                alt="غلاف الصفحة"
                className="w-full h-full object-cover"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />

            {/* Top actions on cover */}
            <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
              {onBackHome ? (
                <button
                  type="button"
                  onClick={onBackHome}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-950/55 hover:bg-slate-950/75 text-white backdrop-blur-md text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Home className="w-3.5 h-3.5" />
                  <span>الرئيسية</span>
                </button>
              ) : <div />}

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleShareUrl(getWallShareUrl(), 'تم نسخ رابط النجاح بوك للمشاركة')}
                  title="مشاركة رابط النجاح بوك"
                  className="px-2.5 py-1.5 rounded-xl bg-slate-950/55 hover:bg-slate-950/75 text-white backdrop-blur-md text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>مشاركة</span>
                </button>

                {canCustomize && (
                  <button
                    type="button"
                    onClick={() => {
                      setDraftTheme(wallSettings.coverTheme);
                      setDraftTagline(wallSettings.tagline || '');
                      setDraftCoverImg(wallSettings.coverImage || '');
                      setShowCustomizeModal(true);
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-950/55 hover:bg-slate-950/75 text-white backdrop-blur-md text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Palette className="w-3.5 h-3.5" />
                    <span>تخصيص</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Avatar & Profile Info Row */}
          <div className="px-3.5 sm:px-5 pb-3.5 flex items-end justify-between gap-3 -mt-9 relative z-10">
            <div className="flex items-end gap-3 min-w-0">
              <div className="relative shrink-0">
                <div className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white dark:bg-slate-900 border-4 border-white dark:border-slate-900 shadow-lg overflow-hidden flex items-center justify-center ring-2 ${theme.ring}`}>
                  {profileAvatar ? (
                    <img
                      src={profileAvatar}
                      alt={profileTitle}
                      onError={handleLogoError}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xl sm:text-2xl font-black text-amber-600 dark:text-amber-400">
                      {profileTitle.charAt(0)}
                    </span>
                  )}
                </div>
                {canEditAvatar && (
                  <>
                    <button
                      type="button"
                      disabled={isUploadingAvatar}
                      onClick={() => avatarInputRef.current?.click()}
                      title="تغيير صورتك الشخصية"
                      className="absolute -bottom-1 -left-1 w-7 h-7 rounded-full bg-slate-900/90 hover:bg-slate-800 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 border-2 border-white dark:border-slate-900 flex items-center justify-center shadow-md cursor-pointer transition-colors disabled:opacity-60"
                    >
                      <Camera className="w-3.5 h-3.5" />
                    </button>
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarFileChange}
                      className="hidden"
                    />
                  </>
                )}
              </div>
              <div className="min-w-0 pb-0.5 pt-10 sm:pt-11">
                <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate flex items-center gap-1.5">
                  <span className="truncate">{profileTitle}</span>
                  {(mode === 'admin' || mode === 'trainer') && (
                    <CheckCircle2 className={`w-4 h-4 shrink-0 ${theme.accent}`} />
                  )}
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {profileSubtitle}
                </p>
              </div>
            </div>

            {typeof currentUser?.points === 'number' && mode === 'student' && (
              <div className="shrink-0 text-center pb-0.5">
                <div className="text-sm font-black font-mono text-amber-600 dark:text-amber-400 leading-tight flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                  <span>{currentUser.points}</span>
                </div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400">نقطة</span>
              </div>
            )}
          </div>
        </div>
      )}

      {mode === 'public' && (
        <div className="flex items-center justify-between gap-2 px-1">
          <span className="text-xs font-black text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
            <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>النجاح بوك</span>
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={isRefreshing}
              onClick={() => fetchPosts(true)}
              title="تحديث المنشورات من السحابة"
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer transition-colors disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => handleShareUrl(getWallShareUrl(), 'تم نسخ رابط النجاح بوك للمشاركة')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors shadow-xs ${theme.button}`}
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>مشاركة</span>
            </button>
          </div>
        </div>
      )}

      {/* 2. TOP 3 HONOR BOARD (EXACTLY 3 — NO HORIZONTAL SCROLL — REAL PHOTOS OR TROPHIES) */}
      {champions.length > 0 && (
        <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3 shadow-xs">
          <div className="flex items-center justify-between mb-2.5 px-0.5">
            <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-500" />
              <span>لوحة الشرف</span>
            </h3>
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              الأوائل
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {champions.slice(0, 3).map((champ) => {
              const rankBg = champ.rank === 1
                ? 'bg-amber-50/80 dark:bg-amber-500/10 border-amber-300/80 dark:border-amber-500/40'
                : champ.rank === 2
                ? 'bg-slate-50 dark:bg-slate-800/70 border-slate-300/80 dark:border-slate-600/60'
                : 'bg-orange-50/70 dark:bg-orange-500/10 border-orange-300/70 dark:border-orange-500/35';
              const rankLabel = champ.rank === 1 ? 'الأول' : champ.rank === 2 ? 'الثاني' : 'الثالث';
              const rankColor = champ.rank === 1
                ? 'text-amber-700 dark:text-amber-400'
                : champ.rank === 2
                ? 'text-slate-600 dark:text-slate-300'
                : 'text-orange-700 dark:text-orange-400';

              return (
                <div
                  key={champ.id || champ.code || champ.rank}
                  className={`rounded-xl border p-2 text-center flex flex-col items-center justify-between gap-1 min-w-0 ${rankBg}`}
                >
                  <span className={`text-[10px] font-black ${rankColor}`}>
                    {rankLabel}
                  </span>
                  <ChampionAvatar champion={champ} />
                  <p className="text-[11px] font-bold text-slate-900 dark:text-white line-clamp-1 w-full px-0.5">
                    {champ.name.split(' ').slice(0, 2).join(' ')}
                  </p>
                  <span className="text-[11px] font-mono font-black text-amber-600 dark:text-amber-400">
                    {champ.points} ★
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. CREATE POST BAR + FILTER TABS */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3 shadow-xs space-y-2.5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden shrink-0 flex items-center justify-center">
            {profileAvatar && mode !== 'public' ? (
              <img src={profileAvatar} alt="" onError={handleLogoError} className="w-full h-full object-cover" />
            ) : (
              <img src={effectiveCenterLogo} alt="" onError={handleLogoError} className="w-full h-full object-contain p-1" />
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="flex-1 text-right px-3.5 py-2 rounded-full bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 text-xs sm:text-sm font-medium transition-colors cursor-pointer truncate"
          >
            {mode === 'admin' ? 'انشر إعلاناً أو تهنئة...' : 'شارك إنجازك أو تهنئتك...'}
          </button>
          <input
            ref={postImageInputRef}
            type="file"
            accept="image/*"
            onChange={handlePostImageChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => postImageInputRef.current?.click()}
            title="إرفاق صورة"
            className="p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 shrink-0 cursor-pointer transition-colors"
          >
            <ImageIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className={`px-3 py-2 rounded-xl text-xs font-black shrink-0 cursor-pointer flex items-center gap-1 ${theme.button}`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>نشر</span>
          </button>
        </div>

        {/* Clean segmented filter + live refresh */}
        <div className="flex items-center gap-1.5">
          <div className="flex-1 flex items-center gap-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl">
            {[
              { id: 'all', label: 'الكل' },
              { id: 'certificates', label: 'الشهادات' },
              { id: 'posts', label: 'المشاركات' }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFeedFilter(tab.id as any)}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  feedFilter === tab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={isRefreshing}
            onClick={() => fetchPosts(true)}
            title="تحديث فوري من السحابة"
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 shrink-0 cursor-pointer transition-colors disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* 4. FEED POSTS */}
      {isLoading ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center text-xs text-slate-500">
          جاري تحميل المنشورات...
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center text-xs text-slate-500">
          لا توجد منشورات في هذا القسم حالياً
        </div>
      ) : (
        <div className="space-y-3">
          {filteredPosts.map(post => {
            const isOfficial = post.authorRole === 'admin';
            const isCert = post.type === 'certificate' && post.certificateData;
            const isLiked = Boolean(likedPostsMap[post.id]);
            const showComments = Boolean(expandedCommentsMap[post.id]);
            const cert = post.certificateData;
            const verifyFullUrl = cert?.verifyUrl
              ? (cert.verifyUrl.startsWith('http') ? cert.verifyUrl : `${window.location.origin}${cert.verifyUrl}`)
              : '';

            return (
              <article
                key={post.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden"
              >
                {/* Post Header */}
                <div className="p-3 sm:p-3.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 overflow-hidden shrink-0 flex items-center justify-center">
                      {isOfficial ? (
                        <img src={effectiveCenterLogo} alt={post.authorName} onError={handleLogoError} className="w-full h-full object-contain p-1" />
                      ) : post.authorPhoto ? (
                        <img src={post.authorPhoto} alt={post.authorName} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-xs font-black text-slate-700 dark:text-slate-200">
                          {(post.authorName || 'ع').charAt(0)}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate">
                        <span className="truncate">{post.authorName}</span>
                        {isOfficial && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                        <span>{formatTimeAgo(post.createdAt)}</span>
                        {post.tag && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{post.tag}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Post Body Text */}
                <div className="px-3 sm:px-3.5 pb-2.5 text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                  {post.content}
                </div>

                {/* Rich Visual Certificate Preview Card (REAL Certificate Layout + Verification Link!) */}
                {isCert && cert && (
                  <div className="px-3 sm:px-3.5 pb-3">
                    <div className="relative rounded-2xl border-[3px] border-amber-500/80 bg-gradient-to-br from-[#fffdf7] via-white to-amber-50/70 dark:from-slate-950 dark:via-slate-900 dark:to-amber-950/20 p-4 sm:p-5 text-center shadow-md overflow-hidden">
                      {/* Ornate inner border */}
                      <div className="absolute inset-2 rounded-xl border border-amber-400/50 pointer-events-none" />

                      <div className="relative z-10 space-y-2">
                        <div className="flex items-center justify-center gap-2">
                          <img
                            src={effectiveCenterLogo}
                            alt={effectiveCenterName}
                            onError={handleLogoError}
                            className="w-9 h-9 object-contain"
                          />
                        </div>
                        <p className="text-[11px] font-black text-amber-700 dark:text-amber-400 tracking-wide">
                          {effectiveCenterName}
                        </p>
                        <h4 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center justify-center gap-1.5">
                          <Award className="w-5 h-5 text-amber-500" />
                          <span>{cert.certificateTitle || 'شهادة تقدير وتفوق'}</span>
                        </h4>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          تُمنح بكل فخر وتقدير إلى
                        </p>
                        <div className="text-base sm:text-xl font-black text-indigo-900 dark:text-amber-300 border-b-2 border-amber-400/60 pb-1 inline-block px-4">
                          {cert.traineeName}
                        </div>
                        <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 max-w-md mx-auto leading-relaxed">
                          {cert.certificateText || 'تقديراً للتفوق والالتزام خلال الدورة التدريبية'}
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] font-bold text-slate-700 dark:text-slate-300 pt-1">
                          <span>الدورة: {cert.courseName}</span>
                          {cert.grade && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-emerald-700 dark:text-emerald-400">التقدير: {cert.grade}</span>
                            </>
                          )}
                          {cert.issueDate && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono">{cert.issueDate}</span>
                            </>
                          )}
                        </div>

                        {/* Official Verification Footer */}
                        <div className="pt-2.5 mt-2 border-t border-amber-200/80 dark:border-amber-500/20 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <div className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-bold">
                            <ShieldCheck className="w-4 h-4" />
                            <span className="font-mono">
                              {cert.serialNumber ? `ID: ${cert.serialNumber}` : 'موثقة'}
                            </span>
                          </div>
                          {verifyFullUrl && (
                            <div className="flex items-center gap-1.5">
                              <a
                                href={cert.verifyUrl}
                                className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1 transition-colors"
                              >
                                <ExternalLink className="w-3 h-3" />
                                <span>التحقق من الشهادة</span>
                              </a>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard?.writeText(verifyFullUrl).catch(() => {});
                                  onShowToast('تم نسخ رابط التوثيق', 'success');
                                }}
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                                title="نسخ رابط التوثيق"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Notice visual highlight */}
                {post.type === 'notice' && (
                  <div className="mx-3 sm:mx-3.5 mb-2.5 px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 flex items-center gap-2 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                    <Megaphone className="w-4 h-4 shrink-0" />
                    <span>إعلان رسمي — {effectiveCenterName}</span>
                  </div>
                )}

                {/* Post Image if attached */}
                {post.imageUrl && (
                  <div className="w-full bg-slate-100 dark:bg-slate-950">
                    <img src={post.imageUrl} alt="" className="w-full max-h-96 object-cover" />
                  </div>
                )}

                {/* Counters */}
                <div className="px-3 sm:px-3.5 py-1.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800/80">
                  <span>{post.likesCount || 0} إعجاب</span>
                  <button
                    type="button"
                    onClick={() => setExpandedCommentsMap(prev => ({ ...prev, [post.id]: !prev[post.id] }))}
                    className="hover:underline cursor-pointer"
                  >
                    {post.commentsCount || 0} تعليق
                  </button>
                </div>

                {/* Action Row (1-word clean buttons) */}
                <div className="grid grid-cols-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => handleLike(post.id)}
                    className={`py-2 flex items-center justify-center gap-1.5 text-xs font-bold transition-colors cursor-pointer ${
                      isLiked
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <ThumbsUp className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                    <span>إعجاب</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpandedCommentsMap(prev => ({ ...prev, [post.id]: !prev[post.id] }))}
                    className="py-2 flex items-center justify-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>تعليق</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleShareUrl(cert?.verifyUrl || '/', 'تم نسخ رابط المنشور')}
                    className="py-2 flex items-center justify-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>مشاركة</span>
                  </button>
                </div>

                {/* Comments Drawer */}
                {showComments && (
                  <div className="px-3 sm:px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    {(post.comments || []).map(c => (
                      <div key={c.id} className="bg-white dark:bg-slate-900 rounded-xl px-3 py-2 border border-slate-200/80 dark:border-slate-800">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-black text-slate-900 dark:text-white">{c.authorName}</span>
                          <span className="text-slate-400">{formatTimeAgo(c.createdAt)}</span>
                        </div>
                        <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5">{c.text}</p>
                      </div>
                    ))}
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="text"
                        placeholder="اكتب تعليقاً..."
                        value={commentInputMap[post.id] || ''}
                        onChange={e => setCommentInputMap(prev => ({ ...prev, [post.id]: e.target.value }))}
                        onKeyDown={e => { if (e.key === 'Enter') handleAddComment(post.id); }}
                        className="flex-1 px-3 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddComment(post.id)}
                        className={`p-2 rounded-full cursor-pointer ${theme.button}`}
                        aria-label="إرسال التعليق"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* CREATE POST MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 bg-slate-950/70 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-2xl space-y-3 relative">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="absolute top-3.5 left-3.5 p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-sm font-black text-slate-900 dark:text-white">منشور جديد</h3>
            <form onSubmit={handleCreatePost} className="space-y-3">
              {!currentUser && (
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="الاسم"
                    value={postAuthorName}
                    onChange={e => setPostAuthorName(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    placeholder="كود الطالب (اختياري)"
                    value={postAuthorCode}
                    onChange={e => setPostAuthorCode(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-white"
                  />
                </div>
              )}
              <textarea
                rows={3}
                placeholder="اكتب مشاركتك أو تهنئتك..."
                value={postContent}
                onChange={e => setPostContent(e.target.value)}
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40 resize-none"
                required={!postImage}
              />

              {/* Attached Image Preview */}
              {postImage && (
                <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
                  <img src={postImage} alt="معاينة الصورة" className="w-full max-h-56 object-contain" />
                  <button
                    type="button"
                    onClick={() => setPostImage('')}
                    className="absolute top-2 left-2 px-2 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer shadow"
                  >
                    <X className="w-3 h-3" />
                    <span>حذف</span>
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isCompressingImage}
                  onClick={() => postImageInputRef.current?.click()}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
                >
                  <ImageIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>{isCompressingImage ? 'جاري التجهيز...' : postImage ? 'تغيير الصورة' : 'رفع صورة'}</span>
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || isCompressingImage}
                  className={`flex-1 py-2.5 rounded-xl font-black text-xs sm:text-sm cursor-pointer disabled:opacity-60 ${theme.button}`}
                >
                  {isSubmitting ? 'جاري النشر...' : 'نشر'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CUSTOMIZE COVER & THEME MODAL */}
      {showCustomizeModal && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 bg-slate-950/70 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-2xl space-y-4 relative">
            <button
              type="button"
              onClick={() => setShowCustomizeModal(false)}
              className="absolute top-3.5 left-3.5 p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
              <Palette className="w-4 h-4 text-amber-500" />
              <span>تخصيص الصفحة</span>
            </h3>

            {/* Preview */}
            <div className={`relative h-24 rounded-xl bg-gradient-to-l ${(COVER_THEMES[draftTheme] || COVER_THEMES.emerald).gradient} overflow-hidden flex items-center justify-center`}>
              {draftCoverImg && (
                <img src={draftCoverImg} alt="" className="w-full h-full object-cover" />
              )}
              <div className="absolute bottom-2 left-2 flex gap-1.5">
                <button
                  type="button"
                  onClick={() => coverInputRef.current?.click()}
                  className="px-2.5 py-1 rounded-lg bg-slate-950/70 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>صورة غلاف</span>
                </button>
                {draftCoverImg && (
                  <button
                    type="button"
                    onClick={() => setDraftCoverImg('')}
                    className="px-2 py-1 rounded-lg bg-rose-600/80 text-white text-[11px] font-bold cursor-pointer"
                  >
                    حذف
                  </button>
                )}
              </div>
              <input ref={coverInputRef} type="file" accept="image/*" onChange={handleCoverFileChange} className="hidden" />
            </div>

            {/* Color picker */}
            <div>
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-2">لون الغلاف</span>
              <div className="grid grid-cols-5 gap-2">
                {Object.entries(COVER_THEMES).map(([key, val]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => { setDraftTheme(key); setDraftCoverImg(''); }}
                    className={`h-10 rounded-xl bg-gradient-to-l ${val.gradient} border-2 flex items-center justify-center cursor-pointer transition-transform ${
                      draftTheme === key && !draftCoverImg ? 'border-white ring-2 ring-amber-500 scale-105' : 'border-transparent'
                    }`}
                    title={val.label}
                  >
                    {draftTheme === key && !draftCoverImg && <Check className="w-4 h-4 text-white" />}
                  </button>
                ))}
              </div>
            </div>

            {/* Tagline edit for admin */}
            {mode === 'admin' && (
              <div>
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">وصف الصفحة</span>
                <input
                  type="text"
                  value={draftTagline}
                  onChange={e => setDraftTagline(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  placeholder="وصف مختصر للمركز"
                />
              </div>
            )}

            <div className="flex items-center gap-2">
              {canEditAvatar && (
                <button
                  type="button"
                  disabled={isUploadingAvatar}
                  onClick={() => avatarInputRef.current?.click()}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{isUploadingAvatar ? 'جاري الرفع...' : 'تغيير صورتي'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleSaveProfileCustomization}
                className={`${canEditAvatar ? 'flex-1' : 'w-full'} py-2.5 rounded-xl font-black text-xs cursor-pointer ${theme.button}`}
              >
                حفظ التخصيص
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
