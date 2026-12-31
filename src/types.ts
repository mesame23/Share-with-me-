export type VerificationCategory =
  | 'game_dev'
  | 'game_company'
  | 'business'
  | 'global_celebrity'
  | 'local_celebrity';

export type BadgeCategory = VerificationCategory | 'founder' | 'custom';

export type BadgeIconName =
  | 'crown'
  | 'gamepad'
  | 'building'
  | 'globe'
  | 'star'
  | 'shield'
  | 'gem'
  | 'flame';

export interface AppConfig {
  appName: string;
  tagline: string;
  accentIntensity: 'royal' | 'champagne' | 'amber';
  xpPerLike: number;
  xpPerComment: number;
  xpPerPost: number;
  xpPerReel: number;
  xpPerStory: number;
  xpPerLevel: number;
  enableReels: boolean;
  enableStories: boolean;
  enableAI: boolean;
  enableRegistration: boolean;
  announcement: string;
}

export interface VerificationBadge {
  id: string;
  name: string;
  category: BadgeCategory;
  icon: BadgeIconName;
  color: string;
  description: string;
}

export interface LevelPerk {
  id: string;
  title: string;
  description: string;
  requiredLevel: number;
  icon: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  username: string;
  bio: string;
  avatarUrl: string;
  coverUrl: string;
  role: 'user' | 'admin';
  xp: number;
  level: number;
  followersCount: number;
  followingCount: number;
  likesCount: number;
  badgeId: string;
  badgeName: string;
  badgeIcon: string;
  badgeColor: string;
  verificationStatus: 'none' | 'pending' | 'approved' | 'rejected';
  rejectionMessage: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PostItem {
  id: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorAvatar: string;
  authorBadgeIcon: string;
  authorBadgeColor: string;
  authorBadgeName: string;
  content: string;
  imageUrl: string;
  category: string;
  isFeatured: boolean;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  createdAt?: unknown;
}

export interface ReelItem {
  id: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorAvatar: string;
  authorBadgeIcon: string;
  authorBadgeColor: string;
  authorBadgeName: string;
  title: string;
  description: string;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  audioLabel: string;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  createdAt?: unknown;
}

export interface StoryItem {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  authorBadgeIcon: string;
  authorBadgeColor: string;
  mediaUrl: string;
  caption: string;
  viewsCount: number;
  likesCount: number;
  createdAt?: unknown;
}

export interface CommentItem {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  authorBadgeIcon: string;
  authorBadgeColor: string;
  text: string;
  createdAt?: unknown;
}

export interface VerificationRequestItem {
  id: string;
  userId: string;
  displayName: string;
  username: string;
  avatarUrl: string;
  category: VerificationCategory;
  fullName: string;
  country: string;
  portfolioLink: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  assignedBadgeId: string;
  rejectionMessage: string;
  createdAt?: unknown;
  reviewedAt?: unknown;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'verification_approved' | 'verification_rejected' | 'level_up' | 'interaction' | 'system';
  read: boolean;
  createdAt?: unknown;
}

export const GENERATED_MEDIA = {
  authBg: '/src/assets/images/luxury_auth_bg_1798676220236.jpg',
  postHypercar: '/src/assets/images/hero_feed_post_1_1798676221176.jpg',
  postStudio: '/src/assets/images/hero_feed_post_2_1798676220897.jpg',
  avatarFounder: '/src/assets/images/story_avatar_founder_1798676220689.jpg',
  reelSkyline: '/src/assets/images/reel_showcase_1_1798676221401.jpg',
  reelWatch: '/src/assets/images/reel_showcase_2_1798676224433.jpg',
};

export const DEFAULT_APP_CONFIG: AppConfig = {
  appName: 'Share with me',
  tagline: 'حيث يلتقي الإبداع بالفخامة — منشورات، فيديوهات قصيرة، وحالات بنظام مستوى حصري',
  accentIntensity: 'royal',
  xpPerLike: 10,
  xpPerComment: 25,
  xpPerPost: 50,
  xpPerReel: 80,
  xpPerStory: 20,
  xpPerLevel: 200,
  enableReels: true,
  enableStories: true,
  enableAI: true,
  enableRegistration: true,
  announcement: 'مرحباً بك في النسخة الملكية من Share with me — ارفع مستواك وتقدم بطلب التوثيق المخصص.',
};

export const VERIFICATION_CATEGORY_LABELS: Record<BadgeCategory, string> = {
  game_dev: 'صانع ألعاب',
  game_company: 'شركة للعبة أو ألعاب عالمية',
  business: 'شركة أعمال',
  global_celebrity: 'مشهور عالمياً',
  local_celebrity: 'مشهور في دولته',
  founder: 'مطور ومؤسس المنصة',
  custom: 'فئة مخصصة',
};

export const DEFAULT_BADGES: VerificationBadge[] = [
  {
    id: 'badge_founder',
    name: 'المؤسس الملكي',
    category: 'founder',
    icon: 'crown',
    color: '#F5D061',
    description: 'شارة مطور ومؤسس منصة Share with me',
  },
  {
    id: 'badge_game_dev',
    name: 'صانع ألعاب معتمد',
    category: 'game_dev',
    icon: 'gamepad',
    color: '#A78BFA',
    description: 'لمطوري وصنّاع الألعاب المستقلين والمحترفين',
  },
  {
    id: 'badge_game_company',
    name: 'استوديو ألعاب عالمي',
    category: 'game_company',
    icon: 'gem',
    color: '#38BDF8',
    description: 'لشركات واستوديوهات الألعاب العالمية',
  },
  {
    id: 'badge_business',
    name: 'شركة أعمال رسمية',
    category: 'business',
    icon: 'building',
    color: '#10B981',
    description: 'للمؤسسات والشركات التجارية الموثقة',
  },
  {
    id: 'badge_global_celeb',
    name: 'أيقونة عالمية',
    category: 'global_celebrity',
    icon: 'globe',
    color: '#D4AF37',
    description: 'للشخصيات العامة والمشاهير عالمياً',
  },
  {
    id: 'badge_local_celeb',
    name: 'نجم وطني موثق',
    category: 'local_celebrity',
    icon: 'star',
    color: '#FB923C',
    description: 'للمشاهير وصنّاع المحتوى البارزين في دولهم',
  },
];

export const DEFAULT_PERKS: LevelPerk[] = [
  {
    id: 'perk_1',
    title: 'إطار ذهبي مصقول للحالات',
    description: 'تظهر حلقات حالاتك ببريق ذهبي مزدوج يميزها عن بقية الحسابات.',
    requiredLevel: 2,
    icon: 'crown',
  },
  {
    id: 'perk_2',
    title: 'أولوية في شريط الاستكشاف',
    description: 'دفع منشوراتك وفيديوهاتك القصيرة لتتصدر واجهة المتابعين.',
    requiredLevel: 3,
    icon: 'flame',
  },
  {
    id: 'perk_3',
    title: 'وصول مميز لمساعد الذكاء الاصطناعي',
    description: 'توليد نصوص فاخرة غير محدودة وتحسين صياغة طلب التوثيق.',
    requiredLevel: 4,
    icon: 'gem',
  },
  {
    id: 'perk_4',
    title: 'أهلية المسار السريع للتوثيق',
    description: 'يُبرز طلب التوثيق الخاص بك في أعلى قائمة مراجعة المطور.',
    requiredLevel: 5,
    icon: 'shield',
  },
];

export const BADGE_COLOR_PRESETS = [
  { label: 'ذهبي ملكي', value: '#D4AF37' },
  { label: 'شامبين فاتح', value: '#F5D061' },
  { label: 'أزرق ماسي', value: '#38BDF8' },
  { label: 'زمردي', value: '#10B981' },
  { label: 'بنفسجي إمبراطوري', value: '#A78BFA' },
  { label: 'نحاسي عنبري', value: '#FB923C' },
  { label: 'ياقوتي', value: '#F43F5E' },
  { label: 'بلاتيني', value: '#E2E8F0' },
];

export function formatCount(num: number): string {
  if (!Number.isFinite(num)) return '0';
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return String(Math.max(0, Math.floor(num)));
}

export function phoneToSyntheticEmail(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return `p_${digits}@phone.sharewithme.app`;
}

export function calculateLevelFromXp(xp: number, xpPerLevel: number): {
  level: number;
  currentLevelXp: number;
  neededForNext: number;
  progressPercent: number;
} {
  const safePerLevel = Math.max(50, xpPerLevel || 200);
  const safeXp = Math.max(0, Math.floor(xp || 0));
  const level = Math.floor(safeXp / safePerLevel) + 1;
  const currentLevelXp = safeXp % safePerLevel;
  const progressPercent = Math.min(100, Math.round((currentLevelXp / safePerLevel) * 100));
  return {
    level,
    currentLevelXp,
    neededForNext: safePerLevel,
    progressPercent,
  };
}
