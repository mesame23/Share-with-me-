import React, { useState } from 'react';
import {
  Bot,
  Crown,
  Heart,
  Image as ImageIcon,
  MessageSquare,
  Send,
  Share2,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  CommentItem,
  GENERATED_MEDIA,
  PostItem,
  UserProfile,
  formatCount,
} from '../types';
import { BadgeIcon } from './BadgeIcon';

interface FeedViewProps {
  posts: PostItem[];
  currentUser: UserProfile;
  likedPostIds: Set<string>;
  followedUserIds: Set<string>;
  commentsByPost: Record<string, CommentItem[]>;
  enableAI: boolean;
  isAdmin: boolean;
  onCreatePost: (data: {
    content: string;
    imageUrl: string;
    category: string;
  }) => Promise<void>;
  onToggleLike: (post: PostItem) => Promise<void>;
  onLoadComments: (postId: string) => Promise<void>;
  onAddComment: (post: PostItem, text: string) => Promise<void>;
  onSharePost: (post: PostItem) => Promise<void>;
  onDeletePost: (postId: string) => Promise<void>;
  onToggleFeature: (post: PostItem) => Promise<void>;
  onToggleFollow: (targetUserId: string) => Promise<void>;
  onOpenUserProfile?: (userId: string) => void;
}

const POST_CATEGORIES = ['عام', 'ألعاب وتطوير', 'أعمال وفخامة', 'فن وإبداع', 'يوميات'];

const POST_IMAGE_PRESETS = [
  { label: 'سيارة فاخرة', url: GENERATED_MEDIA.postHypercar },
  { label: 'استوديو ألعاب', url: GENERATED_MEDIA.postStudio },
  { label: 'أبراج الغروب', url: GENERATED_MEDIA.reelSkyline },
  { label: 'ساعة ميكانيكية', url: GENERATED_MEDIA.reelWatch },
];

export const FeedView: React.FC<FeedViewProps> = ({
  posts,
  currentUser,
  likedPostIds,
  followedUserIds,
  commentsByPost,
  enableAI,
  isAdmin,
  onCreatePost,
  onToggleLike,
  onLoadComments,
  onAddComment,
  onSharePost,
  onDeletePost,
  onToggleFeature,
  onToggleFollow,
  onOpenUserProfile,
}) => {
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [category, setCategory] = useState('عام');
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [posting, setPosting] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [openCommentsPostId, setOpenCommentsPostId] = useState<string | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [filterCategory, setFilterCategory] = useState<string>('الكل');

  const handleAiCaption = async () => {
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/caption', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: content.trim() || `منشور فاخر في فئة ${category}`,
          type: 'post',
        }),
      });
      const data = await res.json();
      if (res.ok && data.caption) {
        setContent(data.caption);
      }
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    setPosting(true);
    try {
      await onCreatePost({
        content: content.trim(),
        imageUrl: imageUrl.trim(),
        category,
      });
      setContent('');
      setImageUrl('');
      setShowImagePicker(false);
    } finally {
      setPosting(false);
    }
  };

  const handleOpenComments = async (postId: string) => {
    if (openCommentsPostId === postId) {
      setOpenCommentsPostId(null);
      return;
    }
    setOpenCommentsPostId(postId);
    await onLoadComments(postId);
  };

  const handleCommentSubmit = async (post: PostItem) => {
    const text = (commentDrafts[post.id] || '').trim();
    if (!text) return;
    setCommentDrafts((prev) => ({ ...prev, [post.id]: '' }));
    await onAddComment(post, text);
  };

  const visiblePosts =
    filterCategory === 'الكل'
      ? posts
      : posts.filter((p) => (p.category || 'عام') === filterCategory);

  return (
    <div className="space-y-6">
      {/* Create Post Composer */}
      <form onSubmit={handleSubmit} className="obsidian-surface p-5 space-y-4">
        <div className="flex items-start gap-3">
          {currentUser.avatarUrl ? (
            <img
              src={currentUser.avatarUrl}
              alt={currentUser.displayName}
              referrerPolicy="no-referrer"
              className="w-11 h-11 rounded-full object-cover border border-[#D4AF37]/45 shrink-0"
            />
          ) : (
            <div className="w-11 h-11 rounded-full border border-[#D4AF37]/45 bg-[#1B1710] flex items-center justify-center text-[#F5D061] font-bold shrink-0">
              {currentUser.displayName.slice(0, 1)}
            </div>
          )}
          <textarea
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={2000}
            placeholder={`بم تفكر يا ${currentUser.displayName}؟ شارك أفكارك لتكسب نقاط XP...`}
            className="flex-1 bg-[#120F0B] border border-[#D4AF37]/25 px-4 py-3 text-sm text-[#F7F1E3] placeholder-[#948973] focus:outline-none focus:border-[#EDD078] resize-none"
          />
        </div>

        {showImagePicker ? (
          <div className="space-y-3 pt-2 border-t border-[#D4AF37]/15">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {POST_IMAGE_PRESETS.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setImageUrl(preset.url)}
                  className={`relative aspect-video overflow-hidden border transition-colors cursor-pointer ${
                    imageUrl === preset.url
                      ? 'border-[#F5D061]'
                      : 'border-[#D4AF37]/20 opacity-80 hover:opacity-100'
                  }`}
                >
                  <img
                    src={preset.url}
                    alt={preset.label}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
            <input
              type="text"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              dir="ltr"
              placeholder="أو الصق رابط صورة مباشر (https://...)"
              className="w-full bg-[#120F0B] border border-[#D4AF37]/25 px-3 py-2 text-xs text-[#F7F1E3] placeholder-[#948973] focus:outline-none focus:border-[#EDD078]"
            />
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#D4AF37]/15">
          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => setShowImagePicker((v) => !v)}
              className="text-xs font-medium text-[#CFC4AD] hover:text-[#F5D061] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <ImageIcon className="w-4 h-4 text-[#D4AF37]" />
              إرفاق صورة
            </button>

            {enableAI ? (
              <button
                type="button"
                onClick={() => void handleAiCaption()}
                disabled={aiLoading}
                className="text-xs font-medium text-[#EDD078] hover:text-[#F9E8A8] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                <Bot className="w-4 h-4" />
                {aiLoading ? 'جاري التوليد...' : 'صياغة بالذكاء الاصطناعي'}
              </button>
            ) : null}

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="bg-[#15120D] border border-[#D4AF37]/25 text-xs text-[#CFC4AD] px-2.5 py-1.5 focus:outline-none focus:border-[#EDD078]"
            >
              {POST_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={posting || !content.trim()}
            className="gold-btn px-6 py-2 text-xs cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            {posting ? 'جاري النشر...' : 'نشر'}
          </button>
        </div>
      </form>

      {/* Filter Bar */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {['الكل', ...POST_CATEGORIES].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilterCategory(cat)}
            className={`px-3.5 py-1.5 text-xs font-semibold border transition-colors shrink-0 cursor-pointer whitespace-nowrap ${
              filterCategory === cat
                ? 'gold-btn border-transparent'
                : 'bg-[#120F0B] border-[#D4AF37]/20 text-[#CFC4AD] hover:text-[#F5D061]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Posts Feed */}
      <div className="space-y-6">
        {visiblePosts.map((post) => {
          const isLiked = likedPostIds.has(post.id);
          const isFollowing = followedUserIds.has(post.authorId);
          const isOwnPost = post.authorId === currentUser.uid;
          const postComments = commentsByPost[post.id] || [];
          const commentsOpen = openCommentsPostId === post.id;

          return (
            <article key={post.id} className="obsidian-surface overflow-hidden">
              {/* Post Header */}
              <div className="flex items-center justify-between gap-3 p-5 pb-3">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => onOpenUserProfile?.(post.authorId)}
                    className="shrink-0 cursor-pointer"
                  >
                    {post.authorAvatar ? (
                      <img
                        src={post.authorAvatar}
                        alt={post.authorName}
                        referrerPolicy="no-referrer"
                        className="w-11 h-11 rounded-full object-cover border border-[#D4AF37]/45"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-full border border-[#D4AF37]/45 bg-[#1B1710] flex items-center justify-center text-[#F5D061] font-bold">
                        {post.authorName.slice(0, 1)}
                      </div>
                    )}
                  </button>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-sm font-bold text-[#F7F1E3] truncate">
                        {post.authorName}
                      </span>
                      <BadgeIcon
                        icon={post.authorBadgeIcon}
                        color={post.authorBadgeColor}
                        name={post.authorBadgeName}
                        size="sm"
                      />
                      {post.isFeatured ? (
                        <span className="text-xs text-[#F5D061] inline-flex items-center gap-1">
                          <Crown className="w-3.5 h-3.5" />
                          مُثبّت
                        </span>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#948973]">
                      <span dir="ltr">@{post.authorUsername || 'member'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{post.category || 'عام'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!isOwnPost ? (
                    <button
                      type="button"
                      onClick={() => void onToggleFollow(post.authorId)}
                      className={`px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1 ${
                        isFollowing
                          ? 'border-[#D4AF37]/40 text-[#EDD078] bg-[#D4AF37]/10'
                          : 'border-[#D4AF37]/30 text-[#F7F1E3] hover:bg-[#D4AF37]/15'
                      }`}
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      {isFollowing ? 'متابَع' : 'متابعة'}
                    </button>
                  ) : null}
                  {isAdmin ? (
                    <button
                      type="button"
                      onClick={() => void onToggleFeature(post)}
                      title={post.isFeatured ? 'إلغاء التثبيت' : 'تثبيت المنشور'}
                      className={`p-1.5 cursor-pointer ${
                        post.isFeatured ? 'text-[#F5D061]' : 'text-[#948973] hover:text-[#F5D061]'
                      }`}
                    >
                      <Crown className="w-4 h-4" />
                    </button>
                  ) : null}
                  {isAdmin || isOwnPost ? (
                    <button
                      type="button"
                      onClick={() => void onDeletePost(post.id)}
                      title="حذف المنشور"
                      className="p-1.5 text-[#948973] hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  ) : null}
                </div>
              </div>

              {/* Post Body */}
              <p className="px-5 pb-4 text-[15px] text-[#EFE7D6] leading-relaxed whitespace-pre-wrap">
                {post.content}
              </p>

              {/* Post Image */}
              {post.imageUrl ? (
                <div className="bg-[#0B0907] border-y border-[#D4AF37]/12">
                  <img
                    src={post.imageUrl}
                    alt={post.authorName}
                    referrerPolicy="no-referrer"
                    className="w-full max-h-[480px] object-cover"
                  />
                </div>
              ) : null}

              {/* Action Row */}
              <div className="px-5 py-3 flex items-center justify-between border-t border-[#D4AF37]/12">
                <div className="flex items-center gap-6">
                  <button
                    type="button"
                    onClick={() => void onToggleLike(post)}
                    className={`flex items-center gap-2 text-xs font-semibold transition-colors cursor-pointer ${
                      isLiked
                        ? 'text-[#F5D061]'
                        : 'text-[#CFC4AD] hover:text-[#F5D061]'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${isLiked ? 'fill-[#F5D061]' : ''}`} />
                    <span className="tabular-nums">{formatCount(post.likesCount)}</span>
                    <span>إعجاب</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleOpenComments(post.id)}
                    className="flex items-center gap-2 text-xs font-semibold text-[#CFC4AD] hover:text-[#F5D061] transition-colors cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span className="tabular-nums">{formatCount(post.commentsCount)}</span>
                    <span>تعليق</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void onSharePost(post)}
                    className="flex items-center gap-2 text-xs font-semibold text-[#CFC4AD] hover:text-[#F5D061] transition-colors cursor-pointer"
                  >
                    <Share2 className="w-4 h-4" />
                    <span className="tabular-nums">{formatCount(post.sharesCount)}</span>
                    <span>مشاركة</span>
                  </button>
                </div>
              </div>

              {/* Comments Drawer */}
              {commentsOpen ? (
                <div className="px-5 py-4 bg-[#0D0B08] border-t border-[#D4AF37]/15 space-y-3">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void handleCommentSubmit(post);
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={commentDrafts[post.id] || ''}
                      onChange={(e) =>
                        setCommentDrafts((prev) => ({
                          ...prev,
                          [post.id]: e.target.value,
                        }))
                      }
                      maxLength={600}
                      placeholder="اكتب تعليقاً راقياً..."
                      className="flex-1 bg-[#15120D] border border-[#D4AF37]/25 px-3 py-2 text-xs text-[#F7F1E3] placeholder-[#948973] focus:outline-none focus:border-[#EDD078]"
                    />
                    <button
                      type="submit"
                      className="gold-btn px-3.5 py-2 text-xs inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      إرسال
                    </button>
                  </form>

                  <div className="space-y-2.5 max-h-60 overflow-y-auto">
                    {postComments.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-start gap-2.5 py-2 border-b border-[#D4AF37]/10 last:border-b-0"
                      >
                        <div className="w-7 h-7 rounded-full border border-[#D4AF37]/30 bg-[#1B1710] flex items-center justify-center text-xs text-[#F5D061] shrink-0 overflow-hidden">
                          {c.authorAvatar ? (
                            <img
                              src={c.authorAvatar}
                              alt={c.authorName}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            c.authorName.slice(0, 1)
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-[#F7F1E3]">
                              {c.authorName}
                            </span>
                            <BadgeIcon
                              icon={c.authorBadgeIcon}
                              color={c.authorBadgeColor}
                              size="xs"
                            />
                          </div>
                          <p className="text-xs text-[#CFC4AD] mt-0.5 leading-relaxed">
                            {c.text}
                          </p>
                        </div>
                      </div>
                    ))}
                    {postComments.length === 0 ? (
                      <p className="text-xs text-[#948973]">لا توجد تعليقات بعد.</p>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </article>
          );
        })}

        {visiblePosts.length === 0 ? (
          <div className="obsidian-surface p-10 text-center space-y-2">
            <p className="text-sm text-[#CFC4AD]">لا توجد منشورات في هذا التصنيف حالياً.</p>
            <p className="text-xs text-[#948973]">انشر أول مشاركة لك وابدأ بجمع نقاط XP.</p>
          </div>
        ) : null}
      </div>
    </div>
  );
};
