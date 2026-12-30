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
  Flag,
  Sparkles,
  Crown,
  Rocket,
  Lock,
  PartyPopper,
  Search,
  Users,
  AlertTriangle
} from 'lucide-react';
import nagahBookHeroImg from '../assets/images/nagah_book_hero_1798090903614.jpg';
import podiumRank1FrameImg from '../assets/images/podium_rank1_frame_1798090903970.jpg';
import podiumRank2FrameImg from '../assets/images/podium_rank2_frame_1798090903229.jpg';
import podiumRank3FrameImg from '../assets/images/podium_rank3_frame_1798090916414.jpg';
import { getResolvedTraineePhoto, getEffectiveCenterLogo, handleLogoError } from '../utils/centerLogo';
import { getStaffAuthHeaders } from '../utils/authHeaders';
import { normalizeArabicText } from '../utils/portalThemeHelper';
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
  { key: 'like', emoji: 'ðŸ‘', label: 'Ø£Ø¹Ø¬Ø¨Ù†ÙŠ', colorClass: 'text-blue-600 dark:text-blue-400', bgClass: 'bg-blue-50/60 dark:bg-blue-500/10' },
  { key: 'love', emoji: 'â¤ï¸', label: 'Ø£Ø­Ø¨Ø¨ØªÙ‡', colorClass: 'text-rose-600 dark:text-rose-400', bgClass: 'bg-rose-50/60 dark:bg-rose-500/10' },
  { key: 'star', emoji: 'ðŸŒŸ', label: 'Ù…Ø¨Ø¯Ø¹', colorClass: 'text-amber-600 dark:text-amber-400', bgClass: 'bg-amber-50/60 dark:bg-amber-500/10' },
  { key: 'clap', emoji: 'ðŸ‘', label: 'Ø£Ø­Ø³Ù†Øª', colorClass: 'text-emerald-600 dark:text-emerald-400', bgClass: 'bg-emerald-50/60 dark:bg-emerald-500/10' },
  { key: 'fire', emoji: 'ðŸ”¥', label: 'Ø±Ø§Ø¦Ø¹', colorClass: 'text-orange-600 dark:text-orange-400', bgClass: 'bg-orange-50/60 dark:bg-orange-500/10' }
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
  externalSearchQuery?: string;
  onClearExternalSearch?: () => void;
  kioskCompactMode?: boolean;
}

const COVER_THEMES: Record<string, { label: string; gradient: string; accent: string; ring: string; button: string }> = {
  emerald: {
    label: 'Ø²Ù…Ø±Ø¯ÙŠ',
    gradient: 'from-emerald-700 via-teal-600 to-emerald-900',
    accent: 'text-emerald-600 dark:text-emerald-400',
    ring: 'ring-emerald-500/40',
    button: 'bg-emerald-600 hover:bg-emerald-500 text-white'
  },
  indigo: {
    label: 'Ù…Ù„ÙƒÙŠ',
    gradient: 'from-indigo-700 via-blue-700 to-slate-900',
    accent: 'text-indigo-600 dark:text-indigo-400',
    ring: 'ring-indigo-500/40',
    button: 'bg-indigo-600 hover:bg-indigo-500 text-white'
  },
  amber: {
    label: 'Ø°Ù‡Ø¨ÙŠ',
    gradient: 'from-amber-500 via-orange-600 to-amber-800',
    accent: 'text-amber-600 dark:text-amber-400',
    ring: 'ring-amber-500/40',
    button: 'bg-amber-500 hover:bg-amber-400 text-slate-950'
  },
  slate: {
    label: 'Ù„ÙŠÙ„ÙŠ',
    gradient: 'from-slate-800 via-slate-900 to-zinc-950',
    accent: 'text-slate-700 dark:text-slate-300',
    ring: 'ring-slate-500/40',
    button: 'bg-slate-800 hover:bg-slate-700 text-white'
  },
  rose: {
    label: 'Ø¹Ù†Ø§Ø¨ÙŠ',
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
    if (mins < 1) return 'Ø§Ù„Ø¢Ù†';
    if (mins < 60) return `Ù…Ù†Ø° ${mins} Ø¯`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `Ù…Ù†Ø° ${hours} Ø³`;
    const days = Math.floor(hours / 24);
    if (days === 1) return 'Ø£Ù…Ø³';
    if (days < 7) return `Ù…Ù†Ø° ${days} Ø£ÙŠØ§Ù…`;
    return new Date(dateStr).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' });
  } catch {
    return '';
  }
}

interface PersonalRankData {
  displayName: string;
  code: string;
  points: number;
  platformRank: number;
  platformTotal: number;
  percentile: number;
  groupName: string;
  groupRank: number;
  groupTotal: number;
  pointsToTop3: number;
  nextMilestone: number;
  pointsToNextMilestone: number;
  milestoneProgress: number;
  tier: 'gold_champion' | 'silver_explorer' | 'bronze_star' | 'rising_star' | 'bright_learner';
  badgeTitle: string;
  cheerMessage: string;
  photoUrl?: string;
  photoDriveFileId?: string;
}

const CartoonPodiumAvatar: React.FC<{ champion: WallChampion }> = ({ champion }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const photo = getResolvedTraineePhoto(champion);
  const isFirst = champion.rank === 1;
  const isSecond = champion.rank === 2;

  const frameImg = isFirst
    ? podiumRank1FrameImg
    : isSecond
    ? podiumRank2FrameImg
    : podiumRank3FrameImg;

  // Inner blank white circular window coordinates tuned precisely to each generated cartoon frame
  const windowPositionClass = isFirst
    ? 'w-[54%] h-[54%] top-[51%] left-1/2 -translate-x-1/2 -translate-y-1/2'
    : isSecond
    ? 'w-[58%] h-[58%] top-[49.5%] left-1/2 -translate-x-1/2 -translate-y-1/2'
    : 'w-[59%] h-[59%] top-[50%] left-1/2 -translate-x-1/2 -translate-y-1/2';

  // Compact cute balanced frame sizing so the whole podium stays tight and joyful
  const frameShellClass = isFirst
    ? 'w-20 h-20 sm:w-24 sm:h-24 lg:w-[104px] lg:h-[104px] ring-2 ring-amber-400/90 shadow-[0_8px_20px_-6px_rgba(245,158,11,0.5)] nagah-float-gold'
    : isSecond
    ? 'w-[68px] h-[68px] sm:w-20 sm:h-20 lg:w-[86px] lg:h-[86px] ring-2 ring-sky-300/90 shadow-[0_6px_16px_-6px_rgba(14,165,233,0.4)] nagah-float-silver'
    : 'w-[68px] h-[68px] sm:w-20 sm:h-20 lg:w-[86px] lg:h-[86px] ring-2 ring-orange-300/90 shadow-[0_6px_16px_-6px_rgba(234,88,12,0.38)] nagah-float-bronze';

  // Clean FIRST NAME inside the circular frame (e.g. ÙŠÙˆØ³Ù, Ø­Ù†ÙŠÙ†, Ø±ÙÙŠÙ) â€” sized to fit gracefully!
  const firstName = String(champion.name || 'Ø¨Ø·Ù„')
    .trim()
    .split(/\s+/)
    .filter(Boolean)[0] || 'Ø¨Ø·Ù„';
  const nameLen = firstName.length;
  const firstNameSizeClass = isFirst
    ? nameLen <= 4
      ? 'text-[11px] sm:text-xs'
      : nameLen <= 6
      ? 'text-[9.5px] sm:text-[10.5px]'
      : 'text-[8px] sm:text-[9px]'
    : nameLen <= 4
    ? 'text-[10px] sm:text-[11px]'
    : nameLen <= 6
    ? 'text-[8.5px] sm:text-[9.5px]'
    : 'text-[7.5px] sm:text-[8.5px]';

  const fallbackGradient = isFirst
    ? 'from-amber-200 via-yellow-300 to-amber-400 text-amber-950'
    : isSecond
    ? 'from-sky-200 via-sky-300 to-blue-400 text-sky-950'
    : 'from-orange-200 via-amber-300 to-rose-300 text-orange-950';

  return (
    <div className={`relative aspect-square rounded-2xl overflow-hidden mx-auto shrink-0 transition-transform duration-300 group-hover:scale-105 ${frameShellClass}`}>
      <img
        src={frameImg}
        alt={`Ø¥Ø·Ø§Ø± Ø§Ù„Ù…Ø±ÙƒØ² ${champion.rank}`}
        className="w-full h-full object-cover select-none pointer-events-none"
      />
      <div
        className={`absolute rounded-full overflow-hidden flex items-center justify-center shadow-inner ${windowPositionClass}`}
      >
        {photo && !imgFailed ? (
          <img
            src={photo}
            alt={champion.name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className={`w-full h-full bg-gradient-to-br ${fallbackGradient} flex items-center justify-center px-0.5 text-center font-black select-none`}>
            <span className={`${firstNameSizeClass} leading-none truncate max-w-full`}>
              {firstName}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

const CONFETTI_COLORS = ['#f59e0b', '#10b981', '#0ea5e9', '#f43f5e', '#8b5cf6', '#eab308', '#14b8a6'];

const NagahConfettiBurst: React.FC<{ burstKey: number }> = ({ burstKey }) => {
  if (burstKey <= 0) return null;
  const pieces = Array.from({ length: 28 }, (_, i) => {
    const leftPct = (i * 3.7 + (burstKey * 11) % 7) % 98;
    const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    const delaySec = (i % 7) * 0.08;
    const durationSec = 2.1 + (i % 5) * 0.28;
    const driftPx = ((i % 2 === 0 ? 1 : -1) * (18 + (i % 4) * 14));
    const isRound = i % 3 === 0;
    return (
      <span
        key={`${burstKey}-${i}`}
        className={`nagah-confetti-piece ${isRound ? 'w-2.5 h-2.5 rounded-full' : 'w-2 h-3.5 rounded-xs'}`}
        style={
          {
            left: `${leftPct}%`,
            backgroundColor: color,
            animationDelay: `${delaySec}s`,
            ['--confetti-duration' as any]: `${durationSec}s`,
            ['--confetti-drift' as any]: `${driftPx}px`
          } as React.CSSProperties
        }
      />
    );
  });
  return <div aria-hidden="true" className="pointer-events-none">{pieces}</div>;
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
      loading="lazy"
      decoding="async"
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
  refreshSignal = 0,
  externalSearchQuery = '',
  onClearExternalSearch,
  kioskCompactMode = false
}) => {
  const [posts, setPosts] = useState<WallPost[]>([]);
  const [champions, setChampions] = useState<WallChampion[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [wallLoadError, setWallLoadError] = useState<string>('');
  const postsRef = useRef<WallPost[]>([]);
  const fetchSeqRef = useRef<number>(0);
  const applyPosts = (next: WallPost[]) => {
    postsRef.current = next;
    setPosts(next);
  };
  useEffect(() => {
    postsRef.current = posts;
  }, [posts]);
  const [serverCenterName, setServerCenterName] = useState<string>('Ø§Ù„Ù†Ø¬Ø§Ø­ Ù„Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØ§Ù„Ø§Ø³ØªØ´Ø§Ø±Ø§Øª');
  const [serverCenterLogo, setServerCenterLogo] = useState<string>('/logo.png');

  // Joyful Celebration Confetti + Private Anti-Bullying Personal Rank Lookup
  const [confettiBurstKey, setConfettiBurstKey] = useState<number>(0);
  const [myRank, setMyRank] = useState<PersonalRankData | null>(null);
  const [myRankInputCode, setMyRankInputCode] = useState<string>(() => {
    if (currentUser?.role === 'student' && currentUser.code) return currentUser.code;
    try { return localStorage.getItem('nagah_wall_my_student_code') || ''; } catch { return ''; }
  });
  const [isLoadingMyRank, setIsLoadingMyRank] = useState<boolean>(false);
  const [myRankError, setMyRankError] = useState<string>('');
  const [showRankLookupForm, setShowRankLookupForm] = useState<boolean>(false);

  const triggerConfetti = () => {
    setConfettiBurstKey(prev => prev + 1);
  };

  const fetchMyRank = async (rawCode: string, saveToDevice = true) => {
    const cleaned = rawCode
      .replace(/[Ù -Ù©]/g, d => String('Ù Ù¡Ù¢Ù£Ù¤Ù¥Ù¦Ù§Ù¨Ù©'.indexOf(d)))
      .replace(/[Û°-Û¹]/g, d => String('Û°Û±Û²Û³Û´ÛµÛ¶Û·Û¸Û¹'.indexOf(d)))
      .trim()
      .toUpperCase();
    if (!cleaned) {
      setMyRankError('Ø§ÙƒØªØ¨ ÙƒÙˆØ¯ Ø§Ù„Ø·Ø§Ù„Ø¨ Ø£ÙˆÙ„Ø§Ù‹');
      return;
    }
    setIsLoadingMyRank(true);
    setMyRankError('');
    try {
      const res = await fetch(`/api/wall/my-rank?code=${encodeURIComponent(cleaned)}`);
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.success && data?.rank) {
        setMyRank(data.rank);
        setShowRankLookupForm(false);
        if (saveToDevice) {
          try { localStorage.setItem('nagah_wall_my_student_code', data.rank.code || cleaned); } catch {}
        }
        if (data.rank.platformRank <= 3) {
          triggerConfetti();
        }
      } else {
        setMyRankError(data?.error || 'Ù„Ù… ÙŠØªÙ… Ø§Ù„Ø¹Ø«ÙˆØ± Ø¹Ù„Ù‰ Ù‡Ø°Ø§ Ø§Ù„ÙƒÙˆØ¯');
      }
    } catch {
      setMyRankError('ØªØ¹Ø°Ø± Ø§Ù„Ø§ØªØµØ§Ù„ Ù„Ø¹Ø±Ø¶ ØªØ±ØªÙŠØ¨Ùƒ Ø§Ù„Ø¢Ù†');
    } finally {
      setIsLoadingMyRank(false);
    }
  };

  useEffect(() => {
    const autoCode = currentUser?.role === 'student' && currentUser.code
      ? currentUser.code
      : (() => { try { return localStorage.getItem('nagah_wall_my_student_code') || ''; } catch { return ''; } })();
    if (autoCode) {
      setMyRankInputCode(autoCode);
      fetchMyRank(autoCode, false);
    }
  }, [currentUser?.role, currentUser?.code]);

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
      tagline: 'Ù…Ø¹Ù…Ù„ ÙˆÙ…Ù†ØµØ© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØªÙƒÙ†ÙˆÙ„ÙˆØ¬ÙŠØ§ Ø§Ù„Ù…Ø¹Ù„ÙˆÙ…Ø§Øª ICT ÙˆØ§Ù„Ù„ØºØ§Øª'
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

  // Filter & incremental feed pagination state (keeps initial render crisp even with 100+ posts)
  const [feedFilter, setFeedFilter] = useState<'all' | 'certificates' | 'posts' | 'media' | 'saved'>('all');
  const [visiblePostCount, setVisiblePostCount] = useState<number>(8);

  useEffect(() => {
    setVisiblePostCount(externalSearchQuery?.trim() ? 15 : 8);
  }, [feedFilter, externalSearchQuery]);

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
    onShowToast('ØªÙ… Ø¥Ø±Ø³Ø§Ù„ Ø§Ù„Ø¨Ù„Ø§Øº Ù„Ù„Ù…Ø±Ø§Ø¬Ø¹Ø©', 'info');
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

  const effectiveCenterName = String(propCenterName || serverCenterName || 'Ø§Ù„Ù†Ø¬Ø§Ø­ Ù„Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØ§Ù„Ø§Ø³ØªØ´Ø§Ø±Ø§Øª')
    .replace(/^Ù…Ø±ÙƒØ²\s+/, '')
    .trim() || 'Ø§Ù„Ù†Ø¬Ø§Ø­ Ù„Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØ§Ù„Ø§Ø³ØªØ´Ø§Ø±Ø§Øª';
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
            applyPosts(merged);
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
    const seq = ++fetchSeqRef.current;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);
    try {
      if (fresh) setIsRefreshing(true);
      else if (postsRef.current.length === 0) setIsLoading(true);
      const res = await fetch(fresh ? '/api/wall/posts?fresh=1' : '/api/wall/posts', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
        signal: controller.signal
      });
      const contentType = String(res.headers.get('content-type') || '').toLowerCase();
      const rawText = await res.text();
      const trimmed = rawText.trim();
      let data: any = null;
      // Static hosts / SPA fallbacks answer missing API routes with HTML 200 (index.html).
      // Never treat that as an empty wall or let it wipe the device cache.
      if (!contentType.includes('text/html') && trimmed && !trimmed.startsWith('<')) {
        try { data = JSON.parse(trimmed); } catch { data = null; }
      }
      if (!res.ok || !data || !data.success || !Array.isArray(data.posts)) {
        throw new Error(data?.error || (trimmed.startsWith('<') ? 'API_UNREACHABLE_HTML' : `HTTP ${res.status}`));
      }
      if (seq !== fetchSeqRef.current) return;
      setWallLoadError('');
      {
        const deletedIds: string[] = Array.isArray(data.deletedPostIds) ? data.deletedPostIds : [];
        if (Array.isArray(data.posts)) {
          const merged = await mergeWallFeedWithLocalCache(data.posts, deletedIds);
          if (seq !== fetchSeqRef.current) return;
          // Never wipe already-visible posts with an empty transient cloud reply
          if (merged.length > 0 || postsRef.current.length === 0) {
            applyPosts(merged);
          }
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
          onShowToast('ØªÙ… ØªØ­Ø¯ÙŠØ« Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¨ÙˆÙƒ ÙˆØ§Ù„Ù…Ø²Ø§Ù…Ù†Ø© Ø¨Ù†Ø¬Ø§Ø­', 'success');
        }
      }
    } catch {
      if (seq !== fetchSeqRef.current) return;
      // Keep whatever is already visible (or load device snapshot) instead of showing fake zeros/loading forever.
      setWallLoadError('ØªØ¹Ø°Ø± ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¨ÙˆÙƒ Ù…Ù† Ø§Ù„Ø®Ø§Ø¯Ù… Ø­Ø§Ù„ÙŠØ§Ù‹. Ù‚Ø¯ ÙŠÙƒÙˆÙ† Ø§Ù„Ù…ÙˆÙ‚Ø¹ Ù…Ø³ØªØ¶Ø§ÙØ§Ù‹ Ø¨Ø¯ÙˆÙ† ÙˆØ§Ø¬Ù‡Ø© API Ø£Ùˆ Ø§Ù„Ø§ØªØµØ§Ù„ Ø¨Ø·ÙŠØ¦Ø§Ù‹ â€” ÙŠØªÙ… Ø¹Ø±Ø¶ Ø§Ù„Ù†Ø³Ø®Ø© Ø§Ù„Ù…Ø­ÙÙˆØ¸Ø© Ø¹Ù„Ù‰ Ø¬Ù‡Ø§Ø²Ùƒ Ø¥Ù† ÙˆØ¬Ø¯Øª.');
      const fallback = await mergeWallFeedWithLocalCache(null).catch(() => []);
      if (seq !== fetchSeqRef.current) return;
      if (fallback.length > 0 && postsRef.current.length === 0) {
        applyPosts(fallback);
      }
      if (fresh) onShowToast('ØªÙ… ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ù†Ø³Ø®Ø© Ø§Ù„Ù…Ø­ÙÙˆØ¸Ø© Ø¹Ù„Ù‰ Ø§Ù„Ø¬Ù‡Ø§Ø² Ù„Ø¹Ø¯Ù… ØªÙˆÙØ± Ø§Ù„Ø³Ø­Ø§Ø¨Ø© Ø­Ø§Ù„ÙŠØ§Ù‹', 'warning');
    } finally {
      clearTimeout(timeoutId);
      if (seq === fetchSeqRef.current) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  };

  const handleSaveProfileCustomization = async () => {
    const updated: WallProfileSettings = {
      coverTheme: draftTheme,
      coverImage: draftCoverImg,
      tagline: draftTagline.trim() || 'Ù…Ø¹Ù…Ù„ ÙˆÙ…Ù†ØµØ© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØªÙƒÙ†ÙˆÙ„ÙˆØ¬ÙŠØ§ Ø§Ù„Ù…Ø¹Ù„ÙˆÙ…Ø§Øª ICT ÙˆØ§Ù„Ù„ØºØ§Øª',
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
          onShowToast(data.error || 'ØªØ¹Ø°Ø± Ø­ÙØ¸ Ø§Ù„ØºÙ„Ø§Ù Ø³Ø­Ø§Ø¨ÙŠØ§Ù‹ â€” ØªØ£ÙƒØ¯ Ù…Ù† ØªØ³Ø¬ÙŠÙ„ Ø¯Ø®ÙˆÙ„ Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©', 'error');
          return;
        }
        const saved = data.wallSettings || updated;
        setWallSettings(saved);
        try { localStorage.setItem(profileStorageKey, JSON.stringify(saved)); } catch {}
        onShowToast(data.synced ? 'ØªÙ… Ø­ÙØ¸ Ø§Ù„ØºÙ„Ø§Ù ÙˆÙ…Ø²Ø§Ù…Ù†ØªÙ‡ Ø¹Ù„Ù‰ Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø£Ø¬Ù‡Ø²Ø© ÙˆØ§Ù„Ø³Ø­Ø§Ø¨Ø©' : 'ØªÙ… Ø­ÙØ¸ Ø§Ù„ØºÙ„Ø§Ù Ù…Ø­Ù„ÙŠØ§Ù‹ ÙÙ‚Ø· â€” ÙŠØ±Ø¬Ù‰ Ø§Ù„ØªØ­Ù‚Ù‚ Ù…Ù† Ø§ØªØµØ§Ù„ Ø§Ù„Ø³Ø­Ø§Ø¨Ø©', data.synced ? 'success' : 'warning');
      } catch {
        onShowToast('ØªØ¹Ø°Ø± Ø§Ù„Ø§ØªØµØ§Ù„ Ø¨Ø§Ù„Ø³Ø­Ø§Ø¨Ø© Ù„Ø­ÙØ¸ Ø§Ù„ØºÙ„Ø§Ù', 'error');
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
          onShowToast(data.synced ? 'ØªÙ… Ø­ÙØ¸ Ø§Ù„Ù…Ø¸Ù‡Ø± ÙˆÙ…Ø²Ø§Ù…Ù†ØªÙ‡ ÙÙˆØ±Ø§Ù‹' : 'ØªÙ… Ø§Ù„Ø­ÙØ¸', 'success');
        } else {
          onShowToast(data.error || 'ØªÙ… Ø§Ù„Ø­ÙØ¸ Ù…Ø­Ù„ÙŠØ§Ù‹ ÙÙ‚Ø·', 'warning');
        }
      } catch {
        onShowToast('ØªÙ… Ø§Ù„Ø­ÙØ¸ Ù…Ø­Ù„ÙŠØ§Ù‹ ÙÙ‚Ø·', 'warning');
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
          if (!kioskCompactMode) {
            localStorage.setItem('nagah_student_portal_token', j.token);
          }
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
      onShowToast('ÙŠØ±Ø¬Ù‰ Ø§Ø®ØªÙŠØ§Ø± Ù…Ù„Ù ØµÙˆØ±Ø© ÙÙ‚Ø·', 'warning');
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
        onShowToast(data.synced ? 'ØªÙ… ØªØ­Ø¯ÙŠØ« ØµÙˆØ±ØªÙƒ Ø§Ù„Ø´Ø®ØµÙŠØ© ÙˆÙ…Ø²Ø§Ù…Ù†ØªÙ‡Ø§ ÙÙˆØ±Ø§Ù‹' : 'ØªÙ… ØªØ­Ø¯ÙŠØ« ØµÙˆØ±ØªÙƒ Ø§Ù„Ø´Ø®ØµÙŠØ©', 'success');
      } else {
        onShowToast(data.error || 'ØªØ¹Ø°Ø± Ø­ÙØ¸ Ø§Ù„ØµÙˆØ±Ø© Ø§Ù„Ø´Ø®ØµÙŠØ©', 'error');
      }
    } catch (err: any) {
      onShowToast(err?.message || 'ØªØ¹Ø°Ø± Ø±ÙØ¹ Ø§Ù„ØµÙˆØ±Ø© Ø§Ù„Ø´Ø®ØµÙŠØ©', 'error');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const compressWallImage = (file: File, maxDim = 1080): Promise<string> =>
    compressWallImageFile(file, maxDim, maxDim <= 600 ? 135_000 : 185_000);

  const processWallAttachedFile = async (file: File) => {
    const kind = classifyWallFile(file);
    if (!kind) {
      onShowToast('Ù†ÙˆØ¹ Ø§Ù„Ù…Ù„Ù ØºÙŠØ± Ù…Ø¯Ø¹ÙˆÙ… â€” ÙŠÙØ³Ù…Ø­ Ø¨Ø§Ù„ØµÙˆØ± ÙˆØ§Ù„ÙÙŠØ¯ÙŠÙˆ ÙˆPDF ÙˆPowerPoint ÙÙ‚Ø·', 'warning');
      return;
    }
    if (file.size > 45 * 1024 * 1024) {
      onShowToast('Ø­Ø¬Ù… Ø§Ù„Ù…Ù„Ù Ø£ÙƒØ¨Ø± Ù…Ù† 45 Ù…ÙŠØ¬Ø§Ø¨Ø§ÙŠØª', 'warning');
      return;
    }

    setShowCreateModal(true);

    if (kind === 'image') {
      setAttachmentBusyLabel('Ø¬Ø§Ø±ÙŠ Ø¶ØºØ· ÙˆØ±ÙØ¹ Ø§Ù„ØµÙˆØ±Ø©...');
      try {
        const compressed = await compressWallImage(file, 1180);
        const uploadedUrl = await uploadWallDataUrlMedia(compressed, file.name || 'image.webp');
        await saveWallMediaBlob(uploadedUrl, compressed);
        setPostImage(uploadedUrl);
        setPostAttachment(null);
      } catch (err: any) {
        onShowToast(err?.message || 'ØªØ¹Ø°Ø± ØªØ¬Ù‡ÙŠØ² Ø§Ù„ØµÙˆØ±Ø©', 'error');
      } finally {
        setAttachmentBusyLabel('');
      }
      return;
    }

    if (kind === 'video') {
      setAttachmentBusyLabel('Ø¬Ø§Ø±ÙŠ Ø¶ØºØ· Ø§Ù„ÙÙŠØ¯ÙŠÙˆ Ù„Ù„Ø­ÙØ§Ø¸ Ø¹Ù„Ù‰ Ø§Ù„Ø¬ÙˆØ¯Ø© ÙˆØ§Ù„Ù…Ø³Ø§Ø­Ø©...');
      try {
        const compressedVideo = await compressWallVideo(file, (lbl) => setAttachmentBusyLabel(lbl));
        setAttachmentBusyLabel('Ø¬Ø§Ø±ÙŠ Ø±ÙØ¹ Ø§Ù„ÙÙŠØ¯ÙŠÙˆ ÙˆØ­ÙØ¸Ù‡ Ù…Ø­Ù„ÙŠØ§Ù‹ ÙˆØ³Ø­Ø§Ø¨ÙŠØ§Ù‹...');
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
          ? ` (ØªÙ… ØªÙ‚Ù„ÙŠØµ Ø§Ù„Ø­Ø¬Ù… Ø¥Ù„Ù‰ ${formatFileSizeLabel(compressedVideo.size)})`
          : '';
        onShowToast(
          uploaded.cloudSaved
            ? `ØªÙ… Ø±ÙØ¹ Ø§Ù„ÙÙŠØ¯ÙŠÙˆ Ø¨Ù†Ø¬Ø§Ø­${savedRatio} â€” Ø£Ø¶Ù ÙˆØµÙØ§Ù‹ ÙˆØ§Ø¶ØºØ· Ù†Ø´Ø±`
            : `ØªÙ… Ø­ÙØ¸ Ø§Ù„ÙÙŠØ¯ÙŠÙˆ Ù…Ø­Ù„ÙŠØ§Ù‹${savedRatio} â€” Ø£Ø¶Ù ÙˆØµÙØ§Ù‹ ÙˆØ§Ø¶ØºØ· Ù†Ø´Ø±`,
          'success'
        );
      } catch (err: any) {
        onShowToast(err?.message || 'ØªØ¹Ø°Ø± Ø±ÙØ¹ Ø§Ù„ÙÙŠØ¯ÙŠÙˆ', 'error');
      } finally {
        setAttachmentBusyLabel('');
      }
      return;
    }

    // PDF or PowerPoint: upload file, cache locally in IndexedDB AND render authentic slide previews
    setAttachmentBusyLabel(
      kind === 'ppt' ? 'Ø¬Ø§Ø±ÙŠ Ø±ÙØ¹ PowerPoint ÙˆØªØ¬Ù‡ÙŠØ² Ø§Ù„Ø´Ø±Ø§Ø¦Ø­ Ø¨ØªØµÙ…ÙŠÙ…Ù‡Ø§ Ø§Ù„Ø£ØµÙ„ÙŠ...' : 'Ø¬Ø§Ø±ÙŠ Ø±ÙØ¹ PDF ÙˆØªØ¬Ù‡ÙŠØ² Ø§Ù„ØµÙØ­Ø§Øª...'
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
          ? `ØªÙ… ØªØ¬Ù‡ÙŠØ² Ø¹Ø±Ø¶ PowerPoint (${previews.pageCount} Ø´Ø±ÙŠØ­Ø©)`
          : `ØªÙ… ØªØ¬Ù‡ÙŠØ² Ù…Ù„Ù PDF (${previews.pageCount} ØµÙØ­Ø©)`,
        'success'
      );
    } catch (err: any) {
      onShowToast(err?.message || 'ØªØ¹Ø°Ø± ØªØ¬Ù‡ÙŠØ² Ø§Ù„Ù…Ù„Ù Ø§Ù„Ù…Ø±ÙÙ‚', 'error');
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
      onShowToast('ÙŠØ±Ø¬Ù‰ Ø§Ø®ØªÙŠØ§Ø± ØµÙˆØ±Ø© ØµØ§Ù„Ø­Ø©', 'warning');
      return;
    }
    try {
      const compressed = await compressWallImage(file, 1080);
      setDraftCoverImg(compressed);
    } catch {
      onShowToast('ØªØ¹Ø°Ø± ØªØ¬Ù‡ÙŠØ² ØµÙˆØ±Ø© Ø§Ù„ØºÙ„Ø§Ù', 'error');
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
        ? `Ù…Ø´Ø§Ø±ÙƒØ© ÙÙŠØ¯ÙŠÙˆ: ${postAttachment.fileName}`
        : postAttachment.mediaType === 'ppt'
        ? `Ø¹Ø±Ø¶ PowerPoint: ${postAttachment.fileName}`
        : `Ù…Ø´Ø§Ø±ÙƒØ© Ù…Ù„Ù PDF: ${postAttachment.fileName}`
      : postImage
      ? 'Ù…Ø´Ø§Ø±ÙƒØ© ØµÙˆØ±Ø©'
      : '';
    const finalContent = postContent.trim() || fallbackLabel;
    if (!finalContent) {
      onShowToast('Ø§ÙƒØªØ¨ Ù†Øµ Ø§Ù„Ù…Ù†Ø´ÙˆØ± Ø£Ùˆ Ø§Ù„ØµÙ‚/Ø§Ø±ÙØ¹ ØµÙˆØ±Ø© Ø£Ùˆ ÙÙŠØ¯ÙŠÙˆ Ø£Ùˆ Ù…Ù„Ù Ø£ÙˆÙ„Ø§Ù‹', 'warning');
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
      authorName: payload.authorName || 'Ù…ØªØ¯Ø±Ø¨',
      authorRole: postRole,
      authorCode: postAuthorCode || undefined,
      authorPhoto: payload.authorPhoto || undefined,
      type: 'user_post',
      tag: postRole === 'admin' ? 'Ø¥Ø¹Ù„Ø§Ù† Ø±Ø³Ù…ÙŠ' : postRole === 'trainer' ? 'Ù…Ø¯Ø±Ø¨' : postRole === 'student' ? 'Ø·Ø§Ù„Ø¨' : 'Ù…Ø´Ø§Ø±ÙƒØ©',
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
          data.synced ? 'ØªÙ… Ø§Ù„Ù†Ø´Ø± ÙˆØ§Ù„Ù…Ø²Ø§Ù…Ù†Ø© Ø§Ù„Ø³Ø­Ø§Ø¨ÙŠØ© Ø¨Ù†Ø¬Ø§Ø­' : 'ØªÙ… Ø§Ù„Ø­ÙØ¸ Ø¹Ù„Ù‰ Ø§Ù„Ø¬Ù‡Ø§Ø² ÙˆØ¬Ø§Ø±ÙŠ Ø§Ù„Ù…Ø²Ø§Ù…Ù†Ø© Ø§Ù„Ø³Ø­Ø§Ø¨ÙŠØ©',
          'success'
        );
      } else {
        throw new Error(data.error || 'ÙØ´Ù„ Ø§Ù„Ù†Ø´Ø±');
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
      onShowToast('ØªÙ… Ø­ÙØ¸ Ø§Ù„Ù…Ø´Ø±ÙˆØ¹ Ø¹Ù„Ù‰ Ø§Ù„Ø¬Ù‡Ø§Ø² ÙˆØ³ÙŠØªÙ… Ù†Ø´Ø±Ù‡ ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ Ø¹Ù†Ø¯ ØªÙˆÙØ± Ø§Ù„Ø§ØªØµØ§Ù„', 'warning');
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
      (mode === 'admin' ? 'Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ù…Ø±ÙƒØ²' : 'Ù…ØªØ§Ø¨Ø¹');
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
      onShowToast('ØªÙ… Ø­ÙØ¸ Ø§Ù„ØªØ¹Ù„ÙŠÙ‚ Ù…Ø­Ù„ÙŠØ§Ù‹ ÙˆØ³ÙŠØªÙ… Ø±ÙØ¹Ù‡ ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹', 'warning');
    }
  };

  const canEditOrDeletePost = (post: WallPost): boolean => {
    if (post.type === 'certificate') return false;
    if (mode === 'admin' || mode === 'trainer') return true;
    if (post.localPendingSync) return true;
    const myCode = String(currentUser?.code || '').trim().toUpperCase();
    const postCode = String(post.authorCode || '').trim().toUpperCase();
    if (myCode && postCode && myCode === postCode) return true;
    const norm = (s?: string) => String(s || '').trim().replace(/[Ø£Ø¥Ø¢]/g, 'Ø§').replace(/Ø©/g, 'Ù‡').replace(/Ù‰/g, 'ÙŠ');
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
      onShowToast('Ù…Ø­ØªÙˆÙ‰ Ø§Ù„Ù…Ù†Ø´ÙˆØ± Ù„Ø§ ÙŠÙ…ÙƒÙ† Ø£Ù† ÙŠÙƒÙˆÙ† ÙØ§Ø±ØºØ§Ù‹', 'warning');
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
        onShowToast('ØªÙ… ØªØ¹Ø¯ÙŠÙ„ Ø§Ù„Ù…Ù†Ø´ÙˆØ± ÙˆØ­ÙØ¸Ù‡ Ø¨Ù†Ø¬Ø§Ø­', 'success');
      } else {
        onShowToast(data?.error || 'ØªÙ… Ø§Ù„ØªØ¹Ø¯ÙŠÙ„ Ù…Ø­Ù„ÙŠØ§Ù‹ ÙˆØ¬Ø§Ø±ÙŠ Ø§Ù„Ù…Ø²Ø§Ù…Ù†Ø©', 'warning');
      }
    } catch {
      onShowToast('ØªÙ… Ø­ÙØ¸ Ø§Ù„ØªØ¹Ø¯ÙŠÙ„ Ø¹Ù„Ù‰ Ø§Ù„Ø¬Ù‡Ø§Ø² ÙˆØ³ÙŠÙØ±ÙØ¹ Ø¹Ù†Ø¯ Ø¹ÙˆØ¯Ø© Ø§Ù„Ø§ØªØµØ§Ù„', 'warning');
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
        onShowToast('ØªÙ… Ø­Ø°Ù Ø§Ù„Ù…Ù†Ø´ÙˆØ± Ù†Ù‡Ø§Ø¦ÙŠØ§Ù‹ Ù…Ù† Ø¹Ù†Ø¯ Ø§Ù„Ø¬Ù…ÙŠØ¹ âœ…', 'success');
      } else {
        onShowToast(data?.error || 'ØªØ¹Ø°Ø± Ø§Ù„Ø­Ø°Ù Ù…Ù† Ø§Ù„Ø®Ø§Ø¯Ù… â€” ØªØ£ÙƒØ¯ Ù…Ù† Ø§Ù„ØµÙ„Ø§Ø­ÙŠØ©', 'warning');
      }
    } catch {
      onShowToast('ØªÙ… Ø­Ø°Ù Ø§Ù„Ù…Ù†Ø´ÙˆØ± Ù…Ù† Ø¬Ù‡Ø§Ø²Ùƒ ÙˆØ³ÙŠÙØ­Ø°Ù Ù…Ù† Ø§Ù„Ø³Ø­Ø§Ø¨Ø© ÙˆØ§Ù„Ø¬Ù…ÙŠØ¹ ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹', 'warning');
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
        onShowToast(nextPinned ? 'ØªÙ… ØªØ«Ø¨ÙŠØª Ø§Ù„Ù…Ù†Ø´ÙˆØ± ÙÙŠ Ø£Ø¹Ù„Ù‰ Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¨ÙˆÙƒ' : 'ØªÙ… Ø¥Ù„ØºØ§Ø¡ ØªØ«Ø¨ÙŠØª Ø§Ù„Ù…Ù†Ø´ÙˆØ±', 'success');
      }
    } catch {}
  };

  const handleToggleSaveBookmark = async (postId: string) => {
    setOpenMenuPostId(null);
    const next = await toggleSavedWallPostId(postId);
    setSavedPostIds(next);
    const isNowSaved = next.includes(postId);
    onShowToast(isNowSaved ? 'ØªÙ… Ø­ÙØ¸ Ø§Ù„Ù…Ù†Ø´ÙˆØ± ÙÙŠ Ø§Ù„Ù…Ø­ÙÙˆØ¸Ø§Øª' : 'ØªÙ…Øª Ø¥Ø²Ø§Ù„Ø© Ø§Ù„Ù…Ù†Ø´ÙˆØ± Ù…Ù† Ø§Ù„Ù…Ø­ÙÙˆØ¸Ø§Øª', 'success');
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
            onShowToast('ØªØ¹Ø°Ø± Ù†Ø³Ø® Ø§Ù„Ø±Ø§Ø¨Ø· ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹', 'warning');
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
        onShowToast('ØªØ¹Ø°Ø± Ù†Ø³Ø® Ø§Ù„Ø±Ø§Ø¨Ø· ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹', 'warning');
      }
    }
  };

  const getWallShareOrigin = () => {
    return window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
      ? 'https://ngah.Cloud.app'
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

  const handleShareUrl = (url: string, label = 'ØªÙ… Ù†Ø³Ø® Ø±Ø§Ø¨Ø· Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¨ÙˆÙƒ') => {
    const fullUrl = url.startsWith('http') ? url : `${window.location.origin}${url}`;
    if (navigator.share) {
      navigator.share({ title: `${effectiveCenterName} â€” Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¨ÙˆÙƒ`, url: fullUrl })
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

  const normalizedGlobalQuery = normalizeArabicText(externalSearchQuery || '');
  const isGlobalSearchActive = normalizedGlobalQuery.length > 0;

  const matchingChampions = isGlobalSearchActive
    ? champions.filter(c => {
        const hay = normalizeArabicText(
          [c.name, c.code, c.groupName, c.courseName].filter(Boolean).join(' ')
        );
        return hay.includes(normalizedGlobalQuery);
      }).slice(0, 6)
    : [];

  const filteredPosts = posts.filter(p => {
    if (feedFilter === 'certificates' && p.type !== 'certificate') return false;
    if (feedFilter === 'posts' && p.type === 'certificate') return false;
    if (feedFilter === 'media' && !Boolean(p.imageUrl || p.attachment)) return false;
    if (feedFilter === 'saved' && !savedPostIds.includes(p.id)) return false;

    if (!isGlobalSearchActive) return true;

    const cert = p.certificateData;
    const mentionsText = Array.isArray(p.mentions)
      ? p.mentions.map(m => `${m.name || ''} ${m.code || ''}`).join(' ')
      : '';
    const commentsText = Array.isArray(p.comments)
      ? p.comments.map(c => `${c.text || ''} ${c.authorName || ''} ${c.authorCode || ''}`).join(' ')
      : '';
    const haystack = normalizeArabicText(
      [
        p.content,
        p.authorName,
        p.authorCode,
        p.tag,
        p.attachment?.name,
        cert?.traineeName,
        cert?.traineeCode,
        cert?.courseName,
        cert?.awardTitle,
        cert?.grade,
        cert?.serialNumber,
        cert?.branchName,
        mentionsText,
        commentsText
      ].filter(Boolean).join(' ')
    );
    return haystack.includes(normalizedGlobalQuery);
  });

  const canCustomize = mode === 'admin' || mode === 'student' || mode === 'trainer' || mode === 'parent';
  const profileTitle = mode === 'admin' || mode === 'public'
    ? effectiveCenterName
    : (currentUser?.name || effectiveCenterName);
  const profileSubtitle = mode === 'admin' || mode === 'public'
    ? (wallSettings.tagline || 'Ù…Ø¹Ù…Ù„ ÙˆÙ…Ù†ØµØ© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØªÙƒÙ†ÙˆÙ„ÙˆØ¬ÙŠØ§ Ø§Ù„Ù…Ø¹Ù„ÙˆÙ…Ø§Øª ICT ÙˆØ§Ù„Ù„ØºØ§Øª')
    : [currentUser?.subtitle, currentUser?.groupName, currentUser?.code].filter(Boolean).join(' Â· ') || 'Ø¹Ø¶Ùˆ ÙÙŠ Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¨ÙˆÙƒ';
  const profileAvatar = mode === 'admin' || mode === 'public'
    ? effectiveCenterLogo
    : (localAvatarUrl || currentUser?.photo || '');
  const canEditAvatar = mode === 'trainer' || mode === 'student' || mode === 'parent';

  const totalCertPosts = posts.filter(p => p.type === 'certificate').length;
  const totalMediaPosts = posts.filter(p => Boolean(p.imageUrl || p.attachment)).length;
  const latestCertPosts = posts.filter(p => p.type === 'certificate' && p.certificateData).slice(0, 4);

  const profileSubtitleClean = profileSubtitle.replace(/\bICT\b/gi, 'ØªÙƒÙ†ÙˆÙ„ÙˆØ¬ÙŠØ§ Ø§Ù„Ù…Ø¹Ù„ÙˆÙ…Ø§Øª');

  const orderedPodiumChampions = (() => {
    const first = champions.find(c => c.rank === 1) || champions[0];
    const second = champions.find(c => c.rank === 2) || champions[1];
    const third = champions.find(c => c.rank === 3) || champions[2];
    return [second, first, third].filter(Boolean) as WallChampion[];
  })();

  const personalRankCard = (
    <div className="h-full rounded-2xl border border-indigo-200/80 dark:border-indigo-500/30 bg-gradient-to-br from-sky-50/92 via-white/92 to-violet-50/90 dark:from-slate-900/90 dark:via-indigo-950/40 dark:to-slate-900/90 backdrop-blur-md p-3 sm:p-3.5 shadow-sm flex flex-col justify-between gap-2.5">
      {myRank ? (
        <>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 via-orange-400 to-rose-400 text-slate-950 flex items-center justify-center shadow-xs shrink-0">
                {myRank.platformRank <= 3 ? <Crown className="w-4 h-4" /> : myRank.tier === 'rising_star' ? <Rocket className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
              </div>
              <div className="min-w-0">
                <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate">
                  {myRank.displayName}
                </h4>
                <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-300 block truncate">
                  {myRank.badgeTitle}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => fetchMyRank(myRank.code, false)}
                title="ØªØ­Ø¯ÙŠØ«"
                className="no-3d p-1 rounded-lg text-slate-500 hover:text-indigo-600 dark:text-slate-400 hover:bg-indigo-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingMyRank ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowRankLookupForm(true);
                  setMyRankError('');
                }}
                className="no-3d portal-tab-3d text-[10px] font-bold px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-500/35 cursor-pointer"
              >
                ØªØºÙŠÙŠØ±
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-gradient-to-b from-amber-50 to-amber-100/75 dark:from-amber-500/18 dark:to-amber-950/35 border border-amber-200 dark:border-amber-500/35 p-2 text-center shadow-xs">
              <span className="text-[10px] font-bold text-amber-800 dark:text-amber-200 block">
                Ø¹Ù„Ù‰ Ø§Ù„Ù…Ù†ØµØ©
              </span>
              <div className="text-lg sm:text-xl font-black text-amber-600 dark:text-amber-300 tabular-nums leading-tight">
                #{myRank.platformRank}
              </div>
              <span className="text-[9.5px] font-bold text-amber-700/85 dark:text-amber-200/80 tabular-nums">
                {myRank.points} â˜…
              </span>
            </div>

            <div className="rounded-xl bg-gradient-to-b from-sky-50 to-sky-100/75 dark:from-sky-500/18 dark:to-sky-950/35 border border-sky-200 dark:border-sky-500/35 p-2 text-center shadow-xs">
              <span className="text-[10px] font-bold text-sky-800 dark:text-sky-200 block truncate">
                {myRank.groupName}
              </span>
              <div className="text-lg sm:text-xl font-black text-sky-600 dark:text-sky-300 tabular-nums leading-tight">
                #{myRank.groupRank}
              </div>
              <span className="text-[9.5px] font-bold text-sky-700/85 dark:text-sky-200/80 tabular-nums">
                Ù…Ù† {myRank.groupTotal}
              </span>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] font-bold">
              <span className="text-slate-700 dark:text-slate-200 truncate">
                {myRank.platformRank <= 3
                  ? 'ðŸ† Ø¹Ù„Ù‰ Ù…Ù†ØµØ© Ø§Ù„ØªØªÙˆÙŠØ¬!'
                  : `Ø¨Ø§Ù‚ÙŠ ${myRank.pointsToNextMilestone} Ù†Ù‚Ø·Ø© Ù„Ù„ÙˆØ³Ø§Ù… Ø§Ù„Ù‚Ø§Ø¯Ù…`}
              </span>
              <span className="font-mono text-indigo-600 dark:text-indigo-300 tabular-nums">
                {myRank.milestoneProgress}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-l from-amber-400 via-emerald-400 to-sky-500 transition-all duration-700"
                style={{ width: `${myRank.milestoneProgress}%` }}
              />
            </div>
          </div>

          {showRankLookupForm && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                fetchMyRank(myRankInputCode, true);
              }}
              className="flex items-center gap-1.5 pt-1 border-t border-indigo-100 dark:border-slate-800"
            >
              <input
                type="text"
                dir="ltr"
                value={myRankInputCode}
                onChange={e => setMyRankInputCode(e.target.value)}
                placeholder="A001"
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-950 border border-indigo-200 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-400/40"
              />
              <button
                type="submit"
                disabled={isLoadingMyRank}
                className="no-3d portal-tab-3d px-3 py-1.5 rounded-xl bg-gradient-to-b from-indigo-500 to-indigo-600 text-white border border-indigo-600 text-xs font-black cursor-pointer disabled:opacity-60"
              >
                Ø¹Ø±Ø¶
              </button>
              <button
                type="button"
                onClick={() => {
                  setMyRank(null);
                  setShowRankLookupForm(false);
                  try { localStorage.removeItem('nagah_wall_my_student_code'); } catch {}
                }}
                className="no-3d portal-tab-3d px-2 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-500/20 text-rose-700 dark:text-rose-200 border border-rose-200 dark:border-rose-500/35 text-[10px] font-bold cursor-pointer"
              >
                Ø¥Ø®ÙØ§Ø¡
              </button>
            </form>
          )}
          {myRankError && (
            <p className="text-[10.5px] font-bold text-rose-600 dark:text-rose-400">{myRankError}</p>
          )}
        </>
      ) : (
        <div className="space-y-2.5 my-auto">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-400 via-indigo-500 to-violet-500 text-white flex items-center justify-center shadow-sm shrink-0">
              <Rocket className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-black text-slate-900 dark:text-white">
              Ø§Ø¹Ø±Ù ØªØ±ØªÙŠØ¨Ùƒ
            </h4>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchMyRank(myRankInputCode, true);
            }}
            className="flex items-center gap-1.5"
          >
            <input
              type="text"
              dir="ltr"
              value={myRankInputCode}
              onChange={e => {
                setMyRankInputCode(e.target.value);
                setMyRankError('');
              }}
              placeholder="Ø£Ø¯Ø®Ù„ ÙƒÙˆØ¯Ùƒ (A001)"
              className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white/95 dark:bg-slate-950 border border-indigo-200 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-400/45"
            />
            <button
              type="submit"
              disabled={isLoadingMyRank}
              className="no-3d portal-tab-3d px-3.5 py-2 rounded-xl bg-gradient-to-b from-indigo-500 to-indigo-600 hover:from-indigo-400 hover:to-indigo-500 text-white border border-indigo-600 text-xs font-black cursor-pointer shrink-0 disabled:opacity-60"
            >
              {isLoadingMyRank ? '...' : 'Ø¹Ø±Ø¶'}
            </button>
          </form>

          {myRankError && (
            <p className="text-[10.5px] font-bold text-rose-600 dark:text-rose-400">{myRankError}</p>
          )}

          <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <Lock className="w-3 h-3 text-emerald-500 shrink-0" />
            <span>Ø¨Ø®ØµÙˆØµÙŠØ© ØªØ§Ù…Ø© â€” ÙŠØ¸Ù‡Ø± Ù„Ùƒ ÙˆØ­Ø¯Ùƒ</span>
          </p>
        </div>
      )}
    </div>
  );

  /* Unified Compact Top Cover Frame (Brand + Logo + Actions â€” replaces lonely sidebar card!) */
  const unifiedBrandStrip = (
    <section className="rounded-2xl lg:rounded-3xl overflow-hidden border border-amber-200/85 dark:border-amber-500/30 shadow-sm relative">
      <div className={`relative w-full bg-gradient-to-l ${theme.gradient} px-3.5 sm:px-5 py-3 sm:py-3.5 overflow-hidden`}>
        {wallSettings.coverImage ? (
          <img
            src={wallSettings.coverImage}
            alt={effectiveCenterName}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <img
            src={nagahBookHeroImg}
            alt=""
            className="absolute inset-0 w-full h-full object-cover object-center opacity-32 mix-blend-overlay"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-l from-slate-950/65 via-slate-900/35 to-slate-950/55" />
        <div className="absolute bottom-0 inset-x-0 h-[3px] bg-gradient-to-l from-amber-400 via-emerald-400 to-sky-400" />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2.5">
          {/* Brand Logo & Title inside the page frame */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="relative shrink-0">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white dark:bg-slate-900 p-1 border-2 border-amber-300/90 shadow-md overflow-hidden flex items-center justify-center">
                {profileAvatar ? (
                  <img
                    src={profileAvatar}
                    alt={profileTitle}
                    onError={handleLogoError}
                    className="w-full h-full object-cover rounded-full"
                  />
                ) : (
                  <span className="text-lg font-black text-amber-600">{profileTitle.charAt(0)}</span>
                )}
              </div>
              {canEditAvatar && (
                <button
                  type="button"
                  disabled={isUploadingAvatar}
                  onClick={() => avatarInputRef.current?.click()}
                  title="ØªØºÙŠÙŠØ± Ø§Ù„ØµÙˆØ±Ø©"
                  className="no-3d absolute -bottom-1 -left-1 w-6 h-6 rounded-full bg-amber-400 text-slate-950 border border-white flex items-center justify-center cursor-pointer shadow-sm disabled:opacity-60"
                >
                  <Camera className="w-3 h-3" />
                </button>
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-lg font-black text-white drop-shadow-xs truncate leading-tight flex items-center gap-1.5">
                <span className="truncate">{profileTitle}</span>
                {(mode === 'admin' || mode === 'trainer' || mode === 'public') && (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-amber-300" />
                )}
              </h2>
              <p className="text-[11px] sm:text-xs text-amber-100/95 font-semibold truncate mt-0.5">
                {profileSubtitleClean}
                {!isLoading && (mode === 'public' || mode === 'admin') && (posts.length > 0 || !wallLoadError)
                  ? ` Â· ${posts.length} Ù…Ù†Ø´ÙˆØ± Â· ${totalCertPosts} Ø´Ù‡Ø§Ø¯Ø© Â· ${totalMediaPosts} Ù…Ø´Ø±ÙˆØ¹`
                  : ''}
              </p>
            </div>
          </div>

          {/* Right/End Compact Action Controls */}
          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
            {onBackHome && (
              <button
                type="button"
                onClick={onBackHome}
                className="no-3d portal-tab-3d px-2.5 py-1.5 rounded-xl bg-sky-100/95 hover:bg-sky-200 text-sky-900 border border-sky-200 text-[11px] sm:text-xs font-black inline-flex items-center gap-1 cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠØ©</span>
              </button>
            )}
            <button
              type="button"
              onClick={triggerConfetti}
              className="no-3d portal-tab-3d px-2.5 sm:px-3 py-1.5 rounded-xl bg-gradient-to-b from-amber-300 to-amber-400 hover:from-amber-200 hover:to-amber-300 text-slate-950 border border-amber-500/70 text-[11px] sm:text-xs font-black inline-flex items-center gap-1 cursor-pointer"
            >
              <PartyPopper className="w-3.5 h-3.5" />
              <span>Ø§Ø­ØªÙÙ„</span>
            </button>
            <button
              type="button"
              onClick={() => handleShareUrl(getWallShareUrl(), 'ØªÙ… Ù†Ø³Ø® Ø±Ø§Ø¨Ø· Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¨ÙˆÙƒ Ù„Ù„Ù…Ø´Ø§Ø±ÙƒØ©')}
              className="no-3d portal-tab-3d px-2.5 py-1.5 rounded-xl bg-emerald-100/95 hover:bg-emerald-200 text-emerald-900 border border-emerald-200 text-[11px] sm:text-xs font-black inline-flex items-center gap-1 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Ù…Ø´Ø§Ø±ÙƒØ©</span>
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
                className="no-3d portal-tab-3d px-2.5 py-1.5 rounded-xl bg-violet-100/95 hover:bg-violet-200 text-violet-900 border border-violet-200 text-[11px] sm:text-xs font-black inline-flex items-center gap-1 cursor-pointer"
              >
                <Palette className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">ØªØ®ØµÙŠØµ</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );

  /* Compact Balanced Podium + Ø§Ø¹Ø±Ù ØªØ±ØªÙŠØ¨Ùƒ Row Directly Beneath the Brand Strip (or at top in Kiosk mode) */
  const joyfulCelebrationShowcase = (
    <section className="space-y-3 mb-3.5">
      {!kioskCompactMode && unifiedBrandStrip}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        {/* Compact Cute Olympic Podium */}
        <div className="lg:col-span-8 rounded-2xl border border-amber-200/85 dark:border-amber-500/25 bg-gradient-to-b from-white/92 via-amber-50/65 to-orange-50/55 dark:from-slate-900/90 dark:via-slate-900/85 dark:to-amber-950/28 backdrop-blur-md px-3 sm:px-4 pt-2.5 pb-0 shadow-sm overflow-hidden flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
            <div className="flex items-center gap-1.5">
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 flex items-center justify-center shadow-xs">
                <Trophy className="w-3.5 h-3.5" />
              </div>
              <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                Ù…Ù†ØµØ© Ø§Ù„ØªØªÙˆÙŠØ¬
              </h3>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100/90 dark:bg-amber-500/20 text-amber-800 dark:text-amber-200 text-[10px] font-black">
                <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />
                Ø§Ù„Ø£ÙˆØ§Ø¦Ù„
              </span>
            </div>

            {kioskCompactMode && (
              <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                <button
                  type="button"
                  onClick={triggerConfetti}
                  className="no-3d px-2.5 py-1 rounded-lg bg-gradient-to-b from-amber-300 to-amber-400 hover:from-amber-200 hover:to-amber-300 text-slate-950 border border-amber-500/70 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer shadow-2xs"
                >
                  <PartyPopper className="w-3 h-3" />
                  <span>Ø§Ø­ØªÙØ§Ù„</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleShareUrl(getWallShareUrl(), 'ØªÙ… Ù†Ø³Ø® Ø±Ø§Ø¨Ø· Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¨ÙˆÙƒ Ù„Ù„Ù…Ø´Ø§Ø±ÙƒØ©')}
                  className="no-3d px-2.5 py-1 rounded-lg bg-emerald-100/95 hover:bg-emerald-200 dark:bg-emerald-500/20 dark:hover:bg-emerald-500/30 text-emerald-900 dark:text-emerald-200 border border-emerald-300/80 dark:border-emerald-500/40 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer shadow-2xs"
                >
                  <Share2 className="w-3 h-3" />
                  <span>Ù…Ø´Ø§Ø±ÙƒØ©</span>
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
                    className="no-3d px-2.5 py-1 rounded-lg bg-violet-100/95 hover:bg-violet-200 dark:bg-violet-500/20 dark:hover:bg-violet-500/30 text-violet-900 dark:text-violet-200 border border-violet-300/80 dark:border-violet-500/40 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer shadow-2xs"
                  >
                    <Palette className="w-3 h-3" />
                    <span>ØªØ®ØµÙŠØµ</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {orderedPodiumChampions.length > 0 ? (
            <div className="grid grid-cols-3 gap-2 sm:gap-3 items-end mt-auto pt-1">
              {orderedPodiumChampions.map((champ) => {
                const isFirst = champ.rank === 1;
                const isSecond = champ.rank === 2;
                const pedestalHeight = isFirst
                  ? 'min-h-[46px] sm:min-h-[54px]'
                  : isSecond
                  ? 'min-h-[36px] sm:min-h-[42px]'
                  : 'min-h-[30px] sm:min-h-[36px]';
                const pedestalStyle = isFirst
                  ? 'bg-gradient-to-b from-amber-300 via-amber-400 to-orange-400 text-slate-950 border-amber-200 nagah-podium-shimmer'
                  : isSecond
                  ? 'bg-gradient-to-b from-sky-200 via-sky-300 to-indigo-400 text-slate-950 border-sky-100'
                  : 'bg-gradient-to-b from-orange-200 via-amber-300 to-rose-400 text-slate-950 border-orange-100';
                const firstName = String(champ.name || '').trim().split(/\s+/)[0] || champ.name;

                return (
                  <div
                    key={champ.id || champ.code || champ.rank}
                    className={`group flex flex-col items-center text-center min-w-0 ${isFirst ? 'z-10' : ''}`}
                  >
                    <CartoonPodiumAvatar champion={champ} />
                    <p className="mt-1 text-[11px] sm:text-xs font-black text-slate-900 dark:text-white truncate max-w-full px-1">
                      {firstName}
                    </p>
                    <div className={`mt-1 w-full rounded-t-xl border-t shadow-xs px-1 py-1 flex items-center justify-center gap-1.5 relative overflow-hidden ${pedestalHeight} ${pedestalStyle}`}>
                      <span className="text-sm sm:text-lg font-black leading-none">
                        {champ.rank}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-full bg-white/85 text-slate-900 text-[9.5px] sm:text-[10px] font-mono font-black tabular-nums whitespace-nowrap">
                        {champ.points} â˜…
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-5 text-center space-y-1">
              <Trophy className="w-6 h-6 text-amber-400 mx-auto" />
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Ù…Ù†ØµØ© Ø§Ù„ØªØªÙˆÙŠØ¬ Ø¨Ø§Ù†ØªØ¸Ø§Ø± Ø£Ø¨Ø·Ø§Ù„Ù†Ø§!
              </p>
            </div>
          )}
        </div>

        {/* Small Neat Ø§Ø¹Ø±Ù ØªØ±ØªÙŠØ¨Ùƒ Card */}
        <div className="lg:col-span-4 flex flex-col">
          {personalRankCard}
        </div>
      </div>
    </section>
  );

  const honorBoardSection = null;

  const latestCertsSpotlight = latestCertPosts.length > 0 ? (
    <section className="hidden 2xl:flex flex-col bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs space-y-3">
      <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
        <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
          <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>Ø£Ø­Ø¯Ø« Ø§Ù„Ø´Ù‡Ø§Ø¯Ø§Øª Ø§Ù„Ù…ÙˆØ«Ù‚Ø©</span>
        </h3>
        <button
          type="button"
          onClick={() => setFeedFilter('certificates')}
          className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
        >
          Ø¹Ø±Ø¶ Ø§Ù„ÙƒÙ„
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
                {cp.certificateData?.courseName || cp.certificateData?.awardTitle || 'Ø´Ù‡Ø§Ø¯Ø© ØªÙ‚Ø¯ÙŠØ± Ù…Ø¹ØªÙ…Ø¯Ø©'}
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
            ? 'Ø§ÙƒØªØ¨ Ø¥Ø¹Ù„Ø§Ù†Ø§Ù‹ Ø£Ùˆ Ø´Ø§Ø±Ùƒ Ø¥Ù†Ø¬Ø§Ø²Ø§Ù‹ Ø¬Ø¯ÙŠØ¯Ø§Ù‹...'
            : 'Ø´Ø§Ø±Ùƒ Ù…Ø´Ø±ÙˆØ¹Ùƒ Ø£Ùˆ Ø¥Ù†Ø¬Ø§Ø²Ùƒ ÙÙŠ Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¨ÙˆÙƒ...'}
        </button>
        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className={`px-3.5 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black shrink-0 cursor-pointer flex items-center gap-1.5 whitespace-nowrap shadow-xs ${theme.button}`}
        >
          <Plus className="w-4 h-4" />
          <span>Ù†Ø´Ø±</span>
        </button>
      </div>

      {/* Quick Media Bar â€” Soft Tinted Balanced 3D Buttons */}
      <div className="grid grid-cols-3 gap-1.5 sm:gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
        <button
          type="button"
          onClick={() => postImageInputRef.current?.click()}
          className="no-3d portal-tab-3d py-2 px-2 rounded-xl bg-gradient-to-b from-emerald-50 to-emerald-100 hover:from-emerald-100 hover:to-emerald-200 dark:from-emerald-500/20 dark:to-emerald-600/25 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-500/35 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <ImageIcon className="w-4 h-4 shrink-0" />
          <span>ØµÙˆØ±Ø©</span>
        </button>
        <button
          type="button"
          onClick={() => postVideoInputRef.current?.click()}
          className="no-3d portal-tab-3d py-2 px-2 rounded-xl bg-gradient-to-b from-sky-50 to-sky-100 hover:from-sky-100 hover:to-sky-200 dark:from-sky-500/20 dark:to-sky-600/25 text-sky-800 dark:text-sky-200 border border-sky-200 dark:border-sky-500/35 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <Film className="w-4 h-4 shrink-0" />
          <span>ÙÙŠØ¯ÙŠÙˆ</span>
        </button>
        <button
          type="button"
          onClick={() => postDocInputRef.current?.click()}
          className="no-3d portal-tab-3d py-2 px-2 rounded-xl bg-gradient-to-b from-amber-50 to-amber-100 hover:from-amber-100 hover:to-amber-200 dark:from-amber-500/20 dark:to-amber-600/25 text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-500/35 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <Presentation className="w-4 h-4 shrink-0" />
          <span>Ù…Ù„Ù / Ø¹Ø±Ø¶</span>
        </button>
      </div>

      {/* Colored Balanced 3D Segmented Filter Bar */}
      <div className="flex items-center gap-2">
        <div className="flex-1 grid grid-cols-4 gap-1.5">
          {[
            {
              id: 'all',
              label: `Ø§Ù„ÙƒÙ„ (${posts.length})`,
              activeCls: 'bg-gradient-to-b from-indigo-500 to-indigo-600 text-white border-indigo-600',
              idleCls: 'bg-gradient-to-b from-indigo-50 to-indigo-100/80 dark:from-indigo-500/18 dark:to-indigo-600/20 text-indigo-800 dark:text-indigo-200 border-indigo-200 dark:border-indigo-500/35'
            },
            {
              id: 'certificates',
              label: `Ø§Ù„Ø´Ù‡Ø§Ø¯Ø§Øª (${totalCertPosts})`,
              activeCls: 'bg-gradient-to-b from-emerald-500 to-teal-600 text-white border-emerald-600',
              idleCls: 'bg-gradient-to-b from-emerald-50 to-emerald-100/80 dark:from-emerald-500/18 dark:to-emerald-600/20 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-500/35'
            },
            {
              id: 'media',
              label: 'Ø§Ù„Ù…Ø´Ø§Ø±ÙŠØ¹',
              activeCls: 'bg-gradient-to-b from-sky-500 to-blue-600 text-white border-sky-600',
              idleCls: 'bg-gradient-to-b from-sky-50 to-sky-100/80 dark:from-sky-500/18 dark:to-sky-600/20 text-sky-800 dark:text-sky-200 border-sky-200 dark:border-sky-500/35'
            },
            {
              id: savedPostIds.length > 0 ? 'saved' : 'posts',
              label: savedPostIds.length > 0 ? `Ø§Ù„Ù…Ø­ÙÙˆØ¸Ø§Øª (${savedPostIds.length})` : 'Ø§Ù„Ù…Ø´Ø§Ø±ÙƒØ§Øª',
              activeCls: 'bg-gradient-to-b from-violet-500 to-purple-600 text-white border-violet-600',
              idleCls: 'bg-gradient-to-b from-violet-50 to-violet-100/80 dark:from-violet-500/18 dark:to-violet-600/20 text-violet-800 dark:text-violet-200 border-violet-200 dark:border-violet-500/35'
            }
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFeedFilter(tab.id as any)}
              className={`no-3d portal-tab-3d py-1.5 px-1.5 sm:px-2.5 rounded-xl border text-[11px] sm:text-xs font-black cursor-pointer truncate ${
                feedFilter === tab.id ? tab.activeCls : tab.idleCls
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
          title="ØªØ­Ø¯ÙŠØ« Ø§Ù„Ù…Ù†Ø´ÙˆØ±Ø§Øª"
          className="no-3d portal-tab-3d p-2 rounded-xl bg-gradient-to-b from-amber-50 to-amber-100 hover:from-amber-100 hover:to-amber-200 dark:from-amber-500/20 dark:to-amber-600/25 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-500/35 shrink-0 cursor-pointer disabled:opacity-60"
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
      {canEditAvatar && (
        <input
          ref={avatarInputRef}
          type="file"
          accept="image/*"
          onChange={handleAvatarFileChange}
          className="hidden"
        />
      )}

      {/* Subtle Drag-Drop Overlay */}
      {isDragActive && (
        <div className="fixed inset-0 z-[110] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-6 pointer-events-none">
          <div className="bg-white dark:bg-slate-900 border-2 border-dashed border-emerald-500 rounded-3xl px-8 py-10 text-center space-y-2 shadow-2xl max-w-md w-full">
            <Upload className="w-10 h-10 text-emerald-500 mx-auto" />
            <p className="text-base font-black text-slate-900 dark:text-white">
              Ø£ÙÙ„Øª Ø§Ù„Ù…Ù„Ù Ù„Ù†Ø´Ø±Ù‡ Ø¹Ù„Ù‰ Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¨ÙˆÙƒ
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              ØµÙˆØ±Ø© Â· ÙÙŠØ¯ÙŠÙˆ Â· Ù…Ø³ØªÙ†Ø¯ Â· Ø¹Ø±Ø¶ ØªÙ‚Ø¯ÙŠÙ…ÙŠ
            </p>
          </div>
        </div>
      )}

      {/* Joyful Nagah Book Hero, Creative Cartoon-Framed Podium & Private Anti-Bullying Personal Rank */}
      <NagahConfettiBurst burstKey={confettiBurstKey} />
      {joyfulCelebrationShowcase}

      {/* CLEAN UNIFIED LAYOUT (Brand Strip -> Compact Podium + Ø§Ø¹Ø±Ù ØªØ±ØªÙŠØ¨Ùƒ -> Full-Width Posts Feed) */}
      <div className={fullWidth && latestCertPosts.length > 0 ? 'grid grid-cols-1 2xl:grid-cols-12 gap-4 items-start' : 'space-y-3.5'}>
        {/* MAIN FEED COLUMN â€” NO lonely detached sidebar profile box! */}
        <div className={fullWidth && latestCertPosts.length > 0 ? '2xl:col-span-9 space-y-3.5 min-w-0' : 'space-y-3.5 min-w-0'}>
          {composerAndFilterBlock}

          {isGlobalSearchActive && (
            <div className="bg-amber-50/90 dark:bg-amber-500/10 border border-amber-300/80 dark:border-amber-500/35 rounded-2xl p-3 space-y-2.5 shadow-xs">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 text-xs font-black text-amber-900 dark:text-amber-200 min-w-0">
                  <Search className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span className="truncate">
                    Ù†ØªØ§Ø¦Ø¬ Ø§Ù„Ø¨Ø­Ø« Ø¹Ù† Â«{externalSearchQuery.trim()}Â»: {filteredPosts.length} Ù…Ù†Ø´ÙˆØ±/Ø´Ù‡Ø§Ø¯Ø©
                    {matchingChampions.length > 0 ? ` Â· ${matchingChampions.length} Ø¨Ø·Ù„` : ''}
                  </span>
                </div>
                {onClearExternalSearch && (
                  <button
                    type="button"
                    onClick={onClearExternalSearch}
                    className="no-3d px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-amber-300 dark:border-amber-500/30 text-[11px] font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Ù…Ø³Ø­ Ø§Ù„Ø¨Ø­Ø«</span>
                  </button>
                )}
              </div>

              {matchingChampions.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1 border-t border-amber-200/70 dark:border-amber-500/20">
                  {matchingChampions.map((champ) => (
                    <div
                      key={`${champ.code}-${champ.rank}`}
                      className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white/95 dark:bg-slate-900/90 border border-amber-200 dark:border-amber-500/30 text-xs shadow-xs"
                    >
                      <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span className="font-black text-slate-900 dark:text-white">{champ.name}</span>
                      <span className="text-[10px] font-mono text-indigo-600 dark:text-indigo-400">{champ.code}</span>
                      <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">{champ.points} Ù†Ù‚Ø·Ø©</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {!isLoading && wallLoadError && posts.length > 0 && (
            <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/35 rounded-2xl px-3 py-2 text-[11px] font-bold text-amber-900 dark:text-amber-200 flex items-center justify-between gap-2 flex-wrap">
              <span className="flex items-center gap-1.5 min-w-0">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
                <span>ØªØ¹Ø°Ø± ØªØ­Ø¯ÙŠØ« Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¨ÙˆÙƒ Ù…Ù† Ø§Ù„Ø®Ø§Ø¯Ù… â€” ÙŠØªÙ… Ø¹Ø±Ø¶ Ø¢Ø®Ø± Ù†Ø³Ø®Ø© Ù…Ø­ÙÙˆØ¸Ø© Ø¹Ù„Ù‰ Ø¬Ù‡Ø§Ø²Ùƒ.</span>
              </span>
              <button
                type="button"
                onClick={() => fetchPosts(true)}
                disabled={isRefreshing}
                className="no-3d px-2.5 py-1 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black cursor-pointer disabled:opacity-60 shrink-0"
              >
                Ø¥Ø¹Ø§Ø¯Ø© Ø§Ù„Ù…Ø­Ø§ÙˆÙ„Ø©
              </button>
            </div>
          )}

          {isLoading ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center text-xs text-slate-500">
              Ø¬Ø§Ø±ÙŠ ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ù…Ù†Ø´ÙˆØ±Ø§Øª ÙˆØ§Ù„Ø´Ù‡Ø§Ø¯Ø§Øª...
            </div>
          ) : wallLoadError && posts.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-amber-200 dark:border-amber-500/30 p-8 text-center space-y-3">
              <div className="mx-auto w-11 h-11 rounded-2xl bg-amber-100 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <p className="text-sm font-black text-slate-900 dark:text-white">ØªØ¹Ø°Ø± Ø§Ù„Ø§ØªØµØ§Ù„ Ø¨Ø®Ø§Ø¯Ù… Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¨ÙˆÙƒ</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-lg mx-auto leading-relaxed">
                {wallLoadError}
              </p>
              <button
                type="button"
                onClick={() => fetchPosts(true)}
                disabled={isRefreshing}
                className="no-3d px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>Ø¥Ø¹Ø§Ø¯Ø© Ø§Ù„Ù…Ø­Ø§ÙˆÙ„Ø©</span>
              </button>
            </div>
          ) : filteredPosts.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-2 text-xs text-slate-500 dark:text-slate-400">
              <p className="font-bold">
                {isGlobalSearchActive
                  ? `Ù„Ù… ÙŠØªÙ… Ø§Ù„Ø¹Ø«ÙˆØ± Ø¹Ù„Ù‰ Ù†ØªØ§Ø¦Ø¬ Ù…Ø·Ø§Ø¨Ù‚Ø© Ù„Ù€ Â«${externalSearchQuery.trim()}Â»`
                  : 'Ù„Ø§ ØªÙˆØ¬Ø¯ Ù…Ù†Ø´ÙˆØ±Ø§Øª ÙÙŠ Ù‡Ø°Ø§ Ø§Ù„Ù‚Ø³Ù… Ø­Ø§Ù„ÙŠØ§Ù‹'}
              </p>
              {isGlobalSearchActive && onClearExternalSearch && (
                <button
                  type="button"
                  onClick={onClearExternalSearch}
                  className="no-3d px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer"
                >
                  Ø¹Ø±Ø¶ ÙƒÙ„ Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¨ÙˆÙƒ
                </button>
              )}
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
                  <span>Ù…Ù†Ø´ÙˆØ± Ù…Ø«Ø¨Øª ÙÙŠ Ø£Ø¹Ù„Ù‰ Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¨ÙˆÙƒ</span>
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
                        {(post.authorName || 'Ø¹').charAt(0)}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-sm font-black text-slate-900 dark:text-white leading-snug">
                      <span className="truncate">{post.authorName}</span>
                      {isOfficial && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                      {Array.isArray(post.mentions) && post.mentions.length > 0 && (
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          â€” Ù…Ø¹{' '}
                          {post.mentions.map((m, mIdx) => (
                            <React.Fragment key={`${m.name}-${mIdx}`}>
                              {mIdx > 0 && <span className="text-slate-400">ØŒ </span>}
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
                          <span aria-hidden="true">Â·</span>
                          <span>ØªÙ… Ø§Ù„ØªØ¹Ø¯ÙŠÙ„</span>
                        </>
                      )}
                      {post.tag && (
                        <>
                          <span aria-hidden="true">Â·</span>
                          <span>{post.tag}</span>
                        </>
                      )}
                      {post.authorCode && (
                        <>
                          <span aria-hidden="true">Â·</span>
                          <span className="font-mono">{post.authorCode}</span>
                        </>
                      )}
                      {isSaved && (
                        <>
                          <span aria-hidden="true">Â·</span>
                          <span className="text-amber-600 dark:text-amber-400 font-bold">Ù…Ø­ÙÙˆØ¸</span>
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
                    aria-label="Ø®ÙŠØ§Ø±Ø§Øª Ø§Ù„Ù…Ù†Ø´ÙˆØ±"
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
                          <span>{post.pinned ? 'Ø¥Ù„ØºØ§Ø¡ ØªØ«Ø¨ÙŠØª Ø§Ù„Ù…Ù†Ø´ÙˆØ±' : 'ØªØ«Ø¨ÙŠØª ÙÙŠ Ø§Ù„Ø£Ø¹Ù„Ù‰'}</span>
                        </button>
                      )}

                      {canManage && (
                        <button
                          type="button"
                          onClick={() => handleOpenEditPost(post)}
                          className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 font-bold flex items-center gap-2.5 cursor-pointer text-right"
                        >
                          <Edit3 className="w-4 h-4 text-blue-500 shrink-0" />
                          <span>ØªØ¹Ø¯ÙŠÙ„ Ø§Ù„Ù…Ù†Ø´ÙˆØ±</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleToggleSaveBookmark(post.id)}
                        className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 font-bold flex items-center gap-2.5 cursor-pointer text-right"
                      >
                        <Bookmark className={`w-4 h-4 shrink-0 ${isSaved ? 'fill-amber-500 text-amber-500' : 'text-slate-500'}`} />
                        <span>{isSaved ? 'Ø¥Ø²Ø§Ù„Ø© Ù…Ù† Ø§Ù„Ù…Ø­ÙÙˆØ¸Ø§Øª' : 'Ø­ÙØ¸ Ø§Ù„Ù…Ù†Ø´ÙˆØ±'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenuPostId(null);
                          copyTextSafe(
                            getPostShareUrl(post),
                            'ØªÙ… Ù†Ø³Ø® Ø±Ø§Ø¨Ø· Ø§Ù„Ù…Ù†Ø´ÙˆØ± Ù…Ø¹ Ø§Ù„Ù…Ø¹Ø§ÙŠÙ†Ø©'
                          );
                        }}
                        className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 font-bold flex items-center gap-2.5 cursor-pointer text-right"
                      >
                        <Copy className="w-4 h-4 text-slate-500 shrink-0" />
                        <span>Ù†Ø³Ø® Ø±Ø§Ø¨Ø· Ø§Ù„Ù…Ù†Ø´ÙˆØ±</span>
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
                          <span>ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ù…Ø±ÙÙ‚</span>
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => handleReportPost(post.id)}
                        className="w-full px-3 py-2 rounded-xl hover:bg-amber-50 dark:hover:bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold flex items-center gap-2.5 cursor-pointer text-right"
                      >
                        <Flag className="w-4 h-4 shrink-0" />
                        <span>{reportedPostIds.includes(post.id) ? 'ØªÙ… Ø§Ù„Ø¥Ø¨Ù„Ø§Øº' : 'Ø¥Ø¨Ù„Ø§Øº'}</span>
                      </button>

                      {canManage && (
                        <div className="pt-1 mt-1 border-t border-slate-100 dark:border-slate-800">
                          {confirmDeletePostId === post.id ? (
                            <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-500/15 space-y-2">
                              <p className="text-[11px] font-black text-rose-700 dark:text-rose-300">
                                {(mode === 'admin' || mode === 'trainer') ? 'Ø­Ø°Ù Ù‡Ø°Ø§ Ø§Ù„Ù…Ù†Ø´ÙˆØ± Ù†Ù‡Ø§Ø¦ÙŠØ§Ù‹ Ù…Ù† Ø¹Ù†Ø¯ Ø§Ù„Ø¬Ù…ÙŠØ¹ØŸ' : 'ØªØ£ÙƒÙŠØ¯ Ø­Ø°Ù Ù…Ù†Ø´ÙˆØ±Ùƒ Ù†Ù‡Ø§Ø¦ÙŠØ§Ù‹ØŸ'}
                              </p>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleDeletePost(post)}
                                  className="flex-1 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-black cursor-pointer"
                                >
                                  Ø­Ø°Ù Ù†Ù‡Ø§Ø¦ÙŠ
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeletePostId(null)}
                                  className="flex-1 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold cursor-pointer"
                                >
                                  Ø¥Ù„ØºØ§Ø¡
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
                              <span>{(mode === 'admin' || mode === 'trainer') ? 'Ø­Ø°Ù Ø§Ù„Ù…Ù†Ø´ÙˆØ± Ù…Ù† Ø¹Ù†Ø¯ Ø§Ù„Ø¬Ù…ÙŠØ¹' : 'Ø­Ø°Ù Ø§Ù„Ù…Ù†Ø´ÙˆØ±'}</span>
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
                    traineeName: cert.traineeName || 'Ø§Ù„Ù…ØªØ¯Ø±Ø¨ Ø§Ù„Ù…ØªÙ…ÙŠØ²',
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
                        ? `${cert.certificateTitleEn || 'Certificate'} â€” ${cert.traineeName}`
                        : `${cert.certificateTitle || 'Ø´Ù‡Ø§Ø¯Ø© ØªÙ‚Ø¯ÙŠØ±'} â€” ${cert.traineeName}`,
                      certificateHtml: srcDoc,
                      verifyUrl: cert.verifyUrl
                    })
                  }
                  onCopyVerify={(url) => copyTextSafe(url, isEnCert ? 'Verification link copied' : 'ØªÙ… Ù†Ø³Ø® Ø±Ø§Ø¨Ø· Ø§Ù„ØªÙˆØ«ÙŠÙ‚')}
                />
              )}

              {/* Notice visual highlight */}
              {post.type === 'notice' && (
                <div className="mx-4 mb-3 px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
                  <Megaphone className="w-4 h-4 shrink-0" />
                  <span>Ø¥Ø¹Ù„Ø§Ù† Ø±Ø³Ù…ÙŠ â€” {effectiveCenterName}</span>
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

              {/* Post Image if attached â€” crisp framing + IndexedDB fallback + click-to-zoom */}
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
                    <span className="text-xs leading-none">ðŸ‘</span>
                  )}
                  <span className="tabular-nums font-semibold">
                    {post.likesCount || 0} {activeReactionSummary.length > 0 ? 'ØªÙØ§Ø¹Ù„' : 'Ø¥Ø¹Ø¬Ø§Ø¨'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setExpandedCommentsMap(prev => ({ ...prev, [post.id]: !prev[post.id] }))}
                  className="hover:underline cursor-pointer tabular-nums"
                >
                  {post.commentsCount || 0} ØªØ¹Ù„ÙŠÙ‚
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
                        <span>Ø¥Ø¹Ø¬Ø§Ø¨</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setReactionTrayPostId(prev => (prev === post.id ? null : post.id))}
                    aria-label="Ø§Ø®ØªÙŠØ§Ø± ØªÙØ§Ø¹Ù„"
                    title="ØªÙØ§Ø¹Ù„Ø§Øª Ø¥Ø¶Ø§ÙÙŠØ©"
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
                  <span>ØªØ¹Ù„ÙŠÙ‚</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleShareUrl(getPostShareUrl(post), 'ØªÙ… Ù†Ø³Ø® Ø±Ø§Ø¨Ø· Ø§Ù„Ù…Ù†Ø´ÙˆØ± Ù…Ø¹ ØµÙˆØ±Ø© Ø§Ù„Ù…Ø¹Ø§ÙŠÙ†Ø©')}
                  className="py-2.5 flex items-center justify-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Ù…Ø´Ø§Ø±ÙƒØ©</span>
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
                        Ø¹Ø±Ø¶ Ø¬Ù…ÙŠØ¹ Ø§Ù„ØªØ¹Ù„ÙŠÙ‚Ø§Øª ({post.comments.length})
                      </button>
                    )}
                    {(showComments ? post.comments : post.comments.slice(-3)).map(c => (
                      <div key={c.id} className="flex items-start gap-2.5 group">
                        <div className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center text-[11px] font-black shrink-0 mt-0.5">
                          {(c.authorName || 'Ø¹').charAt(0)}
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
                                  title="Ø­Ø°Ù Ø§Ù„ØªØ¹Ù„ÙŠÙ‚"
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
                    placeholder="Ø§ÙƒØªØ¨ ØªØ¹Ù„ÙŠÙ‚Ø§Ù‹..."
                    value={commentInputMap[post.id] || ''}
                    onChange={e => setCommentInputMap(prev => ({ ...prev, [post.id]: e.target.value }))}
                    onKeyDown={e => { if (e.key === 'Enter') handleAddComment(post.id); }}
                    className="flex-1 px-3.5 py-2 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddComment(post.id)}
                    className={`p-2 rounded-full cursor-pointer shrink-0 ${theme.button}`}
                    aria-label="Ø¥Ø±Ø³Ø§Ù„ Ø§Ù„ØªØ¹Ù„ÙŠÙ‚"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          );
        };

        const visiblePosts = filteredPosts.slice(0, visiblePostCount);
        const remainingPosts = Math.max(0, filteredPosts.length - visiblePosts.length);

        return (
          <div className="space-y-4 2xl:space-y-5">
            {visiblePosts.map(renderPostCard)}
            {remainingPosts > 0 && (
              <div className="flex justify-center pt-1 pb-2">
                <button
                  type="button"
                  onClick={() => setVisiblePostCount((prev) => prev + 10)}
                  className="portal-tab-3d px-6 py-2.5 rounded-2xl bg-gradient-to-b from-amber-50 to-amber-100 hover:from-amber-100 hover:to-amber-200 dark:from-amber-500/20 dark:to-amber-600/25 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-500/40 text-xs font-black flex items-center gap-2 cursor-pointer"
                >
                  <ChevronDown className="w-4 h-4" />
                  <span>Ø¹Ø±Ø¶ Ø§Ù„Ù…Ø²ÙŠØ¯ Ù…Ù† Ø§Ù„Ù…Ù†Ø´ÙˆØ±Ø§Øª ÙˆØ§Ù„Ø´Ù‡Ø§Ø¯Ø§Øª (Ù…ØªØ¨Ù‚ÙŠ {remainingPosts})</span>
                </button>
              </div>
            )}
          </div>
        );
      })()}
        </div>

        {/* LEFT COLUMN â€” WIDE DESKTOP (19"-24" / 2xl+) ONLY: Royal Honor Podium + Latest Certificates */}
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
              <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">Ù…Ø´Ø§Ø±ÙƒØ© Ù…Ø´Ø±ÙˆØ¹ Ø£Ùˆ Ù…Ù†Ø´ÙˆØ± Ø¬Ø¯ÙŠØ¯</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Ø§Ø±ÙØ¹ ØµÙˆØ±Ø© Ø£Ùˆ ÙÙŠØ¯ÙŠÙˆ Ø£Ùˆ PDF Ø£Ùˆ PowerPointØŒ Ø£Ùˆ Ø§ÙƒØªØ¨ <kbd className="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[10px]">@</kbd> Ù„Ù„Ø¥Ø´Ø§Ø±Ø© Ù„Ø²Ù…ÙŠÙ„Ùƒ
              </p>
            </div>
            <form onSubmit={handleCreatePost} className="space-y-3">
              {!currentUser && (
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Ø§Ù„Ø§Ø³Ù…"
                    value={postAuthorName}
                    onChange={e => setPostAuthorName(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    placeholder="ÙƒÙˆØ¯ Ø§Ù„Ø·Ø§Ù„Ø¨ (Ø§Ø®ØªÙŠØ§Ø±ÙŠ)"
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
                  placeholder="Ø§ÙƒØªØ¨ ÙˆØµÙ Ø§Ù„Ù…Ø´Ø±ÙˆØ¹ Ø£Ùˆ Ø§ÙƒØªØ¨ @ Ù„Ù„Ø¥Ø´Ø§Ø±Ø© Ù„Ø²Ù…ÙŠÙ„ Ø£Ùˆ Ù…Ø¯Ø±Ø¨..."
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
                          {cand.role === 'trainer' ? 'Ù…Ø¯Ø±Ø¨' : cand.code || 'Ø·Ø§Ù„Ø¨'}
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
                  <span>Ø¥Ø´Ø§Ø±Ø© Ù„Ø²Ù…ÙŠÙ„ Ø£Ùˆ Ù…Ø¯Ø±Ø¨ (@)</span>
                </button>

                {showTagPickerFor === 'create' && (
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2">
                    <input
                      type="text"
                      placeholder="Ø§Ø¨Ø­Ø« Ø¨Ø§Ù„Ø§Ø³Ù… Ø£Ùˆ Ø§Ù„ÙƒÙˆØ¯..."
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
                            {cand.role === 'trainer' ? 'Ù…Ø¯Ø±Ø¨' : cand.code || 'Ø·Ø§Ù„Ø¨'}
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
                  <LocalResilientImg src={postImage} alt="Ù…Ø¹Ø§ÙŠÙ†Ø© Ø§Ù„ØµÙˆØ±Ø©" className="w-full max-h-60 object-contain" />
                  <button
                    type="button"
                    onClick={() => setPostImage('')}
                    className="absolute top-2 left-2 px-2 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer shadow"
                  >
                    <X className="w-3 h-3" />
                    <span>Ø­Ø°Ù</span>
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
                      <span>Ø¥Ø²Ø§Ù„Ø©</span>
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
                  <span>ØµÙˆØ±Ø©</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(attachmentBusyLabel)}
                  onClick={() => postVideoInputRef.current?.click()}
                  className="py-2 px-2 rounded-xl bg-sky-50 hover:bg-sky-100 dark:bg-sky-500/15 dark:hover:bg-sky-500/25 text-sky-700 dark:text-sky-300 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Film className="w-4 h-4" />
                  <span>ÙÙŠØ¯ÙŠÙˆ</span>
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
                {isSubmitting ? 'Ø¬Ø§Ø±ÙŠ Ø§Ù„Ù†Ø´Ø± ÙˆØ§Ù„Ù…Ø²Ø§Ù…Ù†Ø©...' : 'Ù†Ø´Ø± Ø¹Ù„Ù‰ Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¨ÙˆÙƒ'}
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
              <span>ØªØ¹Ø¯ÙŠÙ„ Ø§Ù„Ù…Ù†Ø´ÙˆØ±</span>
            </h3>
            <form onSubmit={handleSaveEditPost} className="space-y-3">
              <div className="relative">
                <textarea
                  ref={editTextareaRef}
                  rows={4}
                  value={editContent}
                  onChange={e => handleMentionTextChange('edit', e.target.value, e.target.selectionStart)}
                  placeholder="Ø¹Ø¯Ù‘Ù„ Ù†Øµ Ø§Ù„Ù…Ù†Ø´ÙˆØ± Ø£Ùˆ Ø§ÙƒØªØ¨ @ Ù„Ù„Ø¥Ø´Ø§Ø±Ø© Ù„Ø´Ø®Øµ..."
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
                        <span className="text-[10px] text-slate-400 shrink-0">{cand.role === 'trainer' ? 'Ù…Ø¯Ø±Ø¨' : cand.code || 'Ø·Ø§Ù„Ø¨'}</span>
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
                  <span>ØªØ¹Ø¯ÙŠÙ„ Ø§Ù„Ø¥Ø´Ø§Ø±Ø© Ù„Ø£Ø´Ø®Ø§Øµ (@)</span>
                </button>

                {showTagPickerFor === 'edit' && (
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2">
                    <input
                      type="text"
                      placeholder="Ø§Ø¨Ø­Ø« Ø¨Ø§Ù„Ø§Ø³Ù… Ø£Ùˆ Ø§Ù„ÙƒÙˆØ¯..."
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
                          <span className="text-[10px] text-slate-400 shrink-0">{cand.role === 'trainer' ? 'Ù…Ø¯Ø±Ø¨' : cand.code || 'Ø·Ø§Ù„Ø¨'}</span>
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
                  Ø¥Ù„ØºØ§Ø¡
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className={`flex-1 py-2.5 rounded-xl font-black text-xs cursor-pointer disabled:opacity-60 ${theme.button}`}
                >
                  {isSavingEdit ? 'Ø¬Ø§Ø±ÙŠ Ø§Ù„Ø­ÙØ¸...' : 'Ø­ÙØ¸ Ø§Ù„ØªØ¹Ø¯ÙŠÙ„Ø§Øª'}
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
              <span>ØªØ®ØµÙŠØµ Ø§Ù„ØµÙØ­Ø©</span>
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
                  <span>ØµÙˆØ±Ø© ØºÙ„Ø§Ù</span>
                </button>
                {draftCoverImg && (
                  <button
                    type="button"
                    onClick={() => setDraftCoverImg('')}
                    className="px-2 py-1 rounded-lg bg-rose-600/80 text-white text-[11px] font-bold cursor-pointer"
                  >
                    Ø­Ø°Ù
                  </button>
                )}
              </div>
              <input ref={coverInputRef} type="file" accept="image/*" onChange={handleCoverFileChange} className="hidden" />
            </div>

            {/* Color picker */}
            <div>
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-2">Ù„ÙˆÙ† Ø§Ù„ØºÙ„Ø§Ù</span>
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
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">ÙˆØµÙ Ø§Ù„ØµÙØ­Ø©</span>
                <input
                  type="text"
                  value={draftTagline}
                  onChange={e => setDraftTagline(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  placeholder="ÙˆØµÙ Ù…Ø®ØªØµØ± Ù„Ù„Ù…Ø±ÙƒØ²"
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
                  <span>{isUploadingAvatar ? 'Ø¬Ø§Ø±ÙŠ Ø§Ù„Ø±ÙØ¹...' : 'ØªØºÙŠÙŠØ± ØµÙˆØ±ØªÙŠ'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleSaveProfileCustomization}
                className={`${canEditAvatar ? 'flex-1' : 'w-full'} py-2.5 rounded-xl font-black text-xs cursor-pointer ${theme.button}`}
              >
                Ø­ÙØ¸ Ø§Ù„ØªØ®ØµÙŠØµ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
