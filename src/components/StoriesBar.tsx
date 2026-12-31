import React, { useEffect, useState } from 'react';
import {
  Bot,
  ChevronLeft,
  ChevronRight,
  Heart,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { GENERATED_MEDIA, StoryItem, UserProfile, formatCount } from '../types';
import { BadgeIcon } from './BadgeIcon';

interface StoriesBarProps {
  stories: StoryItem[];
  currentUser: UserProfile;
  enableAI: boolean;
  isAdmin: boolean;
  onCreateStory: (data: { mediaUrl: string; caption: string }) => Promise<void>;
  onLikeStory: (story: StoryItem) => Promise<void>;
  onViewStory: (story: StoryItem) => Promise<void>;
  onDeleteStory: (storyId: string) => Promise<void>;
}

const PRESET_STORY_MEDIA = [
  { label: 'إطلالة الأبراج الذهبية', url: GENERATED_MEDIA.reelSkyline },
  { label: 'الساعة الملكية', url: GENERATED_MEDIA.reelWatch },
  { label: 'السيارة الفاخرة', url: GENERATED_MEDIA.postHypercar },
  { label: 'استوديو الألعاب', url: GENERATED_MEDIA.postStudio },
];

export const StoriesBar: React.FC<StoriesBarProps> = ({
  stories,
  currentUser,
  enableAI,
  isAdmin,
  onCreateStory,
  onLikeStory,
  onViewStory,
  onDeleteStory,
}) => {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [mediaUrl, setMediaUrl] = useState(GENERATED_MEDIA.reelSkyline);
  const [caption, setCaption] = useState('');
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  const activeStory = activeIndex !== null ? stories[activeIndex] ?? null : null;

  useEffect(() => {
    if (!activeStory) return;
    void onViewStory(activeStory);
    const timer = window.setTimeout(() => {
      if (activeIndex !== null && activeIndex < stories.length - 1) {
        setActiveIndex(activeIndex + 1);
      } else {
        setActiveIndex(null);
      }
    }, 6000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex]);

  const handleGenerateCaption = async () => {
    if (!caption.trim() && !mediaUrl) return;
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/caption', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: caption.trim() || 'لحظة فاخرة ومميزة في يومي',
          type: 'story',
        }),
      });
      const data = await res.json();
      if (res.ok && data.caption) {
        setCaption(data.caption.slice(0, 220));
      }
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmitStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mediaUrl.trim()) return;
    setSaving(true);
    try {
      await onCreateStory({ mediaUrl: mediaUrl.trim(), caption: caption.trim() });
      setCaption('');
      setCreateOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <section className="obsidian-surface p-4">
        <div className="flex items-center gap-4 overflow-x-auto no-scrollbar pb-1">
          {/* Add Story Button */}
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="flex flex-col items-center gap-2 shrink-0 group cursor-pointer"
          >
            <div className="relative w-16 h-16 rounded-full border border-dashed border-[#D4AF37]/60 bg-[#15120D] flex items-center justify-center group-hover:border-[#F5D061] transition-colors">
              {currentUser.avatarUrl ? (
                <img
                  src={currentUser.avatarUrl}
                  alt={currentUser.displayName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover rounded-full opacity-55"
                />
              ) : null}
              <span className="absolute inset-0 flex items-center justify-center text-[#F5D061]">
                <Plus className="w-6 h-6" />
              </span>
            </div>
            <span className="text-xs font-medium text-[#EDD078] whitespace-nowrap">
              أضف حالة
            </span>
          </button>

          {/* Stories */}
          {stories.map((story, idx) => (
            <button
              key={story.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className="flex flex-col items-center gap-2 shrink-0 group cursor-pointer"
            >
              <div className="story-ring transition-transform group-hover:scale-105">
                <div className="w-[58px] h-[58px] rounded-full overflow-hidden bg-[#0E0C09] p-[2px]">
                  <img
                    src={story.authorAvatar || story.mediaUrl}
                    alt={story.authorName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover rounded-full"
                  />
                </div>
              </div>
              <div className="flex items-center gap-1 max-w-[74px]">
                <span className="text-xs text-[#E8DEC8] truncate">
                  {story.authorName}
                </span>
                {story.authorBadgeIcon ? (
                  <BadgeIcon
                    icon={story.authorBadgeIcon}
                    color={story.authorBadgeColor}
                    size="xs"
                  />
                ) : null}
              </div>
            </button>
          ))}

          {stories.length === 0 ? (
            <div className="text-xs text-[#948973] pr-2">
              لا توجد حالات حالياً — شارك أول لحظة ذهبية لتكسب نقاط XP.
            </div>
          ) : null}
        </div>
      </section>

      {/* Full-Screen Story Viewer */}
      {activeStory && activeIndex !== null ? (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-0 sm:p-6"
        >
          <div className="relative w-full h-full sm:w-[400px] sm:h-[720px] bg-[#0B0907] border-0 sm:border border-[#D4AF37]/30 overflow-hidden flex flex-col justify-between">
            <img
              src={activeStory.mediaUrl}
              alt={activeStory.caption || activeStory.authorName}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-transparent to-black/85 pointer-events-none" />

            {/* Progress Bars + Header */}
            <div className="relative z-10 p-4 space-y-3">
              <div className="flex gap-1">
                {stories.map((s, idx) => (
                  <div
                    key={s.id}
                    className="h-0.5 flex-1 bg-white/25 overflow-hidden"
                  >
                    {idx < activeIndex ? (
                      <div className="h-full w-full bg-[#F5D061]" />
                    ) : idx === activeIndex ? (
                      <div
                        key={activeStory.id}
                        className="h-full w-full bg-[#F5D061] story-progress-bar"
                      />
                    ) : null}
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={activeStory.authorAvatar || activeStory.mediaUrl}
                    alt={activeStory.authorName}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-full object-cover border border-[#D4AF37]/70"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold text-[#F7F1E3] truncate">
                        {activeStory.authorName}
                      </span>
                      <BadgeIcon
                        icon={activeStory.authorBadgeIcon}
                        color={activeStory.authorBadgeColor}
                        size="xs"
                      />
                    </div>
                    <span className="text-xs text-[#CFC4AD] tabular-nums">
                      {formatCount(activeStory.viewsCount)} مشاهدة
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {isAdmin || activeStory.authorId === currentUser.uid ? (
                    <button
                      type="button"
                      onClick={() => {
                        void onDeleteStory(activeStory.id);
                        setActiveIndex(null);
                      }}
                      aria-label="حذف الحالة"
                      className="p-2 text-rose-300 hover:text-rose-200 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => setActiveIndex(null)}
                    aria-label="إغلاق"
                    className="p-2 text-[#F7F1E3] hover:text-[#F5D061] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Navigation Buttons */}
            <div className="relative z-10 flex items-center justify-between px-2">
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) =>
                    prev !== null && prev > 0 ? prev - 1 : prev,
                  )
                }
                disabled={activeIndex === 0}
                aria-label="السابقة"
                className="p-2 rounded-full bg-black/45 text-[#F5D061] disabled:opacity-30 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) =>
                    prev !== null && prev < stories.length - 1 ? prev + 1 : null,
                  )
                }
                aria-label="التالية"
                className="p-2 rounded-full bg-black/45 text-[#F5D061] cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            </div>

            {/* Footer Caption & Like */}
            <div className="relative z-10 p-5 flex items-end justify-between gap-4">
              <p className="text-sm text-[#F7F1E3] leading-relaxed flex-1">
                {activeStory.caption}
              </p>
              <button
                type="button"
                onClick={() => void onLikeStory(activeStory)}
                className="flex flex-col items-center gap-1 text-[#F5D061] hover:scale-110 transition-transform shrink-0 cursor-pointer"
              >
                <Heart className="w-6 h-6" />
                <span className="text-xs font-semibold tabular-nums">
                  {formatCount(activeStory.likesCount)}
                </span>
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Create Story Modal */}
      {createOpen ? (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSubmitStory}
            className="obsidian-surface w-full max-w-md p-6 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[#D4AF37]/20 pb-3">
              <h3 className="text-base font-bold text-[#F5D061]">نشر حالة جديدة</h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="text-[#CFC4AD] hover:text-[#F5D061] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {PRESET_STORY_MEDIA.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setMediaUrl(preset.url)}
                  className={`aspect-[3/4] overflow-hidden border-2 transition-colors cursor-pointer ${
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

            <div className="space-y-1.5">
              <label className="text-xs text-[#EDD078] font-semibold">
                أو أدخل رابط صورة خارجي
              </label>
              <input
                type="text"
                value={mediaUrl}
                onChange={(e) => setMediaUrl(e.target.value)}
                dir="ltr"
                className="w-full bg-[#13100C] border border-[#D4AF37]/30 px-3 py-2 text-xs text-[#F7F1E3] focus:outline-none focus:border-[#EDD078]"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs text-[#EDD078] font-semibold">تعليق الحالة</label>
                {enableAI ? (
                  <button
                    type="button"
                    onClick={() => void handleGenerateCaption()}
                    disabled={aiLoading}
                    className="text-xs text-[#F5D061] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Bot className="w-3.5 h-3.5" />
                    {aiLoading ? 'جاري التوليد...' : 'صياغة ذكية'}
                  </button>
                ) : null}
              </div>
              <textarea
                rows={3}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                maxLength={240}
                placeholder="شارك متابعيك لحظة مميزة..."
                className="w-full bg-[#13100C] border border-[#D4AF37]/30 px-3 py-2.5 text-sm text-[#F7F1E3] placeholder-[#948973] focus:outline-none focus:border-[#EDD078]"
              />
            </div>

            <button
              type="submit"
              disabled={saving || !mediaUrl.trim()}
              className="w-full gold-btn py-2.5 text-sm cursor-pointer disabled:opacity-50"
            >
              {saving ? 'جاري النشر...' : 'نشر الحالة الآن'}
            </button>
          </form>
        </div>
      ) : null}
    </>
  );
};
