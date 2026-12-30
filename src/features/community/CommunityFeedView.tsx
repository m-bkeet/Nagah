import React, { useState } from 'react';
import { 
  Users, 
  Sparkles, 
  Heart, 
  Star, 
  MessageSquare, 
  ShieldCheck, 
  Share2, 
  Award, 
  Image, 
  Send, 
  Code, 
  Trophy, 
  CheckCircle2, 
  Flame,
  ThumbsUp
} from 'lucide-react';
import { DEMO_STUDENTS } from '../../core/constants/demoData';

interface CommunityComment {
  author: string;
  text: string;
  isTrainer?: boolean;
  isParent?: boolean;
}

interface CommunityPost {
  id: string;
  studentName: string;
  avatarUrl: string;
  courseName: string;
  timestamp: string;
  content: string;
  projectUrl?: string;
  likes: number;
  stars: number;
  isLiked: boolean;
  isStarred: boolean;
  badge?: string;
  comments: CommunityComment[];
}

interface CommunityFeedViewProps {
  currentRole?: 'ADMIN' | 'TRAINER' | 'STUDENT' | 'PARENT';
  currentUserName?: string;
}

export const CommunityFeedView: React.FC<CommunityFeedViewProps> = ({
  currentRole = 'ADMIN',
  currentUserName
}) => {
  const [newPostContent, setNewPostContent] = useState('');
  const [posts, setPosts] = useState<CommunityPost[]>([
    {
      id: 'POST-01',
      studentName: 'محمد أحمد فتحي',
      avatarUrl: DEMO_STUDENTS[0].avatarUrl,
      courseName: 'مسار الذكاء الاصطناعي وبايثون',
      timestamp: 'منذ ساعتين',
      content: 'الحمد لله انتهيت اليوم من بناء أول مشروع للتعرف على الوجوه باستخدام OpenCV وبايثون في معمل مركز النجاح! شكراً للمدرب على التوجيه المستمر. 🚀🎉',
      projectUrl: 'https://github.com/nagah-demo/ai-face-detector',
      likes: 24,
      stars: 18,
      isLiked: false,
      isStarred: false,
      badge: 'مشروع الأسبوع المميز',
      comments: [
        { author: 'المدرب / أسامة خليل', text: 'عمل رائع يا محمد! الكود منظم جداً واستخدام الدوال كان دقيقاً 👏', isTrainer: true },
        { author: 'أحمد فتحي (ولي الأمر)', text: 'فخور بك دائماً يا بطل وبجهود مركز النجاح الرائعة ❤️', isParent: true }
      ]
    },
    {
      id: 'POST-02',
      studentName: 'سارة أحمد فتحي',
      avatarUrl: DEMO_STUDENTS[1]?.avatarUrl || DEMO_STUDENTS[0].avatarUrl,
      courseName: 'مسار سكراتش وتطبيقات الروبوت',
      timestamp: 'منذ 5 ساعات',
      content: 'قمت ببرمجة لعبة متاهة تفاعلية تجعل الروبوت يتفادى الحواجز ويجمع العملات الذهبية! جربوها في المعمل القادم 🤖✨',
      likes: 31,
      stars: 27,
      isLiked: true,
      isStarred: true,
      badge: 'إبداع برمجي',
      comments: [
        { author: 'المدرب / مروان', text: 'أفكار رائعة في تصميم مراحل اللعبة وتحديد مستويات السرعة!', isTrainer: true }
      ]
    }
  ]);

  const [commentInputs, setCommentInputs] = useState<{ [postId: string]: string }>({});

  const handleToggleLike = (postId: string) => {
    setPosts(prev => prev.map(p => {
      if (p.id === postId) {
        return { ...p, isLiked: !p.isLiked, likes: p.isLiked ? p.likes - 1 : p.likes + 1 };
      }
      return p;
    }));
  };

  const handleToggleStar = (postId: string) => {
    setPosts(prev => prev.map(p => {
      if (p.id === postId) {
        return { ...p, isStarred: !p.isStarred, stars: p.isStarred ? p.stars - 1 : p.stars + 1 };
      }
      return p;
    }));
  };

  const handlePublishPost = () => {
    if (!newPostContent.trim()) return;
    const authorName = currentUserName || (
      currentRole === 'TRAINER' ? 'المدرب / أسامة خليل' :
      currentRole === 'PARENT' ? 'ولي الأمر' :
      'محمد أحمد فتحي'
    );

    const newPostObj = {
      id: `POST-${Date.now()}`,
      studentName: authorName,
      avatarUrl: DEMO_STUDENTS[0].avatarUrl,
      courseName: currentRole === 'TRAINER' ? 'هيئة التدريب بمركز النجاح' : 'مسار الذكاء الاصطناعي وبايثون',
      timestamp: 'الآن',
      content: newPostContent,
      likes: 1,
      stars: 1,
      isLiked: true,
      isStarred: false,
      badge: currentRole === 'TRAINER' ? 'إعلان تدريبي' : 'مشاركة جديدة',
      comments: []
    };
    setPosts([newPostObj, ...posts]);
    setNewPostContent('');
  };

  const handleAddComment = (postId: string) => {
    const text = commentInputs[postId]?.trim();
    if (!text) return;

    const authorName = currentUserName || (
      currentRole === 'TRAINER' ? 'المدرب / م. أسامة' :
      currentRole === 'PARENT' ? 'ولي الأمر' :
      'طالب بالمركز'
    );

    setPosts(prev => prev.map(p => {
      if (p.id === postId) {
        return {
          ...p,
          comments: [
            ...p.comments,
            {
              author: authorName,
              text,
              isTrainer: currentRole === 'TRAINER',
              isParent: currentRole === 'PARENT'
            }
          ]
        };
      }
      return p;
    }));

    setCommentInputs(prev => ({ ...prev, [postId]: '' }));
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto font-sans" dir="rtl">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-sky-900 via-indigo-950 to-slate-900 text-white border border-sky-700/40 rounded-2xl p-5 sm:p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="p-2 bg-sky-500/20 text-sky-300 rounded-xl">
                <Users className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold px-3 py-0.5 bg-sky-500/10 text-sky-200 border border-sky-500/30 rounded-full">
                جدار مجتمع النجاح التعليمي التفاعلي (Interactive Community Wall)
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white">
              ملتقى المبدعين ومشاريع الطلاب والمدربين
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
              مساحة تفاعلية موحدة وآمنة 100% تجمع المتدربين والمدربين وأولياء الأمور لتبادل التشجيع والإشادة بالمشاريع البرمجية.
            </p>
          </div>

          <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-950/80 border border-emerald-500/40 rounded-xl text-xs text-emerald-300 font-bold shrink-0">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>بيئة تعليمية آمنة ومراقبة</span>
          </div>
        </div>
      </div>

      {/* Post Creator Box */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-lg space-y-3">
        <div className="flex items-center gap-3">
          <img
            src={DEMO_STUDENTS[0].avatarUrl}
            alt="User"
            className="w-10 h-10 rounded-xl object-cover border border-sky-400"
          />
          <input
            type="text"
            value={newPostContent}
            onChange={(e) => setNewPostContent(e.target.value)}
            placeholder="شارك مشروعك، أفكارك البرمجية، أو سؤالك مع زملائك ومدربي المركز..."
            className="flex-1 p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs sm:text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-sky-500 transition-colors"
          />
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 font-medium">
            <span className="flex items-center gap-1 hover:text-sky-600 dark:hover:text-sky-300 cursor-pointer">
              <Code className="w-3.5 h-3.5 text-indigo-500" />
              إرفاق رابط مشروع
            </span>
            <span>•</span>
            <span className="flex items-center gap-1 hover:text-emerald-600 dark:hover:text-emerald-300 cursor-pointer">
              <Image className="w-3.5 h-3.5 text-emerald-500" />
              صورة المعمل
            </span>
          </div>

          <button
            onClick={handlePublishPost}
            className="px-5 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-md shadow-sky-600/30 cursor-pointer transition-all"
          >
            <Send className="w-3.5 h-3.5" />
            نشر المشاركة
          </button>
        </div>
      </div>

      {/* Posts Stream */}
      <div className="space-y-4 sm:space-y-5">
        {posts.map((post) => (
          <div key={post.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-md space-y-4 transition-colors">
            {/* Post Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img
                  src={post.avatarUrl}
                  alt={post.studentName}
                  className="w-11 h-11 rounded-xl object-cover border border-sky-400 ring-2 ring-sky-500/20"
                />
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-black text-sm text-slate-800 dark:text-slate-100">{post.studentName}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 font-bold border border-amber-300 dark:border-amber-700/60">
                      {post.badge}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                    {post.courseName} • {post.timestamp}
                  </span>
                </div>
              </div>

              <button
                onClick={() => {
                  navigator.clipboard?.writeText(window.location.href);
                  alert('تم نسخ رابط المشاركة بنجاح!');
                }}
                className="p-2 bg-slate-100 dark:bg-slate-950 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-xl text-slate-500 dark:text-slate-400 cursor-pointer transition-colors"
                title="مشاركة"
              >
                <Share2 className="w-4 h-4" />
              </button>
            </div>

            {/* Content */}
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed font-medium">
              {post.content}
            </p>

            {/* Engagement Buttons */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800/80 text-xs">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => handleToggleLike(post.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                    post.isLiked
                      ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60'
                      : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${post.isLiked ? 'fill-rose-500 text-rose-500' : ''}`} />
                  <span>{post.likes} إعجاب</span>
                </button>

                <button
                  onClick={() => handleToggleStar(post.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                    post.isStarred
                      ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800/60'
                      : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Star className={`w-4 h-4 ${post.isStarred ? 'fill-amber-400 text-amber-500' : ''}`} />
                  <span>{post.stars} نجمة تميز</span>
                </button>
              </div>

              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                <MessageSquare className="w-3.5 h-3.5" />
                {post.comments.length} تعليق
              </span>
            </div>

            {/* Comments List */}
            {post.comments.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800/40">
                {post.comments.map((comment, cIdx) => (
                  <div key={cIdx} className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800/60 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className={`font-black ${comment.isTrainer ? 'text-indigo-600 dark:text-indigo-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                        {comment.author}
                      </span>
                      <span className="text-[10px] text-slate-400 font-bold">
                        {comment.isTrainer ? 'مدرب معتمد' : 'ولي أمر'}
                      </span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-300 font-medium">{comment.text}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Add Comment Input */}
            <div className="flex items-center gap-2 pt-2">
              <input
                type="text"
                value={commentInputs[post.id] || ''}
                onChange={(e) => setCommentInputs({ ...commentInputs, [post.id]: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddComment(post.id);
                }}
                placeholder="اكتب تشجيعاً أو تعليقاً على هذا المشروع..."
                className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
              />
              <button
                onClick={() => handleAddComment(post.id)}
                className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition-all"
              >
                <Send className="w-3 h-3" />
                تعليق
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
