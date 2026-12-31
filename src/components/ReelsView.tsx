import React, { useState } from 'react';
import {
  Bot,
  Heart,
  MessageSquare,
  Music2,
  Plus,
  Send,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import {
  CommentItem,
  GENERATED_MEDIA,
  ReelItem,
  UserProfile,
  formatCount,
} from '../types';
import { BadgeIcon } from './BadgeIcon';

interface ReelsViewProps {
  reels: ReelItem[];
  currentUser: UserProfile;
  likedReelIds: Set<string>;
  commentsByReel: Record<string, CommentItem[]>;
  enableAI: boolean;
  isAdmin: boolean;
  onCreateReel: (data: {
    title: string;
    description: string;
    mediaUrl: string;
    mediaType: 'image' | 'video';
    audioLabel: string;
  }) => Promise<void>;
  onToggleLike: (reel: ReelItem) => Promise<void>;
  onLoadComments: (reelId: string) => Promise<void>;
  onAddComment: (reel: ReelItem, text: string) => Promise<void>;
  onShareReel: (reel: ReelItem) => Promise<void>;
  onDeleteReel: (reelId: string) => Promise<void>;
}

const PRESET_REELS = [
  { label: 'أفق الأبراج الذهبية', url: GENERATED_MEDIA.reelSkyline },
  { label: 'ساعة ميكانيكية ذهبية', url: GENERATED_MEDIA.reelWatch },
  { label: 'سيارة ليلية فاخرة', url: GENERATED_MEDIA.postHypercar },
  { label: 'استوديو المطورين', url: GENERATED_MEDIA.postStudio },
];

export const ReelsView: React.FC<ReelsViewProps> = ({
  reels,
  currentUser,
  likedReelIds,
  commentsByReel,
  enableAI,
  isAdmin,
  onCreateReel,
  onToggleLike,
  onLoadComments,
  onAddComment,
  onShareReel,
  onDeleteReel,
}) => {
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [mediaUrl, setMediaUrl] = useState(GENERATED_MEDIA.reelSkyline);
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [audioLabel, setAudioLabel] = useState('الصوت الأصلي — Share with me');
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  const [commentReel, setCommentReel] = useState<ReelItem | null>(null);
  const [commentText, setCommentText] = useState('');

  const handleGenerateCaption = async () => {
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/caption', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: title.trim() || description.trim() || 'مقطع قصير فاخر ومبهر',
          type: 'reel',
        }),
      });
      const data = await res.json();
      if (res.ok && data.caption) {
        setDescription(data.caption.slice(0, 500));
      }
    } finally {
      setAiLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !mediaUrl.trim()) return;
    setSaving(true);
    try {
      await onCreateReel({
        title: title.trim(),
        description: description.trim(),
        mediaUrl: mediaUrl.trim(),
        mediaType,
        audioLabel: audioLabel.trim() || 'الصوت الأصلي',
      });
      setTitle('');
      setDescription('');
      setCreateOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const openComments = async (reel: ReelItem) => {
    setCommentReel(reel);
    await onLoadComments(reel.id);
  };

  const submitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentReel || !commentText.trim()) return;
    const text = commentText.trim();
    setCommentText('');
    await onAddComment(commentReel, text);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold gold-text-gradient">الفيديوهات القصيرة</h2>
          <p className="text-xs text-[#948973]">
            مرّر للأعلى والأسفل لاستكشاف المقاطع العمودية وكسب نقاط XP
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="gold-btn px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          نشر فيديو
        </button>
      </div>

      {/* TikTok-style Vertical Snap Container */}
      <div className="h-[calc(100vh-210px)] min-h-[540px] max-h-[780px] overflow-y-auto snap-y snap-mandatory space-y-5 no-scrollbar">
        {reels.map((reel) => {
          const isLiked = likedReelIds.has(reel.id);
          return (
            <article
              key={reel.id}
              className="snap-start relative h-full w-full max-w-[430px] mx-auto bg-[#0A0806] border border-[#D4AF37]/25 overflow-hidden flex flex-col justify-end"
            >
              {/* Background Media */}
              {reel.mediaType === 'video' ? (
                <video
                  src={reel.mediaUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : (
                <img
                  src={reel.mediaUrl}
                  alt={reel.title}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover reel-ken-burns"
                />
              )}

              {/* Contrast Scrim */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/35 pointer-events-none" />

              {/* Top Controls */}
              <div className="absolute top-4 left-4 right-4 z-10 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#F5D061] bg-black/45 px-2.5 py-1 border border-[#D4AF37]/30">
                  {reel.mediaType === 'video' ? 'فيديو' : 'عرض سينمائي'}
                </span>
                {isAdmin || reel.authorId === currentUser.uid ? (
                  <button
                    type="button"
                    onClick={() => void onDeleteReel(reel.id)}
                    aria-label="حذف الفيديو"
                    className="p-2 bg-black/50 text-rose-300 hover:text-rose-200 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                ) : null}
              </div>

              {/* Right/Left Vertical Action Sidebar (RTL: left side) */}
              <div className="absolute left-4 bottom-24 z-10 flex flex-col items-center gap-5">
                <button
                  type="button"
                  onClick={() => void onToggleLike(reel)}
                  className="flex flex-col items-center gap-1 cursor-pointer group"
                >
                  <span
                    className={`w-11 h-11 rounded-full flex items-center justify-center border transition-colors ${
                      isLiked
                        ? 'bg-[#D4AF37]/25 border-[#F5D061] text-[#F5D061]'
                        : 'bg-black/45 border-white/25 text-white group-hover:border-[#F5D061]'
                    }`}
                  >
                    <Heart className={`w-5 h-5 ${isLiked ? 'fill-[#F5D061]' : ''}`} />
                  </span>
                  <span className="text-xs font-bold text-[#F7F1E3] tabular-nums">
                    {formatCount(reel.likesCount)}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => void openComments(reel)}
                  className="flex flex-col items-center gap-1 cursor-pointer group"
                >
                  <span className="w-11 h-11 rounded-full bg-black/45 border border-white/25 text-white group-hover:border-[#F5D061] flex items-center justify-center transition-colors">
                    <MessageSquare className="w-5 h-5" />
                  </span>
                  <span className="text-xs font-bold text-[#F7F1E3] tabular-nums">
                    {formatCount(reel.commentsCount)}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => void onShareReel(reel)}
                  className="flex flex-col items-center gap-1 cursor-pointer group"
                >
                  <span className="w-11 h-11 rounded-full bg-black/45 border border-white/25 text-white group-hover:border-[#F5D061] flex items-center justify-center transition-colors">
                    <Share2 className="w-5 h-5" />
                  </span>
                  <span className="text-xs font-bold text-[#F7F1E3] tabular-nums">
                    {formatCount(reel.sharesCount)}
                  </span>
                </button>
              </div>

              {/* Author Info & Caption */}
              <div className="relative z-10 p-5 pl-20 space-y-2">
                <div className="flex items-center gap-2.5">
                  <img
                    src={reel.authorAvatar || reel.mediaUrl}
                    alt={reel.authorName}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-full object-cover border border-[#F5D061]/80"
                  />
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-sm font-bold text-[#F7F1E3] truncate">
                      {reel.authorName}
                    </span>
                    <BadgeIcon
                      icon={reel.authorBadgeIcon}
                      color={reel.authorBadgeColor}
                      name={reel.authorBadgeName}
                      size="sm"
                    />
                  </div>
                </div>
                <h3 className="text-base font-bold text-[#F9E8A8] leading-snug">
                  {reel.title}
                </h3>
                {reel.description ? (
                  <p className="text-xs text-[#E5DAC3] leading-relaxed line-clamp-3">
                    {reel.description}
                  </p>
                ) : null}
                <div className="flex items-center gap-2 text-xs text-[#CFC4AD] pt-1">
                  <Music2 className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span className="truncate">{reel.audioLabel || 'الصوت الأصلي'}</span>
                </div>
              </div>
            </article>
          );
        })}

        {reels.length === 0 ? (
          <div className="obsidian-surface h-full flex flex-col items-center justify-center text-center p-8 space-y-3">
            <p className="text-sm text-[#CFC4AD]">لا توجد فيديوهات قصيرة بعد.</p>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="gold-btn px-5 py-2 text-xs cursor-pointer"
            >
              انشر أول فيديو قصير
            </button>
          </div>
        ) : null}
      </div>

      {/* Reel Comments Drawer */}
      {commentReel ? (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="obsidian-surface w-full sm:max-w-md h-[65vh] flex flex-col">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#D4AF37]/20">
              <h3 className="text-sm font-bold text-[#F5D061]">
                تعليقات الفيديو ({formatCount(commentReel.commentsCount)})
              </h3>
              <button
                type="button"
                onClick={() => setCommentReel(null)}
                className="text-[#CFC4AD] hover:text-[#F5D061] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {(commentsByReel[commentReel.id] || []).map((c) => (
                <div
                  key={c.id}
                  className="flex items-start gap-2.5 pb-2.5 border-b border-[#D4AF37]/10"
                >
                  <div className="w-8 h-8 rounded-full border border-[#D4AF37]/30 bg-[#1B1710] flex items-center justify-center text-xs text-[#F5D061] shrink-0 overflow-hidden">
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
                    <p className="text-xs text-[#CFC4AD] mt-1 leading-relaxed">
                      {c.text}
                    </p>
                  </div>
                </div>
              ))}
              {(commentsByReel[commentReel.id] || []).length === 0 ? (
                <p className="text-xs text-[#948973] text-center py-6">
                  كن أول من يعلق على هذا الفيديو.
                </p>
              ) : null}
            </div>

            <form
              onSubmit={submitComment}
              className="p-4 border-t border-[#D4AF37]/20 flex items-center gap-2"
            >
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                maxLength={600}
                placeholder="أضف تعليقك..."
                className="flex-1 bg-[#13100C] border border-[#D4AF37]/25 px-3 py-2 text-xs text-[#F7F1E3] focus:outline-none focus:border-[#EDD078]"
              />
              <button
                type="submit"
                className="gold-btn px-4 py-2 text-xs inline-flex items-center gap-1 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                إرسال
              </button>
            </form>
          </div>
        </div>
      ) : null}

      {/* Create Reel Modal */}
      {createOpen ? (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleCreate}
            className="obsidian-surface w-full max-w-md p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[#D4AF37]/20 pb-3">
              <h3 className="text-base font-bold text-[#F5D061]">نشر فيديو قصير</h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="text-[#CFC4AD] hover:text-[#F5D061] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMediaType('image')}
                className={`py-2 text-xs font-bold border cursor-pointer ${
                  mediaType === 'image'
                    ? 'gold-btn border-transparent'
                    : 'bg-[#14110C] border-[#D4AF37]/25 text-[#CFC4AD]'
                }`}
              >
                عرض سينمائي متحرك
              </button>
              <button
                type="button"
                onClick={() => setMediaType('video')}
                className={`py-2 text-xs font-bold border cursor-pointer ${
                  mediaType === 'video'
                    ? 'gold-btn border-transparent'
                    : 'bg-[#14110C] border-[#D4AF37]/25 text-[#CFC4AD]'
                }`}
              >
                رابط فيديو MP4
              </button>
            </div>

            {mediaType === 'image' ? (
              <div className="grid grid-cols-4 gap-2">
                {PRESET_REELS.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => setMediaUrl(preset.url)}
                    className={`aspect-[9/16] overflow-hidden border-2 cursor-pointer ${
                      mediaUrl === preset.url
                        ? 'border-[#F5D061]'
                        : 'border-transparent opacity-70 hover:opacity-100'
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
            ) : null}

            <div className="space-y-1.5">
              <label className="text-xs text-[#EDD078] font-semibold">عنوان الفيديو</label>
              <input
                type="text"
                required
                maxLength={160}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: جولة ليلية فوق أبراج دبي"
                className="w-full bg-[#13100C] border border-[#D4AF37]/30 px-3 py-2 text-sm text-[#F7F1E3] focus:outline-none focus:border-[#EDD078]"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs text-[#EDD078] font-semibold">الوصف</label>
                {enableAI ? (
                  <button
                    type="button"
                    onClick={() => void handleGenerateCaption()}
                    disabled={aiLoading}
                    className="text-xs text-[#F5D061] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Bot className="w-3.5 h-3.5" />
                    {aiLoading ? 'جاري التوليد...' : 'توليد ذكي'}
                  </button>
                ) : null}
              </div>
              <textarea
                rows={3}
                maxLength={600}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="اكتب وصفاً مختصراً وهاشتاجات..."
                className="w-full bg-[#13100C] border border-[#D4AF37]/30 px-3 py-2 text-sm text-[#F7F1E3] focus:outline-none focus:border-[#EDD078]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-[#EDD078] font-semibold">
                {mediaType === 'video' ? 'رابط الفيديو المباشر' : 'رابط الصورة'}
              </label>
              <input
                type="text"
                required
                value={mediaUrl}
                onChange={(e) => setMediaUrl(e.target.value)}
                dir="ltr"
                className="w-full bg-[#13100C] border border-[#D4AF37]/30 px-3 py-2 text-xs text-[#F7F1E3] focus:outline-none focus:border-[#EDD078]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-[#EDD078] font-semibold">اسم الصوت</label>
              <input
                type="text"
                maxLength={100}
                value={audioLabel}
                onChange={(e) => setAudioLabel(e.target.value)}
                className="w-full bg-[#13100C] border border-[#D4AF37]/30 px-3 py-2 text-xs text-[#F7F1E3] focus:outline-none focus:border-[#EDD078]"
              />
            </div>

            <button
              type="submit"
              disabled={saving || !title.trim() || !mediaUrl.trim()}
              className="w-full gold-btn py-2.5 text-sm cursor-pointer disabled:opacity-50"
            >
              {saving ? 'جاري النشر...' : 'نشر الفيديو'}
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
};
