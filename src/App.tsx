import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  Bot,
  Crown,
  Film,
  Home,
  LogOut,
  Shield,
  User as UserIcon,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from './lib/firebase';
import {
  AppConfig,
  CommentItem,
  DEFAULT_APP_CONFIG,
  DEFAULT_BADGES,
  DEFAULT_PERKS,
  GENERATED_MEDIA,
  LevelPerk,
  NotificationItem,
  PostItem,
  ReelItem,
  StoryItem,
  UserProfile,
  VERIFICATION_CATEGORY_LABELS,
  VerificationBadge,
  VerificationCategory,
  VerificationRequestItem,
  calculateLevelFromXp,
  formatCount,
  phoneToSyntheticEmail,
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthScreen } from './components/AuthScreen';
import { StoriesBar } from './components/StoriesBar';
import { FeedView } from './components/FeedView';
import { ReelsView } from './components/ReelsView';
import { ProfileView } from './components/ProfileView';
import { AdminControlRoom } from './components/AdminControlRoom';
import { AiAssistantModal } from './components/AiAssistantModal';
import { BadgeIcon } from './components/BadgeIcon';

type AppTab = 'feed' | 'reels' | 'profile' | 'admin';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now()}_${rand}`;
}

function mapAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  if (code.includes('operation-not-allowed')) {
    return 'تسجيل الدخول بالبريد/الهاتف يحتاج تفعيل مزوّد Email/Password من لوحة Firebase Console، أو يمكنك المتابعة الآن بزر Google.';
  }
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) {
    return 'بيانات الدخول غير صحيحة. تحقق من البريد/الهاتف وكلمة السر.';
  }
  if (code.includes('email-already-in-use')) {
    return 'هذا البريد الإلكتروني أو رقم الهاتف مسجل مسبقاً.';
  }
  if (code.includes('weak-password')) {
    return 'كلمة السر ضعيفة. يرجى استخدام 6 أحرف على الأقل.';
  }
  if (code.includes('popup-closed-by-user')) {
    return 'تم إغلاق نافذة تسجيل الدخول.';
  }
  return err instanceof Error ? err.message : 'تعذر تسجيل الدخول حالياً.';
}

function ShareWithMeApp() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState<AppTab>('feed');
  const [viewedUserId, setViewedUserId] = useState<string | null>(null);
  const [aiOpen, setAiOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  // App state synced with Firestore
  const [config, setConfig] = useState<AppConfig>(DEFAULT_APP_CONFIG);
  const [badges, setBadges] = useState<VerificationBadge[]>(DEFAULT_BADGES);
  const [perks, setPerks] = useState<LevelPerk[]>(DEFAULT_PERKS);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [reels, setReels] = useState<ReelItem[]>([]);
  const [stories, setStories] = useState<StoryItem[]>([]);
  const [verificationRequests, setVerificationRequests] = useState<VerificationRequestItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  // Interaction caches
  const [likedPostIds, setLikedPostIds] = useState<Set<string>>(new Set());
  const [likedReelIds, setLikedReelIds] = useState<Set<string>>(new Set());
  const [followedUserIds, setFollowedUserIds] = useState<Set<string>>(new Set());
  const [commentsByPost, setCommentsByPost] = useState<Record<string, CommentItem[]>>({});
  const [commentsByReel, setCommentsByReel] = useState<Record<string, CommentItem[]>>({});

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? '' : curr));
    }, 3200);
  }, []);

  const isAdmin = useMemo(() => {
    if (!firebaseUser) return false;
    return (
      (firebaseUser.email === ADMIN_EMAIL && firebaseUser.emailVerified === true) ||
      userProfile?.role === 'admin'
    );
  }, [firebaseUser, userProfile?.role]);

  // Listen to public app config on mount
  useEffect(() => {
    const loadPublicConfig = async () => {
      try {
        const cfgSnap = await getDoc(doc(db, 'config', 'app'));
        if (cfgSnap.exists()) {
          setConfig({ ...DEFAULT_APP_CONFIG, ...(cfgSnap.data() as Partial<AppConfig>) });
        }
        const badgeSnap = await getDocs(query(collection(db, 'badges'), limit(30)));
        if (!badgeSnap.empty) {
          setBadges(
            badgeSnap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<VerificationBadge, 'id'>),
            })),
          );
        }
        const perkSnap = await getDocs(
          query(collection(db, 'perks'), orderBy('requiredLevel', 'asc'), limit(30)),
        );
        if (!perkSnap.empty) {
          setPerks(
            perkSnap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<LevelPerk, 'id'>),
            })),
          );
        }
      } catch {
        // Keep luxury defaults gracefully if collections aren't created yet
      }
    };
    void loadPublicConfig();
  }, []);

  // Auth State Listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setUserProfile(null);
        setAuthReady(true);
        return;
      }

      try {
        const userRef = doc(db, 'users', user.uid);
        const snap = await getDoc(userRef);
        const isBootstrappedAdmin =
          user.email === ADMIN_EMAIL && user.emailVerified === true;

        if (!snap.exists()) {
          const fallbackName =
            user.displayName?.trim() ||
            user.email?.split('@')[0]?.replace(/^p_/, 'عضو ') ||
            'عضو جديد';
          const baseUsername = (
            user.email?.split('@')[0] || `user_${user.uid.slice(0, 6)}`
          )
            .replace(/[^a-zA-Z0-9._-]/g, '')
            .slice(0, 24);

          const newProfile: UserProfile = {
            uid: user.uid,
            displayName: fallbackName,
            username: baseUsername || `member_${user.uid.slice(0, 5)}`,
            bio: isBootstrappedAdmin
              ? 'مطور ومؤسس منصة Share with me الملكية'
              : '',
            avatarUrl:
              user.photoURL ||
              (isBootstrappedAdmin ? GENERATED_MEDIA.avatarFounder : ''),
            coverUrl: GENERATED_MEDIA.authBg,
            role: isBootstrappedAdmin ? 'admin' : 'user',
            xp: isBootstrappedAdmin ? 1200 : 0,
            level: isBootstrappedAdmin ? 7 : 1,
            followersCount: isBootstrappedAdmin ? 1420 : 0,
            followingCount: 0,
            likesCount: isBootstrappedAdmin ? 850 : 0,
            badgeId: isBootstrappedAdmin ? 'badge_founder' : '',
            badgeName: isBootstrappedAdmin ? 'المؤسس الملكي' : '',
            badgeIcon: isBootstrappedAdmin ? 'crown' : '',
            badgeColor: isBootstrappedAdmin ? '#F5D061' : '',
            verificationStatus: isBootstrappedAdmin ? 'approved' : 'none',
            rejectionMessage: '',
          };

          await setDoc(userRef, {
            ...newProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          // Store private PII strictly in split subcollection
          if (user.email && !user.email.endsWith('@phone.sharewithme.app')) {
            await setDoc(doc(db, 'users', user.uid, 'private', 'info'), {
              email: user.email,
              phone: '',
              updatedAt: serverTimestamp(),
            });
          }

          setUserProfile(newProfile);
        } else {
          setUserProfile(snap.data() as UserProfile);
        }
      } catch (err) {
        console.error('Profile bootstrap warning:', err);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, []);

  // Authenticated Firestore Subscriptions (bounded, cleaned up)
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const uid = firebaseUser.uid;
    const isAdminNow =
      (firebaseUser.email === ADMIN_EMAIL && firebaseUser.emailVerified === true) ||
      userProfile?.role === 'admin';

    const unsubUser = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          setUserProfile(snap.data() as UserProfile);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`),
    );

    const unsubPosts = onSnapshot(
      query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(40)),
      (snap) => {
        setPosts(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<PostItem, 'id'>),
          })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'posts'),
    );

    const unsubReels = onSnapshot(
      query(collection(db, 'reels'), orderBy('createdAt', 'desc'), limit(30)),
      (snap) => {
        setReels(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ReelItem, 'id'>),
          })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'reels'),
    );

    const unsubStories = onSnapshot(
      query(collection(db, 'stories'), orderBy('createdAt', 'desc'), limit(25)),
      (snap) => {
        setStories(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<StoryItem, 'id'>),
          })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'stories'),
    );

    const unsubUsers = onSnapshot(
      query(collection(db, 'users'), limit(60)),
      (snap) => {
        setUsers(snap.docs.map((d) => d.data() as UserProfile));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'users'),
    );

    const reqQuery = isAdminNow
      ? query(collection(db, 'verificationRequests'), limit(50))
      : query(
          collection(db, 'verificationRequests'),
          where('userId', '==', uid),
          limit(20),
        );

    const unsubReqs = onSnapshot(
      reqQuery,
      (snap) => {
        setVerificationRequests(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<VerificationRequestItem, 'id'>),
          })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'verificationRequests'),
    );

    const notifQuery = query(
      collection(db, 'notifications'),
      where('userId', '==', uid),
      limit(25),
    );
    const unsubNotifs = onSnapshot(
      notifQuery,
      (snap) => {
        setNotifications(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<NotificationItem, 'id'>),
          })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'notifications'),
    );

    const unsubFollows = onSnapshot(
      query(collection(db, 'follows'), where('followerId', '==', uid), limit(100)),
      (snap) => {
        setFollowedUserIds(
          new Set(snap.docs.map((d) => String(d.data().followingId))),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'follows'),
    );

    return () => {
      unsubUser();
      unsubPosts();
      unsubReels();
      unsubStories();
      unsubUsers();
      unsubReqs();
      unsubNotifs();
      unsubFollows();
    };
  }, [authReady, firebaseUser, userProfile?.role]);

  // Helper: award XP to a user and handle level up!
  const awardXp = useCallback(
    async (targetUserId: string, amount: number, reasonLabel: string) => {
      if (amount <= 0) return;
      try {
        const ref = doc(db, 'users', targetUserId);
        const snap = await getDoc(ref);
        if (!snap.exists()) return;
        const data = snap.data() as UserProfile;
        const nextXp = (data.xp || 0) + amount;
        const nextLevel = calculateLevelFromXp(nextXp, config.xpPerLevel).level;
        const leveledUp = nextLevel > (data.level || 1);

        await updateDoc(ref, {
          xp: nextXp,
          level: nextLevel,
          updatedAt: serverTimestamp(),
        });

        if (targetUserId === firebaseUser?.uid) {
          showToast(
            leveledUp
              ? `مبروك! ارتقيت إلى المستوى ${nextLevel} (+${amount} XP)`
              : `+${amount} XP · ${reasonLabel}`,
          );
          if (leveledUp) {
            await setDoc(doc(db, 'notifications', makeSafeId('notif')), {
              userId: targetUserId,
              title: `ترقية إلى المستوى ${nextLevel}`,
              message: `أحسنت! بفضل تفاعلك المستمر في المنصة وصلت إلى المستوى ${nextLevel} وفتحت مزايا جديدة.`,
              type: 'level_up',
              read: false,
              createdAt: serverTimestamp(),
            });
          }
        }
      } catch (err) {
        console.error('XP award warning:', err);
      }
    },
    [config.xpPerLevel, firebaseUser?.uid, showToast],
  );

  // Auth Actions
  const handleGoogleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      throw new Error(mapAuthError(err));
    }
  };

  const handleEmailOrPhoneSignIn = async ({
    mode,
    identifier,
    password,
  }: {
    mode: 'phone' | 'email';
    identifier: string;
    password: string;
  }) => {
    try {
      const email = mode === 'phone' ? phoneToSyntheticEmail(identifier) : identifier;
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      throw new Error(mapAuthError(err));
    }
  };

  const handleSignUp = async ({
    displayName,
    mode,
    identifier,
    password,
  }: {
    displayName: string;
    mode: 'phone' | 'email';
    identifier: string;
    password: string;
  }) => {
    try {
      const email = mode === 'phone' ? phoneToSyntheticEmail(identifier) : identifier;
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      const uid = cred.user.uid;
      const cleanUsername =
        mode === 'phone'
          ? `u_${identifier.replace(/\D/g, '').slice(-8) || uid.slice(0, 6)}`
          : identifier
              .split('@')[0]
              .replace(/[^a-zA-Z0-9._-]/g, '')
              .slice(0, 24) || `member_${uid.slice(0, 5)}`;

      const profile: UserProfile = {
        uid,
        displayName,
        username: cleanUsername,
        bio: '',
        avatarUrl: '',
        coverUrl: GENERATED_MEDIA.authBg,
        role: 'user',
        xp: 0,
        level: 1,
        followersCount: 0,
        followingCount: 0,
        likesCount: 0,
        badgeId: '',
        badgeName: '',
        badgeIcon: '',
        badgeColor: '',
        verificationStatus: 'none',
        rejectionMessage: '',
      };
      await setDoc(doc(db, 'users', uid), {
        ...profile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'users', uid, 'private', 'info'), {
        email: mode === 'email' ? identifier : '',
        phone: mode === 'phone' ? identifier : '',
        updatedAt: serverTimestamp(),
      });
      setUserProfile(profile);
    } catch (err) {
      throw new Error(mapAuthError(err));
    }
  };

  // Feed / Posts Actions
  const handleCreatePost = async (data: {
    content: string;
    imageUrl: string;
    category: string;
  }) => {
    if (!userProfile) return;
    const postId = makeSafeId('post');
    try {
      await setDoc(doc(db, 'posts', postId), {
        authorId: userProfile.uid,
        authorName: userProfile.displayName,
        authorUsername: userProfile.username,
        authorAvatar: userProfile.avatarUrl || '',
        authorBadgeIcon: userProfile.badgeIcon || '',
        authorBadgeColor: userProfile.badgeColor || '',
        authorBadgeName: userProfile.badgeName || '',
        content: data.content,
        imageUrl: data.imageUrl,
        category: data.category,
        isFeatured: false,
        likesCount: 0,
        commentsCount: 0,
        sharesCount: 0,
        createdAt: serverTimestamp(),
      });
      await awardXp(userProfile.uid, config.xpPerPost, 'نشر منشور جديد');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `posts/${postId}`);
    }
  };

  const handleTogglePostLike = async (post: PostItem) => {
    if (!userProfile) return;
    const likeRef = doc(db, 'posts', post.id, 'likes', userProfile.uid);
    const alreadyLiked = likedPostIds.has(post.id);
    try {
      if (alreadyLiked) {
        await deleteDoc(likeRef);
        await updateDoc(doc(db, 'posts', post.id), {
          likesCount: Math.max(0, post.likesCount - 1),
        });
        setLikedPostIds((prev) => {
          const next = new Set(prev);
          next.delete(post.id);
          return next;
        });
      } else {
        await setDoc(likeRef, { userId: userProfile.uid, createdAt: serverTimestamp() });
        await updateDoc(doc(db, 'posts', post.id), {
          likesCount: increment(1),
        });
        await updateDoc(doc(db, 'users', post.authorId), {
          likesCount: increment(1),
          updatedAt: serverTimestamp(),
        });
        setLikedPostIds((prev) => new Set(prev).add(post.id));
        await awardXp(userProfile.uid, config.xpPerLike, 'تفاعل بإعجاب');
        if (post.authorId !== userProfile.uid) {
          await awardXp(post.authorId, Math.round(config.xpPerLike / 2), 'تلقيت إعجاباً');
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `posts/${post.id}`);
    }
  };

  const handleLoadPostComments = async (postId: string) => {
    try {
      const snap = await getDocs(
        query(
          collection(db, 'posts', postId, 'comments'),
          orderBy('createdAt', 'desc'),
          limit(30),
        ),
      );
      setCommentsByPost((prev) => ({
        ...prev,
        [postId]: snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CommentItem, 'id'>),
        })),
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, `posts/${postId}/comments`);
    }
  };

  const handleAddPostComment = async (post: PostItem, text: string) => {
    if (!userProfile) return;
    const commentId = makeSafeId('c');
    try {
      await setDoc(doc(db, 'posts', post.id, 'comments', commentId), {
        authorId: userProfile.uid,
        authorName: userProfile.displayName,
        authorAvatar: userProfile.avatarUrl || '',
        authorBadgeIcon: userProfile.badgeIcon || '',
        authorBadgeColor: userProfile.badgeColor || '',
        text,
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'posts', post.id), {
        commentsCount: increment(1),
      });
      await handleLoadPostComments(post.id);
      await awardXp(userProfile.uid, config.xpPerComment, 'تعليق على منشور');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `posts/${post.id}/comments/${commentId}`);
    }
  };

  const handleSharePost = async (post: PostItem) => {
    try {
      await updateDoc(doc(db, 'posts', post.id), {
        sharesCount: increment(1),
      });
      showToast('تمت مشاركة المنشور بنجاح.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `posts/${post.id}`);
    }
  };

  const handleDeletePost = async (postId: string) => {
    try {
      await deleteDoc(doc(db, 'posts', postId));
      showToast('تم حذف المنشور.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `posts/${postId}`);
    }
  };

  const handleToggleFeaturePost = async (post: PostItem) => {
    try {
      await updateDoc(doc(db, 'posts', post.id), { isFeatured: !post.isFeatured });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `posts/${post.id}`);
    }
  };

  // Reels Actions
  const handleCreateReel = async (data: {
    title: string;
    description: string;
    mediaUrl: string;
    mediaType: 'image' | 'video';
    audioLabel: string;
  }) => {
    if (!userProfile) return;
    const reelId = makeSafeId('reel');
    try {
      await setDoc(doc(db, 'reels', reelId), {
        authorId: userProfile.uid,
        authorName: userProfile.displayName,
        authorUsername: userProfile.username,
        authorAvatar: userProfile.avatarUrl || '',
        authorBadgeIcon: userProfile.badgeIcon || '',
        authorBadgeColor: userProfile.badgeColor || '',
        authorBadgeName: userProfile.badgeName || '',
        ...data,
        likesCount: 0,
        commentsCount: 0,
        sharesCount: 0,
        createdAt: serverTimestamp(),
      });
      await awardXp(userProfile.uid, config.xpPerReel, 'نشر فيديو قصير');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `reels/${reelId}`);
    }
  };

  const handleToggleReelLike = async (reel: ReelItem) => {
    if (!userProfile) return;
    const likeRef = doc(db, 'reels', reel.id, 'likes', userProfile.uid);
    const alreadyLiked = likedReelIds.has(reel.id);
    try {
      if (alreadyLiked) {
        await deleteDoc(likeRef);
        await updateDoc(doc(db, 'reels', reel.id), {
          likesCount: Math.max(0, reel.likesCount - 1),
        });
        setLikedReelIds((prev) => {
          const next = new Set(prev);
          next.delete(reel.id);
          return next;
        });
      } else {
        await setDoc(likeRef, { userId: userProfile.uid, createdAt: serverTimestamp() });
        await updateDoc(doc(db, 'reels', reel.id), { likesCount: increment(1) });
        await updateDoc(doc(db, 'users', reel.authorId), {
          likesCount: increment(1),
          updatedAt: serverTimestamp(),
        });
        setLikedReelIds((prev) => new Set(prev).add(reel.id));
        await awardXp(userProfile.uid, config.xpPerLike, 'إعجاب بفيديو');
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `reels/${reel.id}`);
    }
  };

  const handleLoadReelComments = async (reelId: string) => {
    try {
      const snap = await getDocs(
        query(
          collection(db, 'reels', reelId, 'comments'),
          orderBy('createdAt', 'desc'),
          limit(30),
        ),
      );
      setCommentsByReel((prev) => ({
        ...prev,
        [reelId]: snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CommentItem, 'id'>),
        })),
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, `reels/${reelId}/comments`);
    }
  };

  const handleAddReelComment = async (reel: ReelItem, text: string) => {
    if (!userProfile) return;
    const commentId = makeSafeId('rc');
    try {
      await setDoc(doc(db, 'reels', reel.id, 'comments', commentId), {
        authorId: userProfile.uid,
        authorName: userProfile.displayName,
        authorAvatar: userProfile.avatarUrl || '',
        authorBadgeIcon: userProfile.badgeIcon || '',
        authorBadgeColor: userProfile.badgeColor || '',
        text,
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'reels', reel.id), { commentsCount: increment(1) });
      await handleLoadReelComments(reel.id);
      await awardXp(userProfile.uid, config.xpPerComment, 'تعليق على فيديو');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `reels/${reel.id}/comments/${commentId}`);
    }
  };

  const handleShareReel = async (reel: ReelItem) => {
    try {
      await updateDoc(doc(db, 'reels', reel.id), { sharesCount: increment(1) });
      showToast('تمت مشاركة الفيديو القصير.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `reels/${reel.id}`);
    }
  };

  const handleDeleteReel = async (reelId: string) => {
    try {
      await deleteDoc(doc(db, 'reels', reelId));
      showToast('تم حذف الفيديو.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `reels/${reelId}`);
    }
  };

  // Stories Actions
  const handleCreateStory = async (data: { mediaUrl: string; caption: string }) => {
    if (!userProfile) return;
    const storyId = makeSafeId('story');
    try {
      await setDoc(doc(db, 'stories', storyId), {
        authorId: userProfile.uid,
        authorName: userProfile.displayName,
        authorAvatar: userProfile.avatarUrl || '',
        authorBadgeIcon: userProfile.badgeIcon || '',
        authorBadgeColor: userProfile.badgeColor || '',
        mediaUrl: data.mediaUrl,
        caption: data.caption,
        viewsCount: 0,
        likesCount: 0,
        createdAt: serverTimestamp(),
      });
      await awardXp(userProfile.uid, config.xpPerStory, 'نشر حالة جديدة');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `stories/${storyId}`);
    }
  };

  const handleLikeStory = async (story: StoryItem) => {
    if (!userProfile) return;
    try {
      await updateDoc(doc(db, 'stories', story.id), { likesCount: increment(1) });
      await awardXp(userProfile.uid, config.xpPerLike, 'تفاعل مع حالة');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `stories/${story.id}`);
    }
  };

  const handleViewStory = async (story: StoryItem) => {
    try {
      await updateDoc(doc(db, 'stories', story.id), { viewsCount: increment(1) });
    } catch {
      // Quiet view count increment
    }
  };

  const handleDeleteStory = async (storyId: string) => {
    try {
      await deleteDoc(doc(db, 'stories', storyId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `stories/${storyId}`);
    }
  };

  // Follow Toggle
  const handleToggleFollow = async (targetUserId: string) => {
    if (!userProfile || targetUserId === userProfile.uid) return;
    const followId = `${userProfile.uid}_${targetUserId}`;
    const alreadyFollowing = followedUserIds.has(targetUserId);
    try {
      if (alreadyFollowing) {
        await deleteDoc(doc(db, 'follows', followId));
        await updateDoc(doc(db, 'users', userProfile.uid), {
          followingCount: Math.max(0, userProfile.followingCount - 1),
          updatedAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'users', targetUserId), {
          followersCount: increment(-1),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'follows', followId), {
          followerId: userProfile.uid,
          followingId: targetUserId,
          createdAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'users', userProfile.uid), {
          followingCount: increment(1),
          updatedAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'users', targetUserId), {
          followersCount: increment(1),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `follows/${followId}`);
    }
  };

  // Profile & Verification Actions
  const handleUpdateProfile = async (data: {
    displayName: string;
    username: string;
    bio: string;
    avatarUrl: string;
  }) => {
    if (!userProfile) return;
    try {
      await updateDoc(doc(db, 'users', userProfile.uid), {
        ...data,
        updatedAt: serverTimestamp(),
      });
      showToast('تم تحديث ملفك الشخصي بنجاح.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${userProfile.uid}`);
    }
  };

  const handleSubmitVerification = async (data: {
    category: VerificationCategory;
    fullName: string;
    country: string;
    portfolioLink: string;
    reason: string;
  }) => {
    if (!userProfile) return;
    const reqId = makeSafeId('vreq');
    try {
      await setDoc(doc(db, 'verificationRequests', reqId), {
        userId: userProfile.uid,
        displayName: userProfile.displayName,
        username: userProfile.username,
        avatarUrl: userProfile.avatarUrl || '',
        ...data,
        status: 'pending',
        assignedBadgeId: '',
        rejectionMessage: '',
        createdAt: serverTimestamp(),
        reviewedAt: null,
      });
      await updateDoc(doc(db, 'users', userProfile.uid), {
        verificationStatus: 'pending',
        updatedAt: serverTimestamp(),
      });
      showToast('تم إرسال طلب التوثيق إلى مطور المنصة بنجاح.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `verificationRequests/${reqId}`);
    }
  };

  const handleMarkNotificationRead = async (notifId: string) => {
    try {
      await updateDoc(doc(db, 'notifications', notifId), { read: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `notifications/${notifId}`);
    }
  };

  // Admin Control Room Actions
  const handleSaveConfig = async (next: AppConfig) => {
    try {
      await setDoc(doc(db, 'config', 'app'), {
        ...next,
        updatedAt: serverTimestamp(),
      });
      setConfig(next);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'config/app');
    }
  };

  const handleCreateBadge = async (data: Omit<VerificationBadge, 'id'>) => {
    const id = makeSafeId('badge');
    try {
      await setDoc(doc(db, 'badges', id), {
        ...data,
        createdAt: serverTimestamp(),
      });
      setBadges((prev) => [...prev, { id, ...data }]);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `badges/${id}`);
    }
  };

  const handleDeleteBadge = async (badgeId: string) => {
    try {
      await deleteDoc(doc(db, 'badges', badgeId));
      setBadges((prev) => prev.filter((b) => b.id !== badgeId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `badges/${badgeId}`);
    }
  };

  const handleCreatePerk = async (data: Omit<LevelPerk, 'id'>) => {
    const id = makeSafeId('perk');
    try {
      await setDoc(doc(db, 'perks', id), {
        ...data,
        createdAt: serverTimestamp(),
      });
      setPerks((prev) => [...prev, { id, ...data }].sort((a, b) => a.requiredLevel - b.requiredLevel));
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `perks/${id}`);
    }
  };

  const handleDeletePerk = async (perkId: string) => {
    try {
      await deleteDoc(doc(db, 'perks', perkId));
      setPerks((prev) => prev.filter((p) => p.id !== perkId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `perks/${perkId}`);
    }
  };

  const handleApproveRequest = async (
    req: VerificationRequestItem,
    badge: VerificationBadge,
  ) => {
    try {
      await updateDoc(doc(db, 'verificationRequests', req.id), {
        status: 'approved',
        assignedBadgeId: badge.id,
        reviewedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'users', req.userId), {
        badgeId: badge.id,
        badgeName: badge.name,
        badgeIcon: badge.icon,
        badgeColor: badge.color,
        verificationStatus: 'approved',
        rejectionMessage: '',
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'notifications', makeSafeId('notif')), {
        userId: req.userId,
        title: 'تم توثيق حسابك بنجاح',
        message: `مبروك! تمت الموافقة على طلب توثيقك في فئة "${VERIFICATION_CATEGORY_LABELS[req.category]}" ومنحك شارة "${badge.name}".`,
        type: 'verification_approved',
        read: false,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `verificationRequests/${req.id}`);
    }
  };

  const handleRejectRequest = async (
    req: VerificationRequestItem,
    message: string,
  ) => {
    try {
      await updateDoc(doc(db, 'verificationRequests', req.id), {
        status: 'rejected',
        rejectionMessage: message,
        reviewedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'users', req.userId), {
        verificationStatus: 'rejected',
        rejectionMessage: message,
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'notifications', makeSafeId('notif')), {
        userId: req.userId,
        title: 'بخصوص طلب التوثيق الخاص بك',
        message,
        type: 'verification_rejected',
        read: false,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `verificationRequests/${req.id}`);
    }
  };

  const handleUpdateUserAdmin = async (
    userId: string,
    updates: Partial<
      Pick<
        UserProfile,
        | 'xp'
        | 'level'
        | 'badgeId'
        | 'badgeName'
        | 'badgeIcon'
        | 'badgeColor'
        | 'verificationStatus'
      >
    >,
  ) => {
    try {
      await updateDoc(doc(db, 'users', userId), {
        ...updates,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${userId}`);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    try {
      await deleteDoc(doc(db, 'users', userId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${userId}`);
    }
  };

  const handleSeedLuxuryContent = async () => {
    if (!userProfile) return;
    try {
      await setDoc(doc(db, 'config', 'app'), {
        ...DEFAULT_APP_CONFIG,
        updatedAt: serverTimestamp(),
      });
      for (const b of DEFAULT_BADGES) {
        await setDoc(doc(db, 'badges', b.id), {
          name: b.name,
          category: b.category,
          icon: b.icon,
          color: b.color,
          description: b.description,
          createdAt: serverTimestamp(),
        });
      }
      for (const pk of DEFAULT_PERKS) {
        await setDoc(doc(db, 'perks', pk.id), {
          title: pk.title,
          description: pk.description,
          requiredLevel: pk.requiredLevel,
          icon: pk.icon,
          createdAt: serverTimestamp(),
        });
      }
      await setDoc(doc(db, 'posts', 'seed_post_luxury_1'), {
        authorId: userProfile.uid,
        authorName: userProfile.displayName,
        authorUsername: userProfile.username,
        authorAvatar: GENERATED_MEDIA.avatarFounder,
        authorBadgeIcon: 'crown',
        authorBadgeColor: '#F5D061',
        authorBadgeName: 'المؤسس الملكي',
        content:
          'أهلاً بكم في الافتتاح الرسمي لمنصة Share with me — حيث يلتقي الإبداع بالفخامة في كل منشور وفيديو وحالة. تفاعل لرفع مستواك وافتح المزايا الملكية.',
        imageUrl: GENERATED_MEDIA.postHypercar,
        category: 'أعمال وفخامة',
        isFeatured: true,
        likesCount: 248,
        commentsCount: 0,
        sharesCount: 42,
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'posts', 'seed_post_studio_2'), {
        authorId: userProfile.uid,
        authorName: 'استوديو الأفق للألعاب',
        authorUsername: 'horizon_studios',
        authorAvatar: GENERATED_MEDIA.avatarFounder,
        authorBadgeIcon: 'gem',
        authorBadgeColor: '#38BDF8',
        authorBadgeName: 'استوديو ألعاب عالمي',
        content:
          'نشارككم لمحة من مساحة تطوير مشروعنا القادم. صُنّاع الألعاب وشركات الألعاب يمكنهم الآن التقدم بطلب التوثيق المخصص عبر صفحة الملف الشخصي.',
        imageUrl: GENERATED_MEDIA.postStudio,
        category: 'ألعاب وتطوير',
        isFeatured: false,
        likesCount: 184,
        commentsCount: 0,
        sharesCount: 19,
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'reels', 'seed_reel_1'), {
        authorId: userProfile.uid,
        authorName: userProfile.displayName,
        authorUsername: userProfile.username,
        authorAvatar: GENERATED_MEDIA.avatarFounder,
        authorBadgeIcon: 'crown',
        authorBadgeColor: '#F5D061',
        authorBadgeName: 'المؤسس الملكي',
        title: 'إطلالة الساعة الذهبية فوق الأبراج',
        description: 'عندما تتناغم العمارة الحديثة مع سحر الغروب الذهبي. #ShareWithMe',
        mediaUrl: GENERATED_MEDIA.reelSkyline,
        mediaType: 'image',
        audioLabel: 'الموسيقى الملكية — Share with me',
        likesCount: 512,
        commentsCount: 0,
        sharesCount: 64,
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'reels', 'seed_reel_2'), {
        authorId: userProfile.uid,
        authorName: userProfile.displayName,
        authorUsername: userProfile.username,
        authorAvatar: GENERATED_MEDIA.avatarFounder,
        authorBadgeIcon: 'crown',
        authorBadgeColor: '#F5D061',
        authorBadgeName: 'المؤسس الملكي',
        title: 'دقة الميكانيك والذهب الخالص',
        description: 'تفاصيل صنعت لتدوم أجيالاً. #فخامة #إبداع',
        mediaUrl: GENERATED_MEDIA.reelWatch,
        mediaType: 'image',
        audioLabel: 'إيقاع الساعات الفاخرة',
        likesCount: 389,
        commentsCount: 0,
        sharesCount: 31,
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'stories', 'seed_story_1'), {
        authorId: userProfile.uid,
        authorName: userProfile.displayName,
        authorAvatar: GENERATED_MEDIA.avatarFounder,
        authorBadgeIcon: 'crown',
        authorBadgeColor: '#F5D061',
        mediaUrl: GENERATED_MEDIA.reelSkyline,
        caption: 'لحظة الافتتاح الملكي لمنصة Share with me',
        viewsCount: 920,
        likesCount: 145,
        createdAt: serverTimestamp(),
      });
      setBadges(DEFAULT_BADGES);
      setPerks(DEFAULT_PERKS);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'seed');
    }
  };

  if (!authReady) {
    return (
      <div
        dir="rtl"
        className="min-h-screen bg-[#080706] flex flex-col items-center justify-center gap-4"
      >
        <Crown className="w-10 h-10 text-[#F5D061]" />
        <div className="font-display text-2xl gold-text-gradient tracking-wider" dir="ltr">
          {config.appName}
        </div>
      </div>
    );
  }

  if (!firebaseUser || !userProfile) {
    return (
      <AuthScreen
        config={config}
        onGoogleSignIn={handleGoogleSignIn}
        onEmailOrPhoneSignIn={handleEmailOrPhoneSignIn}
        onSignUp={handleSignUp}
      />
    );
  }

  const levelInfo = calculateLevelFromXp(userProfile.xp, config.xpPerLevel);
  const viewedProfile =
    (viewedUserId && users.find((u) => u.uid === viewedUserId)) || userProfile;
  const unreadNotifs = notifications.filter((n) => !n.read).length;

  return (
    <div dir="rtl" className="min-h-screen bg-[#080706] text-[#F7F1E3] pb-20 lg:pb-10">
      {/* Top Bar Contract: 3 clean zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-[#0B0907]/95 backdrop-blur-md border-b border-[#D4AF37]/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single wordmark */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('feed');
              setViewedUserId(null);
            }}
            className="font-display text-lg sm:text-xl font-bold gold-text-gradient tracking-wider whitespace-nowrap shrink-0 cursor-pointer"
            dir="ltr"
          >
            {config.appName}
          </button>

          {/* Zone 2: Concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold">
            <button
              type="button"
              onClick={() => {
                setActiveTab('feed');
                setViewedUserId(null);
              }}
              className={`pb-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'feed'
                  ? 'border-[#F5D061] text-[#F5D061]'
                  : 'border-transparent text-[#CFC4AD] hover:text-[#F5D061]'
              }`}
            >
              الرئيسية
            </button>
            {config.enableReels ? (
              <button
                type="button"
                onClick={() => setActiveTab('reels')}
                className={`pb-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'reels'
                    ? 'border-[#F5D061] text-[#F5D061]'
                    : 'border-transparent text-[#CFC4AD] hover:text-[#F5D061]'
                }`}
              >
                الفيديوهات
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => {
                setViewedUserId(null);
                setActiveTab('profile');
              }}
              className={`pb-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'profile'
                  ? 'border-[#F5D061] text-[#F5D061]'
                  : 'border-transparent text-[#CFC4AD] hover:text-[#F5D061]'
              }`}
            >
              الملف الشخصي{unreadNotifs > 0 ? ` (${unreadNotifs})` : ''}
            </button>
            {isAdmin ? (
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                className={`pb-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'admin'
                    ? 'border-[#F5D061] text-[#F5D061]'
                    : 'border-transparent text-[#CFC4AD] hover:text-[#F5D061]'
                }`}
              >
                غرفة التحكم
              </button>
            ) : null}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            {config.enableAI ? (
              <button
                type="button"
                onClick={() => setAiOpen(true)}
                className="gold-btn px-4 py-2 text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Bot className="w-4 h-4" />
                المساعد الذكي
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void signOut(auth)}
                className="px-4 py-2 text-xs border border-[#D4AF37]/35 text-[#F5D061] whitespace-nowrap shrink-0 cursor-pointer"
              >
                تسجيل الخروج
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main 3-Column Luxury Workspace (Desktop 1440px presence) */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
        {activeTab === 'admin' && isAdmin ? (
          <AdminControlRoom
            config={config}
            badges={badges}
            perks={perks}
            users={users}
            verificationRequests={verificationRequests}
            posts={posts}
            reels={reels}
            stories={stories}
            onSaveConfig={handleSaveConfig}
            onCreateBadge={handleCreateBadge}
            onDeleteBadge={handleDeleteBadge}
            onCreatePerk={handleCreatePerk}
            onDeletePerk={handleDeletePerk}
            onApproveRequest={handleApproveRequest}
            onRejectRequest={handleRejectRequest}
            onUpdateUserAdmin={handleUpdateUserAdmin}
            onDeleteUser={handleDeleteUser}
            onDeletePost={handleDeletePost}
            onDeleteReel={handleDeleteReel}
            onDeleteStory={handleDeleteStory}
            onSeedLuxuryContent={handleSeedLuxuryContent}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Right Sidebar (RTL Start): Profile Quick XP Summary */}
            <aside className="hidden lg:block lg:col-span-3 space-y-5 sticky top-22">
              <div className="obsidian-surface p-5 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full story-ring p-[2px] shrink-0">
                    {userProfile.avatarUrl ? (
                      <img
                        src={userProfile.avatarUrl}
                        alt={userProfile.displayName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full rounded-full bg-[#19150E] flex items-center justify-center text-base font-bold text-[#F5D061]">
                        {userProfile.displayName.slice(0, 1)}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold text-[#F7F1E3] truncate">
                        {userProfile.displayName}
                      </span>
                      <BadgeIcon
                        icon={userProfile.badgeIcon}
                        color={userProfile.badgeColor}
                        name={userProfile.badgeName}
                        size="xs"
                      />
                    </div>
                    <div className="text-xs text-[#948973] truncate" dir="ltr">
                      @{userProfile.username}
                    </div>
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-2 py-3 border-y border-[#D4AF37]/15 text-center text-xs">
                  <div>
                    <div className="font-bold text-[#F5D061] tabular-nums">
                      {formatCount(userProfile.followersCount)}
                    </div>
                    <div className="text-[#948973]">متابع</div>
                  </div>
                  <div>
                    <div className="font-bold text-[#F5D061] tabular-nums">
                      {formatCount(userProfile.followingCount)}
                    </div>
                    <div className="text-[#948973]">أتابع</div>
                  </div>
                  <div>
                    <div className="font-bold text-[#F5D061] tabular-nums">
                      {formatCount(userProfile.likesCount)}
                    </div>
                    <div className="text-[#948973]">إعجاب</div>
                  </div>
                </div>

                {/* Quick XP Bar */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#EDD078] tabular-nums">
                      المستوى {levelInfo.level}
                    </span>
                    <span className="text-[#948973] tabular-nums">
                      {levelInfo.progressPercent}%
                    </span>
                  </div>
                  <div className="h-2 bg-[#16130E] border border-[#D4AF37]/25 overflow-hidden">
                    <div
                      className="h-full xp-gold-fill"
                      style={{ width: `${Math.max(4, levelInfo.progressPercent)}%` }}
                    />
                  </div>
                </div>

                <div className="pt-1 space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      setViewedUserId(null);
                      setActiveTab('profile');
                    }}
                    className="w-full py-2 text-xs font-semibold border border-[#D4AF37]/30 text-[#F5E2A3] hover:bg-[#D4AF37]/12 transition-colors cursor-pointer"
                  >
                    عرض الملف وطلب التوثيق
                  </button>
                  <button
                    type="button"
                    onClick={() => void signOut(auth)}
                    className="w-full py-2 text-xs text-[#948973] hover:text-rose-300 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    تسجيل الخروج
                  </button>
                </div>
              </div>

              {config.announcement ? (
                <div className="obsidian-surface p-4 space-y-2">
                  <div className="text-xs font-bold text-[#F5D061]">إعلان المنصة</div>
                  <p className="text-xs text-[#CFC4AD] leading-relaxed">
                    {config.announcement}
                  </p>
                </div>
              ) : null}
            </aside>

            {/* Main Center Feed / Reels / Profile */}
            <div className="lg:col-span-6 space-y-6">
              {activeTab === 'feed' ? (
                <>
                  {config.enableStories ? (
                    <StoriesBar
                      stories={stories}
                      currentUser={userProfile}
                      enableAI={config.enableAI}
                      isAdmin={isAdmin}
                      onCreateStory={handleCreateStory}
                      onLikeStory={handleLikeStory}
                      onViewStory={handleViewStory}
                      onDeleteStory={handleDeleteStory}
                    />
                  ) : null}
                  <FeedView
                    posts={posts}
                    currentUser={userProfile}
                    likedPostIds={likedPostIds}
                    followedUserIds={followedUserIds}
                    commentsByPost={commentsByPost}
                    enableAI={config.enableAI}
                    isAdmin={isAdmin}
                    onCreatePost={handleCreatePost}
                    onToggleLike={handleTogglePostLike}
                    onLoadComments={handleLoadPostComments}
                    onAddComment={handleAddPostComment}
                    onSharePost={handleSharePost}
                    onDeletePost={handleDeletePost}
                    onToggleFeature={handleToggleFeaturePost}
                    onToggleFollow={handleToggleFollow}
                    onOpenUserProfile={(uid) => {
                      setViewedUserId(uid);
                      setActiveTab('profile');
                    }}
                  />
                </>
              ) : null}

              {activeTab === 'reels' && config.enableReels ? (
                <ReelsView
                  reels={reels}
                  currentUser={userProfile}
                  likedReelIds={likedReelIds}
                  commentsByReel={commentsByReel}
                  enableAI={config.enableAI}
                  isAdmin={isAdmin}
                  onCreateReel={handleCreateReel}
                  onToggleLike={handleToggleReelLike}
                  onLoadComments={handleLoadReelComments}
                  onAddComment={handleAddReelComment}
                  onShareReel={handleShareReel}
                  onDeleteReel={handleDeleteReel}
                />
              ) : null}

              {activeTab === 'profile' ? (
                <ProfileView
                  profile={viewedProfile}
                  isSelf={viewedProfile.uid === userProfile.uid}
                  config={config}
                  perks={perks}
                  posts={posts}
                  myVerificationRequests={verificationRequests.filter(
                    (r) => r.userId === userProfile.uid,
                  )}
                  notifications={notifications}
                  onUpdateProfile={handleUpdateProfile}
                  onSubmitVerification={handleSubmitVerification}
                  onMarkNotificationRead={handleMarkNotificationRead}
                />
              ) : null}
            </div>

            {/* Left Sidebar (RTL End): Verification Badges Showcase & Top Members */}
            <aside className="hidden lg:block lg:col-span-3 space-y-5 sticky top-22">
              <div className="obsidian-surface p-5 space-y-4">
                <h3 className="text-sm font-bold text-[#F5D061]">شارات التوثيق المعتمدة</h3>
                <div className="space-y-3">
                  {badges.slice(0, 6).map((badge) => (
                    <div
                      key={badge.id}
                      className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#D4AF37]/10 last:border-b-0 last:pb-0"
                    >
                      <BadgeIcon
                        icon={badge.icon}
                        color={badge.color}
                        name={badge.name}
                        size="sm"
                        showLabel
                      />
                      <span className="text-[11px] text-[#948973] truncate max-w-[100px]">
                        {VERIFICATION_CATEGORY_LABELS[badge.category]}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="obsidian-surface p-5 space-y-4">
                <h3 className="text-sm font-bold text-[#F5D061]">أبرز الأعضاء</h3>
                <div className="space-y-3">
                  {[...users]
                    .sort((a, b) => (b.xp || 0) - (a.xp || 0))
                    .slice(0, 5)
                    .map((u) => (
                      <button
                        key={u.uid}
                        type="button"
                        onClick={() => {
                          setViewedUserId(u.uid);
                          setActiveTab('profile');
                        }}
                        className="w-full flex items-center justify-between gap-2 text-right hover:bg-[#D4AF37]/8 p-1.5 -mx-1.5 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-full border border-[#D4AF37]/40 bg-[#17130D] flex items-center justify-center text-xs text-[#F5D061] shrink-0 overflow-hidden">
                            {u.avatarUrl ? (
                              <img
                                src={u.avatarUrl}
                                alt={u.displayName}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              u.displayName.slice(0, 1)
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1">
                              <span className="text-xs font-bold text-[#F7F1E3] truncate">
                                {u.displayName}
                              </span>
                              <BadgeIcon
                                icon={u.badgeIcon}
                                color={u.badgeColor}
                                size="xs"
                              />
                            </div>
                            <span className="text-[11px] text-[#948973] tabular-nums">
                              مستوى {u.level}
                            </span>
                          </div>
                        </div>
                        <span className="text-[11px] font-mono text-[#EDD078] tabular-nums shrink-0">
                          {formatCount(u.xp)} XP
                        </span>
                      </button>
                    ))}
                </div>
              </div>
            </aside>
          </div>
        )}
      </main>

      {/* Mobile Bottom Tab Bar (Thumb Zone) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-[#0B0907]/95 backdrop-blur-md border-t border-[#D4AF37]/25 grid grid-cols-4 items-center px-1">
        <button
          type="button"
          onClick={() => {
            setActiveTab('feed');
            setViewedUserId(null);
          }}
          className={`flex flex-col items-center justify-center gap-1 py-2 text-[10px] font-semibold cursor-pointer ${
            activeTab === 'feed' ? 'text-[#F5D061]' : 'text-[#948973]'
          }`}
        >
          <Home className="w-5 h-5" />
          الرئيسية
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('reels')}
          className={`flex flex-col items-center justify-center gap-1 py-2 text-[10px] font-semibold cursor-pointer ${
            activeTab === 'reels' ? 'text-[#F5D061]' : 'text-[#948973]'
          }`}
        >
          <Film className="w-5 h-5" />
          الفيديوهات
        </button>

        <button
          type="button"
          onClick={() => {
            setViewedUserId(null);
            setActiveTab('profile');
          }}
          className={`flex flex-col items-center justify-center gap-1 py-2 text-[10px] font-semibold cursor-pointer ${
            activeTab === 'profile' ? 'text-[#F5D061]' : 'text-[#948973]'
          }`}
        >
          <UserIcon className="w-5 h-5" />
          حسابي
        </button>

        {isAdmin ? (
          <button
            type="button"
            onClick={() => setActiveTab('admin')}
            className={`flex flex-col items-center justify-center gap-1 py-2 text-[10px] font-semibold cursor-pointer ${
              activeTab === 'admin' ? 'text-[#F5D061]' : 'text-[#948973]'
            }`}
          >
            <Shield className="w-5 h-5" />
            التحكم
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void signOut(auth)}
            className="flex flex-col items-center justify-center gap-1 py-2 text-[10px] font-semibold text-[#948973] cursor-pointer"
          >
            <LogOut className="w-5 h-5" />
            خروج
          </button>
        )}
      </nav>

      {/* AI Assistant Modal */}
      <AiAssistantModal
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        userProfile={userProfile}
      />

      {/* XP / Status Toast */}
      {toastMsg ? (
        <div
          dir="rtl"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 bg-[#19150E] border border-[#F5D061]/60 text-[#F9E8A8] text-xs font-bold shadow-2xl whitespace-nowrap"
        >
          {toastMsg}
        </div>
      ) : null}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ShareWithMeApp />
    </ErrorBoundary>
  );
}
