import React, { useState } from 'react';
import {
  Award,
  Bell,
  Bot,
  CheckCircle2,
  Clock,
  Crown,
  Edit3,
  Lock,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import {
  AppConfig,
  GENERATED_MEDIA,
  LevelPerk,
  NotificationItem,
  PostItem,
  UserProfile,
  VERIFICATION_CATEGORY_LABELS,
  VerificationCategory,
  VerificationRequestItem,
  calculateLevelFromXp,
  formatCount,
} from '../types';
import { BadgeIcon, renderBadgeGlyph } from './BadgeIcon';

interface ProfileViewProps {
  profile: UserProfile;
  isSelf: boolean;
  config: AppConfig;
  perks: LevelPerk[];
  posts: PostItem[];
  myVerificationRequests: VerificationRequestItem[];
  notifications: NotificationItem[];
  onUpdateProfile: (data: {
    displayName: string;
    username: string;
    bio: string;
    avatarUrl: string;
  }) => Promise<void>;
  onSubmitVerification: (data: {
    category: VerificationCategory;
    fullName: string;
    country: string;
    portfolioLink: string;
    reason: string;
  }) => Promise<void>;
  onMarkNotificationRead: (notifId: string) => Promise<void>;
}

const VERIFICATION_OPTIONS: VerificationCategory[] = [
  'game_dev',
  'game_company',
  'business',
  'global_celebrity',
  'local_celebrity',
];

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  isSelf,
  config,
  perks,
  posts,
  myVerificationRequests,
  notifications,
  onUpdateProfile,
  onSubmitVerification,
  onMarkNotificationRead,
}) => {
  const [editOpen, setEditOpen] = useState(false);
  const [verifyOpen, setVerifyOpen] = useState(false);

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [aiBioLoading, setAiBioLoading] = useState(false);

  // Verification Form State
  const [category, setCategory] = useState<VerificationCategory>('game_dev');
  const [fullName, setFullName] = useState(profile.displayName);
  const [country, setCountry] = useState('');
  const [portfolioLink, setPortfolioLink] = useState('');
  const [reason, setReason] = useState('');
  const [submittingVerify, setSubmittingVerify] = useState(false);
  const [verifyError, setVerifyError] = useState('');
  const [aiVerifyLoading, setAiVerifyLoading] = useState(false);

  const levelInfo = calculateLevelFromXp(profile.xp, config.xpPerLevel);
  const userPosts = posts.filter((p) => p.authorId === profile.uid);
  const latestRequest = myVerificationRequests[0];

  const handleAiPolishBio = async () => {
    setAiBioLoading(true);
    try {
      const res = await fetch('/api/ai/polish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: bio.trim() || `أنا ${displayName} صانع محتوى ومبدع في Share with me`,
          mode: 'bio',
        }),
      });
      const data = await res.json();
      if (res.ok && data.result) {
        setBio(data.result.slice(0, 290));
      }
    } finally {
      setAiBioLoading(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim() || !username.trim()) return;
    setSavingProfile(true);
    try {
      await onUpdateProfile({
        displayName: displayName.trim(),
        username: username.trim().replace(/[^a-zA-Z0-9._-]/g, ''),
        bio: bio.trim(),
        avatarUrl: avatarUrl.trim(),
      });
      setEditOpen(false);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAiPolishVerification = async () => {
    if (!reason.trim()) return;
    setAiVerifyLoading(true);
    try {
      const res = await fetch('/api/ai/polish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: `المجال: ${VERIFICATION_CATEGORY_LABELS[category]}. ${reason}`,
          mode: 'verification',
        }),
      });
      const data = await res.json();
      if (res.ok && data.result) {
        setReason(data.result.slice(0, 950));
      }
    } finally {
      setAiVerifyLoading(false);
    }
  };

  const handleSubmitVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifyError('');
    if (fullName.trim().length < 2 || country.trim().length < 2) {
      setVerifyError('يرجى إدخال الاسم الكامل والدولة.');
      return;
    }
    if (reason.trim().length < 10) {
      setVerifyError('يرجى كتابة نبذة توضح أهليتك للتوثيق (10 أحرف على الأقل).');
      return;
    }
    setSubmittingVerify(true);
    try {
      await onSubmitVerification({
        category,
        fullName: fullName.trim(),
        country: country.trim(),
        portfolioLink: portfolioLink.trim(),
        reason: reason.trim(),
      });
      setVerifyOpen(false);
      setReason('');
      setPortfolioLink('');
    } catch (err) {
      setVerifyError(err instanceof Error ? err.message : 'تعذر إرسال الطلب.');
    } finally {
      setSubmittingVerify(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Main Profile Card */}
      <section className="obsidian-surface overflow-hidden">
        {/* Luxury Cover */}
        <div className="h-40 sm:h-52 relative overflow-hidden border-b border-[#D4AF37]/25">
          <img
            src={profile.coverUrl || GENERATED_MEDIA.authBg}
            alt="غلاف الحساب"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#110F0C] via-[#110F0C]/35 to-transparent" />
        </div>

        {/* Profile Identity & Actions */}
        <div className="px-6 pb-6 -mt-12 relative z-10 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex items-end gap-4">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full p-[3px] story-ring shrink-0 bg-[#0B0907]">
                {profile.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt={profile.displayName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full rounded-full bg-[#1B1710] flex items-center justify-center text-3xl font-bold text-[#F5D061]">
                    {profile.displayName.slice(0, 1)}
                  </div>
                )}
              </div>

              <div className="pb-1 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-xl sm:text-2xl font-bold text-[#F7F1E3]">
                    {profile.displayName}
                  </h2>
                  {profile.badgeIcon ? (
                    <BadgeIcon
                      icon={profile.badgeIcon}
                      color={profile.badgeColor || '#D4AF37'}
                      name={profile.badgeName}
                      size="md"
                      showLabel
                    />
                  ) : null}
                </div>
                <p className="text-xs text-[#948973]" dir="ltr">
                  @{profile.username}
                </p>
              </div>
            </div>

            {isSelf ? (
              <div className="flex items-center gap-2.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    setDisplayName(profile.displayName);
                    setUsername(profile.username);
                    setBio(profile.bio || '');
                    setAvatarUrl(profile.avatarUrl || '');
                    setEditOpen(true);
                  }}
                  className="px-4 py-2 text-xs font-semibold border border-[#D4AF37]/35 text-[#F5E2A3] hover:bg-[#D4AF37]/12 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  تعديل الملف
                </button>
                <button
                  type="button"
                  onClick={() => setVerifyOpen(true)}
                  className="gold-btn px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <ShieldCheck className="w-4 h-4" />
                  {profile.verificationStatus === 'approved'
                    ? 'تحديث طلب التوثيق'
                    : 'طلب توثيق الحساب'}
                </button>
              </div>
            ) : null}
          </div>

          {profile.bio ? (
            <p className="text-sm text-[#CFC4AD] leading-relaxed max-w-2xl">
              {profile.bio}
            </p>
          ) : isSelf ? (
            <p className="text-xs text-[#948973]">
              أضف سيرة ذاتية تليق بحضورك في Share with me.
            </p>
          ) : null}

          {/* Stats Row: Followers / Following / Likes */}
          <div className="grid grid-cols-3 gap-4 py-4 border-y border-[#D4AF37]/18 text-center">
            <div>
              <div className="text-2xl font-bold text-[#F5D061] tabular-nums">
                {formatCount(profile.followersCount)}
              </div>
              <div className="text-xs text-[#CFC4AD] mt-0.5">متابعون</div>
            </div>
            <div className="border-x border-[#D4AF37]/15">
              <div className="text-2xl font-bold text-[#F5D061] tabular-nums">
                {formatCount(profile.followingCount)}
              </div>
              <div className="text-xs text-[#CFC4AD] mt-0.5">أتابعهم</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-[#F5D061] tabular-nums">
                {formatCount(profile.likesCount)}
              </div>
              <div className="text-xs text-[#CFC4AD] mt-0.5">الإعجابات</div>
            </div>
          </div>

          {/* XP Level Bar Directly Under Stats (Core User Requirement!) */}
          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-full border border-[#F5D061]/60 bg-[#D4AF37]/15 flex items-center justify-center text-[#F5D061]">
                  <Crown className="w-5 h-5" />
                </span>
                <div>
                  <div className="text-sm font-bold text-[#F7F1E3] tabular-nums">
                    المستوى {levelInfo.level}
                  </div>
                  <div className="text-xs text-[#948973]">
                    إجمالي نقاط الخبرة: {formatCount(profile.xp)} XP
                  </div>
                </div>
              </div>
              <div className="text-xs font-semibold text-[#EDD078] tabular-nums">
                {levelInfo.currentLevelXp} / {levelInfo.neededForNext} XP للمستوى{' '}
                {levelInfo.level + 1}
              </div>
            </div>

            {/* Metallic Gold XP Bar */}
            <div className="h-3.5 w-full bg-[#16130E] border border-[#D4AF37]/30 overflow-hidden p-[2px]">
              <div
                className="h-full xp-gold-fill transition-transform duration-500 origin-right"
                style={{ width: `${Math.max(4, levelInfo.progressPercent)}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#948973]">
              <span>إعجاب: +{config.xpPerLike} XP</span>
              <span>·</span>
              <span>تعليق: +{config.xpPerComment} XP</span>
              <span>·</span>
              <span>منشور: +{config.xpPerPost} XP</span>
              <span>·</span>
              <span>فيديو: +{config.xpPerReel} XP</span>
              <span>·</span>
              <span>حالة: +{config.xpPerStory} XP</span>
            </div>
          </div>

          {/* Verification Status Message Banner */}
          {isSelf && profile.verificationStatus === 'pending' ? (
            <div className="p-4 bg-[#19150E] border border-[#D4AF37]/35 flex items-start gap-3">
              <Clock className="w-5 h-5 text-[#F5D061] shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <div className="font-bold text-[#F5D061]">طلب التوثيق قيد المراجعة</div>
                <p className="text-[#CFC4AD] leading-relaxed">
                  يستقبل مطور المنصة طلبك حالياً
                  {latestRequest
                    ? ` في فئة "${VERIFICATION_CATEGORY_LABELS[latestRequest.category]}"`
                    : ''}
                  ، وسيتم إشعارك فور القبول أو الرفض.
                </p>
              </div>
            </div>
          ) : null}

          {isSelf && profile.verificationStatus === 'rejected' && profile.rejectionMessage ? (
            <div className="p-4 bg-rose-950/35 border border-rose-500/40 flex items-start gap-3">
              <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <div className="font-bold text-rose-300">رسالة من المطور حول طلب التوثيق</div>
                <p className="text-rose-100/90 leading-relaxed">
                  {profile.rejectionMessage}
                </p>
              </div>
            </div>
          ) : null}

          {isSelf && profile.verificationStatus === 'approved' && profile.badgeName ? (
            <div className="p-4 bg-emerald-950/25 border border-emerald-500/35 flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <div className="text-xs text-emerald-100">
                حسابك موثق رسمياً بشارة{' '}
                <strong className="text-[#F5D061]">{profile.badgeName}</strong>.
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* Level Perks Section */}
      <section className="obsidian-surface p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-[#F5D061] inline-flex items-center gap-2">
            <Award className="w-5 h-5" />
            مزايا المستويات المفتوحة
          </h3>
          <span className="text-xs text-[#948973] tabular-nums">
            {perks.filter((pk) => levelInfo.level >= pk.requiredLevel).length} / {perks.length}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {perks.map((perk) => {
            const unlocked = levelInfo.level >= perk.requiredLevel;
            return (
              <div
                key={perk.id}
                className={`p-4 border transition-colors ${
                  unlocked
                    ? 'bg-[#17130C] border-[#D4AF37]/45'
                    : 'bg-[#0E0C09] border-[#D4AF37]/12 opacity-65'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center border ${
                        unlocked
                          ? 'border-[#F5D061]/60 bg-[#D4AF37]/15 text-[#F5D061]'
                          : 'border-[#948973]/40 text-[#948973]'
                      }`}
                    >
                      {unlocked ? (
                        renderBadgeGlyph(perk.icon, 'w-4 h-4')
                      ) : (
                        <Lock className="w-3.5 h-3.5" />
                      )}
                    </span>
                    <div>
                      <div className="text-sm font-bold text-[#F7F1E3]">
                        {perk.title}
                      </div>
                      <div className="text-xs text-[#EDD078] tabular-nums">
                        {unlocked ? 'مفتوحة' : `تُفتح في المستوى ${perk.requiredLevel}`}
                      </div>
                    </div>
                  </div>
                </div>
                <p className="text-xs text-[#CFC4AD] mt-2.5 leading-relaxed">
                  {perk.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Notifications (Only for self) */}
      {isSelf && notifications.length > 0 ? (
        <section className="obsidian-surface p-6 space-y-4">
          <h3 className="text-base font-bold text-[#F5D061] inline-flex items-center gap-2">
            <Bell className="w-5 h-5" />
            الإشعارات ورسائل المطور
          </h3>
          <div className="divide-y divide-[#D4AF37]/12">
            {notifications.map((n) => (
              <div
                key={n.id}
                className="py-3 flex items-start justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="text-sm font-bold text-[#F7F1E3]">{n.title}</div>
                  <p className="text-xs text-[#CFC4AD] leading-relaxed">{n.message}</p>
                </div>
                {!n.read ? (
                  <button
                    type="button"
                    onClick={() => void onMarkNotificationRead(n.id)}
                    className="text-xs text-[#EDD078] hover:underline shrink-0 cursor-pointer"
                  >
                    تمت القراءة
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* User Posts Summary */}
      <section className="obsidian-surface p-6 space-y-4">
        <h3 className="text-base font-bold text-[#F5D061]">
          منشورات الحساب ({userPosts.length})
        </h3>
        {userPosts.length === 0 ? (
          <p className="text-xs text-[#948973]">لم يتم نشر أي محتوى من هذا الحساب بعد.</p>
        ) : (
          <div className="space-y-4 divide-y divide-[#D4AF37]/12">
            {userPosts.map((post) => (
              <div key={post.id} className="pt-4 first:pt-0 space-y-2">
                <p className="text-sm text-[#EFE7D6] leading-relaxed">{post.content}</p>
                <div className="flex items-center gap-4 text-xs text-[#948973] tabular-nums">
                  <span>{formatCount(post.likesCount)} إعجاب</span>
                  <span>·</span>
                  <span>{formatCount(post.commentsCount)} تعليق</span>
                  <span>·</span>
                  <span>{post.category || 'عام'}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Edit Profile Modal */}
      {editOpen ? (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveProfile}
            className="obsidian-surface w-full max-w-md p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#D4AF37]/20 pb-3">
              <h3 className="text-base font-bold text-[#F5D061]">تعديل الملف الشخصي</h3>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="text-[#CFC4AD] hover:text-[#F5D061] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-[#EDD078] font-semibold">الاسم الظاهر</label>
              <input
                type="text"
                required
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full bg-[#13100C] border border-[#D4AF37]/30 px-3 py-2 text-sm text-[#F7F1E3] focus:outline-none focus:border-[#EDD078]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-[#EDD078] font-semibold">اسم المستخدم</label>
              <input
                type="text"
                required
                maxLength={40}
                dir="ltr"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-[#13100C] border border-[#D4AF37]/30 px-3 py-2 text-sm text-[#F7F1E3] focus:outline-none focus:border-[#EDD078]"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs text-[#EDD078] font-semibold">السيرة الذاتية</label>
                {config.enableAI ? (
                  <button
                    type="button"
                    onClick={() => void handleAiPolishBio()}
                    disabled={aiBioLoading}
                    className="text-xs text-[#F5D061] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Bot className="w-3.5 h-3.5" />
                    {aiBioLoading ? 'جاري التحسين...' : 'تحسين بالذكاء الاصطناعي'}
                  </button>
                ) : null}
              </div>
              <textarea
                rows={3}
                maxLength={300}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full bg-[#13100C] border border-[#D4AF37]/30 px-3 py-2 text-sm text-[#F7F1E3] focus:outline-none focus:border-[#EDD078]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-[#EDD078] font-semibold">رابط الصورة الشخصية</label>
              <input
                type="text"
                dir="ltr"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                className="w-full bg-[#13100C] border border-[#D4AF37]/30 px-3 py-2 text-xs text-[#F7F1E3] focus:outline-none focus:border-[#EDD078]"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full gold-btn py-2.5 text-sm cursor-pointer disabled:opacity-50"
            >
              {savingProfile ? 'جاري الحفظ...' : 'حفظ التعديلات'}
            </button>
          </form>
        </div>
      ) : null}

      {/* Verification Request Modal */}
      {verifyOpen ? (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSubmitVerification}
            className="obsidian-surface w-full max-w-lg p-6 space-y-4 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[#D4AF37]/20 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#F5D061]">
                  استمارة طلب التوثيق الرسمي
                </h3>
                <p className="text-xs text-[#948973]">
                  تُرسل استمارتك مباشرة إلى مطور المنصة لمنحك الشارة المناسبة لمجالك
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVerifyOpen(false)}
                className="text-[#CFC4AD] hover:text-[#F5D061] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-xs text-[#EDD078] font-semibold">
                اختر مجالك (إلزامي)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {VERIFICATION_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setCategory(opt)}
                    className={`p-3 text-right text-xs font-semibold border transition-colors cursor-pointer ${
                      category === opt
                        ? 'gold-btn border-transparent'
                        : 'bg-[#14110C] border-[#D4AF37]/25 text-[#CFC4AD] hover:border-[#D4AF37]/60'
                    }`}
                  >
                    {VERIFICATION_CATEGORY_LABELS[opt]}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs text-[#EDD078] font-semibold">
                  الاسم الكامل / اسم الشركة
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full bg-[#13100C] border border-[#D4AF37]/30 px-3 py-2 text-sm text-[#F7F1E3] focus:outline-none focus:border-[#EDD078]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-[#EDD078] font-semibold">الدولة</label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="مثال: السعودية، مصر، الإمارات..."
                  className="w-full bg-[#13100C] border border-[#D4AF37]/30 px-3 py-2 text-sm text-[#F7F1E3] focus:outline-none focus:border-[#EDD078]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-[#EDD078] font-semibold">
                رابط أعمالك أو حسابك الرسمي (اختياري)
              </label>
              <input
                type="text"
                maxLength={300}
                dir="ltr"
                value={portfolioLink}
                onChange={(e) => setPortfolioLink(e.target.value)}
                placeholder="https://..."
                className="w-full bg-[#13100C] border border-[#D4AF37]/30 px-3 py-2 text-xs text-[#F7F1E3] focus:outline-none focus:border-[#EDD078]"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs text-[#EDD078] font-semibold">
                  نبذة توضح سبب استحقاقك للتوثيق
                </label>
                {config.enableAI ? (
                  <button
                    type="button"
                    onClick={() => void handleAiPolishVerification()}
                    disabled={aiVerifyLoading || !reason.trim()}
                    className="text-xs text-[#F5D061] hover:underline inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Bot className="w-3.5 h-3.5" />
                    {aiVerifyLoading ? 'جاري التحسين...' : 'صقل بالذكاء الاصطناعي'}
                  </button>
                ) : null}
              </div>
              <textarea
                rows={4}
                required
                maxLength={1000}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="اذكر أبرز أعمالك أو ألعابك أو إنجازاتك التي تؤكد هويتك في هذا المجال..."
                className="w-full bg-[#13100C] border border-[#D4AF37]/30 px-3 py-2.5 text-sm text-[#F7F1E3] focus:outline-none focus:border-[#EDD078]"
              />
            </div>

            {verifyError ? (
              <div className="p-3 bg-rose-950/50 border border-rose-500/40 text-rose-200 text-xs">
                {verifyError}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={submittingVerify}
              className="w-full gold-btn py-3 text-sm cursor-pointer disabled:opacity-50"
            >
              {submittingVerify ? 'جاري الإرسال...' : 'إرسال طلب التوثيق للمطور'}
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
};
