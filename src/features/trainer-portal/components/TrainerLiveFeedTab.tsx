import React, { useState } from 'react';
import { 
  Send, 
  Sparkles, 
  Paperclip, 
  Image as ImageIcon, 
  Pin, 
  Heart, 
  MessageCircle, 
  Share2, 
  MoreVertical,
  CheckCircle2,
  BookOpen,
  Calendar,
  Flame,
  Award,
  Users
} from 'lucide-react';
import { CommunityFeedView } from '../../community/CommunityFeedView';
import { useToast } from '../../../core/notifications/ToastContext';

interface TrainerLiveFeedTabProps {
  trainerName: string;
  trainerAvatar: string;
  specialization: string;
}

interface TrainerPost {
  id: string;
  authorName: string;
  authorAvatar: string;
  authorRole: string;
  createdAt: string;
  content: string;
  colorTheme: 'classic' | 'indigo' | 'sunset' | 'emerald';
  likesCount: number;
  commentsCount: number;
  isPinned?: boolean;
  hasLiked?: boolean;
  attachedFile?: { name: string; size: string };
}

export const TrainerLiveFeedTab: React.FC<TrainerLiveFeedTabProps> = ({
  trainerName,
  trainerAvatar,
  specialization
}) => {
  const { showToast, celebrate } = useToast();

  const [postContent, setPostContent] = useState('');
  const [selectedBg, setSelectedBg] = useState<'classic' | 'indigo' | 'sunset' | 'emerald'>('classic');
  const [isPublishing, setIsPublishing] = useState(false);

  const [trainerPosts, setTrainerPosts] = useState<TrainerPost[]>([
    {
      id: 'tp-1',
      authorName: trainerName,
      authorAvatar: trainerAvatar,
      authorRole: `مدرب معتمد • ${specialization}`,
      createdAt: 'منذ ساعتين',
      content: '🌟 تذكير لجميع متدربي مسار الذكاء الاصطناعي وبايثون: تم رفع تحدي الأسبوع الرابع في تبويب الواجبات، ويشمل بناء دالة بحث ثنائي متقدمة. لا تنسوا مراجعة الشرح المسجل في مستودع المواد العلمية!',
      colorTheme: 'indigo',
      likesCount: 14,
      commentsCount: 6,
      isPinned: true,
      hasLiked: true,
      attachedFile: { name: 'Binary_Search_CheatSheet.pdf', size: '1.4 MB' }
    },
    {
      id: 'tp-2',
      authorName: trainerName,
      authorAvatar: trainerAvatar,
      authorRole: `مدرب معتمد • ${specialization}`,
      createdAt: 'أمس 04:30 م',
      content: 'تهانينا الحارة للطالبة رفيف والزميل أحمد على تحقيقهما العلامة الكاملة 100% في مسابقة السرعة للـ Algorithm Challenge! تم منحكما أوسمة التميز البرمجية ⭐💻.',
      colorTheme: 'emerald',
      likesCount: 22,
      commentsCount: 9,
      isPinned: false,
      hasLiked: false
    }
  ]);

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!postContent.trim()) return;

    setIsPublishing(true);
    setTimeout(() => {
      const newPost: TrainerPost = {
        id: `tp-${Date.now()}`,
        authorName: trainerName,
        authorAvatar: trainerAvatar,
        authorRole: `مدرب معتمد • ${specialization}`,
        createdAt: 'الآن',
        content: postContent,
        colorTheme: selectedBg,
        likesCount: 1,
        commentsCount: 0,
        isPinned: false,
        hasLiked: true
      };

      setTrainerPosts(prev => [newPost, ...prev]);
      setPostContent('');
      setIsPublishing(false);
      celebrate('📢 تم نشر المنشور والتوجيهات على حائط المدرب والمجتمع بنجاح!');
    }, 600);
  };

  const handleToggleLike = (postId: string) => {
    setTrainerPosts(prev => prev.map(p => {
      if (p.id === postId) {
        const nextLiked = !p.hasLiked;
        return {
          ...p,
          hasLiked: nextLiked,
          likesCount: nextLiked ? p.likesCount + 1 : p.likesCount - 1
        };
      }
      return p;
    }));
  };

  const bgStyles = {
    classic: 'bg-slate-900/90 border-slate-800 text-slate-100',
    indigo: 'bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 border-indigo-500/40 text-indigo-100',
    sunset: 'bg-gradient-to-br from-amber-950 via-rose-950 to-slate-950 border-amber-500/40 text-amber-100',
    emerald: 'bg-gradient-to-br from-emerald-950 via-slate-900 to-teal-950 border-emerald-500/40 text-emerald-100'
  };

  return (
    <div className="space-y-8">
      
      {/* SECTION 1: TRAINER PERSONAL WALL & POST CREATOR */}
      <div className="space-y-5">
        
        {/* Post Creator Box */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
          <div className="flex items-center gap-3">
            <img 
              src={trainerAvatar} 
              alt={trainerName} 
              className="w-11 h-11 rounded-2xl object-cover border border-slate-700 ring-2 ring-indigo-500/30"
            />
            <div>
              <h3 className="text-sm font-black text-white">حائط المدرب الشخصي والتوجيهات الأسبوعية</h3>
              <p className="text-xs text-slate-400">انشر التكليفات، الملخصات، وشارك التهانئ مع مجموعاتك التدريبية</p>
            </div>
          </div>

          <form onSubmit={handleCreatePost} className="space-y-3">
            <textarea
              value={postContent}
              onChange={(e) => setPostContent(e.target.value)}
              placeholder="اكتب توجيهاً أسبوعياً، ملخص حصة، أو تنبيهاً لطلابك..."
              rows={3}
              className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-4 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
            />

            {/* Post Tools & Color Options */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
              
              {/* Color Themes */}
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-400 font-bold">خلفية المنشور:</span>
                {[
                  { id: 'classic', label: 'كلاسيك', color: 'bg-slate-800' },
                  { id: 'indigo', label: 'نيلي ملكي', color: 'bg-indigo-600' },
                  { id: 'sunset', label: 'غروب دافئ', color: 'bg-amber-600' },
                  { id: 'emerald', label: 'زمردي', color: 'bg-emerald-600' }
                ].map(bg => (
                  <button
                    type="button"
                    key={bg.id}
                    onClick={() => setSelectedBg(bg.id as any)}
                    className={`w-6 h-6 rounded-full ${bg.color} transition-all cursor-pointer ${
                      selectedBg === bg.id ? 'ring-2 ring-white scale-110 shadow-md' : 'opacity-60 hover:opacity-100'
                    }`}
                    title={bg.label}
                  />
                ))}
              </div>

              {/* Submit Action */}
              <button
                type="submit"
                disabled={!postContent.trim() || isPublishing}
                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-black text-xs rounded-xl shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 cursor-pointer transition-all"
              >
                <Send className="w-4 h-4" />
                <span>{isPublishing ? 'جارٍ النشر...' : 'نشر التوجيه للطلاب 🚀'}</span>
              </button>

            </div>
          </form>
        </div>

        {/* Trainer Posts Stream */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-black text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>منشورات وتوجيهات المحاضر الرسمية</span>
            </h4>
            <span className="text-xs text-slate-400">إجمالي التوجيهات النشطة: {trainerPosts.length}</span>
          </div>

          <div className="space-y-3">
            {trainerPosts.map(post => (
              <div 
                key={post.id}
                className={`p-5 rounded-3xl border shadow-xl space-y-4 transition-all ${bgStyles[post.colorTheme]}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <img 
                      src={post.authorAvatar} 
                      alt={post.authorName} 
                      className="w-10 h-10 rounded-xl object-cover border border-slate-700"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <h5 className="text-xs font-bold text-white">{post.authorName}</h5>
                        {post.isPinned && (
                          <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[9px] font-bold flex items-center gap-1">
                            <Pin className="w-2.5 h-2.5" />
                            <span>مثبت</span>
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400">{post.authorRole} • {post.createdAt}</span>
                    </div>
                  </div>
                </div>

                <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-line font-medium">
                  {post.content}
                </p>

                {post.attachedFile && (
                  <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 text-indigo-300">
                      <Paperclip className="w-4 h-4" />
                      <span>{post.attachedFile.name}</span>
                      <span className="text-slate-500 text-[10px]">({post.attachedFile.size})</span>
                    </div>
                    <button 
                      onClick={() => showToast('📥 تم بدء تحميل الملف المرفق', 'info')}
                      className="text-amber-400 hover:text-amber-300 text-[11px] font-bold cursor-pointer"
                    >
                      تحميل الملف
                    </button>
                  </div>
                )}

                <div className="flex items-center justify-between border-t border-slate-800/80 pt-3 text-xs text-slate-400">
                  <div className="flex items-center gap-4">
                    <button
                      onClick={() => handleToggleLike(post.id)}
                      className={`flex items-center gap-1.5 font-bold cursor-pointer transition-colors ${
                        post.hasLiked ? 'text-rose-400' : 'hover:text-white'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${post.hasLiked ? 'fill-rose-400' : ''}`} />
                      <span>{post.likesCount}</span>
                    </button>

                    <span className="flex items-center gap-1.5">
                      <MessageCircle className="w-4 h-4" />
                      <span>{post.commentsCount} تعليق</span>
                    </span>
                  </div>

                  <span className="text-[10px] text-emerald-400 font-bold">
                    معتمد رسمياً في منصة النجاح ✓
                  </span>
                </div>

              </div>
            ))}
          </div>
        </div>

      </div>

      {/* SECTION 2: INTEGRATED COMMUNITY WALL (مجتمع الطلاب والمدربين التفاعلي المشترك) */}
      <div className="border-t border-slate-800 pt-8 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-black text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-400" />
              <span>حائط المجتمع التفاعلي المشترك (Community Feed)</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              تفاعل مباشر ومناقشات بين الطلاب والمدربين وإدارة المركز
            </p>
          </div>
          <span className="text-xs text-emerald-400 font-mono font-bold bg-emerald-950/60 px-3 py-1 rounded-xl border border-emerald-800">
            ● بث حي مباشر
          </span>
        </div>

        <CommunityFeedView currentRole="TRAINER" currentUserName={trainerName} />
      </div>

    </div>
  );
};
