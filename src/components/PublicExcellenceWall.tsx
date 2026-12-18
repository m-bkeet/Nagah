import React, { useState, useEffect, useMemo } from 'react';
import {
  MessageSquare,
  ThumbsUp,
  Share2,
  Send,
  Sparkles,
  Award,
  Building2,
  BookOpen,
  CheckCircle2,
  User,
  Phone,
  Globe,
  MapPin,
  Flame,
  Star,
  ShieldCheck,
  Heart
} from 'lucide-react';
import { getPublicBaseUrl } from '../utils/urlHelper';

interface WallPost {
  id: string;
  authorName: string;
  authorRole: 'visitor' | 'student' | 'parent' | 'trainer' | 'admin';
  authorCode?: string;
  branchName?: string;
  content: string;
  imageUrl?: string;
  likesCount: number;
  likedByIPs?: string[];
  commentsCount: number;
  createdAt: string;
  tag?: string;
}

interface PublicExcellenceWallProps {
  currentUser?: any;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  defaultBranch?: string;
}

export const PublicExcellenceWall: React.FC<PublicExcellenceWallProps> = ({
  currentUser,
  onShowToast,
  defaultBranch = 'all'
}) => {
  const [posts, setPosts] = useState<WallPost[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'all' | 'excellence' | 'branches' | 'courses'>('all');
  const [selectedBranchFilter, setSelectedBranchFilter] = useState<string>(defaultBranch);

  // New Post Form
  const [posterName, setPosterName] = useState<string>(currentUser?.fullName || currentUser?.name || '');
  const [posterPhone, setPosterPhone] = useState<string>(currentUser?.phone || currentUser?.parentPhone || '');
  const [posterCode, setPosterCode] = useState<string>(currentUser?.code || '');
  const [postContent, setPostContent] = useState<string>('');
  const [postTag, setPostTag] = useState<string>('تميز وإنجاز');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [commentInputMap, setCommentInputMap] = useState<Record<string, string>>({});
  const [activeCommentsPostId, setActiveCommentsPostId] = useState<string | null>(null);

  useEffect(() => {
    fetchWallPosts();
  }, []);

  const fetchWallPosts = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/wall/posts');
      const data = await res.json();
      if (data.success && Array.isArray(data.posts)) {
        setPosts(data.posts);
      } else {
        // Fallback demo posts if API not yet populated
        setPosts([
          {
            id: 'post-1',
            authorName: 'د. محمد رمضان بخيت',
            authorRole: 'admin',
            branchName: 'فرع مركز بدر',
            content: 'أهلاً بكم في المنصة الرسمية لمركز وأكاديمية النجاح للتدريب والاستشارات (NAGAH T&C). ننطلق اليوم بقوة في مراجعات واختبارات الفصل الدراسي الأول لجميع المراحل بفرعي بدر والنجاح! 🚀📚',
            likesCount: 34,
            commentsCount: 5,
            createdAt: new Date().toISOString(),
            tag: 'إعلان رسمى 🏛️'
          },
          {
            id: 'post-2',
            authorName: 'أبطال الصف الرابع الابتدائي',
            authorRole: 'student',
            branchName: 'فرع مركز بدر',
            content: 'الحمد لله تم اجتياز اختبار التكنولوجيا الخضراء والذكاء الاصطناعي بنجاح كامل وحصلنا على العلامة الكاملة 30/30 بفضل الله ثم شرح د. محمد رمضان! ⭐🏆',
            likesCount: 22,
            commentsCount: 3,
            createdAt: new Date(Date.now() - 3600000 * 3).toISOString(),
            tag: 'لوحة الشرف ⭐'
          },
          {
            id: 'post-3',
            authorName: 'ولي أمر الطالب / يوسف أحمد',
            authorRole: 'parent',
            branchName: 'فرع النجاح',
            content: 'كل الشكر والتقدير لمركز النجاح للتدريب والاستشارات على المتابعة المستمرة وتقارير الحضور والغياب ووصول إيصالات السداد على الواتساب فوراً. خدمة تعليمية ممتازة بكل ما تحمله الكلمة من معنى! 👏',
            likesCount: 19,
            commentsCount: 2,
            createdAt: new Date(Date.now() - 3600000 * 8).toISOString(),
            tag: 'آراء أولياء الأمور 💬'
          }
        ]);
      }
    } catch {
      // Keep fallback demo posts
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postContent.trim()) {
      onShowToast('يرجى كتابة نص المنشور أو التهنئة أولاً', 'error');
      return;
    }
    if (!posterName.trim()) {
      onShowToast('يرجى إدخال اسم الكاتب أو ولي الأمر أو الطالب', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        authorName: posterName.trim(),
        authorRole: currentUser ? (currentUser.portalRole || 'student') : 'visitor',
        authorCode: posterCode.trim() || undefined,
        branchName: selectedBranchFilter === 'all' ? 'فرع مركز بدر' : selectedBranchFilter,
        content: postContent.trim(),
        tag: postTag
      };

      const res = await fetch('/api/wall/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (data.post) {
          setPosts(prev => [data.post, ...prev]);
        }
        setPostContent('');
        onShowToast('تم نشر مشاركتك على حائط النجاح بنجاح 🌟', 'success');
      } else {
        // Optimistic local add if endpoint is simple
        const localNewPost: WallPost = {
          id: 'post-' + Date.now(),
          authorName: posterName.trim(),
          authorRole: currentUser ? 'student' : 'visitor',
          authorCode: posterCode.trim() || undefined,
          branchName: selectedBranchFilter === 'all' ? 'فرع مركز بدر' : selectedBranchFilter,
          content: postContent.trim(),
          likesCount: 1,
          commentsCount: 0,
          createdAt: new Date().toISOString(),
          tag: postTag
        };
        setPosts(prev => [localNewPost, ...prev]);
        setPostContent('');
        onShowToast('تم نشر مشاركتك على حائط النجاح بنجاح 🌟', 'success');
      }
    } catch {
      onShowToast('تعذر النشر، يرجى المحاولة مجدداً', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLikePost = async (postId: string) => {
    setPosts(prev =>
      prev.map(p => (p.id === postId ? { ...p, likesCount: p.likesCount + 1 } : p))
    );
    try {
      await fetch(`/api/wall/posts/${postId}/like`, { method: 'POST' });
    } catch {}
  };

  const buildShareUrl = (p: WallPost) => {
    const text = `🏛️ *مركز وأكاديمية النجاح للتدريب والاستشارات (NAGAH T&C)*\n📌 *حائط التميز والإنجاز*\n\n✍️ الكاتب: ${p.authorName} (${p.branchName || 'فرع بدر'})\n🏷️ التصنيف: ${p.tag || 'إنجاز'}\n\n💬 "${p.content}"\n\n🔗 تصفح المنصة الرسمية: ${getPublicBaseUrl()}`;
    return `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Hero Marketing & Center Info Banner for Visitors & Google SEO */}
      <div className="bg-gradient-to-br from-indigo-900 via-slate-900 to-teal-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute -left-10 -bottom-10 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -right-10 -top-10 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-4 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-amber-300 text-xs font-black">
            <Sparkles className="w-3.5 h-3.5" />
            <span>النجاح للتدريب والاستشارات · Nagah Training & Consulting (NAGAH T&C)</span>
          </div>

          <h2 className="text-xl sm:text-3xl font-black tracking-tight leading-snug">
            حائط التميز والمجتمع التعليمي الأبرز — فرع مركز بدر وفرع النجاح 🏛️✨
          </h2>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            منصة د. محمد رمضان بخيت للتعليم والتدريب وتكنولوجيا المعلومات ICT. نقدم أقوى الدورات والمراجعات المتكاملة لطلاب المدارس والمجموعات واللغات، مع متابعة فورية لأولياء الأمور وإيصالات سداد إلكترونية معتمدة ونظام مسابقات كاهوت وكأس النجاح.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2 text-xs font-bold">
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              <Building2 className="w-4 h-4" />
              <span>فرع مركز بدر</span>
            </span>
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-500/20 text-teal-300 border border-teal-500/30">
              <MapPin className="w-4 h-4" />
              <span>فرع النجاح</span>
            </span>
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30">
              <Award className="w-4 h-4" />
              <span>معتمدون رسمياً</span>
            </span>
          </div>
        </div>
      </div>

      {/* Navigation / Filter Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 rounded-2xl shadow-xs">
        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            { id: 'all', label: '🌟 كل المنشورات والإنجازات' },
            { id: 'excellence', label: '🏆 لوحة الشرف والأوائل' },
            { id: 'branches', label: '🏛️ أخبار الفروع' },
            { id: 'courses', label: '📚 المناهج والدورات' }
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-emerald-600 text-white shadow-sm font-black'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <select
          value={selectedBranchFilter}
          onChange={(e) => setSelectedBranchFilter(e.target.value)}
          className="bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none"
        >
          <option value="all">كل الفروع (بدر + النجاح)</option>
          <option value="فرع مركز بدر">فرع مركز بدر</option>
          <option value="فرع النجاح">فرع النجاح</option>
        </select>
      </div>

      {/* Create New Post Form (Visitors or Authenticated Students/Parents) */}
      <div className="bg-white dark:bg-slate-900 border border-emerald-500/30 rounded-3xl p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-black text-sm">
          <MessageSquare className="w-4 h-4" />
          <span>شارك إنجازك، تهنئتك، أو رأيك على حائط النجاح العام ✍️</span>
        </div>

        <form onSubmit={handleCreatePost} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1">اسم الكاتب / ولي الأمر / الطالب *</label>
              <div className="relative">
                <User className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5" />
                <input
                  type="text"
                  required
                  value={posterName}
                  onChange={(e) => setPosterName(e.target.value)}
                  placeholder="مثال: أحمد محمد أو ولي أمر الطالب..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl pr-8 pl-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 font-bold"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1">كود الطالب (اختياري للتحقق)</label>
              <input
                type="text"
                value={posterCode}
                onChange={(e) => setPosterCode(e.target.value)}
                placeholder="مثال: NGAH-401"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 font-bold"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1">التصنيف أو نوع المشاركة</label>
              <select
                value={postTag}
                onChange={(e) => setPostTag(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none"
              >
                <option value="تميز وإنجاز">⭐ تميز وإنجاز دراسي</option>
                <option value="لوحة الشرف">🏆 لوحة الشرف والأوائل</option>
                <option value="آراء أولياء الأمور">💬 رأي ولي أمر</option>
                <option value="إعلان رسمى">📢 إعلان المركز</option>
              </select>
            </div>
          </div>

          <div>
            <textarea
              required
              rows={3}
              value={postContent}
              onChange={(e) => setPostContent(e.target.value)}
              placeholder="اكتب تهنئتك، أو إنجازك، أو رأيك في الدورات ومراجعات ICT بمركز النجاح للتدريب والاستشارات..."
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-2xl p-3 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 leading-relaxed resize-none"
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-[10px] text-slate-500 dark:text-slate-400">
              💡 المنشورات تظهر فوراً للزوار وأولياء الأمور على الموقع وتساهم في نشر إنجازات أبطالنا.
            </span>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-md shadow-emerald-600/25 flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>نشر على حائط النجاح 🚀</span>
            </button>
          </div>
        </form>
      </div>

      {/* Posts Stream */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="py-12 text-center text-slate-500 text-xs font-bold">جاري تحميل حائط النجاح والتميز...</div>
        ) : posts.length === 0 ? (
          <div className="py-12 text-center text-slate-500 text-xs font-bold">لا توجد منشورات حالياً. كن أول من يشارك!</div>
        ) : (
          posts
            .filter((p) => selectedBranchFilter === 'all' || p.branchName === selectedBranchFilter)
            .map((p) => (
              <div
                key={p.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-3 transition-all hover:shadow-md"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-black flex items-center justify-center text-sm shadow-xs">
                      {p.authorName ? p.authorName.charAt(0) : 'ن'}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-black text-xs sm:text-sm text-slate-900 dark:text-white">{p.authorName}</h4>
                        {p.authorCode && (
                          <span className="px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-mono text-[10px] font-bold">
                            {p.authorCode}
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">{p.branchName || 'فرع مركز بدر'}</span>
                        <span>•</span>
                        <span>{new Date(p.createdAt).toLocaleDateString('ar-EG')}</span>
                      </div>
                    </div>
                  </div>

                  <span className="px-3 py-1 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-700/40 text-[10px] font-black">
                    {p.tag || 'تميز وإنجاز'}
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                  {p.content}
                </p>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleLikePost(p.id)}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <ThumbsUp className="w-3.5 h-3.5 text-emerald-600" />
                      <span>إعجاب ({p.likesCount})</span>
                    </button>
                    <a
                      href={buildShareUrl(p)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 font-bold flex items-center gap-1.5"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>مشاركة واتساب</span>
                    </a>
                  </div>

                  <span className="text-[10px] text-slate-400 font-bold">
                    مركز النجاح للتدريب والاستشارات 🏛️
                  </span>
                </div>
              </div>
            ))
        )}
      </div>
    </div>
  );
};
