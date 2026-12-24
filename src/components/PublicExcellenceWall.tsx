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
  Palette,
  Camera,
  Home,
  Megaphone,
  Check,
  Star,
  Plus,
  Image as ImageIcon,
  RefreshCw,
  Film,
  FileText,
  Presentation,
  Loader2,
  Upload,
  MoreHorizontal,
  Edit3,
  Trash2,
  Pin,
  PinOff,
  Bookmark,
  Copy,
  Download,
  AtSign,
  UserPlus,
  ChevronDown,
  Flag
} from 'lucide-react';
import { getResolvedTraineePhoto, getEffectiveCenterLogo, handleLogoError } from '../utils/centerLogo';
import { getStaffAuthHeaders } from '../utils/authHeaders';
import {
  classifyWallFile,
  compressWallImageFile,
  compressWallVideo,
  formatFileSizeLabel,
  generatePdfSlidePreviews,
  generatePptxSlidePreviews,
  uploadWallDataUrlMedia,
  uploadWallMediaFile
} from '../utils/wallAttachmentProcessor';
import {
  addPendingDelete,
  enqueueOutboxPost,
  enqueuePendingComment,
  getOutboxPosts,
  getPendingComments,
  getPendingDeletes,
  getPendingEdits,
  getPendingReactions,
  getSavedWallPostIds,
  getWallMediaObjectUrl,
  loadWallFeedSnapshot,
  mergeWallFeedWithLocalCache,
  recordServerDeletedWallPostIds,
  removeOutboxPost,
  removePendingComment,
  removePendingDelete,
  removePendingEdit,
  removePendingReaction,
  saveWallFeedSnapshot,
  saveWallMediaBlob,
  setPendingEdit,
  setPendingReaction,
  toggleSavedWallPostId
} from '../utils/wallLocalCache';
import { connectLabWebSocket } from '../utils/labRealtimeClient';
import {
  WallCertificateFrame,
  WallDocumentFlipper,
  WallLightboxModal,
  WallLightboxState,
  WallPostAttachment
} from './WallMediaAndCertBlocks';

export interface WallMention {
  id?: string;
  name: string;
  code?: string;
  role?: 'trainer' | 'student' | 'admin' | string;
}

export interface MentionCandidate {
  id: string;
  name: string;
  code?: string;
  role: 'trainer' | 'student' | 'admin';
  photoUrl?: string;
  subtitle?: string;
}

export type WallReactionKey = 'like' | 'love' | 'star' | 'clap' | 'fire';

const WALL_REACTIONS: Array<{ key: WallReactionKey; emoji: string; label: string; colorClass: string; bgClass: string }> = [
  { key: 'like', emoji: '👍', label: 'أعجبني', colorClass: 'text-blue-600 dark:text-blue-400', bgClass: 'bg-blue-50/60 dark:bg-blue-500/10' },
  { key: 'love', emoji: '❤️', label: 'أحببته', colorClass: 'text-rose-600 dark:text-rose-400', bgClass: 'bg-rose-50/60 dark:bg-rose-500/10' },
  { key: 'star', emoji: '🌟', label: 'مبدع', colorClass: 'text-amber-600 dark:text-amber-400', bgClass: 'bg-amber-50/60 dark:bg-amber-500/10' },
  { key: 'clap', emoji: '👏', label: 'أحسنت', colorClass: 'text-emerald-600 dark:text-emerald-400', bgClass: 'bg-emerald-50/60 dark:bg-emerald-500/10' },
  { key: 'fire', emoji: '🔥', label: 'رائع', colorClass: 'text-orange-600 dark:text-orange-400', bgClass: 'bg-orange-50/60 dark:bg-orange-500/10' }
];

export interface WallPost {
  id: string;
  authorId?: string;
  authorName: string;
  authorRole: 'visitor' | 'student' | 'parent' | 'trainer' | 'admin';
  authorCode?: string;
  authorPhoto?: string;
  type?: 'certificate' | 'ceremony' | 'notice' | 'user_post';
  tag?: string;
  pinned?: boolean;
  editedAt?: string;
  localPendingSync?: boolean;
  content: string;
  mentions?: WallMention[];
  imageUrl?: string;
  attachment?: WallPostAttachment;
  certificateData?: {
    id?: string;
    serialNumber?: string;
    certificateNumber?: string;
    verifyUrl?: string;
    issueDate?: string;
    language?: 'ar' | 'en' | string;
    isEnglish?: boolean;
    type?: string;
    certificateType?: string;
    templateTheme?: string;
    customAccentColor?: string;
    certificateTitle?: string;
    certificateTitleEn?: string;
    certificateText?: string;
    customPraise?: string;
    durationText?: string;
    lectureTitle?: string;
    awardTitle?: string;
    grade?: string;
    traineeName?: string;
    traineeCode?: string;
    traineePhoto?: string;
    courseName?: string;
    groupName?: string;
    trainerName?: string;
    managerName?: string;
    logoUrl?: string;
    signatureImageUrl?: string;
    trainerSignatureUrl?: string;
    sealImageUrl?: string;
    centerName?: string;
    pointsEarned?: number;
    starsCount?: number;
  };
  likesCount: number;
  reactions?: Record<string, number>;
  commentsCount: number;
  comments?: Array<{
    id: string;
    authorName: string;
    authorCode?: string;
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
  fullWidth?: boolean;
  refreshSignal?: number;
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

const LocalResilientImg: React.FC<{
  src: string;
  alt: string;
  onClick?: () => void;
  className?: string;
}> = ({ src, alt, onClick, className }) => {
  const [resolvedSrc, setResolvedSrc] = useState(src);
  const triedRef = useRef(false);
  useEffect(() => {
    setResolvedSrc(src);
    triedRef.current = false;
  }, [src]);
  return (
    <img
      src={resolvedSrc}
      alt={alt}
      onClick={onClick}
      onError={async () => {
        if (triedRef.current) return;
        triedRef.current = true;
        const cached = await getWallMediaObjectUrl(src);
        if (cached) setResolvedSrc(cached);
      }}
      className={className}
    />
  );
};

const LocalResilientVideo: React.FC<{
  src: string;
  className?: string;
}> = ({ src, className }) => {
  const [resolvedSrc, setResolvedSrc] = useState(src);
  const triedRef = useRef(false);
  useEffect(() => {
    setResolvedSrc(src);
    triedRef.current = false;
  }, [src]);
  return (
    <video
      src={resolvedSrc}
      controls
      playsInline
      preload="metadata"
      onError={async () => {
        if (triedRef.current) return;
        triedRef.current = true;
        const cached = await getWallMediaObjectUrl(src);
        if (cached) setResolvedSrc(cached);
      }}
      className={className}
    />
  );
};

export const PublicExcellenceWall: React.FC<PublicExcellenceWallProps> = ({
  currentUser,
  mode = 'public',
  centerName: propCenterName,
  centerLogo: propCenterLogo,
  onShowToast,
  onBackHome,
  onProfileUpdated,
  fullWidth = false,
  refreshSignal = 0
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

  // Create Post State (supports Image, Video, PDF, PowerPoint + Ctrl+V Paste + Drag-Drop)
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [postContent, setPostContent] = useState<string>('');
  const [postImage, setPostImage] = useState<string>('');
  const [postAttachment, setPostAttachment] = useState<WallPostAttachment | null>(null);
  const [attachmentBusyLabel, setAttachmentBusyLabel] = useState<string>('');
  const [isDragActive, setIsDragActive] = useState<boolean>(false);
  const postImageInputRef = useRef<HTMLInputElement>(null);
  const postVideoInputRef = useRef<HTMLInputElement>(null);
  const postDocInputRef = useRef<HTMLInputElement>(null);
  const [postAuthorCode, setPostAuthorCode] = useState<string>(currentUser?.code || '');
  const [postAuthorName, setPostAuthorName] = useState<string>(currentUser?.name || '');
  const [postRole, setPostRole] = useState<'admin' | 'trainer' | 'student' | 'parent' | 'visitor'>(
    currentUser?.role || (mode === 'admin' ? 'admin' : mode === 'trainer' ? 'trainer' : mode === 'student' ? 'student' : mode === 'parent' ? 'parent' : 'student')
  );
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Lightbox viewer state
  const [lightbox, setLightbox] = useState<WallLightboxState | null>(null);

  // Filter state
  const [feedFilter, setFeedFilter] = useState<'all' | 'certificates' | 'posts' | 'media' | 'saved'>('all');

  // Likes, Facebook Reactions & Comments state
  const [userReactionsMap, setUserReactionsMap] = useState<Record<string, WallReactionKey>>(() => {
    try {
      const saved = localStorage.getItem('nagah_wall_user_reactions_v1');
      if (saved) return JSON.parse(saved);
    } catch {}
    return {};
  });
  const [reactionTrayPostId, setReactionTrayPostId] = useState<string | null>(null);
  const [expandedCommentsMap, setExpandedCommentsMap] = useState<Record<string, boolean>>({});
  const [commentInputMap, setCommentInputMap] = useState<Record<string, string>>({});

  // Facebook 3-dot Menu, Edit Modal, Saved Bookmarks & @Mentions / Tag People
  const [openMenuPostId, setOpenMenuPostId] = useState<string | null>(null);
  const [confirmDeletePostId, setConfirmDeletePostId] = useState<string | null>(null);
  const [savedPostIds, setSavedPostIds] = useState<string[]>([]);
  const [reportedPostIds, setReportedPostIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('nagah_wall_reported_posts_v1');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const handleReportPost = (postId: string) => {
    setOpenMenuPostId(null);
    setReportedPostIds((prev) => {
      if (prev.includes(postId)) return prev;
      const next = [...prev, postId];
      try {
        localStorage.setItem('nagah_wall_reported_posts_v1', JSON.stringify(next));
      } catch {}
      return next;
    });
    onShowToast('تم إرسال البلاغ للمراجعة', 'info');
  };
  const [editingPost, setEditingPost] = useState<WallPost | null>(null);
  const [editContent, setEditContent] = useState<string>('');
  const [editMentions, setEditMentions] = useState<WallMention[]>([]);
  const [isSavingEdit, setIsSavingEdit] = useState<boolean>(false);

  const [postMentions, setPostMentions] = useState<WallMention[]>([]);
  const [mentionCandidates, setMentionCandidates] = useState<MentionCandidate[]>([]);
  const [mentionAutocomplete, setMentionAutocomplete] = useState<{
    target: 'create' | 'edit';
    query: string;
    startIdx: number;
    endIdx: number;
  } | null>(null);
  const [showTagPickerFor, setShowTagPickerFor] = useState<'create' | 'edit' | null>(null);
  const [tagSearchQuery, setTagSearchQuery] = useState<string>('');
  const createTextareaRef = useRef<HTMLTextAreaElement>(null);
  const editTextareaRef = useRef<HTMLTextAreaElement>(null);
  const isFlushingRef = useRef<boolean>(false);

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
    getSavedWallPostIds().then(setSavedPostIds).catch(() => {});
  }, []);

  useEffect(() => {
    const closeMenus = () => {
      setOpenMenuPostId(null);
      setConfirmDeletePostId(null);
      setReactionTrayPostId(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMenus();
    };
    window.addEventListener('click', closeMenus);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('click', closeMenus);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const loadMentionCandidates = async () => {
    if (mentionCandidates.length > 0) return;
    try {
      const res = await fetch('/api/wall/mention-candidates');
      const data = await res.json();
      if (data?.success && Array.isArray(data.candidates)) {
        setMentionCandidates(data.candidates);
      }
    } catch {}
  };

  useEffect(() => {
    // 1. Instant 0ms local IndexedDB hydration before network finishes
    loadWallFeedSnapshot()
      .then(async (snap) => {
        if (snap.length > 0) {
          const merged = await mergeWallFeedWithLocalCache(null);
          if (merged.length > 0) {
            setPosts(merged);
            setIsLoading(false);
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        fetchPosts(false);
        flushWallOutbox();
      });

    const onOnline = () => {
      flushWallOutbox().then(() => fetchPosts(false));
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, []);

  useEffect(() => {
    if (refreshSignal > 0) {
      fetchPosts(false);
    }
  }, [refreshSignal]);

  useEffect(() => {
    const conn = connectLabWebSocket({
      role: mode === 'admin' || mode === 'trainer' ? 'trainer' : 'student',
      studentCode: currentUser?.code,
      studentName: currentUser?.name,
      onEvent: (event, data) => {
        if (event === 'wall:updated') {
          if (data?.reason === 'delete_post' && data?.postId) {
            recordServerDeletedWallPostIds([String(data.postId)]).catch(() => {});
            setPosts(prev => {
              const next = prev.filter(p => p.id !== String(data.postId));
              saveWallFeedSnapshot(next).catch(() => {});
              return next;
            });
          }
          fetchPosts(false);
        }
      }
    });
    return () => conn.close();
  }, [mode, currentUser?.code, currentUser?.name]);

  const fetchPosts = async (fresh = false) => {
    try {
      if (fresh) setIsRefreshing(true);
      else setIsLoading(prev => prev && posts.length === 0);
      const res = await fetch(fresh ? '/api/wall/posts?fresh=1' : '/api/wall/posts');
      const data = await res.json();
      if (data.success) {
        const deletedIds: string[] = Array.isArray(data.deletedPostIds) ? data.deletedPostIds : [];
        if (Array.isArray(data.posts)) {
          const merged = await mergeWallFeedWithLocalCache(data.posts, deletedIds);
          setPosts(merged);
        }
        if (Array.isArray(data.topChampions)) setChampions(data.topChampions.slice(0, 3));
        if (data.centerName) setServerCenterName(data.centerName);
        if (data.centerLogo) setServerCenterLogo(data.centerLogo);
        if (data.wallSettings) {
          if (mode === 'public' || mode === 'admin') {
            setWallSettings(data.wallSettings);
            setDraftTagline(data.wallSettings.tagline || '');
            setDraftTheme(data.wallSettings.coverTheme || 'emerald');
            setDraftCoverImg(data.wallSettings.coverImage || '');
            try { localStorage.setItem(profileStorageKey, JSON.stringify(data.wallSettings)); } catch {}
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
          onShowToast('تم تحديث النجاح بوك والمزامنة بنجاح', 'success');
        }
      }
    } catch {
      const fallback = await mergeWallFeedWithLocalCache(null).catch(() => []);
      if (fallback.length > 0) setPosts(fallback);
      if (fresh) onShowToast('تم تحميل النسخة المحفوظة على الجهاز لعدم توفر السحابة حالياً', 'warning');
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

    if (mode === 'admin') {
      try {
        const res = await fetch('/api/wall/settings', {
          method: 'POST',
          headers: getStaffAuthHeaders(true),
          body: JSON.stringify(updated)
        });
        const data = await res.json();
        if (!res.ok) {
          onShowToast(data.error || 'تعذر حفظ الغلاف سحابياً — تأكد من تسجيل دخول الإدارة', 'error');
          return;
        }
        const saved = data.wallSettings || updated;
        setWallSettings(saved);
        try { localStorage.setItem(profileStorageKey, JSON.stringify(saved)); } catch {}
        onShowToast(data.synced ? 'تم حفظ الغلاف ومزامنته على جميع الأجهزة والسحابة' : 'تم حفظ الغلاف محلياً فقط — يرجى التحقق من اتصال السحابة', data.synced ? 'success' : 'warning');
      } catch {
        onShowToast('تعذر الاتصال بالسحابة لحفظ الغلاف', 'error');
        return;
      }
      setShowCustomizeModal(false);
      return;
    }

    setWallSettings(updated);
    try {
      localStorage.setItem(profileStorageKey, JSON.stringify(updated));
    } catch {}

    if (mode === 'trainer' || mode === 'student' || mode === 'parent') {
      try {
        if (mode === 'student' && !sessionStorage.getItem('nagah_student_portal_token') && !localStorage.getItem('nagah_student_portal_token') && currentUser?.code) {
          await ensureLabStudentToken(currentUser.code);
        }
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

  const ensureLabStudentToken = async (code: string): Promise<string> => {
    try {
      const existing = sessionStorage.getItem('nagah_student_portal_token') || localStorage.getItem('nagah_student_portal_token') || '';
      if (existing) return existing;
      const devId = localStorage.getItem('nagah_lab_device_id') || 'LAB-WEB';
      const r = await fetch('/api/agent/student-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ codeOrPhone: code, deviceId: devId, deviceName: devId })
      });
      const j = await r.json().catch(() => null);
      if (j?.token) {
        try {
          sessionStorage.setItem('nagah_student_portal_token', j.token);
          localStorage.setItem('nagah_student_portal_token', j.token);
        } catch {}
        return j.token;
      }
    } catch {}
    return '';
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
      if (mode === 'student' && currentUser?.code) {
        await ensureLabStudentToken(currentUser.code);
      }
      let res = await fetch('/api/wall/profile-customize', {
        method: 'POST',
        headers: getWallPostHeaders(),
        body: JSON.stringify({ photoUrl: compressed })
      });
      if (res.status === 401 && mode === 'student' && currentUser?.code) {
        try {
          sessionStorage.removeItem('nagah_student_portal_token');
          localStorage.removeItem('nagah_student_portal_token');
        } catch {}
        const freshTok = await ensureLabStudentToken(currentUser.code);
        if (freshTok) {
          res = await fetch('/api/wall/profile-customize', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${freshTok}`
            },
            body: JSON.stringify({ photoUrl: compressed })
          });
        }
      }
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
    compressWallImageFile(file, maxDim, maxDim <= 600 ? 135_000 : 185_000);

  const processWallAttachedFile = async (file: File) => {
    const kind = classifyWallFile(file);
    if (!kind) {
      onShowToast('نوع الملف غير مدعوم — يُسمح بالصور والفيديو وPDF وPowerPoint فقط', 'warning');
      return;
    }
    if (file.size > 45 * 1024 * 1024) {
      onShowToast('حجم الملف أكبر من 45 ميجابايت', 'warning');
      return;
    }

    setShowCreateModal(true);

    if (kind === 'image') {
      setAttachmentBusyLabel('جاري ضغط ورفع الصورة...');
      try {
        const compressed = await compressWallImage(file, 1180);
        const uploadedUrl = await uploadWallDataUrlMedia(compressed, file.name || 'image.webp');
        await saveWallMediaBlob(uploadedUrl, compressed);
        setPostImage(uploadedUrl);
        setPostAttachment(null);
      } catch (err: any) {
        onShowToast(err?.message || 'تعذر تجهيز الصورة', 'error');
      } finally {
        setAttachmentBusyLabel('');
      }
      return;
    }

    if (kind === 'video') {
      setAttachmentBusyLabel('جاري ضغط الفيديو للحفاظ على الجودة والمساحة...');
      try {
        const compressedVideo = await compressWallVideo(file, (lbl) => setAttachmentBusyLabel(lbl));
        setAttachmentBusyLabel('جاري رفع الفيديو وحفظه محلياً وسحابياً...');
        const uploaded = await uploadWallMediaFile(compressedVideo);
        await saveWallMediaBlob(uploaded.url, compressedVideo);
        setPostImage('');
        setPostAttachment({
          url: uploaded.url,
          mediaType: 'video',
          fileName: uploaded.fileName,
          fileSize: uploaded.fileSize
        });
        const savedRatio = compressedVideo.size < file.size
          ? ` (تم تقليص الحجم إلى ${formatFileSizeLabel(compressedVideo.size)})`
          : '';
        onShowToast(
          uploaded.cloudSaved
            ? `تم رفع الفيديو بنجاح${savedRatio} — أضف وصفاً واضغط نشر`
            : `تم حفظ الفيديو محلياً${savedRatio} — أضف وصفاً واضغط نشر`,
          'success'
        );
      } catch (err: any) {
        onShowToast(err?.message || 'تعذر رفع الفيديو', 'error');
      } finally {
        setAttachmentBusyLabel('');
      }
      return;
    }

    // PDF or PowerPoint: upload file, cache locally in IndexedDB AND render authentic slide previews
    setAttachmentBusyLabel(
      kind === 'ppt' ? 'جاري رفع PowerPoint وتجهيز الشرائح بتصميمها الأصلي...' : 'جاري رفع PDF وتجهيز الصفحات...'
    );
    try {
      const [uploaded, previews] = await Promise.all([
        uploadWallMediaFile(file),
        kind === 'ppt' ? generatePptxSlidePreviews(file, 15) : generatePdfSlidePreviews(file, 15)
      ]);
      await saveWallMediaBlob(uploaded.url, file);
      const rawSlides = Array.isArray(previews.slideImages) ? previews.slideImages : [];
      const uploadedSlides: string[] = [];
      for (let i = 0; i < rawSlides.length; i += 4) {
        const batch = rawSlides.slice(i, i + 4);
        const urls = await Promise.all(
          batch.map(async (s, idx) => {
            const url = await uploadWallDataUrlMedia(s, `slide-${i + idx + 1}.webp`);
            await saveWallMediaBlob(url, s);
            return url;
          })
        );
        uploadedSlides.push(...urls);
      }
      setPostImage('');
      setPostAttachment({
        url: uploaded.url,
        mediaType: kind,
        fileName: uploaded.fileName,
        fileSize: uploaded.fileSize,
        pageCount: previews.pageCount,
        slideImages: uploadedSlides
      });
      onShowToast(
        kind === 'ppt'
          ? `تم تجهيز عرض PowerPoint (${previews.pageCount} شريحة)`
          : `تم تجهيز ملف PDF (${previews.pageCount} صفحة)`,
        'success'
      );
    } catch (err: any) {
      onShowToast(err?.message || 'تعذر تجهيز الملف المرفق', 'error');
    } finally {
      setAttachmentBusyLabel('');
    }
  };

  const handleFileInputSelection = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await processWallAttachedFile(file);
  };

  const extractPastedMediaFile = (dt: DataTransfer | null): File | null => {
    if (!dt) return null;
    if (dt.files && dt.files.length > 0) {
      for (let i = 0; i < dt.files.length; i++) {
        const f = dt.files[i];
        if (classifyWallFile(f)) return f;
      }
    }
    if (dt.items && dt.items.length > 0) {
      for (let i = 0; i < dt.items.length; i++) {
        const item = dt.items[i];
        if (item.kind === 'file') {
          const f = item.getAsFile();
          if (f && classifyWallFile(f)) return f;
        }
      }
    }
    return null;
  };

  const handleWallPaste = (e: React.ClipboardEvent) => {
    const pastedFile = extractPastedMediaFile(e.clipboardData);
    if (!pastedFile) return;
    e.preventDefault();
    void processWallAttachedFile(pastedFile);
  };

  const processFileRef = useRef(processWallAttachedFile);
  processFileRef.current = processWallAttachedFile;

  useEffect(() => {
    const onWindowPaste = (e: ClipboardEvent) => {
      if (e.defaultPrevented) return;
      const pastedFile = extractPastedMediaFile(e.clipboardData);
      if (!pastedFile) return;
      // Only intercept if target isn't another modal outside Nagah Book, or always allow when file is pasted
      e.preventDefault();
      void processFileRef.current(pastedFile);
    };
    window.addEventListener('paste', onWindowPaste);
    return () => window.removeEventListener('paste', onWindowPaste);
  }, []);

  const handleWallDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(false);
    const dropped = extractPastedMediaFile(e.dataTransfer);
    if (dropped) {
      void processWallAttachedFile(dropped);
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
      const compressed = await compressWallImage(file, 1080);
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

  const getAuthHeadersForWallMutation = async (): Promise<Record<string, string>> => {
    if (mode === 'student' && currentUser?.code) {
      const tok = await ensureLabStudentToken(currentUser.code);
      if (tok) {
        return { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` };
      }
    }
    return getWallPostHeaders();
  };

  const flushWallOutbox = async () => {
    if (isFlushingRef.current) return;
    isFlushingRef.current = true;
    try {
      const [outbox, pendingReacts, pendingComments, pendingEdits, pendingDeletes] = await Promise.all([
        getOutboxPosts(),
        getPendingReactions(),
        getPendingComments(),
        getPendingEdits(),
        getPendingDeletes()
      ]);

      for (const item of outbox) {
        try {
          const res = await fetch('/api/wall/posts', {
            method: 'POST',
            headers: await getAuthHeadersForWallMutation(),
            body: JSON.stringify(item.payload)
          });
          const d = await res.json();
          if (res.ok && d?.success && d?.post) {
            if (d.synced) await removeOutboxPost(item.localId);
          }
        } catch {}
      }

      for (const [postId, entry] of Object.entries(pendingReacts)) {
        try {
          const res = await fetch('/api/wall/like', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              postId,
              delta: entry.delta,
              reaction: entry.reaction
            })
          });
          if (res.ok) await removePendingReaction(postId);
        } catch {}
      }

      for (const pc of pendingComments) {
        try {
          const res = await fetch('/api/wall/comment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              postId: pc.postId,
              authorName: pc.comment.authorName,
              authorCode: (pc.comment as any).authorCode,
              text: pc.comment.text
            })
          });
          if (res.ok) await removePendingComment(pc.postId, pc.comment.id);
        } catch {}
      }

      for (const [postId, patch] of Object.entries(pendingEdits)) {
        try {
          const res = await fetch(`/api/wall/posts/${encodeURIComponent(postId)}`, {
            method: 'PATCH',
            headers: await getAuthHeadersForWallMutation(),
            body: JSON.stringify(patch)
          });
          if (res.ok) await removePendingEdit(postId);
        } catch {}
      }

      for (const delId of pendingDeletes) {
        try {
          const res = await fetch(`/api/wall/posts/${encodeURIComponent(delId)}`, {
            method: 'DELETE',
            headers: await getAuthHeadersForWallMutation()
          });
          if (res.ok) await removePendingDelete(delId);
        } catch {}
      }
    } finally {
      isFlushingRef.current = false;
    }
  };

  const handleMentionTextChange = (
    target: 'create' | 'edit',
    val: string,
    caretPos: number | null
  ) => {
    if (target === 'create') setPostContent(val);
    else setEditContent(val);

    const pos = typeof caretPos === 'number' ? caretPos : val.length;
    const beforeCaret = val.slice(0, pos);
    const match = /(^|\s)@([^\s@]{0,24})$/.exec(beforeCaret);
    if (match) {
      loadMentionCandidates();
      const query = match[2] || '';
      const startIdx = beforeCaret.length - query.length - 1;
      setMentionAutocomplete({ target, query, startIdx, endIdx: pos });
    } else if (mentionAutocomplete?.target === target) {
      setMentionAutocomplete(null);
    }
  };

  const addMentionToTarget = (target: 'create' | 'edit', candidate: MentionCandidate, fromAutocomplete = false) => {
    const cleanMention: WallMention = {
      id: candidate.id,
      name: candidate.name,
      code: candidate.code,
      role: candidate.role
    };
    const appendUnique = (prev: WallMention[]) =>
      prev.some(m => (m.code && cleanMention.code && m.code === cleanMention.code) || m.name === cleanMention.name)
        ? prev
        : [...prev, cleanMention];

    if (target === 'create') {
      setPostMentions(appendUnique);
      if (fromAutocomplete && mentionAutocomplete?.target === 'create') {
        const before = postContent.slice(0, mentionAutocomplete.startIdx);
        const after = postContent.slice(mentionAutocomplete.endIdx);
        setPostContent(`${before}@${candidate.name} ${after}`);
      }
      setMentionAutocomplete(null);
      setTimeout(() => createTextareaRef.current?.focus(), 0);
    } else {
      setEditMentions(appendUnique);
      if (fromAutocomplete && mentionAutocomplete?.target === 'edit') {
        const before = editContent.slice(0, mentionAutocomplete.startIdx);
        const after = editContent.slice(mentionAutocomplete.endIdx);
        setEditContent(`${before}@${candidate.name} ${after}`);
      }
      setMentionAutocomplete(null);
      setTimeout(() => editTextareaRef.current?.focus(), 0);
    }
  };

  const filteredMentionMatches = (() => {
    const rawQ = mentionAutocomplete ? mentionAutocomplete.query : tagSearchQuery;
    const q = (rawQ || '').trim().toLowerCase();
    if (!q) return mentionCandidates.slice(0, 8);
    return mentionCandidates
      .filter(c => c.name.toLowerCase().includes(q) || (c.code && c.code.toLowerCase().includes(q)))
      .slice(0, 8);
  })();

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    const fallbackLabel = postAttachment
      ? postAttachment.mediaType === 'video'
        ? `مشاركة فيديو: ${postAttachment.fileName}`
        : postAttachment.mediaType === 'ppt'
        ? `عرض PowerPoint: ${postAttachment.fileName}`
        : `مشاركة ملف PDF: ${postAttachment.fileName}`
      : postImage
      ? 'مشاركة صورة'
      : '';
    const finalContent = postContent.trim() || fallbackLabel;
    if (!finalContent) {
      onShowToast('اكتب نص المنشور أو الصق/ارفع صورة أو فيديو أو ملف أولاً', 'warning');
      return;
    }

    const localId = `local-post-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const payload = {
      clientLocalId: localId,
      authorCode: postAuthorCode,
      authorName: postAuthorName || (mode === 'admin' ? effectiveCenterName : ''),
      authorPhoto: localAvatarUrl || currentUser?.photo || '',
      authorRole: postRole,
      content: finalContent,
      mentions: postMentions.length > 0 ? postMentions : undefined,
      imageUrl: postImage || undefined,
      attachment: postAttachment || undefined
    };
    const optimisticPost: WallPost = {
      id: localId,
      authorName: payload.authorName || 'متدرب',
      authorRole: postRole,
      authorCode: postAuthorCode || undefined,
      authorPhoto: payload.authorPhoto || undefined,
      type: 'user_post',
      tag: postRole === 'admin' ? 'إعلان رسمي' : postRole === 'trainer' ? 'مدرب' : postRole === 'student' ? 'طالب' : 'مشاركة',
      content: finalContent,
      mentions: postMentions.length > 0 ? postMentions : undefined,
      imageUrl: postImage || undefined,
      attachment: postAttachment || undefined,
      likesCount: 0,
      reactions: {},
      commentsCount: 0,
      comments: [],
      localPendingSync: true,
      createdAt: new Date().toISOString()
    };

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/wall/posts', {
        method: 'POST',
        headers: await getAuthHeadersForWallMutation(),
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success && data.post) {
        const created: WallPost = { ...data.post, localPendingSync: !data.synced };
        setPosts(prev => {
          const next = [created, ...prev.filter(p => p.id !== created.id && p.id !== localId)];
          saveWallFeedSnapshot(next).catch(() => {});
          return next;
        });
        if (!data.synced) {
          await enqueueOutboxPost({
            localId,
            serverId: created.id,
            payload,
            postPreview: created,
            createdAt: created.createdAt
          });
        } else {
          await removeOutboxPost(localId);
        }
        setPostContent('');
        setPostMentions([]);
        setPostImage('');
        setPostAttachment(null);
        setShowCreateModal(false);
        setShowTagPickerFor(null);
        onShowToast(
          data.synced ? 'تم النشر والمزامنة السحابية بنجاح' : 'تم الحفظ على الجهاز وجاري المزامنة السحابية',
          'success'
        );
      } else {
        throw new Error(data.error || 'فشل النشر');
      }
    } catch {
      await enqueueOutboxPost({
        localId,
        payload,
        postPreview: optimisticPost,
        createdAt: optimisticPost.createdAt
      });
      setPosts(prev => {
        const next = [optimisticPost, ...prev];
        saveWallFeedSnapshot(next).catch(() => {});
        return next;
      });
      setPostContent('');
      setPostMentions([]);
      setPostImage('');
      setPostAttachment(null);
      setShowCreateModal(false);
      setShowTagPickerFor(null);
      onShowToast('تم حفظ المشروع على الجهاز وسيتم نشره تلقائياً عند توفر الاتصال', 'warning');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReaction = async (postId: string, chosenKey: WallReactionKey = 'like') => {
    const prevKey = userReactionsMap[postId];
    let nextKey: WallReactionKey | undefined;
    let delta = 0;

    if (prevKey === chosenKey) {
      // Remove reaction
      nextKey = undefined;
      delta = -1;
    } else if (prevKey) {
      // Switch reaction emoji without double-counting likesCount
      nextKey = chosenKey;
      delta = 0;
    } else {
      // New reaction
      nextKey = chosenKey;
      delta = 1;
    }

    setReactionTrayPostId(null);
    setUserReactionsMap(prev => {
      const next = { ...prev };
      if (nextKey) next[postId] = nextKey;
      else delete next[postId];
      try { localStorage.setItem('nagah_wall_user_reactions_v1', JSON.stringify(next)); } catch {}
      return next;
    });

    let updatedCount = 0;
    let updatedReactions: Record<string, number> = {};
    setPosts(prev => {
      const next = prev.map(p => {
        if (p.id !== postId) return p;
        const nextLikes = Math.max(0, (p.likesCount || 0) + delta);
        const rx: Record<string, number> = { ...(p.reactions || {}) };
        if (prevKey && prevKey !== chosenKey) {
          rx[prevKey] = Math.max(0, Number(rx[prevKey] || 0) - 1);
        }
        if (delta > 0 || (delta === 0 && nextKey)) {
          rx[chosenKey] = Math.max(1, Number(rx[chosenKey] || 0) + 1);
        } else if (delta < 0) {
          rx[chosenKey] = Math.max(0, Number(rx[chosenKey] || 0) - 1);
        }
        updatedCount = nextLikes;
        updatedReactions = rx;
        return { ...p, likesCount: nextLikes, reactions: rx };
      });
      saveWallFeedSnapshot(next).catch(() => {});
      return next;
    });

    await setPendingReaction({
      postId,
      likesCount: updatedCount,
      delta,
      reaction: chosenKey,
      reactions: updatedReactions,
      updatedAt: Date.now()
    });

    try {
      const res = await fetch('/api/wall/like', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId, delta, reaction: chosenKey, prevReaction: prevKey })
      });
      const data = await res.json();
      if (res.ok && data?.success) {
        await removePendingReaction(postId);
        setPosts(prev => {
          const next = prev.map(p =>
            p.id === postId
              ? {
                  ...p,
                  ...(typeof data.likesCount === 'number' ? { likesCount: Math.max(data.likesCount, updatedCount) } : {}),
                  ...(data.reactions ? { reactions: data.reactions } : {})
                }
              : p
          );
          saveWallFeedSnapshot(next).catch(() => {});
          return next;
        });
      }
    } catch {}
  };

  const handleAddComment = async (postId: string) => {
    const text = (commentInputMap[postId] || '').trim();
    if (!text) return;
    const authorName =
      currentUser?.name ||
      localStorage.getItem('nagah_visitor_name') ||
      (mode === 'admin' ? 'إدارة المركز' : 'متابع');
    const localComment = {
      id: `c-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      authorName,
      ...(currentUser?.code ? { authorCode: currentUser.code } : {}),
      text,
      createdAt: new Date().toISOString()
    };

    setCommentInputMap(prev => ({ ...prev, [postId]: '' }));
    setExpandedCommentsMap(prev => ({ ...prev, [postId]: true }));

    setPosts(prev => {
      const next = prev.map(p =>
        p.id === postId
          ? {
              ...p,
              comments: [...(p.comments || []), localComment],
              commentsCount: (p.comments?.length || p.commentsCount || 0) + 1
            }
          : p
      );
      saveWallFeedSnapshot(next).catch(() => {});
      return next;
    });

    await enqueuePendingComment({ postId, comment: localComment });

    try {
      const res = await fetch('/api/wall/comment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId, authorName, authorCode: currentUser?.code, text })
      });
      const data = await res.json();
      if (res.ok && data?.success && data.comment) {
        await removePendingComment(postId, localComment.id);
        setPosts(prev => {
          const next = prev.map(p =>
            p.id === postId
              ? {
                  ...p,
                  comments: (p.comments || []).map(c => (c.id === localComment.id ? data.comment : c))
                }
              : p
          );
          saveWallFeedSnapshot(next).catch(() => {});
          return next;
        });
      }
    } catch {
      onShowToast('تم حفظ التعليق محلياً وسيتم رفعه تلقائياً', 'warning');
    }
  };

  const canEditOrDeletePost = (post: WallPost): boolean => {
    if (post.type === 'certificate') return false;
    if (mode === 'admin' || mode === 'trainer') return true;
    if (post.localPendingSync) return true;
    const myCode = String(currentUser?.code || '').trim().toUpperCase();
    const postCode = String(post.authorCode || '').trim().toUpperCase();
    if (myCode && postCode && myCode === postCode) return true;
    const norm = (s?: string) => String(s || '').trim().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
    if (norm(currentUser?.name) && norm(post.authorName) && norm(currentUser?.name) === norm(post.authorName)) return true;
    return false;
  };

  const canDeleteComment = (c: { authorName: string; authorCode?: string }, post: WallPost): boolean => {
    if (mode === 'admin' || mode === 'trainer') return true;
    if (canEditOrDeletePost(post)) return true;
    const myCode = String(currentUser?.code || '').trim().toUpperCase();
    if (myCode && c.authorCode && String(c.authorCode).trim().toUpperCase() === myCode) return true;
    if (currentUser?.name && c.authorName && currentUser.name.trim() === c.authorName.trim()) return true;
    return false;
  };

  const handleOpenEditPost = (post: WallPost) => {
    setOpenMenuPostId(null);
    setEditingPost(post);
    setEditContent(post.content || '');
    setEditMentions(Array.isArray(post.mentions) ? post.mentions : []);
    loadMentionCandidates();
  };

  const handleSaveEditPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPost) return;
    const cleanContent = editContent.trim();
    if (!cleanContent && !editingPost.imageUrl && !editingPost.attachment) {
      onShowToast('محتوى المنشور لا يمكن أن يكون فارغاً', 'warning');
      return;
    }
    setIsSavingEdit(true);
    const patch = {
      content: cleanContent,
      mentions: editMentions,
      editedAt: new Date().toISOString()
    };
    const targetId = editingPost.id;

    setPosts(prev => {
      const next = prev.map(p => (p.id === targetId ? { ...p, ...patch } : p));
      saveWallFeedSnapshot(next).catch(() => {});
      return next;
    });
    await setPendingEdit(targetId, { content: cleanContent, mentions: editMentions });

    try {
      const res = await fetch(`/api/wall/posts/${encodeURIComponent(targetId)}`, {
        method: 'PATCH',
        headers: await getAuthHeadersForWallMutation(),
        body: JSON.stringify({ content: cleanContent, mentions: editMentions })
      });
      const data = await res.json();
      if (res.ok && data?.success) {
        await removePendingEdit(targetId);
        if (data.post) {
          setPosts(prev => {
            const next = prev.map(p => (p.id === targetId ? { ...p, ...data.post } : p));
            saveWallFeedSnapshot(next).catch(() => {});
            return next;
          });
        }
        onShowToast('تم تعديل المنشور وحفظه بنجاح', 'success');
      } else {
        onShowToast(data?.error || 'تم التعديل محلياً وجاري المزامنة', 'warning');
      }
    } catch {
      onShowToast('تم حفظ التعديل على الجهاز وسيُرفع عند عودة الاتصال', 'warning');
    } finally {
      setIsSavingEdit(false);
      setEditingPost(null);
      setShowTagPickerFor(null);
    }
  };

  const handleDeletePost = async (post: WallPost) => {
    setOpenMenuPostId(null);
    setConfirmDeletePostId(null);
    const targetId = post.id;

    setPosts(prev => {
      const next = prev.filter(p => p.id !== targetId);
      saveWallFeedSnapshot(next).catch(() => {});
      return next;
    });
    await removeOutboxPost(targetId);
    await addPendingDelete(targetId);
    await recordServerDeletedWallPostIds([targetId]);

    try {
      const res = await fetch(`/api/wall/posts/${encodeURIComponent(targetId)}`, {
        method: 'DELETE',
        headers: await getAuthHeadersForWallMutation()
      });
      const data = await res.json();
      if (res.ok && data?.success) {
        await removePendingDelete(targetId);
        onShowToast('تم حذف المنشور نهائياً من عند الجميع ✅', 'success');
      } else {
        onShowToast(data?.error || 'تعذر الحذف من الخادم — تأكد من الصلاحية', 'warning');
      }
    } catch {
      onShowToast('تم حذف المنشور من جهازك وسيُحذف من السحابة والجميع تلقائياً', 'warning');
    }
  };

  const handleTogglePinPost = async (post: WallPost) => {
    setOpenMenuPostId(null);
    const nextPinned = !post.pinned;
    setPosts(prev => {
      const next = prev
        .map(p => (p.id === post.id ? { ...p, pinned: nextPinned } : p))
        .sort((a, b) => {
          const pinDiff = (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0);
          if (pinDiff !== 0) return pinDiff;
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });
      saveWallFeedSnapshot(next).catch(() => {});
      return next;
    });
    try {
      const res = await fetch(`/api/wall/posts/${encodeURIComponent(post.id)}`, {
        method: 'PATCH',
        headers: await getAuthHeadersForWallMutation(),
        body: JSON.stringify({ pinned: nextPinned })
      });
      if (res.ok) {
        onShowToast(nextPinned ? 'تم تثبيت المنشور في أعلى النجاح بوك' : 'تم إلغاء تثبيت المنشور', 'success');
      }
    } catch {}
  };

  const handleToggleSaveBookmark = async (postId: string) => {
    setOpenMenuPostId(null);
    const next = await toggleSavedWallPostId(postId);
    setSavedPostIds(next);
    const isNowSaved = next.includes(postId);
    onShowToast(isNowSaved ? 'تم حفظ المنشور في المحفوظات' : 'تمت إزالة المنشور من المحفوظات', 'success');
  };

  const handleDeleteComment = async (postId: string, commentId: string) => {
    setPosts(prev => {
      const next = prev.map(p => {
        if (p.id !== postId) return p;
        const filtered = (p.comments || []).filter(c => c.id !== commentId);
        return { ...p, comments: filtered, commentsCount: filtered.length };
      });
      saveWallFeedSnapshot(next).catch(() => {});
      return next;
    });
    await removePendingComment(postId, commentId);
    try {
      await fetch('/api/wall/comment', {
        method: 'DELETE',
        headers: await getAuthHeadersForWallMutation(),
        body: JSON.stringify({ postId, commentId })
      });
    } catch {}
  };

  const renderContentWithMentions = (text: string, mentions?: WallMention[]) => {
    if (!text) return null;
    const mentionNames = Array.isArray(mentions) ? mentions.map(m => m.name).filter(Boolean) : [];
    const tokens = text.split(/(@[^\s\n@]+(?:\s[^\s\n@]+){0,2})/g);
    return tokens.map((part, i) => {
      if (part.startsWith('@') && part.length > 1) {
        const clean = part.slice(1);
        const matchesMention =
          mentionNames.length === 0 ||
          mentionNames.some(mn => clean.startsWith(mn) || mn.startsWith(clean));
        if (matchesMention) {
          return (
            <span
              key={i}
              className="text-blue-600 dark:text-blue-400 font-bold bg-blue-50/70 dark:bg-blue-500/15 px-1 rounded"
            >
              {part}
            </span>
          );
        }
      }
      return <React.Fragment key={i}>{part}</React.Fragment>;
    });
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

  const getWallShareOrigin = () => {
    return window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
      ? 'https://ngah.vercel.app'
      : window.location.origin;
  };

  const getWallShareUrl = () => `${getWallShareOrigin()}/`;

  const getPostShareUrl = (post: WallPost) => {
    const origin = getWallShareOrigin();
    const cert = post.certificateData;
    if (post.type === 'certificate' && cert?.serialNumber) {
      const codeParam = cert.traineeCode ? `?code=${encodeURIComponent(cert.traineeCode)}` : '';
      return `${origin}/share/cert/${encodeURIComponent(cert.serialNumber)}${codeParam}`;
    }
    return `${origin}/share/post/${encodeURIComponent(post.id)}`;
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

  useEffect(() => {
    if (typeof window === 'undefined' || posts.length === 0) return;
    const sharedPostId = new URLSearchParams(window.location.search).get('post');
    if (!sharedPostId) return;
    const el = document.getElementById(`nagah-post-${sharedPostId}`);
    if (el) {
      setTimeout(() => {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 250);
    }
  }, [posts.length]);

  const filteredPosts = posts.filter(p => {
    if (feedFilter === 'certificates') return p.type === 'certificate';
    if (feedFilter === 'posts') return p.type !== 'certificate';
    if (feedFilter === 'media') return Boolean(p.imageUrl || p.attachment);
    if (feedFilter === 'saved') return savedPostIds.includes(p.id);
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

  const totalCertPosts = posts.filter(p => p.type === 'certificate').length;
  const totalMediaPosts = posts.filter(p => Boolean(p.imageUrl || p.attachment)).length;
  const latestCertPosts = posts.filter(p => p.type === 'certificate' && p.certificateData).slice(0, 4);

  const profileHeaderCard = (
    <div className="bg-white dark:bg-slate-900 rounded-2xl lg:rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col">
      {/* Luxury Cover Banner */}
      <div className={`relative h-28 sm:h-32 lg:h-36 w-full bg-gradient-to-l ${theme.gradient} overflow-hidden shrink-0`}>
        {wallSettings.coverImage ? (
          <img
            src={wallSettings.coverImage}
            alt="غلاف بوابة النجاح بوك"
            className="w-full h-full object-cover"
          />
        ) : (
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'radial-gradient(circle at 20% 20%, rgba(251,191,36,0.55), transparent 45%), radial-gradient(circle at 85% 75%, rgba(255,255,255,0.35), transparent 42%)'
            }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
        {/* Champagne Gold Luxury Accent Hairline */}
        <div className="absolute bottom-0 inset-x-0 h-[2px] bg-gradient-to-l from-transparent via-amber-400/80 to-transparent" />

        {/* Top Minimal Action Bar on Cover */}
        <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between gap-2">
          {onBackHome ? (
            <button
              type="button"
              onClick={onBackHome}
              className="px-2.5 py-1.5 rounded-xl bg-slate-950/55 hover:bg-slate-950/80 text-white backdrop-blur-md text-[11px] sm:text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors border border-white/15 whitespace-nowrap"
            >
              <Home className="w-3.5 h-3.5" />
              <span>الرئيسية</span>
            </button>
          ) : (
            <span className="px-2.5 py-1 rounded-xl bg-slate-950/45 text-amber-200 backdrop-blur-md text-[11px] font-black border border-amber-400/30 whitespace-nowrap">
              بوابة النجاح بوك
            </span>
          )}

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleShareUrl(getWallShareUrl(), 'تم نسخ رابط النجاح بوك للمشاركة')}
              title="مشاركة رابط النجاح بوك"
              className="px-2.5 py-1.5 rounded-xl bg-slate-950/55 hover:bg-slate-950/80 text-white backdrop-blur-md text-[11px] sm:text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors border border-white/15 whitespace-nowrap"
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
                className="px-2.5 py-1.5 rounded-xl bg-slate-950/55 hover:bg-slate-950/80 text-white backdrop-blur-md text-[11px] sm:text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors border border-white/15 whitespace-nowrap"
              >
                <Palette className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">تخصيص</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Identity Block */}
      <div className="px-4 pb-4 -mt-9 relative z-10">
        <div className="flex items-end justify-between gap-3">
          <div className="flex items-end gap-3 min-w-0">
            <div className="relative shrink-0">
              <div className={`w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-2xl bg-white dark:bg-slate-900 border-[3px] border-white dark:border-slate-900 shadow-lg overflow-hidden flex items-center justify-center ring-2 ${theme.ring}`}>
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
            <div className="min-w-0 pt-10">
              <h2 className="text-sm sm:text-base xl:text-lg font-black text-slate-900 dark:text-white truncate flex items-center gap-1.5">
                <span className="truncate">{profileTitle}</span>
                {(mode === 'admin' || mode === 'trainer' || mode === 'public') && (
                  <CheckCircle2 className={`w-4 h-4 shrink-0 ${theme.accent}`} />
                )}
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                {profileSubtitle.replace(/\bICT\b/gi, 'تكنولوجيا المعلومات')}
              </p>
            </div>
          </div>

          {typeof currentUser?.points === 'number' && mode === 'student' && (
            <div className="shrink-0 text-center pb-0.5">
              <div className="text-sm font-black font-mono text-amber-600 dark:text-amber-400 leading-tight flex items-center gap-1 tabular-nums">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                <span>{currentUser.points}</span>
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">نقطة</span>
            </div>
          )}
        </div>

        {/* Clean Unboxed Community Stats Strip */}
        <div className="mt-3.5 pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-3 divide-x divide-x-reverse divide-slate-100 dark:divide-slate-800 text-center">
          <div className="px-1">
            <div className="text-sm sm:text-base font-black text-slate-900 dark:text-white tabular-nums">{posts.length}</div>
            <div className="text-[10px] sm:text-[11px] font-bold text-slate-500 dark:text-slate-400">منشور</div>
          </div>
          <div className="px-1">
            <div className="text-sm sm:text-base font-black text-amber-600 dark:text-amber-400 tabular-nums">{totalCertPosts}</div>
            <div className="text-[10px] sm:text-[11px] font-bold text-slate-500 dark:text-slate-400">شهادة موثقة</div>
          </div>
          <div className="px-1">
            <div className="text-sm sm:text-base font-black text-emerald-600 dark:text-emerald-400 tabular-nums">{totalMediaPosts}</div>
            <div className="text-[10px] sm:text-[11px] font-bold text-slate-500 dark:text-slate-400">مشروع وملف</div>
          </div>
        </div>
      </div>
    </div>
  );

  const honorBoardSection = champions.length > 0 ? (
    <section className="bg-white dark:bg-slate-900 rounded-2xl lg:rounded-3xl border border-amber-200/80 dark:border-amber-500/25 p-3.5 sm:p-4 shadow-xs flex flex-col">
      <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100 dark:border-slate-800">
        <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
          <Trophy className="w-4 h-4 sm:w-5 sm:h-5 text-amber-500 shrink-0" />
          <span>منصة أوائل المركز</span>
        </h3>
        <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400">
          الأعلى تميزاً
        </span>
      </div>

      {/* Horizontal Podium on Mobile / Vertical Executive List on Laptop & Wide Desktop Sidebar */}
      <div className="grid grid-cols-3 lg:grid-cols-1 gap-2 sm:gap-2.5">
        {champions.slice(0, 3).map((champ) => {
          const rankSurface = champ.rank === 1
            ? 'bg-gradient-to-b lg:bg-gradient-to-l from-amber-50 via-amber-50/60 to-white dark:from-amber-500/15 dark:to-slate-900 border-amber-300/90 dark:border-amber-500/40'
            : champ.rank === 2
            ? 'bg-slate-50/90 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700/70'
            : 'bg-orange-50/60 dark:bg-orange-500/10 border-orange-200/80 dark:border-orange-500/30';
          const rankLabel = champ.rank === 1 ? 'المركز الأول' : champ.rank === 2 ? 'المركز الثاني' : 'المركز الثالث';
          const rankColor = champ.rank === 1
            ? 'text-amber-700 dark:text-amber-300'
            : champ.rank === 2
            ? 'text-slate-600 dark:text-slate-300'
            : 'text-orange-700 dark:text-orange-300';

          return (
            <div
              key={champ.id || champ.code || champ.rank}
              className={`rounded-xl lg:rounded-2xl border p-2.5 sm:p-3 flex flex-col lg:flex-row items-center lg:justify-between text-center lg:text-right gap-1.5 lg:gap-3 min-w-0 transition-colors ${rankSurface}`}
            >
              <div className="flex flex-col lg:flex-row items-center gap-1.5 lg:gap-2.5 min-w-0">
                <div className="shrink-0">
                  <ChampionAvatar champion={champ} />
                </div>
                <div className="min-w-0">
                  <span className={`block text-[10px] font-black ${rankColor}`}>
                    {rankLabel}
                  </span>
                  <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white line-clamp-1">
                    {champ.name.split(' ').slice(0, 2).join(' ')}
                  </p>
                  {champ.groupName && (
                    <p className="hidden lg:block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {champ.groupName}
                    </p>
                  )}
                </div>
              </div>
              <div className="shrink-0 text-xs sm:text-sm font-mono font-black text-amber-600 dark:text-amber-400 tabular-nums">
                {champ.points} ★
              </div>
            </div>
          );
        })}
      </div>
    </section>
  ) : null;

  const latestCertsSpotlight = latestCertPosts.length > 0 ? (
    <section className="hidden 2xl:flex flex-col bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs space-y-3">
      <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
        <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
          <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>أحدث الشهادات الموثقة</span>
        </h3>
        <button
          type="button"
          onClick={() => setFeedFilter('certificates')}
          className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
        >
          عرض الكل
        </button>
      </div>
      <div className="space-y-2.5">
        {latestCertPosts.map((cp) => (
          <button
            key={cp.id}
            type="button"
            onClick={() => {
              const el = document.getElementById(`nagah-post-${cp.id}`);
              if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
              else setFeedFilter('certificates');
            }}
            className="w-full text-right p-2.5 rounded-xl bg-slate-50/80 hover:bg-emerald-50/60 dark:bg-slate-800/50 dark:hover:bg-emerald-500/10 border border-slate-200/70 dark:border-slate-800 transition-colors cursor-pointer flex items-center gap-2.5"
          >
            <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
              <Medal className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-black text-slate-900 dark:text-white truncate">
                {cp.certificateData?.traineeName || cp.authorName}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {cp.certificateData?.courseName || cp.certificateData?.awardTitle || 'شهادة تقدير معتمدة'}
              </div>
            </div>
          </button>
        ))}
      </div>
    </section>
  ) : null;

  const composerAndFilterBlock = (
    <div className="bg-white dark:bg-slate-900 rounded-2xl lg:rounded-3xl border border-slate-200/90 dark:border-slate-800 p-3 sm:p-4 shadow-xs space-y-3">
      <div className="flex items-center gap-2 sm:gap-2.5">
        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden shrink-0 flex items-center justify-center">
          {profileAvatar && mode !== 'public' ? (
            <img src={profileAvatar} alt="" onError={handleLogoError} className="w-full h-full object-cover" />
          ) : (
            <img src={effectiveCenterLogo} alt="" onError={handleLogoError} className="w-full h-full object-contain p-1" />
          )}
        </div>
        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="flex-1 min-w-0 text-right px-3.5 sm:px-4 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 text-xs sm:text-sm font-medium transition-colors cursor-pointer truncate"
        >
          {mode === 'admin'
            ? 'اكتب إعلاناً أو شارك إنجازاً جديداً...'
            : 'شارك مشروعك أو إنجازك في النجاح بوك...'}
        </button>
        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className={`px-3.5 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black shrink-0 cursor-pointer flex items-center gap-1.5 whitespace-nowrap shadow-xs ${theme.button}`}
        >
          <Plus className="w-4 h-4" />
          <span>نشر</span>
        </button>
      </div>

      {/* Quick Media Bar */}
      <div className="grid grid-cols-3 gap-1.5 sm:gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
        <button
          type="button"
          onClick={() => postImageInputRef.current?.click()}
          className="py-2 px-2 rounded-xl bg-emerald-50/80 hover:bg-emerald-100 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
        >
          <ImageIcon className="w-4 h-4 shrink-0" />
          <span>صورة</span>
        </button>
        <button
          type="button"
          onClick={() => postVideoInputRef.current?.click()}
          className="py-2 px-2 rounded-xl bg-sky-50/80 hover:bg-sky-100 dark:bg-sky-500/10 dark:hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
        >
          <Film className="w-4 h-4 shrink-0" />
          <span>فيديو</span>
        </button>
        <button
          type="button"
          onClick={() => postDocInputRef.current?.click()}
          className="py-2 px-2 rounded-xl bg-amber-50/80 hover:bg-amber-100 dark:bg-amber-500/10 dark:hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
        >
          <Presentation className="w-4 h-4 shrink-0" />
          <span>ملف / عرض</span>
        </button>
      </div>

      {/* Clean Segmented Filter Bar */}
      <div className="flex items-center gap-2">
        <div className="flex-1 grid grid-cols-4 gap-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl">
          {[
            { id: 'all', label: `الكل (${posts.length})` },
            { id: 'certificates', label: `الشهادات (${totalCertPosts})` },
            { id: 'media', label: 'المشاريع' },
            { id: savedPostIds.length > 0 ? 'saved' : 'posts', label: savedPostIds.length > 0 ? `المحفوظات (${savedPostIds.length})` : 'المشاركات' }
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFeedFilter(tab.id as any)}
              className={`py-1.5 px-1.5 sm:px-2.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all cursor-pointer truncate ${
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
          title="تحديث المنشورات"
          className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 shrink-0 cursor-pointer transition-colors disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
        </button>
      </div>
    </div>
  );

  return (
    <div
      onPaste={handleWallPaste}
      onDragOver={(e) => {
        e.preventDefault();
        if (!isDragActive) setIsDragActive(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setIsDragActive(false);
        }
      }}
      onDrop={handleWallDrop}
      className={`w-full ${fullWidth ? 'max-w-[1440px] mx-auto' : 'max-w-2xl mx-auto'} pb-8 relative`}
      dir="rtl"
    >
      {/* Hidden File Pickers for Image / Video / Document */}
      <input
        ref={postImageInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileInputSelection}
        className="hidden"
      />
      <input
        ref={postVideoInputRef}
        type="file"
        accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
        onChange={handleFileInputSelection}
        className="hidden"
      />
      <input
        ref={postDocInputRef}
        type="file"
        accept=".pdf,.ppt,.pptx,.ppsx,application/pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation"
        onChange={handleFileInputSelection}
        className="hidden"
      />

      {/* Subtle Drag-Drop Overlay */}
      {isDragActive && (
        <div className="fixed inset-0 z-[110] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-6 pointer-events-none">
          <div className="bg-white dark:bg-slate-900 border-2 border-dashed border-emerald-500 rounded-3xl px-8 py-10 text-center space-y-2 shadow-2xl max-w-md w-full">
            <Upload className="w-10 h-10 text-emerald-500 mx-auto" />
            <p className="text-base font-black text-slate-900 dark:text-white">
              أفلت الملف لنشره على النجاح بوك
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              صورة · فيديو · مستند · عرض تقديمي
            </p>
          </div>
        </div>
      )}

      {/* 3-SCREEN ADAPTIVE PORTAL GRID:
          - Mobile (< lg): Clean stacked single-column flow
          - 14" Laptop (lg..xl): 2-column executive layout (Right 4-col sticky Profile + Podium | Left 8-col Composer + Feed)
          - 19"-24" Wide Desktop (2xl+): 3-column luxury magazine portal (Right 3-col Profile | Center 6-col Feed | Left 3-col Honor Podium + Latest Certs) */}
      <div className={fullWidth ? 'grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 2xl:gap-6 items-start' : 'space-y-4'}>
        {/* RIGHT COLUMN (Identity & On-Laptop Honor Podium) */}
        <aside className={fullWidth ? 'lg:col-span-4 2xl:col-span-3 space-y-4 lg:sticky lg:top-4' : 'space-y-4'}>
          {profileHeaderCard}
          {/* On Mobile & 14" Laptop, Honor Podium sits cleanly right here; on 2xl Desktop it moves to the dedicated Left Column */}
          {honorBoardSection && (
            <div className={fullWidth ? '2xl:hidden' : ''}>
              {honorBoardSection}
            </div>
          )}
        </aside>

        {/* CENTER / MAIN EDITORIAL FEED COLUMN */}
        <div className={fullWidth ? 'lg:col-span-8 2xl:col-span-6 space-y-4 min-w-0' : 'space-y-4 min-w-0'}>
          {composerAndFilterBlock}

          {isLoading ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center text-xs text-slate-500">
              جاري تحميل المنشورات والشهادات...
            </div>
          ) : filteredPosts.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center text-xs text-slate-500">
              لا توجد منشورات في هذا القسم حالياً
            </div>
          ) : (() => {
        const renderPostCard = (post: WallPost) => {
          const isOfficial = post.authorRole === 'admin';
          const isCert = post.type === 'certificate' && post.certificateData;
          const userReaction = userReactionsMap[post.id];
          const activeReactionMeta = WALL_REACTIONS.find(r => r.key === userReaction);
          const showComments = Boolean(expandedCommentsMap[post.id]);
          const cert = post.certificateData;
          const verifyFullUrl = cert?.verifyUrl
            ? (cert.verifyUrl.startsWith('http') ? cert.verifyUrl : `${window.location.origin}${cert.verifyUrl}`)
            : '';
          const isEnCert = Boolean(cert && (cert.isEnglish || cert.language === 'en'));
          const isSaved = savedPostIds.includes(post.id);
          const canManage = canEditOrDeletePost(post);
          const canPin = (mode === 'admin' || mode === 'trainer') && post.type !== 'certificate';
          const downloadableUrl = post.attachment?.url || post.imageUrl;
          const activeReactionSummary = WALL_REACTIONS.filter(r => (post.reactions?.[r.key] || 0) > 0);

          return (
            <article
              key={post.id}
              id={`nagah-post-${post.id}`}
              className={`bg-white dark:bg-slate-900 rounded-2xl border shadow-xs flex flex-col relative ${
                post.pinned
                  ? 'border-amber-300 dark:border-amber-500/40 ring-1 ring-amber-400/20'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              {/* Pinned Banner */}
              {post.pinned && (
                <div className="px-4 py-1.5 bg-amber-50/90 dark:bg-amber-500/10 border-b border-amber-200/70 dark:border-amber-500/20 rounded-t-2xl flex items-center gap-1.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                  <Pin className="w-3.5 h-3.5 shrink-0" />
                  <span>منشور مثبت في أعلى النجاح بوك</span>
                </div>
              )}

              {/* Post Header + Facebook 3-Dots Menu */}
              <div className="px-4 py-3 flex items-start justify-between gap-2 relative">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 overflow-hidden shrink-0 flex items-center justify-center">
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
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-sm font-black text-slate-900 dark:text-white leading-snug">
                      <span className="truncate">{post.authorName}</span>
                      {isOfficial && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                      {Array.isArray(post.mentions) && post.mentions.length > 0 && (
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          — مع{' '}
                          {post.mentions.map((m, mIdx) => (
                            <React.Fragment key={`${m.name}-${mIdx}`}>
                              {mIdx > 0 && <span className="text-slate-400">، </span>}
                              <span className="font-bold text-blue-600 dark:text-blue-400">{m.name}</span>
                            </React.Fragment>
                          ))}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      <span>{formatTimeAgo(post.createdAt)}</span>
                      {post.editedAt && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>تم التعديل</span>
                        </>
                      )}
                      {post.tag && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{post.tag}</span>
                        </>
                      )}
                      {post.authorCode && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{post.authorCode}</span>
                        </>
                      )}
                      {isSaved && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-600 dark:text-amber-400 font-bold">محفوظ</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Facebook-style 3-dot Menu Button */}
                <div className="relative shrink-0" onClick={e => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDeletePostId(null);
                      setOpenMenuPostId(prev => (prev === post.id ? null : post.id));
                    }}
                    aria-label="خيارات المنشور"
                    className="w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <MoreHorizontal className="w-5 h-5" />
                  </button>

                  {openMenuPostId === post.id && (
                    <div className="absolute left-0 top-9 z-40 w-56 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl p-1.5 space-y-0.5 text-xs">
                      {canPin && (
                        <button
                          type="button"
                          onClick={() => handleTogglePinPost(post)}
                          className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 font-bold flex items-center gap-2.5 cursor-pointer text-right"
                        >
                          {post.pinned ? <PinOff className="w-4 h-4 text-amber-500 shrink-0" /> : <Pin className="w-4 h-4 text-amber-500 shrink-0" />}
                          <span>{post.pinned ? 'إلغاء تثبيت المنشور' : 'تثبيت في الأعلى'}</span>
                        </button>
                      )}

                      {canManage && (
                        <button
                          type="button"
                          onClick={() => handleOpenEditPost(post)}
                          className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 font-bold flex items-center gap-2.5 cursor-pointer text-right"
                        >
                          <Edit3 className="w-4 h-4 text-blue-500 shrink-0" />
                          <span>تعديل المنشور</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleToggleSaveBookmark(post.id)}
                        className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 font-bold flex items-center gap-2.5 cursor-pointer text-right"
                      >
                        <Bookmark className={`w-4 h-4 shrink-0 ${isSaved ? 'fill-amber-500 text-amber-500' : 'text-slate-500'}`} />
                        <span>{isSaved ? 'إزالة من المحفوظات' : 'حفظ المنشور'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenuPostId(null);
                          copyTextSafe(
                            getPostShareUrl(post),
                            'تم نسخ رابط المنشور مع المعاينة'
                          );
                        }}
                        className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 font-bold flex items-center gap-2.5 cursor-pointer text-right"
                      >
                        <Copy className="w-4 h-4 text-slate-500 shrink-0" />
                        <span>نسخ رابط المنشور</span>
                      </button>

                      {downloadableUrl && (
                        <a
                          href={downloadableUrl}
                          download={post.attachment?.fileName || `nagah-${post.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setOpenMenuPostId(null)}
                          className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 font-bold flex items-center gap-2.5 text-right"
                        >
                          <Download className="w-4 h-4 text-emerald-500 shrink-0" />
                          <span>تحميل المرفق</span>
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => handleReportPost(post.id)}
                        className="w-full px-3 py-2 rounded-xl hover:bg-amber-50 dark:hover:bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold flex items-center gap-2.5 cursor-pointer text-right"
                      >
                        <Flag className="w-4 h-4 shrink-0" />
                        <span>{reportedPostIds.includes(post.id) ? 'تم الإبلاغ' : 'إبلاغ'}</span>
                      </button>

                      {canManage && (
                        <div className="pt-1 mt-1 border-t border-slate-100 dark:border-slate-800">
                          {confirmDeletePostId === post.id ? (
                            <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-500/15 space-y-2">
                              <p className="text-[11px] font-black text-rose-700 dark:text-rose-300">
                                {(mode === 'admin' || mode === 'trainer') ? 'حذف هذا المنشور نهائياً من عند الجميع؟' : 'تأكيد حذف منشورك نهائياً؟'}
                              </p>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleDeletePost(post)}
                                  className="flex-1 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-black cursor-pointer"
                                >
                                  حذف نهائي
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeletePostId(null)}
                                  className="flex-1 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold cursor-pointer"
                                >
                                  إلغاء
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeletePostId(post.id)}
                              className="w-full px-3 py-2 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-500/15 text-rose-600 dark:text-rose-400 font-bold flex items-center gap-2.5 cursor-pointer text-right"
                            >
                              <Trash2 className="w-4 h-4 shrink-0" />
                              <span>{(mode === 'admin' || mode === 'trainer') ? 'حذف المنشور من عند الجميع' : 'حذف المنشور'}</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Post Body Text with Mention Highlighting */}
              {post.content && (
                <div
                  dir={isEnCert ? 'ltr' : 'rtl'}
                  className={`px-4 pb-3 text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-line ${isEnCert ? 'text-left' : 'text-right'}`}
                >
                  {isEnCert ? post.content : renderContentWithMentions(post.content, post.mentions)}
                </div>
              )}

              {/* EXACT Bilingual Issued Certificate Renderer */}
              {isCert && cert && (
                <WallCertificateFrame
                  cert={{
                    ...cert,
                    traineeName: cert.traineeName || 'المتدرب المتميز',
                    logoUrl: cert.logoUrl || effectiveCenterLogo,
                    centerName: cert.centerName || effectiveCenterName
                  }}
                  effectiveCenterLogo={effectiveCenterLogo}
                  effectiveCenterName={effectiveCenterName}
                  verifyFullUrl={verifyFullUrl}
                  onExpand={(srcDoc) =>
                    setLightbox({
                      kind: 'certificate',
                      title: isEnCert
                        ? `${cert.certificateTitleEn || 'Certificate'} — ${cert.traineeName}`
                        : `${cert.certificateTitle || 'شهادة تقدير'} — ${cert.traineeName}`,
                      certificateHtml: srcDoc,
                      verifyUrl: cert.verifyUrl
                    })
                  }
                  onCopyVerify={(url) => copyTextSafe(url, isEnCert ? 'Verification link copied' : 'تم نسخ رابط التوثيق')}
                />
              )}

              {/* Notice visual highlight */}
              {post.type === 'notice' && (
                <div className="mx-4 mb-3 px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
                  <Megaphone className="w-4 h-4 shrink-0" />
                  <span>إعلان رسمي — {effectiveCenterName}</span>
                </div>
              )}

              {/* Video Attachment (Uniform 16:10 frame + IndexedDB Local Cache fallback) */}
              {post.attachment?.mediaType === 'video' && post.attachment.url && (
                <div className="border-t border-slate-100 dark:border-slate-800 bg-black">
                  <div className="w-full aspect-[16/10] bg-black flex items-center justify-center overflow-hidden">
                    <LocalResilientVideo
                      src={post.attachment.url}
                      className="w-full h-full object-contain block"
                    />
                  </div>
                  <div className="px-4 py-2 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="font-bold text-slate-700 dark:text-slate-200 truncate">{post.attachment.fileName}</span>
                    {post.attachment.fileSize ? (
                      <span className="font-mono shrink-0" dir="ltr">{formatFileSizeLabel(post.attachment.fileSize)}</span>
                    ) : null}
                  </div>
                </div>
              )}

              {/* Facebook-Style PDF / PowerPoint Cover & Slide Flipper */}
              {(post.attachment?.mediaType === 'pdf' || post.attachment?.mediaType === 'ppt') && (
                <WallDocumentFlipper
                  attachment={post.attachment}
                  onExpand={(slideIdx, resolvedAtt) =>
                    setLightbox({
                      kind: 'document',
                      title: post.attachment!.fileName,
                      attachment: resolvedAtt || post.attachment,
                      initialSlideIndex: slideIdx
                    })
                  }
                />
              )}

              {/* Post Image if attached — crisp framing + IndexedDB fallback + click-to-zoom */}
              {(post.imageUrl || (post.attachment?.mediaType === 'image' && post.attachment.url)) && (
                <div className="w-full bg-slate-100 dark:bg-slate-950 border-t border-slate-100 dark:border-slate-800/70 flex items-center justify-center overflow-hidden">
                  <LocalResilientImg
                    src={post.imageUrl || post.attachment?.url || ''}
                    alt={post.authorName}
                    onClick={() =>
                      setLightbox({
                        kind: 'image',
                        title: post.authorName,
                        imageUrl: post.imageUrl || post.attachment?.url
                      })
                    }
                    className="w-full max-h-[420px] object-contain mx-auto block cursor-zoom-in"
                  />
                </div>
              )}

              {/* Counters & Facebook Reactions Summary */}
              <div className="px-4 py-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800/80">
                <div className="flex items-center gap-1.5 min-w-0">
                  {activeReactionSummary.length > 0 ? (
                    <span className="inline-flex items-center -space-x-1 space-x-reverse">
                      {activeReactionSummary.slice(0, 3).map(rx => (
                        <span key={rx.key} title={`${rx.label}: ${post.reactions?.[rx.key]}`} className="text-xs leading-none">
                          {rx.emoji}
                        </span>
                      ))}
                    </span>
                  ) : (
                    <span className="text-xs leading-none">👍</span>
                  )}
                  <span className="tabular-nums font-semibold">
                    {post.likesCount || 0} {activeReactionSummary.length > 0 ? 'تفاعل' : 'إعجاب'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setExpandedCommentsMap(prev => ({ ...prev, [post.id]: !prev[post.id] }))}
                  className="hover:underline cursor-pointer tabular-nums"
                >
                  {post.commentsCount || 0} تعليق
                </button>
              </div>

              {/* Action Row (with Facebook Reaction Bar Picker) */}
              <div className="grid grid-cols-3 border-t border-slate-100 dark:border-slate-800 relative">
                <div
                  className="relative flex"
                  onMouseEnter={() => setReactionTrayPostId(post.id)}
                  onMouseLeave={() => setReactionTrayPostId(prev => (prev === post.id ? null : prev))}
                  onClick={e => e.stopPropagation()}
                >
                  {reactionTrayPostId === post.id && (
                    <div className="absolute bottom-full right-1 mb-1 z-30 flex items-center gap-1 px-2 py-1.5 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xl">
                      {WALL_REACTIONS.map(rx => (
                        <button
                          key={rx.key}
                          type="button"
                          onClick={() => handleReaction(post.id, rx.key)}
                          title={rx.label}
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-lg hover:scale-125 transition-transform cursor-pointer ${
                            userReaction === rx.key ? 'bg-slate-100 dark:bg-slate-700 ring-2 ring-amber-400' : ''
                          }`}
                        >
                          {rx.emoji}
                        </button>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => handleReaction(post.id, userReaction || 'like')}
                    className={`flex-1 py-2.5 flex items-center justify-center gap-1.5 text-xs font-bold transition-colors cursor-pointer ${
                      activeReactionMeta
                        ? `${activeReactionMeta.colorClass} ${activeReactionMeta.bgClass}`
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    {activeReactionMeta ? (
                      <>
                        <span className="text-sm leading-none">{activeReactionMeta.emoji}</span>
                        <span>{activeReactionMeta.label}</span>
                      </>
                    ) : (
                      <>
                        <ThumbsUp className="w-4 h-4" />
                        <span>إعجاب</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setReactionTrayPostId(prev => (prev === post.id ? null : post.id))}
                    aria-label="اختيار تفاعل"
                    title="تفاعلات إضافية"
                    className="px-1.5 py-2.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setExpandedCommentsMap(prev => ({ ...prev, [post.id]: !prev[post.id] }))}
                  className="py-2.5 flex items-center justify-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>تعليق</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleShareUrl(getPostShareUrl(post), 'تم نسخ رابط المنشور مع صورة المعاينة')}
                  className="py-2.5 flex items-center justify-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  <span>مشاركة</span>
                </button>
              </div>

              {/* Formatted Comments & Composer */}
              <div className="px-4 py-3 bg-slate-50/90 dark:bg-slate-950/60 border-t border-slate-100 dark:border-slate-800 rounded-b-2xl space-y-2.5">
                {Array.isArray(post.comments) && post.comments.length > 0 && (
                  <div className="space-y-2">
                    {post.comments.length > 3 && !showComments && (
                      <button
                        type="button"
                        onClick={() => setExpandedCommentsMap(prev => ({ ...prev, [post.id]: true }))}
                        className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        عرض جميع التعليقات ({post.comments.length})
                      </button>
                    )}
                    {(showComments ? post.comments : post.comments.slice(-3)).map(c => (
                      <div key={c.id} className="flex items-start gap-2.5 group">
                        <div className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center text-[11px] font-black shrink-0 mt-0.5">
                          {(c.authorName || 'ع').charAt(0)}
                        </div>
                        <div className="flex-1 min-w-0 bg-white dark:bg-slate-900 rounded-2xl px-3.5 py-2 border border-slate-200/80 dark:border-slate-800 shadow-2xs">
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-black text-slate-900 dark:text-white truncate">{c.authorName}</span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="text-slate-400">{formatTimeAgo(c.createdAt)}</span>
                              {canDeleteComment(c, post) && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteComment(post.id, c.id)}
                                  title="حذف التعليق"
                                  className="text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                          <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 leading-relaxed whitespace-pre-line break-words">{c.text}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex items-center gap-2 pt-0.5">
                  <input
                    type="text"
                    placeholder="اكتب تعليقاً..."
                    value={commentInputMap[post.id] || ''}
                    onChange={e => setCommentInputMap(prev => ({ ...prev, [post.id]: e.target.value }))}
                    onKeyDown={e => { if (e.key === 'Enter') handleAddComment(post.id); }}
                    className="flex-1 px-3.5 py-2 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddComment(post.id)}
                    className={`p-2 rounded-full cursor-pointer shrink-0 ${theme.button}`}
                    aria-label="إرسال التعليق"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          );
        };

        return (
          <div className="space-y-4 2xl:space-y-5">
            {filteredPosts.map(renderPostCard)}
          </div>
        );
      })()}
        </div>

        {/* LEFT COLUMN — WIDE DESKTOP (19"-24" / 2xl+) ONLY: Royal Honor Podium + Latest Certificates */}
        {fullWidth && (honorBoardSection || latestCertsSpotlight) && (
          <aside className="hidden 2xl:block 2xl:col-span-3 space-y-4 2xl:sticky 2xl:top-4">
            {honorBoardSection}
            {latestCertsSpotlight}
          </aside>
        )}
      </div>

      {/* FULLSCREEN LIGHTBOX MODAL FOR IMAGES, DOCUMENTS, AND CERTIFICATES */}
      <WallLightboxModal lightbox={lightbox} onClose={() => setLightbox(null)} />

      {/* CREATE POST MODAL (Image + Video + PDF + PowerPoint + @Mentions + Tag People) */}
      {showCreateModal && (
        <div
          onPaste={handleWallPaste}
          className="fixed inset-0 z-[120] flex items-center justify-center p-3 bg-slate-950/75 backdrop-blur-sm"
        >
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-2xl space-y-3 relative max-h-[92vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => {
                setShowCreateModal(false);
                setMentionAutocomplete(null);
                setShowTagPickerFor(null);
              }}
              className="absolute top-3.5 left-3.5 p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="space-y-0.5">
              <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">مشاركة مشروع أو منشور جديد</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                ارفع صورة أو فيديو أو PDF أو PowerPoint، أو اكتب <kbd className="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[10px]">@</kbd> للإشارة لزميلك
              </p>
            </div>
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

              <div className="relative">
                <textarea
                  ref={createTextareaRef}
                  rows={3}
                  placeholder="اكتب وصف المشروع أو اكتب @ للإشارة لزميل أو مدرب..."
                  value={postContent}
                  onChange={e => handleMentionTextChange('create', e.target.value, e.target.selectionStart)}
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40 resize-none"
                  required={!postImage && !postAttachment}
                />

                {/* Live @Mention Autocomplete Dropdown */}
                {mentionAutocomplete?.target === 'create' && filteredMentionMatches.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl max-h-48 overflow-y-auto p-1 space-y-0.5">
                    {filteredMentionMatches.map(cand => (
                      <button
                        key={cand.id}
                        type="button"
                        onClick={() => addMentionToTarget('create', cand, true)}
                        className="w-full px-3 py-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-500/15 flex items-center justify-between gap-2 text-right cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-700 text-[11px] font-black flex items-center justify-center shrink-0">
                            {cand.name.charAt(0)}
                          </span>
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate">{cand.name}</span>
                        </div>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 shrink-0">
                          {cand.role === 'trainer' ? 'مدرب' : cand.code || 'طالب'}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Selected Mentions / People Tags Chips */}
              {postMentions.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {postMentions.map((m, idx) => (
                    <span
                      key={`${m.name}-${idx}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-500/30 text-blue-700 dark:text-blue-300 text-[11px] font-bold"
                    >
                      <AtSign className="w-3 h-3" />
                      <span>{m.name}</span>
                      <button
                        type="button"
                        onClick={() => setPostMentions(prev => prev.filter((_, i) => i !== idx))}
                        className="hover:text-rose-500 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {/* Quick Tag People Bar */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    loadMentionCandidates();
                    setTagSearchQuery('');
                    setShowTagPickerFor(prev => (prev === 'create' ? null : 'create'));
                  }}
                  className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-500/15 dark:hover:bg-blue-500/25 text-blue-700 dark:text-blue-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>إشارة لزميل أو مدرب (@)</span>
                </button>

                {showTagPickerFor === 'create' && (
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2">
                    <input
                      type="text"
                      placeholder="ابحث بالاسم أو الكود..."
                      value={tagSearchQuery}
                      onChange={e => setTagSearchQuery(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                    />
                    <div className="max-h-32 overflow-y-auto space-y-1">
                      {filteredMentionMatches.map(cand => (
                        <button
                          key={cand.id}
                          type="button"
                          onClick={() => addMentionToTarget('create', cand, false)}
                          className="w-full px-2.5 py-1.5 rounded-lg hover:bg-white dark:hover:bg-slate-900 flex items-center justify-between gap-2 text-right text-xs cursor-pointer"
                        >
                          <span className="font-bold text-slate-800 dark:text-slate-100 truncate">{cand.name}</span>
                          <span className="text-[10px] text-slate-400 shrink-0">
                            {cand.role === 'trainer' ? 'مدرب' : cand.code || 'طالب'}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Busy Indicator */}
              {attachmentBusyLabel && (
                <div className="px-3.5 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs font-bold flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>{attachmentBusyLabel}</span>
                </div>
              )}

              {/* Attached Image Preview */}
              {postImage && (
                <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
                  <LocalResilientImg src={postImage} alt="معاينة الصورة" className="w-full max-h-60 object-contain" />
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

              {/* Attached Video / PDF / PowerPoint Preview */}
              {postAttachment && (
                <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                  {postAttachment.mediaType === 'video' ? (
                    <LocalResilientVideo
                      src={postAttachment.url}
                      className="w-full max-h-56 bg-black"
                    />
                  ) : postAttachment.slideImages && postAttachment.slideImages.length > 0 ? (
                    <LocalResilientImg
                      src={postAttachment.slideImages[0]}
                      alt={postAttachment.fileName}
                      className="w-full max-h-56 object-contain bg-slate-900"
                    />
                  ) : null}
                  <div className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      {postAttachment.mediaType === 'video' ? (
                        <Film className="w-4 h-4 text-sky-500 shrink-0" />
                      ) : postAttachment.mediaType === 'ppt' ? (
                        <Presentation className="w-4 h-4 text-orange-500 shrink-0" />
                      ) : (
                        <FileText className="w-4 h-4 text-rose-500 shrink-0" />
                      )}
                      <span className="font-bold text-slate-800 dark:text-slate-100 truncate">
                        {postAttachment.fileName}
                      </span>
                      {postAttachment.pageCount ? (
                        <span className="text-[11px] text-slate-500 shrink-0 font-mono">
                          ({postAttachment.pageCount})
                        </span>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => setPostAttachment(null)}
                      className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <X className="w-3 h-3" />
                      <span>إزالة</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Attachment Picker Buttons */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={Boolean(attachmentBusyLabel)}
                  onClick={() => postImageInputRef.current?.click()}
                  className="py-2 px-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <ImageIcon className="w-4 h-4" />
                  <span>صورة</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(attachmentBusyLabel)}
                  onClick={() => postVideoInputRef.current?.click()}
                  className="py-2 px-2 rounded-xl bg-sky-50 hover:bg-sky-100 dark:bg-sky-500/15 dark:hover:bg-sky-500/25 text-sky-700 dark:text-sky-300 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Film className="w-4 h-4" />
                  <span>فيديو</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(attachmentBusyLabel)}
                  onClick={() => postDocInputRef.current?.click()}
                  className="py-2 px-2 rounded-xl bg-orange-50 hover:bg-orange-100 dark:bg-orange-500/15 dark:hover:bg-orange-500/25 text-orange-700 dark:text-orange-300 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Presentation className="w-4 h-4" />
                  <span>PDF / PPT</span>
                </button>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || Boolean(attachmentBusyLabel)}
                className={`w-full py-2.5 rounded-xl font-black text-xs sm:text-sm cursor-pointer disabled:opacity-60 ${theme.button}`}
              >
                {isSubmitting ? 'جاري النشر والمزامنة...' : 'نشر على النجاح بوك'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* EDIT POST MODAL (Facebook-style Edit Content & @Mentions) */}
      {editingPost && (
        <div className="fixed inset-0 z-[125] flex items-center justify-center p-3 bg-slate-950/75 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-2xl space-y-3 relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => {
                setEditingPost(null);
                setMentionAutocomplete(null);
                setShowTagPickerFor(null);
              }}
              className="absolute top-3.5 left-3.5 p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Edit3 className="w-4 h-4 text-blue-500" />
              <span>تعديل المنشور</span>
            </h3>
            <form onSubmit={handleSaveEditPost} className="space-y-3">
              <div className="relative">
                <textarea
                  ref={editTextareaRef}
                  rows={4}
                  value={editContent}
                  onChange={e => handleMentionTextChange('edit', e.target.value, e.target.selectionStart)}
                  placeholder="عدّل نص المنشور أو اكتب @ للإشارة لشخص..."
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 resize-none"
                />
                {mentionAutocomplete?.target === 'edit' && filteredMentionMatches.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl max-h-48 overflow-y-auto p-1 space-y-0.5">
                    {filteredMentionMatches.map(cand => (
                      <button
                        key={cand.id}
                        type="button"
                        onClick={() => addMentionToTarget('edit', cand, true)}
                        className="w-full px-3 py-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-500/15 flex items-center justify-between gap-2 text-right cursor-pointer"
                      >
                        <span className="text-xs font-bold text-slate-900 dark:text-white truncate">{cand.name}</span>
                        <span className="text-[10px] text-slate-400 shrink-0">{cand.role === 'trainer' ? 'مدرب' : cand.code || 'طالب'}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {editMentions.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {editMentions.map((m, idx) => (
                    <span
                      key={`${m.name}-${idx}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-500/30 text-blue-700 dark:text-blue-300 text-[11px] font-bold"
                    >
                      <AtSign className="w-3 h-3" />
                      <span>{m.name}</span>
                      <button
                        type="button"
                        onClick={() => setEditMentions(prev => prev.filter((_, i) => i !== idx))}
                        className="hover:text-rose-500 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    loadMentionCandidates();
                    setTagSearchQuery('');
                    setShowTagPickerFor(prev => (prev === 'edit' ? null : 'edit'));
                  }}
                  className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-500/15 dark:hover:bg-blue-500/25 text-blue-700 dark:text-blue-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>تعديل الإشارة لأشخاص (@)</span>
                </button>

                {showTagPickerFor === 'edit' && (
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2">
                    <input
                      type="text"
                      placeholder="ابحث بالاسم أو الكود..."
                      value={tagSearchQuery}
                      onChange={e => setTagSearchQuery(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                    />
                    <div className="max-h-32 overflow-y-auto space-y-1">
                      {filteredMentionMatches.map(cand => (
                        <button
                          key={cand.id}
                          type="button"
                          onClick={() => addMentionToTarget('edit', cand, false)}
                          className="w-full px-2.5 py-1.5 rounded-lg hover:bg-white dark:hover:bg-slate-900 flex items-center justify-between gap-2 text-right text-xs cursor-pointer"
                        >
                          <span className="font-bold text-slate-800 dark:text-slate-100 truncate">{cand.name}</span>
                          <span className="text-[10px] text-slate-400 shrink-0">{cand.role === 'trainer' ? 'مدرب' : cand.code || 'طالب'}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingPost(null)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className={`flex-1 py-2.5 rounded-xl font-black text-xs cursor-pointer disabled:opacity-60 ${theme.button}`}
                >
                  {isSavingEdit ? 'جاري الحفظ...' : 'حفظ التعديلات'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CUSTOMIZE COVER & THEME MODAL */}
      {showCustomizeModal && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 bg-slate-950/70 backdrop-blur-sm">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-2xl space-y-4 relative">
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
