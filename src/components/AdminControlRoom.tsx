import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Database,
  Layers,
  Plus,
  Save,
  Settings,
  Shield,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import {
  AppConfig,
  BADGE_COLOR_PRESETS,
  BadgeCategory,
  BadgeIconName,
  LevelPerk,
  PostItem,
  ReelItem,
  StoryItem,
  UserProfile,
  VERIFICATION_CATEGORY_LABELS,
  VerificationBadge,
  VerificationRequestItem,
  formatCount,
} from '../types';
import { BadgeIcon } from './BadgeIcon';

interface AdminControlRoomProps {
  config: AppConfig;
  badges: VerificationBadge[];
  perks: LevelPerk[];
  users: UserProfile[];
  verificationRequests: VerificationRequestItem[];
  posts: PostItem[];
  reels: ReelItem[];
  stories: StoryItem[];
  onSaveConfig: (next: AppConfig) => Promise<void>;
  onCreateBadge: (data: Omit<VerificationBadge, 'id'>) => Promise<void>;
  onDeleteBadge: (badgeId: string) => Promise<void>;
  onCreatePerk: (data: Omit<LevelPerk, 'id'>) => Promise<void>;
  onDeletePerk: (perkId: string) => Promise<void>;
  onApproveRequest: (req: VerificationRequestItem, badge: VerificationBadge) => Promise<void>;
  onRejectRequest: (req: VerificationRequestItem, message: string) => Promise<void>;
  onUpdateUserAdmin: (
    userId: string,
    updates: Partial<Pick<UserProfile, 'xp' | 'level' | 'badgeId' | 'badgeName' | 'badgeIcon' | 'badgeColor' | 'verificationStatus'>>,
  ) => Promise<void>;
  onDeleteUser: (userId: string) => Promise<void>;
  onDeletePost: (postId: string) => Promise<void>;
  onDeleteReel: (reelId: string) => Promise<void>;
  onDeleteStory: (storyId: string) => Promise<void>;
  onSeedLuxuryContent: () => Promise<void>;
}

const ICON_OPTIONS: { label: string; value: BadgeIconName }[] = [
  { label: 'تاج ملكي', value: 'crown' },
  { label: 'ألعاب', value: 'gamepad' },
  { label: 'شركة/مبنى', value: 'building' },
  { label: 'عالمي', value: 'globe' },
  { label: 'نجمة', value: 'star' },
  { label: 'درع', value: 'shield' },
  { label: 'ألماسة', value: 'gem' },
  { label: 'شعلة', value: 'flame' },
];

type TabKey = 'settings' | 'requests' | 'badges' | 'perks' | 'users' | 'content';

export const AdminControlRoom: React.FC<AdminControlRoomProps> = ({
  config,
  badges,
  perks,
  users,
  verificationRequests,
  posts,
  reels,
  stories,
  onSaveConfig,
  onCreateBadge,
  onDeleteBadge,
  onCreatePerk,
  onDeletePerk,
  onApproveRequest,
  onRejectRequest,
  onUpdateUserAdmin,
  onDeleteUser,
  onDeletePost,
  onDeleteReel,
  onDeleteStory,
  onSeedLuxuryContent,
}) => {
  const [activeTab, setActiveTab] = useState<TabKey>('requests');
  const [draftConfig, setDraftConfig] = useState<AppConfig>(config);
  const [savingConfig, setSavingConfig] = useState(false);
  const [statusNote, setStatusNote] = useState('');

  // New Badge State
  const [badgeName, setBadgeName] = useState('');
  const [badgeCategory, setBadgeCategory] = useState<BadgeCategory>('game_dev');
  const [badgeIcon, setBadgeIcon] = useState<BadgeIconName>('gamepad');
  const [badgeColor, setBadgeColor] = useState('#D4AF37');
  const [badgeDesc, setBadgeDesc] = useState('');

  // New Perk State
  const [perkTitle, setPerkTitle] = useState('');
  const [perkDesc, setPerkDesc] = useState('');
  const [perkLevel, setPerkLevel] = useState(2);
  const [perkIcon, setPerkIcon] = useState<BadgeIconName>('crown');

  // Verification review selection
  const [selectedBadgeForReq, setSelectedBadgeForReq] = useState<Record<string, string>>({});
  const [rejectionDrafts, setRejectionDrafts] = useState<Record<string, string>>({});

  // Seed state
  const [seeding, setSeeding] = useState(false);

  const pendingCount = verificationRequests.filter((r) => r.status === 'pending').length;

  const notify = (text: string) => {
    setStatusNote(text);
    window.setTimeout(() => setStatusNote(''), 3500);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      await onSaveConfig(draftConfig);
      notify('تم حفظ إعدادات التطبيق بالكامل وتطبيقها فوراً.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleAddBadge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!badgeName.trim()) return;
    await onCreateBadge({
      name: badgeName.trim(),
      category: badgeCategory,
      icon: badgeIcon,
      color: badgeColor,
      description: badgeDesc.trim(),
    });
    setBadgeName('');
    setBadgeDesc('');
    notify('تم إنشاء شارة التوثيق المخصصة بنجاح.');
  };

  const handleAddPerk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!perkTitle.trim()) return;
    await onCreatePerk({
      title: perkTitle.trim(),
      description: perkDesc.trim(),
      requiredLevel: Math.max(1, Number(perkLevel) || 1),
      icon: perkIcon,
    });
    setPerkTitle('');
    setPerkDesc('');
    notify('تمت إضافة ميزة المستوى بنجاح.');
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await onSeedLuxuryContent();
      notify('تم تحميل المحتوى الملكي التجريبي والشارات الافتراضية.');
    } finally {
      setSeeding(false);
    }
  };

  const tabs: { key: TabKey; label: string; icon: React.ReactNode; count?: number }[] = [
    { key: 'requests', label: 'طلبات التوثيق', icon: <Shield className="w-4 h-4" />, count: pendingCount },
    { key: 'badges', label: 'الشارات المخصصة', icon: <Award className="w-4 h-4" /> },
    { key: 'settings', label: 'إعدادات التطبيق', icon: <Settings className="w-4 h-4" /> },
    { key: 'perks', label: 'المستويات والمزايا', icon: <Layers className="w-4 h-4" /> },
    { key: 'users', label: 'إدارة الأعضاء', icon: <Users className="w-4 h-4" /> },
    { key: 'content', label: 'إدارة المحتوى', icon: <Database className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-6">
      {/* Control Room Header */}
      <section className="obsidian-surface p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold gold-text-gradient">
            غرفة تحكم المطور
          </h2>
          <p className="text-xs text-[#CFC4AD] mt-1">
            تحكم كامل في الهوية، نقاط XP، شارات التوثيق المخصصة، طلبات التوثيق، الأعضاء والمحتوى.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleSeed()}
          disabled={seeding}
          className="px-4 py-2 text-xs font-semibold border border-[#D4AF37]/40 text-[#F5D061] hover:bg-[#D4AF37]/15 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
        >
          {seeding ? 'جاري التحميل...' : 'تهيئة الشارات والمحتوى الفاخر'}
        </button>
      </section>

      {statusNote ? (
        <div className="p-3.5 bg-emerald-950/35 border border-emerald-500/40 text-emerald-200 text-xs font-semibold">
          {statusNote}
        </div>
      ) : null}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="obsidian-surface p-4">
          <div className="text-xs text-[#948973]">طلبات معلّقة</div>
          <div className="text-2xl font-bold text-[#F5D061] tabular-nums mt-1">
            {pendingCount}
          </div>
        </div>
        <div className="obsidian-surface p-4">
          <div className="text-xs text-[#948973]">الشارات المخصصة</div>
          <div className="text-2xl font-bold text-[#F5D061] tabular-nums mt-1">
            {badges.length}
          </div>
        </div>
        <div className="obsidian-surface p-4">
          <div className="text-xs text-[#948973]">الأعضاء</div>
          <div className="text-2xl font-bold text-[#F5D061] tabular-nums mt-1">
            {users.length}
          </div>
        </div>
        <div className="obsidian-surface p-4">
          <div className="text-xs text-[#948973]">إجمالي المنشورات والفيديوهات</div>
          <div className="text-2xl font-bold text-[#F5D061] tabular-nums mt-1">
            {posts.length + reels.length + stories.length}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2.5 text-xs font-bold border inline-flex items-center gap-2 shrink-0 cursor-pointer whitespace-nowrap transition-colors ${
              activeTab === tab.key
                ? 'gold-btn border-transparent'
                : 'bg-[#120F0B] border-[#D4AF37]/20 text-[#CFC4AD] hover:text-[#F5D061]'
            }`}
          >
            {tab.icon}
            {tab.label}
            {tab.count && tab.count > 0 ? (
              <span className="text-xs font-mono tabular-nums">({tab.count})</span>
            ) : null}
          </button>
        ))}
      </div>

      {/* TAB 1: Verification Requests */}
      {activeTab === 'requests' ? (
        <section className="obsidian-surface p-6 space-y-5">
          <h3 className="text-base font-bold text-[#F5D061]">مراجعة طلبات التوثيق</h3>
          {verificationRequests.length === 0 ? (
            <p className="text-xs text-[#948973]">لا توجد طلبات توثيق حالياً.</p>
          ) : (
            <div className="space-y-4">
              {verificationRequests.map((req) => {
                const matchingDefault =
                  badges.find((b) => b.category === req.category)?.id || badges[0]?.id || '';
                const chosenBadgeId = selectedBadgeForReq[req.id] || matchingDefault;
                const chosenBadge = badges.find((b) => b.id === chosenBadgeId);

                return (
                  <div
                    key={req.id}
                    className="p-5 bg-[#120F0B] border border-[#D4AF37]/22 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-[#F7F1E3]">
                            {req.fullName}
                          </span>
                          <span className="text-xs text-[#948973]" dir="ltr">
                            @{req.username}
                          </span>
                          <span className="text-xs text-[#EDD078]">
                            · {VERIFICATION_CATEGORY_LABELS[req.category]}
                          </span>
                          <span className="text-xs text-[#CFC4AD]">
                            · {req.country}
                          </span>
                        </div>
                        <div className="text-xs text-[#948973]">
                          الحالة:{' '}
                          <strong
                            className={
                              req.status === 'approved'
                                ? 'text-emerald-400'
                                : req.status === 'rejected'
                                  ? 'text-rose-400'
                                  : 'text-[#F5D061]'
                            }
                          >
                            {req.status === 'approved'
                              ? 'مقبول'
                              : req.status === 'rejected'
                                ? 'مرفوض'
                                : 'قيد الانتظار'}
                          </strong>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-[#E5DAC3] leading-relaxed bg-[#0B0907] p-3 border border-[#D4AF37]/12">
                      {req.reason}
                    </p>

                    {req.portfolioLink ? (
                      <div className="text-xs text-[#EDD078]" dir="ltr">
                        {req.portfolioLink}
                      </div>
                    ) : null}

                    {req.status === 'pending' ? (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-[#D4AF37]/15">
                        {/* Approve with Custom Badge */}
                        <div className="space-y-2">
                          <label className="text-xs text-[#EDD078] font-semibold">
                            اختر الشارة التي ستمنحها لهذا المجال
                          </label>
                          <div className="flex items-center gap-2">
                            <select
                              value={chosenBadgeId}
                              onChange={(e) =>
                                setSelectedBadgeForReq((prev) => ({
                                  ...prev,
                                  [req.id]: e.target.value,
                                }))
                              }
                              className="flex-1 bg-[#18140E] border border-[#D4AF37]/30 px-3 py-2 text-xs text-[#F7F1E3]"
                            >
                              {badges.map((b) => (
                                <option key={b.id} value={b.id}>
                                  {b.name} ({VERIFICATION_CATEGORY_LABELS[b.category]})
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              disabled={!chosenBadge}
                              onClick={() => {
                                if (chosenBadge) {
                                  void onApproveRequest(req, chosenBadge).then(() =>
                                    notify(`تم توثيق ${req.fullName} بشارة ${chosenBadge.name}.`),
                                  );
                                }
                              }}
                              className="px-4 py-2 text-xs font-bold bg-emerald-700 hover:bg-emerald-600 text-white inline-flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-50"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              قبول ومنح الشارة
                            </button>
                          </div>
                        </div>

                        {/* Reject with Custom Message */}
                        <div className="space-y-2">
                          <label className="text-xs text-rose-300 font-semibold">
                            رسالة الرفض (تصل للمتقدم)
                          </label>
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={rejectionDrafts[req.id] || ''}
                              onChange={(e) =>
                                setRejectionDrafts((prev) => ({
                                  ...prev,
                                  [req.id]: e.target.value,
                                }))
                              }
                              placeholder="اكتب سبب عدم القبول..."
                              className="flex-1 bg-[#18140E] border border-rose-500/35 px-3 py-2 text-xs text-[#F7F1E3]"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const msg =
                                  (rejectionDrafts[req.id] || '').trim() ||
                                  'نأسف، لم يستوفِ طلبك معايير التوثيق الحالية. يمكنك التقديم مجدداً بعد استكمال بياناتك.';
                                void onRejectRequest(req, msg).then(() =>
                                  notify(`تم إرسال رسالة الرفض إلى ${req.fullName}.`),
                                );
                              }}
                              className="px-4 py-2 text-xs font-bold bg-rose-800 hover:bg-rose-700 text-white inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                            >
                              <XCircle className="w-4 h-4" />
                              رفض وإرسال رسالة
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : req.rejectionMessage ? (
                      <div className="text-xs text-rose-300">
                        رسالة الرفض المرسلة: {req.rejectionMessage}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : null}

      {/* TAB 2: Custom Verification Badges */}
      {activeTab === 'badges' ? (
        <div className="space-y-6">
          <form onSubmit={handleAddBadge} className="obsidian-surface p-6 space-y-4">
            <h3 className="text-base font-bold text-[#F5D061]">
              إنشاء شارة توثيق مخصصة جديدة
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-[#EDD078]">اسم الشارة</label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={badgeName}
                  onChange={(e) => setBadgeName(e.target.value)}
                  placeholder="مثال: أسطورة الألعاب"
                  className="w-full bg-[#13100C] border border-[#D4AF37]/30 px-3 py-2 text-xs text-[#F7F1E3]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[#EDD078]">المجال المرتبط</label>
                <select
                  value={badgeCategory}
                  onChange={(e) => setBadgeCategory(e.target.value as BadgeCategory)}
                  className="w-full bg-[#13100C] border border-[#D4AF37]/30 px-3 py-2 text-xs text-[#F7F1E3]"
                >
                  {(Object.keys(VERIFICATION_CATEGORY_LABELS) as BadgeCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {VERIFICATION_CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[#EDD078]">الأيقونة</label>
                <select
                  value={badgeIcon}
                  onChange={(e) => setBadgeIcon(e.target.value as BadgeIconName)}
                  className="w-full bg-[#13100C] border border-[#D4AF37]/30 px-3 py-2 text-xs text-[#F7F1E3]"
                >
                  {ICON_OPTIONS.map((ic) => (
                    <option key={ic.value} value={ic.value}>
                      {ic.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[#EDD078]">لون الشارة</label>
                <select
                  value={badgeColor}
                  onChange={(e) => setBadgeColor(e.target.value)}
                  className="w-full bg-[#13100C] border border-[#D4AF37]/30 px-3 py-2 text-xs text-[#F7F1E3]"
                >
                  {BADGE_COLOR_PRESETS.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 items-end">
              <div className="flex-1 w-full space-y-1">
                <label className="text-xs text-[#EDD078]">وصف الشارة</label>
                <input
                  type="text"
                  maxLength={200}
                  value={badgeDesc}
                  onChange={(e) => setBadgeDesc(e.target.value)}
                  placeholder="وصف قصير لمن تُمنح هذه الشارة..."
                  className="w-full bg-[#13100C] border border-[#D4AF37]/30 px-3 py-2 text-xs text-[#F7F1E3]"
                />
              </div>
              <div className="flex items-center gap-3">
                <div className="px-3 py-2 border border-[#D4AF37]/25 bg-[#0D0B08]">
                  <BadgeIcon
                    icon={badgeIcon}
                    color={badgeColor}
                    name={badgeName || 'معاينة'}
                    size="sm"
                    showLabel
                  />
                </div>
                <button
                  type="submit"
                  className="gold-btn px-5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  إنشاء الشارة
                </button>
              </div>
            </div>
          </form>

          <section className="obsidian-surface p-6 space-y-4">
            <h3 className="text-base font-bold text-[#F5D061]">
              الشارات الحالية ({badges.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {badges.map((badge) => (
                <div
                  key={badge.id}
                  className="p-4 bg-[#120F0B] border border-[#D4AF37]/20 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1.5 min-w-0">
                    <BadgeIcon
                      icon={badge.icon}
                      color={badge.color}
                      name={badge.name}
                      size="md"
                      showLabel
                    />
                    <div className="text-xs text-[#EDD078]">
                      {VERIFICATION_CATEGORY_LABELS[badge.category]}
                    </div>
                    {badge.description ? (
                      <p className="text-xs text-[#948973] leading-relaxed">
                        {badge.description}
                      </p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => void onDeleteBadge(badge.id)}
                    aria-label="حذف الشارة"
                    className="p-1.5 text-[#948973] hover:text-rose-400 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : null}

      {/* TAB 3: App Settings */}
      {activeTab === 'settings' ? (
        <form onSubmit={handleSaveSettings} className="obsidian-surface p-6 space-y-6">
          <h3 className="text-base font-bold text-[#F5D061]">
            تعديل هوية وإعدادات التطبيق بالكامل
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs text-[#EDD078] font-semibold">اسم التطبيق</label>
              <input
                type="text"
                maxLength={60}
                value={draftConfig.appName}
                onChange={(e) => setDraftConfig({ ...draftConfig, appName: e.target.value })}
                className="w-full bg-[#13100C] border border-[#D4AF37]/30 px-3 py-2 text-sm text-[#F7F1E3]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-[#EDD078] font-semibold">درجة الذهبي</label>
              <select
                value={draftConfig.accentIntensity}
                onChange={(e) =>
                  setDraftConfig({
                    ...draftConfig,
                    accentIntensity: e.target.value as AppConfig['accentIntensity'],
                  })
                }
                className="w-full bg-[#13100C] border border-[#D4AF37]/30 px-3 py-2 text-sm text-[#F7F1E3]"
              >
                <option value="royal">ذهبي ملكي</option>
                <option value="champagne">شامبين فاتح</option>
                <option value="amber">كهرماني دافئ</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-[#EDD078] font-semibold">الشعار النصي</label>
            <input
              type="text"
              maxLength={160}
              value={draftConfig.tagline}
              onChange={(e) => setDraftConfig({ ...draftConfig, tagline: e.target.value })}
              className="w-full bg-[#13100C] border border-[#D4AF37]/30 px-3 py-2 text-sm text-[#F7F1E3]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-[#EDD078] font-semibold">
              إعلان المطور أعلى المنصة
            </label>
            <input
              type="text"
              maxLength={300}
              value={draftConfig.announcement}
              onChange={(e) => setDraftConfig({ ...draftConfig, announcement: e.target.value })}
              className="w-full bg-[#13100C] border border-[#D4AF37]/30 px-3 py-2 text-sm text-[#F7F1E3]"
            />
          </div>

          <div className="pt-4 border-t border-[#D4AF37]/18 space-y-3">
            <h4 className="text-sm font-bold text-[#F5D061]">
              نظام نقاط الخبرة XP والمستويات
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { key: 'xpPerLike', label: 'لكل إعجاب' },
                { key: 'xpPerComment', label: 'لكل تعليق' },
                { key: 'xpPerPost', label: 'لكل منشور' },
                { key: 'xpPerReel', label: 'لكل فيديو' },
                { key: 'xpPerStory', label: 'لكل حالة' },
                { key: 'xpPerLevel', label: 'نقاط المستوى' },
              ].map((field) => (
                <div key={field.key} className="space-y-1">
                  <label className="text-xs text-[#CFC4AD]">{field.label}</label>
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    value={draftConfig[field.key as keyof AppConfig] as number}
                    onChange={(e) =>
                      setDraftConfig({
                        ...draftConfig,
                        [field.key]: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className="w-full bg-[#13100C] border border-[#D4AF37]/30 px-3 py-2 text-sm text-[#F5D061] font-mono tabular-nums"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[#D4AF37]/18 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { key: 'enableReels', label: 'تفعيل الفيديوهات القصيرة' },
              { key: 'enableStories', label: 'تفعيل الحالات' },
              { key: 'enableAI', label: 'تفعيل الذكاء الاصطناعي' },
              { key: 'enableRegistration', label: 'السماح بإنشاء الحسابات' },
            ].map((toggle) => {
              const active = Boolean(draftConfig[toggle.key as keyof AppConfig]);
              return (
                <button
                  key={toggle.key}
                  type="button"
                  onClick={() =>
                    setDraftConfig({
                      ...draftConfig,
                      [toggle.key]: !active,
                    })
                  }
                  className={`p-3 text-xs font-bold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#D4AF37]/15 border-[#F5D061]/60 text-[#F5D061]'
                      : 'bg-[#120F0B] border-[#D4AF37]/15 text-[#948973]'
                  }`}
                >
                  {toggle.label}: {active ? 'مفعّل' : 'موقوف'}
                </button>
              );
            })}
          </div>

          <button
            type="submit"
            disabled={savingConfig}
            className="gold-btn px-6 py-2.5 text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {savingConfig ? 'جاري الحفظ...' : 'حفظ الإعدادات وتطبيقها'}
          </button>
        </form>
      ) : null}

      {/* TAB 4: Level Perks */}
      {activeTab === 'perks' ? (
        <div className="space-y-6">
          <form onSubmit={handleAddPerk} className="obsidian-surface p-6 space-y-4">
            <h3 className="text-base font-bold text-[#F5D061]">إضافة ميزة مستوى جديدة</h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                type="text"
                required
                maxLength={80}
                value={perkTitle}
                onChange={(e) => setPerkTitle(e.target.value)}
                placeholder="عنوان الميزة"
                className="sm:col-span-2 bg-[#13100C] border border-[#D4AF37]/30 px-3 py-2 text-xs text-[#F7F1E3]"
              />
              <input
                type="number"
                min={1}
                max={100}
                value={perkLevel}
                onChange={(e) => setPerkLevel(Number(e.target.value) || 1)}
                placeholder="المستوى"
                className="bg-[#13100C] border border-[#D4AF37]/30 px-3 py-2 text-xs text-[#F5D061] font-mono tabular-nums"
              />
              <select
                value={perkIcon}
                onChange={(e) => setPerkIcon(e.target.value as BadgeIconName)}
                className="bg-[#13100C] border border-[#D4AF37]/30 px-3 py-2 text-xs text-[#F7F1E3]"
              >
                {ICON_OPTIONS.map((ic) => (
                  <option key={ic.value} value={ic.value}>
                    {ic.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                maxLength={240}
                value={perkDesc}
                onChange={(e) => setPerkDesc(e.target.value)}
                placeholder="شرح ما يحصل عليه المستخدم عند الوصول لهذا المستوى..."
                className="flex-1 bg-[#13100C] border border-[#D4AF37]/30 px-3 py-2 text-xs text-[#F7F1E3]"
              />
              <button
                type="submit"
                className="gold-btn px-5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                إضافة
              </button>
            </div>
          </form>

          <section className="obsidian-surface p-6 space-y-3">
            {perks.map((perk) => (
              <div
                key={perk.id}
                className="p-4 bg-[#120F0B] border border-[#D4AF37]/20 flex items-center justify-between gap-4"
              >
                <div>
                  <div className="text-sm font-bold text-[#F7F1E3]">
                    {perk.title}{' '}
                    <span className="text-xs text-[#EDD078] tabular-nums">
                      · مستوى {perk.requiredLevel}
                    </span>
                  </div>
                  <p className="text-xs text-[#948973] mt-0.5">{perk.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void onDeletePerk(perk.id)}
                  className="p-2 text-[#948973] hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </section>
        </div>
      ) : null}

      {/* TAB 5: Manage Users */}
      {activeTab === 'users' ? (
        <section className="obsidian-surface p-6 space-y-4 overflow-x-auto">
          <h3 className="text-base font-bold text-[#F5D061]">
            إدارة الأعضاء ({users.length})
          </h3>
          <table className="w-full text-right text-xs min-w-[680px]">
            <thead>
              <tr className="border-b border-[#D4AF37]/25 text-[#EDD078]">
                <th className="py-2.5 px-2">العضو</th>
                <th className="py-2.5 px-2">المستوى</th>
                <th className="py-2.5 px-2">XP</th>
                <th className="py-2.5 px-2">الشارة الممنوحة</th>
                <th className="py-2.5 px-2">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4AF37]/12">
              {users.map((u) => (
                <tr key={u.uid}>
                  <td className="py-3 px-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#F7F1E3]">{u.displayName}</span>
                      <BadgeIcon
                        icon={u.badgeIcon}
                        color={u.badgeColor}
                        name={u.badgeName}
                        size="xs"
                      />
                    </div>
                    <div className="text-[#948973]" dir="ltr">
                      @{u.username}
                    </div>
                  </td>
                  <td className="py-3 px-2 tabular-nums text-[#F5D061] font-bold">
                    {u.level}
                  </td>
                  <td className="py-3 px-2 tabular-nums text-[#CFC4AD]">
                    {formatCount(u.xp)}
                  </td>
                  <td className="py-3 px-2">
                    <select
                      value={u.badgeId || ''}
                      onChange={(e) => {
                        const b = badges.find((item) => item.id === e.target.value);
                        if (b) {
                          void onUpdateUserAdmin(u.uid, {
                            badgeId: b.id,
                            badgeName: b.name,
                            badgeIcon: b.icon,
                            badgeColor: b.color,
                            verificationStatus: 'approved',
                          }).then(() => notify(`تم منح ${u.displayName} شارة ${b.name}.`));
                        } else {
                          void onUpdateUserAdmin(u.uid, {
                            badgeId: '',
                            badgeName: '',
                            badgeIcon: '',
                            badgeColor: '',
                            verificationStatus: 'none',
                          }).then(() => notify(`تمت إزالة الشارة من ${u.displayName}.`));
                        }
                      }}
                      className="bg-[#15120D] border border-[#D4AF37]/25 px-2.5 py-1.5 text-xs text-[#F7F1E3]"
                    >
                      <option value="">بدون شارة</option>
                      {badges.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 px-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const nextXp = u.xp + config.xpPerLevel;
                          const nextLevel = Math.floor(nextXp / Math.max(50, config.xpPerLevel)) + 1;
                          void onUpdateUserAdmin(u.uid, { xp: nextXp, level: nextLevel }).then(() =>
                            notify(`تمت ترقية ${u.displayName} إلى المستوى ${nextLevel}.`),
                          );
                        }}
                        className="px-2.5 py-1 border border-[#D4AF37]/35 text-[#F5D061] hover:bg-[#D4AF37]/15 cursor-pointer whitespace-nowrap"
                      >
                        + مستوى
                      </button>
                      {u.role !== 'admin' ? (
                        <button
                          type="button"
                          onClick={() => void onDeleteUser(u.uid)}
                          className="p-1.5 text-[#948973] hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {/* TAB 6: Content Management */}
      {activeTab === 'content' ? (
        <div className="space-y-6">
          <section className="obsidian-surface p-6 space-y-3">
            <h3 className="text-base font-bold text-[#F5D061]">
              المنشورات ({posts.length})
            </h3>
            <div className="divide-y divide-[#D4AF37]/12">
              {posts.map((p) => (
                <div key={p.id} className="py-3 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#EDD078]">{p.authorName}</div>
                    <p className="text-xs text-[#CFC4AD] truncate mt-0.5">{p.content}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onDeletePost(p.id)}
                    className="p-1.5 text-[#948973] hover:text-rose-400 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              {posts.length === 0 ? (
                <p className="text-xs text-[#948973]">لا توجد منشورات حالياً.</p>
              ) : null}
            </div>
          </section>

          <section className="obsidian-surface p-6 space-y-3">
            <h3 className="text-base font-bold text-[#F5D061]">
              الفيديوهات القصيرة ({reels.length})
            </h3>
            <div className="divide-y divide-[#D4AF37]/12">
              {reels.map((r) => (
                <div key={r.id} className="py-3 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#EDD078]">{r.title}</div>
                    <p className="text-xs text-[#CFC4AD] mt-0.5">{r.authorName}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onDeleteReel(r.id)}
                    className="p-1.5 text-[#948973] hover:text-rose-400 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              {reels.length === 0 ? (
                <p className="text-xs text-[#948973]">لا توجد فيديوهات قصيرة حالياً.</p>
              ) : null}
            </div>
          </section>

          <section className="obsidian-surface p-6 space-y-3">
            <h3 className="text-base font-bold text-[#F5D061]">
              الحالات ({stories.length})
            </h3>
            <div className="divide-y divide-[#D4AF37]/12">
              {stories.map((s) => (
                <div key={s.id} className="py-3 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#EDD078]">{s.authorName}</div>
                    <p className="text-xs text-[#CFC4AD] truncate mt-0.5">{s.caption}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onDeleteStory(s.id)}
                    className="p-1.5 text-[#948973] hover:text-rose-400 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              {stories.length === 0 ? (
                <p className="text-xs text-[#948973]">لا توجد حالات حالياً.</p>
              ) : null}
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
};
