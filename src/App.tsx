import React, { useState, useEffect, useMemo, useRef, useCallback, Suspense, lazy } from 'react';
import confetti from 'canvas-confetti';
import {
  Upload,
  Instagram,
  Github,
  BookmarkPlus,
  FolderOpen,
} from 'lucide-react';
import { BsBookmarks } from 'react-icons/bs';
import { HugeiconsIcon } from '@hugeicons/react';
import { Home08Icon, QrCodeIcon, FavouriteIcon } from '@hugeicons/core-free-icons';
import {
  PiLockKeyOpenFill,
  PiClockCounterClockwiseDuotone,
  PiClockDuotone,
  PiSquaresFourDuotone,
  PiListBulletsDuotone,
  PiFlameDuotone,
  PiSortAscendingDuotone,
  PiSortDescendingDuotone,
  PiFolderOpenDuotone,
  PiBookmarkSimpleDuotone,
  PiUserDuotone,
} from 'react-icons/pi';
import { TbBookmarksOff } from 'react-icons/tb';
import { LinkItem, Category, SortOption, UserProfile } from './types.ts';
import { INITIAL_LINKS, INITIAL_CATEGORIES } from './data/initialData.ts';
import {
  filterAndSortLinks,
  formatCategoryName,
  generateUniqueCategorySlug,
  mergeCategoriesWithPendingLocal,
} from './utils/vaultLogic.ts';
import {
  SIDEBAR_DEFAULT_WIDTH,
  clampSidebarExpandedWidth,
} from './utils/sidebarResize.ts';
import {
  encodeCategoryForStorageAsync,
  decodeCategoryFromStorage,
  encryptLinkForStorageAsync,
  decryptLinkInMemoryAsync,
  isLinkEncrypted,
  maskedPrivateLink,
  unlockAndStoreCategoryDek,
  setActiveCategoryDek,
  clearActiveCategoryDek,
  clearAllActiveCategoryDeks,
} from './utils/privateVaultCrypto.ts';
import {
  createSecretVerifier,
  verifySecretVerifier,
} from './utils/vaultCryptoV2.ts';
import {
  needsVaultMigration,
  migrateLegacyCategoryToV2,
  clearMigrationCheckpoint,
} from './utils/vaultMigration.ts';
import {
  SharedCategoryBundle,
  decodeCategoryShareInput,
  extractServerShareToken,
  savePendingSharedImport,
  consumePendingSharedImport,
  peekPendingSharedImport,
} from './utils/categoryShare.ts';
import {
  playRetroClick,
  playRetroBeep,
  playRetroLock,
  setSoundEnabled,
} from './utils/sound.ts';
import {
  auth,
  db,
  googleProvider,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  onSnapshot,
  serverTimestamp,
  writeBatch,
  firebaseSignOut,
  onAuthStateChanged,
  sendEmailVerification,
  deleteUser,
  reload,
  EmailAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  updateProfile,
  sanitizeId,
  sanitizePin,
  sanitizeUserProfileCreate,
  sanitizePreferencesCreate,
  sanitizePreferencesUpdate,
  sanitizeCategoryCreate,
  sanitizeLinkCreate,
  toMillis,
  OperationType,
  logFirestoreError,
  type FirebaseUser,
} from './firebase.ts';

// UI Components
import { buildCategorySubfolders } from './utils/dashboardMetrics.ts';
import { Sidebar, SidebarNavSection } from './components/Sidebar.tsx';
import { CategoryIcon } from './components/CategoryIcon.tsx';
import { Navbar } from './components/Navbar.tsx';
import { CategoryPills } from './components/CategoryPills.tsx';
import { LinkCard } from './components/LinkCard.tsx';
import { PaginationBar } from './components/PaginationBar.tsx';
import {
  CARDS_PER_PAGE,
  getPaginationMeta,
  paginateItems,
} from './utils/pagination.ts';
import { Button } from './components/ui/Button.tsx';
import { Chip } from './components/ui/Chip.tsx';
import { GlassSelect } from './components/ui/GlassSelect.tsx';
import { Toast, ToastData, ToastVariant } from './components/ui/Toast.tsx';
import { LinkHubLogo } from './components/LinkHubLogo.tsx';
import { useAppTheme } from './components/AppThemeProvider.tsx';
import { LoginPage } from './components/LoginPage.tsx';
import { EmailVerificationScreen } from './components/EmailVerificationScreen.tsx';
import { MobileAppShell } from './components/mobile/MobileAppShell.tsx';
import {
  EMPTY_NOTIFICATION_STATE,
  getNotificationStorageKey,
  loadNotificationState,
  parseNotificationState,
  saveNotificationState,
  computeNotificationFeed,
  markNotificationRead,
  markAllNotificationsRead,
  dismissNotification,
  clearAllNotifications,
  type NotificationFeedState,
} from './utils/notificationState.ts';

// Eager Lock Screen for instant tab-lock protection; lazy-load secondary modals & settings for faster startup
import { LockedScreen } from './components/modals/LockedScreen.tsx';

const ProfileSettingsPage = lazy(() =>
  import('./components/ProfileSettingsPage.tsx').then((m) => ({ default: m.ProfileSettingsPage }))
);
const AddLinkModal = lazy(() =>
  import('./components/modals/AddLinkModal.tsx').then((m) => ({ default: m.AddLinkModal }))
);
const PinModal = lazy(() =>
  import('./components/modals/PinModal.tsx').then((m) => ({ default: m.PinModal }))
);
const ImportModal = lazy(() =>
  import('./components/modals/ImportModal.tsx').then((m) => ({ default: m.ImportModal }))
);
const ExportModal = lazy(() =>
  import('./components/modals/ExportModal.tsx').then((m) => ({ default: m.ExportModal }))
);
const CategoryModal = lazy(() =>
  import('./components/modals/CategoryModal.tsx').then((m) => ({ default: m.CategoryModal }))
);
const AboutModal = lazy(() =>
  import('./components/modals/AboutModal.tsx').then((m) => ({ default: m.AboutModal }))
);
const IncognitoModal = lazy(() =>
  import('./components/modals/IncognitoModal.tsx').then((m) => ({ default: m.IncognitoModal }))
);
const ShareQrModal = lazy(() =>
  import('./components/modals/ShareQrModal.tsx').then((m) => ({ default: m.ShareQrModal }))
);
const ScanQrModal = lazy(() =>
  import('./components/modals/ScanQrModal.tsx').then((m) => ({ default: m.ScanQrModal }))
);
const CommandSearchModal = lazy(() =>
  import('./components/modals/CommandSearchModal.tsx').then((m) => ({
    default: m.CommandSearchModal,
  }))
);
const PrivateCategoryPinModal = lazy(() =>
  import('./components/modals/PrivateCategoryPinModal.tsx').then((m) => ({
    default: m.PrivateCategoryPinModal,
  }))
);

const XBrandIcon: React.FC<{ size?: number }> = ({ size = 13 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

declare global {
  interface Window {
    __LINKHUB_E2E_LOGIN__?: (profile?: Partial<UserProfile>) => void;
    __LINKHUB_E2E_PENDING_VERIFY__?: (email?: string) => void;
    __LINKHUB_E2E_LOGOUT__?: () => void;
  }
}

export default function App() {
  const {
    appTheme,
    winterEffectsEnabled,
    replaySantaFlyby,
    stopSantaFlyby,
    hydrateSnowPreferences,
    registerSnowPreferencesSaver,
  } = useAppTheme();

  // Authentication & Firestore State
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [pendingVerificationUser, setPendingVerificationUser] = useState<FirebaseUser | null>(null);
  const [e2ePendingVerifyEmail, setE2ePendingVerifyEmail] = useState<string | null>(null);
  const e2eEmailVerifiedRef = useRef<boolean>(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isE2ESession, setIsE2ESession] = useState<boolean>(false);
  const [links, setLinks] = useState<LinkItem[]>([]);
  const [decryptedLinks, setDecryptedLinks] = useState<LinkItem[]>([]);
  const [categories, setCategories] = useState<Category[]>(INITIAL_CATEGORIES);
  const [vaultSyncing, setVaultSyncing] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [privateUnlockVersion, setPrivateUnlockVersion] = useState<number>(0);
  const seededDefaultCatsUidRef = useRef<string | null>(null);
  const pendingCategoryIdsRef = useRef<Set<string>>(new Set());
  const deletedCategoryIdsRef = useRef<Set<string>>(new Set());
  const pendingLinkIdsRef = useRef<Set<string>>(new Set());
  const deletedLinkIdsRef = useRef<Set<string>>(new Set());
  const snowDirtyRef = useRef<boolean>(false);
  const snowSyncTimerRef = useRef<number | null>(null);
  const pendingSnowPrefsRef = useRef<{
    winterSnowEnabled: boolean;
    winterSnowIntensity: number;
  } | null>(null);
  const lastSavedSnowKeyRef = useRef<string | null>(null);

  // UI Filter, Sort & Sidebar Layout State
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [sortOption, setSortOption] = useState<SortOption>('recent');
  const [starredOnly, setStarredOnly] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('linkhub_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [sidebarWidth, setSidebarWidth] = useState<number>(() => {
    try {
      const stored = localStorage.getItem('linkhub_sidebar_width');
      return stored ? clampSidebarExpandedWidth(Number(stored)) : SIDEBAR_DEFAULT_WIDTH;
    } catch {
      return SIDEBAR_DEFAULT_WIDTH;
    }
  });
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);
  const [activeNavSection, setActiveNavSection] = useState<SidebarNavSection>('dashboard');

  const handleSetSidebarCollapsed = useCallback((nextCollapsed: boolean) => {
    setIsSidebarCollapsed(nextCollapsed);
    try {
      localStorage.setItem('linkhub_sidebar_collapsed', String(nextCollapsed));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const handleToggleSidebarCollapsed = useCallback(() => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('linkhub_sidebar_collapsed', String(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  const handleSidebarWidthChange = useCallback((nextWidth: number) => {
    const clamped = clampSidebarExpandedWidth(nextWidth);
    setSidebarWidth(clamped);
    try {
      localStorage.setItem('linkhub_sidebar_width', String(clamped));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  // Toast feedback state & refs
  const [toast, setToast] = useState<ToastData | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Unified Notifications State (Shared Single Source of Truth for Desktop Navbar & Mobile Header)
  const [notificationFeedState, setNotificationFeedState] = useState<NotificationFeedState>(
    EMPTY_NOTIFICATION_STATE
  );
  const [notificationNowMs, setNotificationNowMs] = useState<number>(() => Date.now());

  // Modals & Views state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<LinkItem | null>(null);
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [incognitoLink, setIncognitoLink] = useState<LinkItem | null>(null);
  const [isShareCategoryQrOpen, setIsShareCategoryQrOpen] = useState(false);
  const [shareCategorySlug, setShareCategorySlug] = useState<string>('');
  const [shareQrLink, setShareQrLink] = useState<LinkItem | null>(null);
  const [isScanQrOpen, setIsScanQrOpen] = useState(false);
  const [pendingSharedBundle, setPendingSharedBundle] = useState<SharedCategoryBundle | null>(null);
  const [pendingShareToken, setPendingShareToken] = useState<string | null>(null);
  const [pendingSharedSummary, setPendingSharedSummary] = useState<{
    categoryName: string;
    linkCount: number;
  } | null>(() => {
    const existing = peekPendingSharedImport();
    return existing
      ? { categoryName: existing.bundleName, linkCount: existing.chosenLinks.length }
      : null;
  });
  const [isCommandSearchOpen, setIsCommandSearchOpen] = useState(false);
  const [unlockedPrivateSlugs, setUnlockedPrivateSlugs] = useState<Set<string>>(() => new Set());
  const [pendingPrivateUnlock, setPendingPrivateUnlock] = useState<{
    category: Category;
    action: 'select' | 'edit' | 'delete' | 'share';
  } | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const toastRemainingRef = useRef<number>(3600);
  const toastStartedAtRef = useRef<number>(0);

  const clearToastTimer = useCallback(() => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  }, []);

  const dismissToast = useCallback(() => {
    clearToastTimer();
    setToast(null);
  }, [clearToastTimer]);

  const scheduleToastDismiss = useCallback(
    (delayMs: number) => {
      clearToastTimer();
      toastRemainingRef.current = delayMs;
      toastStartedAtRef.current = Date.now();
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
      }, delayMs);
    },
    [clearToastTimer]
  );

  const pauseToast = useCallback(() => {
    if (!toastTimerRef.current) return;
    clearToastTimer();
    const elapsed = Date.now() - toastStartedAtRef.current;
    toastRemainingRef.current = Math.max(400, toastRemainingRef.current - elapsed);
  }, [clearToastTimer]);

  const resumeToast = useCallback(() => {
    if (!toast || toastTimerRef.current) return;
    scheduleToastDismiss(toastRemainingRef.current);
  }, [toast, scheduleToastDismiss]);

  const showToast = useCallback(
    (message: string, variant?: ToastVariant) => {
      const durationMs = 3600;
      setToast({
        id: Date.now() + Math.floor(Math.random() * 1000),
        message,
        variant,
        durationMs,
      });
      scheduleToastDismiss(durationMs);
    },
    [scheduleToastDismiss]
  );

  // Enforce dark-only mode and check for ?share= QR redirect URL on mount
  useEffect(() => {
    document.documentElement.classList.add('dark');
    document.documentElement.classList.remove('light');
    document.documentElement.style.colorScheme = 'dark';

    // Clear any leftover browser storage from prior theme or passwordless email-link attempts
    try {
      localStorage.removeItem('linkhub_theme_mode');
      localStorage.removeItem('linkhub_pending_signup_email');
      sessionStorage.removeItem('linkhub_active_verify_session');
    } catch {}

    try {
      const params = new URLSearchParams(window.location.search);
      const shareParam = params.get('share');
      if (shareParam) {
        const serverToken = extractServerShareToken(shareParam);
        if (serverToken) {
          setPendingShareToken(serverToken);
          setIsScanQrOpen(true);
        } else {
          const decoded = decodeCategoryShareInput(
            shareParam,
            INITIAL_CATEGORIES,
            INITIAL_LINKS
          );
          if (decoded && decoded.links.length > 0) {
            setPendingSharedBundle(decoded);
            setIsScanQrOpen(true);
          }
        }
        const cleanUrl = window.location.pathname + window.location.hash;
        window.history.replaceState({}, document.title, cleanUrl);
      }
    } catch {
      // Ignore malformed query string
    }
  }, []);

  // Global keyboard shortcut for ⌘K Spotlight Command Search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandSearchOpen((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
          e.preventDefault();
          handleToggleSidebarCollapsed();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleToggleSidebarCollapsed]);

  // Automatically lock vault and wipe in-memory private category DEKs when user switches browser tabs
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (
        document.visibilityState === 'hidden' &&
        userProfile &&
        (userProfile.autoLockMinutes ?? 1) > 0
      ) {
        clearAllActiveCategoryDeks();
        setIsLocked(true);
        setUnlockedPrivateSlugs(new Set());
        setPrivateUnlockVersion((v) => v + 1);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [userProfile]);

  useEffect(() => {
    if (userProfile?.soundEnabled !== undefined) {
      setSoundEnabled(userProfile.soundEnabled !== false);
    }
  }, [userProfile?.soundEnabled]);

  useEffect(() => {
    const uid = userProfile?.uid;
    const canSyncCloud = Boolean(uid && !isE2ESession && auth.currentUser?.emailVerified);

    const commitPendingSnow = async (targetUid: string) => {
      const pending = pendingSnowPrefsRef.current;
      if (!pending) return;
      const key = `${pending.winterSnowEnabled}:${pending.winterSnowIntensity}`;
      if (lastSavedSnowKeyRef.current === key) {
        pendingSnowPrefsRef.current = null;
        snowDirtyRef.current = false;
        return;
      }

      const prefRef = doc(db, `users/${targetUid}/preferences`, 'default');
      const prefPatch = sanitizePreferencesUpdate({
        winterSnowEnabled: pending.winterSnowEnabled,
        winterSnowIntensity: pending.winterSnowIntensity,
      });

      try {
        await updateDoc(prefRef, prefPatch);
      } catch {
        try {
          await setDoc(
            prefRef,
            sanitizePreferencesCreate(targetUid, {
              ...(userProfile || {}),
              winterSnowEnabled: pending.winterSnowEnabled,
              winterSnowIntensity: pending.winterSnowIntensity,
            })
          );
        } catch (err) {
          logFirestoreError(err, OperationType.UPDATE, `users/${targetUid}/preferences/default`);
          return;
        }
      }

      // Only clear dirty state if no newer local change arrived while saving
      const current = pendingSnowPrefsRef.current;
      if (
        current &&
        current.winterSnowEnabled === pending.winterSnowEnabled &&
        current.winterSnowIntensity === pending.winterSnowIntensity
      ) {
        lastSavedSnowKeyRef.current = key;
        pendingSnowPrefsRef.current = null;
        snowDirtyRef.current = false;
      }
    };

    if (!canSyncCloud || !uid) {
      registerSnowPreferencesSaver(null);
      return;
    }

    registerSnowPreferencesSaver((prefs, options) => {
      const normalized = {
        winterSnowEnabled: Boolean(prefs.winterSnowEnabled),
        winterSnowIntensity: Math.max(0, Math.min(100, Math.round(prefs.winterSnowIntensity))),
      };
      pendingSnowPrefsRef.current = normalized;
      snowDirtyRef.current = true;

      if (snowSyncTimerRef.current !== null) {
        window.clearTimeout(snowSyncTimerRef.current);
        snowSyncTimerRef.current = null;
      }

      if (options?.flush) {
        void commitPendingSnow(uid);
        return;
      }

      snowSyncTimerRef.current = window.setTimeout(() => {
        snowSyncTimerRef.current = null;
        void commitPendingSnow(uid);
      }, 280);
    });

    const handleFlushBeforeUnload = () => {
      if (snowSyncTimerRef.current !== null) {
        window.clearTimeout(snowSyncTimerRef.current);
        snowSyncTimerRef.current = null;
      }
      if (pendingSnowPrefsRef.current) {
        void commitPendingSnow(uid);
      }
    };

    const handleVisibilityFlush = () => {
      if (document.visibilityState === 'hidden') {
        handleFlushBeforeUnload();
      }
    };

    window.addEventListener('pagehide', handleFlushBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibilityFlush);

    return () => {
      window.removeEventListener('pagehide', handleFlushBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityFlush);
      handleFlushBeforeUnload();
      registerSnowPreferencesSaver(null);
    };
  }, [userProfile?.uid, isE2ESession, registerSnowPreferencesSaver]);

  // Expose E2E test session helper strictly in local dev / explicit E2E builds (never in production)
  useEffect(() => {
    const viteEnv = (import.meta as { env?: Record<string, string | boolean | undefined> }).env || {};
    const allowE2E = Boolean(viteEnv.DEV || viteEnv.VITE_ENABLE_E2E_HOOK === 'true');
    if (!allowE2E) return;

    window.__LINKHUB_E2E_LOGIN__ = (customProfile?: Partial<UserProfile>) => {
      setIsE2ESession(true);
      setPendingVerificationUser(null);
      setE2ePendingVerifyEmail(null);
      e2eEmailVerifiedRef.current = false;
      setUserProfile({
        uid: customProfile?.uid || 'e2e_verified_user',
        email: customProfile?.email || 'debapriyo00@gmail.com',
        emailVerified: true,
        displayName: customProfile?.displayName || 'Debu Vault Admin',
        photoURL: customProfile?.photoURL || '',
        pin: customProfile?.pin || '',
        pinVerifier: customProfile?.pinVerifier || '',
        vaultVersion: 2,
      });
      setCategories(INITIAL_CATEGORIES);
      setLinks(INITIAL_LINKS);
      setAuthReady(true);
    };
    window.__LINKHUB_E2E_PENDING_VERIFY__ = (targetEmail = 'alex@linkhub.dev') => {
      clearAllActiveCategoryDeks();
      setIsE2ESession(false);
      setUserProfile(null);
      setPendingVerificationUser(null);
      e2eEmailVerifiedRef.current = false;
      setE2ePendingVerifyEmail(targetEmail);
      setAuthReady(true);
    };
    window.__LINKHUB_E2E_LOGOUT__ = () => {
      clearAllActiveCategoryDeks();
      setIsE2ESession(false);
      setPendingVerificationUser(null);
      setE2ePendingVerifyEmail(null);
      e2eEmailVerifiedRef.current = false;
      setUserProfile(null);
      setCategories(INITIAL_CATEGORIES);
      setLinks([]);
    };
    return () => {
      delete window.__LINKHUB_E2E_LOGIN__;
      delete window.__LINKHUB_E2E_PENDING_VERIFY__;
      delete window.__LINKHUB_E2E_LOGOUT__;
    };
  }, []);

  const loadCachedLinks = useCallback((uid: string): LinkItem[] | null => {
    try {
      const raw = localStorage.getItem(`linkhub_links_${uid}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }, []);

  const saveCachedLinks = useCallback((uid: string, items: LinkItem[]) => {
    try {
      localStorage.setItem(`linkhub_links_${uid}`, JSON.stringify(items));
    } catch {}
  }, []);

  const loadCachedCategories = useCallback((uid: string): Category[] | null => {
    try {
      const raw = localStorage.getItem(`linkhub_categories_${uid}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length > 0
        ? parsed.map((c: Category) => decodeCategoryFromStorage(c, uid))
        : null;
    } catch {
      return null;
    }
  }, []);

  const saveCachedCategories = useCallback((uid: string, items: Category[]) => {
    try {
      // Strip transient plaintext PIN fields before caching categories locally
      const safeForCache = items.map((c) => {
        const copy: Category = { ...c };
        delete copy.privatePin;
        return copy;
      });
      localStorage.setItem(`linkhub_categories_${uid}`, JSON.stringify(safeForCache));
    } catch {}
  }, []);

  const loadProfileExtras = useCallback((uid: string): Partial<UserProfile> => {
    try {
      const raw = localStorage.getItem(`linkhub_profile_extras_${uid}`);
      if (!raw) return {};
      const parsed = JSON.parse(raw) as Partial<UserProfile>;
      // Strip legacy plaintext secrets if present from v1
      delete parsed.pin;
      delete parsed.pinVerifier;
      delete parsed.securityAnswerHash;
      return parsed;
    } catch {
      return {};
    }
  }, []);

  const saveProfileExtras = useCallback((uid: string, extras: Partial<UserProfile>) => {
    try {
      const safeExtras: Partial<UserProfile> = { ...extras };
      // Never persist PINs, verifiers, or recovery answers into localStorage
      delete safeExtras.pin;
      delete safeExtras.pinVerifier;
      delete safeExtras.securityAnswerHash;
      localStorage.setItem(`linkhub_profile_extras_${uid}`, JSON.stringify(safeExtras));
    } catch {}
  }, []);

  const ensureUserDocumentExists = useCallback(
    async (uid: string): Promise<boolean> => {
      if (isE2ESession) return true;
      const fbUser = auth.currentUser;
      if (!fbUser) return false;
      if (!fbUser.emailVerified) {
        try {
          await reload(fbUser);
        } catch {}
      }
      try {
        const tokenRes = await fbUser.getIdTokenResult(false);
        if (!tokenRes?.claims?.email_verified) {
          await fbUser.getIdToken(true);
        }
      } catch {
        try {
          await fbUser.getIdToken(true);
        } catch {}
      }

      const userDocRef = doc(db, 'users', uid);
      try {
        const snap = await getDoc(userDocRef);
        if (snap.exists()) {
          return true;
        }
        const initialProfilePayload = sanitizeUserProfileCreate({
          uid,
          email: fbUser.email || userProfile?.email || 'user@linkhub.cloud',
          displayName: fbUser.displayName || userProfile?.displayName || 'LINKHUB User',
          photoURL: fbUser.photoURL || userProfile?.photoURL || '',
          pin: '',
          pinVerifier: userProfile?.pinVerifier || '',
          vaultVersion: userProfile?.vaultVersion || 2,
        });
        await setDoc(userDocRef, initialProfilePayload);
        return true;
      } catch (error) {
        logFirestoreError(error, OperationType.WRITE, `users/${uid}`);
        return false;
      }
    },
    [
      isE2ESession,
      userProfile?.email,
      userProfile?.displayName,
      userProfile?.photoURL,
      userProfile?.pinVerifier,
      userProfile?.vaultVersion,
    ]
  );

  // Seed starter categories and bookmarks for a brand-new user in Firestore
  const seedStarterVaultInFirestore = useCallback(async (uid: string) => {
    const batch = writeBatch(db);
    INITIAL_CATEGORIES.forEach((cat, idx) => {
      const catPayload = sanitizeCategoryCreate(cat, uid, idx);
      const catRef = doc(db, `users/${uid}/categories`, catPayload.id);
      batch.set(catRef, catPayload);
    });
    INITIAL_LINKS.forEach((link) => {
      const linkPayload = sanitizeLinkCreate(link, uid);
      const linkRef = doc(db, `users/${uid}/links`, linkPayload.id);
      batch.set(linkRef, linkPayload);
    });
    try {
      await batch.commit();
    } catch (error) {
      logFirestoreError(error, OperationType.WRITE, `users/${uid}/starter-vault`);
    }
  }, []);

  const hydrateVerifiedFirebaseUser = useCallback(
    async (fbUser: FirebaseUser) => {
      setPendingVerificationUser(null);
      setIsE2ESession(false);
      const uid = sanitizeId(fbUser.uid, 128);
      const userDocRef = doc(db, 'users', uid);

      // Ensure the JWT attached to Firestore reflects email_verified: true before firing listeners
      try {
        const tokenRes = await fbUser.getIdTokenResult(false);
        if (!tokenRes?.claims?.email_verified) {
          await fbUser.getIdToken(true);
        }
      } catch {
        try {
          await fbUser.getIdToken(true);
        } catch {}
      }

      // 1. Immediately hydrate from local cache so the UI renders with zero network wait
      const cachedLinks = loadCachedLinks(uid);
      if (cachedLinks && cachedLinks.length > 0) {
        setLinks(cachedLinks);
      } else {
        setLinks(INITIAL_LINKS);
      }

      const cachedCats = loadCachedCategories(uid);
      if (cachedCats && cachedCats.length > 0) {
        setCategories(cachedCats);
      } else {
        setCategories(INITIAL_CATEGORIES);
      }

      const extras = loadProfileExtras(uid);
      setUserProfile({
        uid,
        email: extras.email || fbUser.email || 'user@linkhub.cloud',
        emailVerified: true,
        displayName:
          extras.displayName || fbUser.displayName || fbUser.email?.split('@')[0] || 'LINKHUB User',
        photoURL: extras.photoURL !== undefined ? extras.photoURL : fbUser.photoURL || '',
        pin: '',
        pinVerifier: '',
        vaultVersion: 2,
        ...extras,
      });
      setAuthReady(true);

      // 2. Background Firestore profile + preferences sync (non-blocking)
      try {
        const snap = await getDoc(userDocRef);
        if (!snap.exists()) {
          seededDefaultCatsUidRef.current = uid;
          const initialProfilePayload = sanitizeUserProfileCreate({
            uid,
            email: fbUser.email,
            displayName: fbUser.displayName,
            photoURL: fbUser.photoURL,
            pin: '',
            pinVerifier: '',
            vaultVersion: 2,
          });
          if (!cachedLinks) {
            saveCachedLinks(uid, INITIAL_LINKS);
          }
          await setDoc(userDocRef, initialProfilePayload);
          await seedStarterVaultInFirestore(uid);
        } else {
          const data = snap.data();
          const storedPin = typeof data.pin === 'string' ? data.pin : '';
          const storedPinVerifier = typeof data.pinVerifier === 'string' ? data.pinVerifier : '';
          const latestExtras = loadProfileExtras(uid);

          // Firestore user document is authoritative over localStorage cache across devices
          const syncedUserProfile: UserProfile = {
            ...latestExtras,
            uid,
            email:
              (typeof data.email === 'string' && data.email) ||
              fbUser.email ||
              latestExtras.email ||
              'user@linkhub.cloud',
            emailVerified: true,
            displayName:
              (typeof data.displayName === 'string' && data.displayName) ||
              fbUser.displayName ||
              latestExtras.displayName ||
              'LINKHUB User',
            photoURL:
              typeof data.photoURL === 'string'
                ? data.photoURL
                : fbUser.photoURL || latestExtras.photoURL || '',
            pin: storedPin,
            pinVerifier: storedPinVerifier,
            vaultVersion: typeof data.vaultVersion === 'number' ? data.vaultVersion : 1,
          };
          saveProfileExtras(uid, syncedUserProfile);
          setUserProfile((prev) => ({
            ...syncedUserProfile,
            securityAnswerHash: prev?.securityAnswerHash,
          }));
          if (storedPinVerifier || storedPin.length === 6) {
            setIsLocked(true);
          }
        }

        // Load server-synced preferences (/users/{uid}/preferences/default)
        try {
          const prefSnap = await getDoc(doc(db, `users/${uid}/preferences`, 'default'));
          if (prefSnap.exists()) {
            const p = prefSnap.data();
            const validSorts: SortOption[] = ['visits', 'recent', 'oldest', 'alpha', 'alpha-desc'];
            const syncedSort =
              typeof p.sortOption === 'string' && validSorts.includes(p.sortOption as SortOption)
                ? (p.sortOption as SortOption)
                : undefined;
            if (syncedSort) {
              setSortOption(syncedSort);
            }
            const syncedSnowEnabled =
              typeof p.winterSnowEnabled === 'boolean' ? p.winterSnowEnabled : undefined;
            const syncedSnowIntensity =
              typeof p.winterSnowIntensity === 'number' && Number.isFinite(p.winterSnowIntensity)
                ? Math.max(0, Math.min(100, Math.round(p.winterSnowIntensity)))
                : undefined;
            if (
              !snowDirtyRef.current &&
              (syncedSnowEnabled !== undefined || syncedSnowIntensity !== undefined)
            ) {
              if (syncedSnowEnabled !== undefined && syncedSnowIntensity !== undefined) {
                lastSavedSnowKeyRef.current = `${syncedSnowEnabled}:${syncedSnowIntensity}`;
              }
              hydrateSnowPreferences({
                enabled: syncedSnowEnabled,
                intensity: syncedSnowIntensity,
              });
            }
            setUserProfile((prev) => {
              if (!prev) return prev;
              const merged: UserProfile = {
                ...prev,
                firstName: typeof p.firstName === 'string' ? p.firstName : prev.firstName,
                lastName: typeof p.lastName === 'string' ? p.lastName : prev.lastName,
                countryCode: typeof p.countryCode === 'string' ? p.countryCode : prev.countryCode,
                autoLockMinutes:
                  typeof p.autoLockMinutes === 'number'
                    ? p.autoLockMinutes
                    : prev.autoLockMinutes,
                soundEnabled:
                  typeof p.soundEnabled === 'boolean' ? p.soundEnabled : prev.soundEnabled,
                confettiEnabled:
                  typeof p.confettiEnabled === 'boolean' ? p.confettiEnabled : prev.confettiEnabled,
                winterSnowEnabled: syncedSnowEnabled ?? prev.winterSnowEnabled,
                winterSnowIntensity: syncedSnowIntensity ?? prev.winterSnowIntensity,
                sortOption: syncedSort ?? prev.sortOption,
                securityQuestion:
                  typeof p.securityQuestion === 'string'
                    ? p.securityQuestion
                    : prev.securityQuestion,
                securityAnswerHash:
                  typeof p.securityAnswerHash === 'string'
                    ? p.securityAnswerHash
                    : prev.securityAnswerHash,
              };
              saveProfileExtras(uid, merged);
              return merged;
            });
          }
        } catch {
          // Non-fatal if preferences subcollection does not exist yet
        }
      } catch (error) {
        console.warn('Profile background sync warning:', error);
      } finally {
        setVaultSyncing(false);
      }
    },
    [
      loadCachedLinks,
      saveCachedLinks,
      loadCachedCategories,
      loadProfileExtras,
      saveProfileExtras,
      seedStarterVaultInFirestore,
    ]
  );

  // Listen to Firebase Auth state changes and hydrate immediately from cache before background Firestore sync
  useEffect(() => {
    const safetyTimer = window.setTimeout(() => {
      setAuthReady(true);
    }, 900);

    const unsubscribeAuth = onAuthStateChanged(auth, async (fbUser) => {
      window.clearTimeout(safetyTimer);

      if (!fbUser) {
        clearAllActiveCategoryDeks();
        if (!isE2ESession) {
          setPendingVerificationUser(null);
          setUserProfile(null);
          setLinks([]);
          setCategories(INITIAL_CATEGORIES);
          setIsLocked(false);
        }
        setAuthReady(true);
        return;
      }

      // Enforce Firebase verified email across all providers (no password-provider bypass)
      if (!fbUser.emailVerified) {
        clearAllActiveCategoryDeks();
        setIsE2ESession(false);
        setUserProfile(null);
        setLinks([]);
        setIsLocked(false);
        setPendingVerificationUser(fbUser);
        setAuthReady(true);
        return;
      }

      await hydrateVerifiedFirebaseUser(fbUser);
    });

    return () => {
      window.clearTimeout(safetyTimer);
      unsubscribeAuth();
    };
  }, [isE2ESession, hydrateVerifiedFirebaseUser]);

  // Real-Time Firestore Listeners for User Profile, Categories, and Links
  useEffect(() => {
    if (!authReady || !userProfile || isE2ESession || !auth.currentUser?.emailVerified) {
      return;
    }

    const uid = userProfile.uid;
    const categoriesPath = `users/${uid}/categories`;
    const linksPath = `users/${uid}/links`;

    const categoriesQuery = query(
      collection(db, categoriesPath),
      where('userId', '==', uid)
    );
    const linksQuery = query(
      collection(db, linksPath),
      where('userId', '==', uid)
    );

    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (docSnap) => {
        if (docSnap.exists()) {
          const d = docSnap.data();
          setUserProfile((prev) => {
            const nextState: UserProfile = {
              ...(prev || {}),
              uid,
              email:
                typeof d.email === 'string' && d.email.length > 0
                  ? d.email
                  : prev?.email || auth.currentUser?.email || '',
              emailVerified: true,
              displayName:
                typeof d.displayName === 'string' && d.displayName.length > 0
                  ? d.displayName
                  : prev?.displayName || auth.currentUser?.displayName || 'LINKHUB User',
              photoURL:
                typeof d.photoURL === 'string'
                  ? d.photoURL
                  : prev?.photoURL ?? '',
              pin: typeof d.pin === 'string' ? d.pin : prev?.pin || '',
              pinVerifier: typeof d.pinVerifier === 'string' ? d.pinVerifier : prev?.pinVerifier || '',
              vaultVersion: typeof d.vaultVersion === 'number' ? d.vaultVersion : prev?.vaultVersion ?? 2,
            };
            saveProfileExtras(uid, nextState);
            return nextState;
          });
        }
      },
      (error) => {
        logFirestoreError(error, OperationType.GET, `users/${uid}`);
      }
    );

    const unsubPreferences = onSnapshot(
      doc(db, `users/${uid}/preferences`, 'default'),
      (prefSnap) => {
        if (!prefSnap.exists()) return;
        const p = prefSnap.data();
        const validSorts: SortOption[] = ['visits', 'recent', 'oldest', 'alpha', 'alpha-desc'];
        const syncedSort =
          typeof p.sortOption === 'string' && validSorts.includes(p.sortOption as SortOption)
            ? (p.sortOption as SortOption)
            : undefined;
        if (syncedSort) {
          setSortOption(syncedSort);
        }
        if (typeof p.soundEnabled === 'boolean') {
          setSoundEnabled(p.soundEnabled);
        }
        const syncedSnowEnabled =
          typeof p.winterSnowEnabled === 'boolean' ? p.winterSnowEnabled : undefined;
        const syncedSnowIntensity =
          typeof p.winterSnowIntensity === 'number' && Number.isFinite(p.winterSnowIntensity)
            ? Math.max(0, Math.min(100, Math.round(p.winterSnowIntensity)))
            : undefined;
        if (
          !snowDirtyRef.current &&
          (syncedSnowEnabled !== undefined || syncedSnowIntensity !== undefined)
        ) {
          if (syncedSnowEnabled !== undefined && syncedSnowIntensity !== undefined) {
            lastSavedSnowKeyRef.current = `${syncedSnowEnabled}:${syncedSnowIntensity}`;
          }
          hydrateSnowPreferences({
            enabled: syncedSnowEnabled,
            intensity: syncedSnowIntensity,
          });
        }
        setUserProfile((prev) => {
          if (!prev) return prev;
          const nextState: UserProfile = {
            ...prev,
            firstName: typeof p.firstName === 'string' ? p.firstName : prev.firstName,
            lastName: typeof p.lastName === 'string' ? p.lastName : prev.lastName,
            countryCode: typeof p.countryCode === 'string' ? p.countryCode : prev.countryCode,
            autoLockMinutes:
              typeof p.autoLockMinutes === 'number' ? p.autoLockMinutes : prev.autoLockMinutes,
            soundEnabled:
              typeof p.soundEnabled === 'boolean' ? p.soundEnabled : prev.soundEnabled,
            confettiEnabled:
              typeof p.confettiEnabled === 'boolean' ? p.confettiEnabled : prev.confettiEnabled,
            winterSnowEnabled: syncedSnowEnabled ?? prev.winterSnowEnabled,
            winterSnowIntensity: syncedSnowIntensity ?? prev.winterSnowIntensity,
            sortOption: syncedSort ?? prev.sortOption,
            securityQuestion:
              typeof p.securityQuestion === 'string' ? p.securityQuestion : prev.securityQuestion,
            securityAnswerHash:
              typeof p.securityAnswerHash === 'string'
                ? p.securityAnswerHash
                : prev.securityAnswerHash,
          };
          saveProfileExtras(uid, nextState);
          return nextState;
        });
      },
      (error) => {
        logFirestoreError(error, OperationType.GET, `users/${uid}/preferences/default`);
      }
    );

    const unsubCategories = onSnapshot(
      categoriesQuery,
      (querySnap) => {
        const fetchedCategories: Category[] = querySnap.docs.map((d) => {
          const data = d.data();
          const rawCat: Category = {
            id: data.id || d.id,
            userId: data.userId || uid,
            name: data.name || 'General',
            slug: data.slug || 'general',
            color: data.color || '#ff9000',
            icon: data.icon || 'folder',
            description: data.description || '',
            isDefault: Boolean(data.isDefault),
            isPrivate: Boolean(data.isPrivate),
            privateVaultMeta: typeof data.privateVaultMeta === 'string' ? data.privateVaultMeta : '',
            order: typeof data.order === 'number' ? data.order : 0,
            createdAt: toMillis(data.createdAt),
          };
          return decodeCategoryFromStorage(rawCat, uid);
        });

        const serverIds = new Set(fetchedCategories.map((c) => c.id));
        serverIds.forEach((id) => pendingCategoryIdsRef.current.delete(id));
        Array.from(deletedCategoryIdsRef.current).forEach((id) => {
          if (!serverIds.has(id)) {
            deletedCategoryIdsRef.current.delete(id);
          }
        });

        const seedFlagKey = `linkhub_cats_seeded_${uid}`;
        if (fetchedCategories.length > 0) {
          try {
            localStorage.setItem(seedFlagKey, 'true');
          } catch {
            // Ignore storage quota errors
          }
        }
        let alreadySeeded = seededDefaultCatsUidRef.current === uid;
        if (!alreadySeeded) {
          try {
            alreadySeeded = localStorage.getItem(seedFlagKey) === 'true';
          } catch {
            alreadySeeded = false;
          }
        }

        let defaultsToSeed: Category[] = [];
        setCategories((prev) => {
          const { mergedCategories, missingDefaults } = mergeCategoriesWithPendingLocal({
            prevCategories: prev,
            fetchedCategories,
            defaultCategories: INITIAL_CATEGORIES,
            uid,
            pendingIds: pendingCategoryIdsRef.current,
            deletedIds: deletedCategoryIdsRef.current,
            allowSeedDefaults: fetchedCategories.length === 0 && !alreadySeeded,
          });
          defaultsToSeed = missingDefaults;
          saveCachedCategories(uid, mergedCategories);
          return mergedCategories;
        });

        // Seed starter categories once for a brand-new empty vault only
        if (defaultsToSeed.length > 0 && seededDefaultCatsUidRef.current !== uid) {
          void (async () => {
            const parentReady = await ensureUserDocumentExists(uid);
            if (!parentReady) return;
            seededDefaultCatsUidRef.current = uid;
            try {
              localStorage.setItem(seedFlagKey, 'true');
            } catch {
              // Ignore storage quota errors
            }
            const batch = writeBatch(db);
            defaultsToSeed.forEach((def, idx) => {
              const catPayload = sanitizeCategoryCreate(def, uid, def.order ?? idx);
              const catRef = doc(db, categoriesPath, catPayload.id);
              batch.set(catRef, catPayload);
            });
            try {
              await batch.commit();
            } catch (err) {
              seededDefaultCatsUidRef.current = null;
              logFirestoreError(err, OperationType.WRITE, categoriesPath);
            }
          })();
        }
      },
      (error) => {
        logFirestoreError(error, OperationType.LIST, categoriesPath);
      }
    );

    const unsubLinks = onSnapshot(
      linksQuery,
      (querySnap) => {
        const fetchedLinks: LinkItem[] = querySnap.docs.map((d) => {
          const data = d.data();
          const rawTitle = data.title || 'Untitled Link';
          const rawUrl = data.url || 'https://example.com';
          const rawDesc = data.description || '';
          return {
            id: data.id || d.id,
            userId: data.userId || uid,
            title: rawTitle,
            url: rawUrl,
            categorySlug: data.categorySlug || 'study',
            description: rawDesc,
            tags: Array.isArray(data.tags) ? data.tags : [],
            isFavorite: Boolean(data.isFavorite),
            clickCount: typeof data.clickCount === 'number' ? data.clickCount : 0,
            imageUrl: data.imageUrl || '',
            imagePosition:
              data.imagePosition === 'top' ||
              data.imagePosition === 'bottom' ||
              data.imagePosition === 'left' ||
              data.imagePosition === 'right'
                ? data.imagePosition
                : 'center',
            faviconUrl: data.faviconUrl || '',
            isEncrypted:
              Boolean(data.isEncrypted) ||
              isLinkEncrypted({ title: rawTitle, url: rawUrl, description: rawDesc }),
            cryptoVersion: typeof data.cryptoVersion === 'number' ? data.cryptoVersion : 1,
            createdAt: toMillis(data.createdAt),
            updatedAt: toMillis(data.updatedAt),
          };
        });

        const serverIds = new Set(fetchedLinks.map((l) => l.id));
        serverIds.forEach((id) => pendingLinkIdsRef.current.delete(id));
        Array.from(deletedLinkIdsRef.current).forEach((id) => {
          if (!serverIds.has(id)) {
            deletedLinkIdsRef.current.delete(id);
          }
        });

        setLinks((prev) => {
          const filteredServer = fetchedLinks.filter((l) => !deletedLinkIdsRef.current.has(l.id));
          const pendingLocal = prev.filter(
            (l) => pendingLinkIdsRef.current.has(l.id) && !serverIds.has(l.id)
          );
          const merged = [...pendingLocal, ...filteredServer];
          saveCachedLinks(uid, merged);
          return merged;
        });
        setLastSyncedAt(Date.now());
      },
      (error) => {
        logFirestoreError(error, OperationType.LIST, linksPath);
      }
    );

    return () => {
      unsubProfile();
      unsubPreferences();
      unsubCategories();
      unsubLinks();
    };
  }, [
    authReady,
    userProfile?.uid,
    isE2ESession,
    saveCachedLinks,
    saveCachedCategories,
    saveProfileExtras,
    ensureUserDocumentExists,
  ]);

  // Set of private category slugs (both exact and lowercase normalized)
  const privateCategorySlugs = useMemo(() => {
    const slugs = new Set<string>();
    categories.forEach((c) => {
      if (c.isPrivate) {
        slugs.add(c.slug);
        slugs.add((c.slug || '').toLowerCase().trim());
      }
    });
    return slugs;
  }, [categories]);

  // Decrypt links asynchronously in RAM only for private categories whose DEK is currently unlocked
  useEffect(() => {
    let cancelled = false;
    const uid = userProfile?.uid || '';
    const catBySlug = new Map<string, Category>();
    categories.forEach((c) => {
      catBySlug.set(c.slug, c);
      catBySlug.set((c.slug || '').toLowerCase().trim(), c);
    });

    const runDecryption = async () => {
      const resolved = await Promise.all(
        links.map(async (link) => {
          const normSlug = (link.categorySlug || '').toLowerCase().trim();
          const cat = catBySlug.get(link.categorySlug) || catBySlug.get(normSlug);
          if (cat?.isPrivate || isLinkEncrypted(link) || link.isEncrypted) {
            const isUnlocked = Boolean(
              cat && (unlockedPrivateSlugs.has(cat.slug) || unlockedPrivateSlugs.has(normSlug))
            );
            if (!uid || !isUnlocked) {
              return maskedPrivateLink(link);
            }
            return decryptLinkInMemoryAsync(link, uid, cat, isUnlocked);
          }
          return link;
        })
      );
      if (!cancelled) {
        setDecryptedLinks(resolved);
      }
    };

    void runDecryption();
    return () => {
      cancelled = true;
    };
  }, [links, categories, unlockedPrivateSlugs, userProfile?.uid, privateUnlockVersion]);

  // Non-private links (used for All Links count, Favorites count, and global search suggestions when private categories are locked)
  const publicLinks = useMemo(() => {
    return decryptedLinks.filter((l) => {
      const normSlug = (l.categorySlug || '').toLowerCase().trim();
      return (
        !privateCategorySlugs.has(l.categorySlug) &&
        !privateCategorySlugs.has(normSlug) &&
        !l.isEncrypted &&
        !isLinkEncrypted(l)
      );
    });
  }, [decryptedLinks, privateCategorySlugs]);

  // Searchable links for Navbar & CommandSearch (includes public links + any currently unlocked private category links)
  const searchableLinks = useMemo(() => {
    return decryptedLinks.filter((l) => {
      const isStillMaskedOrCiphertext =
        l.url === 'https://encrypted.linkhub.vault' ||
        Boolean(l.url?.startsWith('https://encrypted.linkhub.vault/')) ||
        Boolean(l.title?.startsWith('ENC2:')) ||
        Boolean(l.title?.startsWith('ENC1:'));
      if (isStillMaskedOrCiphertext) return false;

      const normSlug = (l.categorySlug || '').toLowerCase().trim();
      if (privateCategorySlugs.has(l.categorySlug) || privateCategorySlugs.has(normSlug)) {
        return unlockedPrivateSlugs.has(l.categorySlug) || unlockedPrivateSlugs.has(normSlug);
      }
      return !l.isEncrypted && !isLinkEncrypted(l);
    });
  }, [decryptedLinks, privateCategorySlugs, unlockedPrivateSlugs]);

  // Load and sync notification read/cleared state for active user (single source of truth across desktop, mobile & tabs)
  useEffect(() => {
    const uid = userProfile?.uid;
    setNotificationFeedState(loadNotificationState(uid));
    if (!uid) return;
    const storageKey = getNotificationStorageKey(uid);
    const handleStorageSync = (e: StorageEvent) => {
      if (e.key === storageKey) {
        setNotificationFeedState(parseNotificationState(e.newValue));
      }
    };
    window.addEventListener('storage', handleStorageSync);
    return () => window.removeEventListener('storage', handleStorageSync);
  }, [userProfile?.uid]);

  useEffect(() => {
    setNotificationNowMs(Date.now());
    const id = window.setInterval(() => {
      setNotificationNowMs(Date.now());
    }, 60_000);
    return () => window.clearInterval(id);
  }, [searchableLinks]);

  const notificationFeed = useMemo(
    () => computeNotificationFeed(searchableLinks, notificationFeedState, notificationNowMs, 48),
    [searchableLinks, notificationFeedState, notificationNowMs]
  );

  const handleRefreshNotificationClock = useCallback(() => {
    setNotificationNowMs(Date.now());
  }, []);

  const handleMarkNotificationRead = useCallback(
    (id: string) => {
      const uid = userProfile?.uid;
      setNotificationFeedState((prev) => {
        const next = markNotificationRead(prev, id);
        saveNotificationState(uid, next);
        return next;
      });
    },
    [userProfile?.uid]
  );

  const handleMarkAllNotificationsRead = useCallback(() => {
    const uid = userProfile?.uid;
    const now = Date.now();
    setNotificationNowMs(now);
    setNotificationFeedState((prev) => {
      const currentFeed = computeNotificationFeed(searchableLinks, prev, now, 48);
      const visibleIds = currentFeed.items.map((link) => link.id);
      const next = markAllNotificationsRead(prev, visibleIds);
      saveNotificationState(uid, next);
      return next;
    });
  }, [userProfile?.uid, searchableLinks]);

  const handleDismissNotification = useCallback(
    (id: string) => {
      const uid = userProfile?.uid;
      setNotificationFeedState((prev) => {
        const next = dismissNotification(prev, id);
        saveNotificationState(uid, next);
        return next;
      });
    },
    [userProfile?.uid]
  );

  const handleClearAllNotifications = useCallback(() => {
    const uid = userProfile?.uid;
    const now = Date.now();
    setNotificationNowMs(now);
    setNotificationFeedState((prev) => {
      const currentFeed = computeNotificationFeed(searchableLinks, prev, now, 48);
      const visibleIds = currentFeed.items.map((link) => link.id);
      const next = clearAllNotifications(prev, visibleIds);
      saveNotificationState(uid, next);
      return next;
    });
  }, [userProfile?.uid, searchableLinks]);

  const shareableCategories = useMemo(
    () => categories.filter((c) => !c.isPrivate || unlockedPrivateSlugs.has(c.slug)),
    [categories, unlockedPrivateSlugs]
  );

  // Filtered links calculation (Private links NEVER appear in All Links or Favorites)
  const filteredLinks = useMemo(() => {
    const normActive = (activeCategory || '').toLowerCase().trim();
    if (
      activeCategory !== 'all' &&
      activeCategory !== 'starred' &&
      (privateCategorySlugs.has(activeCategory) || privateCategorySlugs.has(normActive)) &&
      !unlockedPrivateSlugs.has(activeCategory) &&
      !unlockedPrivateSlugs.has(normActive)
    ) {
      return [];
    }

    const baseList =
      activeCategory === 'all' || activeCategory === 'starred' ? publicLinks : decryptedLinks;

    return filterAndSortLinks(baseList, {
      categorySlug: activeCategory,
      searchQuery,
      activeTag,
      starredOnly,
      sortOption,
      privateCategorySlugs,
    });
  }, [
    decryptedLinks,
    publicLinks,
    activeCategory,
    searchQuery,
    activeTag,
    starredOnly,
    sortOption,
    privateCategorySlugs,
    unlockedPrivateSlugs,
  ]);

  // Home Page Pagination (9 Cards per Page)
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeCategory, activeNavSection, activeTag, starredOnly, searchQuery, sortOption]);

  const paginationMeta = useMemo(
    () => getPaginationMeta(filteredLinks.length, currentPage, CARDS_PER_PAGE),
    [filteredLinks.length, currentPage]
  );

  useEffect(() => {
    if (currentPage !== paginationMeta.currentPage) {
      setCurrentPage(paginationMeta.currentPage);
    }
  }, [currentPage, paginationMeta.currentPage]);

  const paginatedLinks = useMemo(
    () => paginateItems(filteredLinks, paginationMeta.currentPage, CARDS_PER_PAGE),
    [filteredLinks, paginationMeta.currentPage]
  );

  const handlePageChange = useCallback((nextPage: number) => {
    setCurrentPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Category counts & Dashboard Metrics
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    links.forEach((l) => {
      counts[l.categorySlug] = (counts[l.categorySlug] || 0) + 1;
    });
    return counts;
  }, [links]);

  const starredCount = useMemo(() => {
    return publicLinks.filter((l) => l.isFavorite).length;
  }, [publicLinks]);

  const subfoldersByCategory = useMemo(() => {
    return buildCategorySubfolders(
      categories,
      decryptedLinks,
      privateCategorySlugs,
      unlockedPrivateSlugs
    );
  }, [categories, decryptedLinks, privateCategorySlugs, unlockedPrivateSlugs]);

  const activeCategoryObj = useMemo(
    () => categories.find((c) => c.slug === activeCategory) || null,
    [categories, activeCategory]
  );

  const dashboardHeaderInfo = useMemo(() => {
    if (activeCategoryObj) {
      const catLabel = formatCategoryName(activeCategoryObj.name);
      return {
        title: catLabel,
        breadcrumbLabel: catLabel,
        subtitle:
          activeCategoryObj.description || 'Your organized links in this category',
        iconType: 'category' as const,
        categoryIcon: activeCategoryObj.icon || activeCategoryObj.slug,
      };
    }
    if (activeCategory === 'starred' || activeNavSection === 'starred') {
      return {
        title: 'Favorites',
        breadcrumbLabel: 'Favorites',
        subtitle: 'Your starred and priority bookmarks',
        iconType: 'starred' as const,
      };
    }
    if (activeNavSection === 'recent') {
      return {
        title: 'Recently Added',
        breadcrumbLabel: 'Recently Added',
        subtitle: 'Latest links saved to your cloud vault',
        iconType: 'recent' as const,
      };
    }
    if (activeNavSection === 'all') {
      return {
        title: 'All Links',
        breadcrumbLabel: 'All Links',
        subtitle: 'Every saved bookmark across your workspace',
        iconType: 'all' as const,
      };
    }
    return {
      title: 'Dashboard',
      breadcrumbLabel: 'All Links',
      subtitle: 'Your organized collection of useful links',
      iconType: 'dashboard' as const,
    };
  }, [activeCategoryObj, activeCategory, activeNavSection]);

  const lockOpenPrivateCategories = useCallback(() => {
    if (unlockedPrivateSlugs.size === 0) return;
    clearAllActiveCategoryDeks();
    setUnlockedPrivateSlugs(new Set());
    setPrivateUnlockVersion((v) => v + 1);
  }, [unlockedPrivateSlugs.size]);

  const handleSelectNavSection = useCallback(
    (section: SidebarNavSection) => {
      lockOpenPrivateCategories();
      setIsSettingsOpen(false);
      setActiveNavSection(section);
      setActiveTag(null);
      if (section === 'dashboard') {
        setActiveCategory('all');
        setStarredOnly(false);
      } else if (section === 'all') {
        setActiveCategory('all');
        setStarredOnly(false);
      } else if (section === 'starred') {
        setActiveCategory('starred');
        setStarredOnly(false);
      } else if (section === 'recent') {
        setActiveCategory('all');
        setStarredOnly(false);
        setSortOption('recent');
      }
    },
    [lockOpenPrivateCategories]
  );

  const handleSelectCategoryWithGate = useCallback(
    (slug: string) => {
      playRetroClick();
      setIsSettingsOpen(false);
      setActiveTag(null);
      if (slug === 'all') {
        lockOpenPrivateCategories();
        setActiveCategory('all');
        setStarredOnly(false);
        setActiveNavSection((prev) => (prev === 'dashboard' ? 'dashboard' : 'all'));
        return;
      }
      if (slug === 'starred') {
        lockOpenPrivateCategories();
        setActiveCategory('starred');
        setStarredOnly(false);
        setActiveNavSection('starred');
        return;
      }
      const targetCat = categories.find((c) => c.slug === slug);
      if (targetCat?.isPrivate && !unlockedPrivateSlugs.has(slug)) {
        setPendingPrivateUnlock({ category: targetCat, action: 'select' });
        return;
      }
      if (slug !== activeCategory) {
        if (!targetCat?.isPrivate) {
          lockOpenPrivateCategories();
        }
      }
      setActiveCategory(slug);
      setStarredOnly(false);
    },
    [categories, unlockedPrivateSlugs, activeCategory, lockOpenPrivateCategories]
  );

  const handleSelectSubfolder = useCallback(
    (categorySlug: string, tag: string) => {
      const targetCat = categories.find((c) => c.slug === categorySlug);
      if (targetCat?.isPrivate && !unlockedPrivateSlugs.has(categorySlug)) {
        setPendingPrivateUnlock({ category: targetCat, action: 'select' });
        return;
      }
      setIsSettingsOpen(false);
      setActiveCategory(categorySlug);
      setActiveTag(tag);
      setStarredOnly(false);
    },
    [categories, unlockedPrivateSlugs]
  );

  const handleLockPrivateCategory = useCallback(
    (slug: string) => {
      playRetroLock();
      if (userProfile?.uid) {
        clearActiveCategoryDek(userProfile.uid, slug);
      }
      setUnlockedPrivateSlugs((prev) => {
        const next = new Set(prev);
        next.delete(slug);
        return next;
      });
      setPrivateUnlockVersion((v) => v + 1);
      if (activeCategory === slug) {
        setActiveCategory('all');
      }
      showToast('Category locked!');
    },
    [activeCategory, userProfile?.uid, showToast]
  );

  const handleSyncNow = useCallback(async () => {
    if (!userProfile || vaultSyncing) return;
    playRetroClick();
    setVaultSyncing(true);
    try {
      const uid = userProfile.uid;
      if (auth.currentUser && !isE2ESession) {
        const userRef = doc(db, 'users', uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          const data = userSnap.data();
          setUserProfile((prev) => {
            if (!prev) return prev;
            const merged: UserProfile = {
              ...prev,
              displayName:
                typeof data.displayName === 'string' && data.displayName
                  ? data.displayName
                  : prev.displayName,
              photoURL:
                typeof data.photoURL === 'string' ? data.photoURL : prev.photoURL,
            };
            saveProfileExtras(uid, merged);
            return merged;
          });
        }
        try {
          const prefSnap = await getDoc(doc(db, `users/${uid}/preferences`, 'default'));
          if (prefSnap.exists()) {
            const p = prefSnap.data();
            const syncedSnowEnabled =
              typeof p.winterSnowEnabled === 'boolean' ? p.winterSnowEnabled : undefined;
            const syncedSnowIntensity =
              typeof p.winterSnowIntensity === 'number' && Number.isFinite(p.winterSnowIntensity)
                ? Math.max(0, Math.min(100, Math.round(p.winterSnowIntensity)))
                : undefined;
            if (
              !snowDirtyRef.current &&
              (syncedSnowEnabled !== undefined || syncedSnowIntensity !== undefined)
            ) {
              if (syncedSnowEnabled !== undefined && syncedSnowIntensity !== undefined) {
                lastSavedSnowKeyRef.current = `${syncedSnowEnabled}:${syncedSnowIntensity}`;
              }
              hydrateSnowPreferences({
                enabled: syncedSnowEnabled,
                intensity: syncedSnowIntensity,
              });
            }
            setUserProfile((prev) => {
              if (!prev) return prev;
              const merged: UserProfile = {
                ...prev,
                firstName: typeof p.firstName === 'string' ? p.firstName : prev.firstName,
                lastName: typeof p.lastName === 'string' ? p.lastName : prev.lastName,
                autoLockMinutes:
                  typeof p.autoLockMinutes === 'number'
                    ? p.autoLockMinutes
                    : prev.autoLockMinutes,
                soundEnabled:
                  typeof p.soundEnabled === 'boolean' ? p.soundEnabled : prev.soundEnabled,
                confettiEnabled:
                  typeof p.confettiEnabled === 'boolean'
                    ? p.confettiEnabled
                    : prev.confettiEnabled,
                winterSnowEnabled: syncedSnowEnabled ?? prev.winterSnowEnabled,
                winterSnowIntensity: syncedSnowIntensity ?? prev.winterSnowIntensity,
              };
              saveProfileExtras(uid, merged);
              return merged;
            });
          }
        } catch {
          // Non-fatal if preferences doc has not been created yet
        }
      } else {
        await new Promise((resolve) => window.setTimeout(resolve, 350));
      }

      saveCachedLinks(uid, links);
      saveCachedCategories(uid, categories);
      setLastSyncedAt(Date.now());
      showToast('Links synced across all your devices!', 'success');
    } catch (error) {
      console.warn('Manual vault sync warning:', error);
      showToast('Unable to reach cloud sync right now. Local vault saved.', 'info');
    } finally {
      setVaultSyncing(false);
    }
  }, [
    userProfile,
    vaultSyncing,
    isE2ESession,
    links,
    categories,
    saveProfileExtras,
    saveCachedLinks,
    saveCachedCategories,
    showToast,
  ]);

  // ============================================================================
  // Cloud Firestore CRUD Handlers (Optimistic UI + Local Cache + Firestore Sync)
  // ============================================================================
  const handleSaveLink = async (linkData: Partial<LinkItem>) => {
    if (!userProfile) return;
    const uid = userProfile.uid;

    if (editingLink) {
      const targetId = editingLink.id;
      const targetSlug = linkData.categorySlug || editingLink.categorySlug || 'study';
      const targetCat = categories.find((c) => c.slug === targetSlug);

      let preparedInput: Partial<LinkItem>;
      if (targetCat?.isPrivate) {
        try {
          preparedInput = await encryptLinkForStorageAsync(
            { ...editingLink, ...linkData, id: targetId },
            uid,
            targetCat
          );
        } catch {
          playRetroBeep();
          showToast(`Unlock "${targetCat.name}" with your PIN before saving links.`, 'warning');
          return;
        }
      } else {
        preparedInput = {
          ...editingLink,
          ...linkData,
          id: targetId,
          isEncrypted: false,
          cryptoVersion: 1,
        };
      }

      const sanitized = sanitizeLinkCreate(preparedInput, uid);

      setLinks((prev) => {
        const next = prev.map((l) =>
          l.id === targetId
            ? {
                ...l,
                title: sanitized.title,
                url: sanitized.url,
                categorySlug: sanitized.categorySlug,
                description: sanitized.description,
                tags: sanitized.tags,
                isFavorite: sanitized.isFavorite,
                imageUrl: sanitized.imageUrl,
                imagePosition: sanitized.imagePosition,
                faviconUrl: sanitized.faviconUrl,
                isEncrypted: sanitized.isEncrypted,
                cryptoVersion: sanitized.cryptoVersion,
                updatedAt: Date.now(),
              }
            : l
        );
        saveCachedLinks(uid, next);
        return next;
      });

      showToast(targetCat?.isPrivate ? 'Private link updated!' : 'Link updated!');
      setEditingLink(null);

      if (!isE2ESession) {
        try {
          await updateDoc(doc(db, `users/${uid}/links`, targetId), {
            title: sanitized.title,
            url: sanitized.url,
            categorySlug: sanitized.categorySlug,
            description: sanitized.description,
            tags: sanitized.tags,
            isFavorite: sanitized.isFavorite,
            imageUrl: sanitized.imageUrl,
            imagePosition: sanitized.imagePosition,
            faviconUrl: sanitized.faviconUrl,
            isEncrypted: sanitized.isEncrypted,
            cryptoVersion: sanitized.cryptoVersion,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          console.warn('Firestore update fallback to setDoc:', error);
          try {
            await setDoc(doc(db, `users/${uid}/links`, targetId), sanitized);
          } catch (innerErr) {
            console.warn('Could not sync updated link to Firestore:', innerErr);
          }
        }
      }
    } else {
      const defaultSlug = categories[0]?.slug || 'study';
      const targetSlug = linkData.categorySlug || defaultSlug;
      const targetCat = categories.find((c) => c.slug === targetSlug);
      const newId = `link-${Date.now()}`;

      let preparedInput: Partial<LinkItem>;
      if (targetCat?.isPrivate) {
        try {
          preparedInput = await encryptLinkForStorageAsync(
            {
              ...linkData,
              id: newId,
              categorySlug: targetSlug,
            },
            uid,
            targetCat
          );
        } catch {
          playRetroBeep();
          showToast(`Unlock "${targetCat.name}" with your PIN before adding private links.`, 'warning');
          return;
        }
      } else {
        preparedInput = {
          ...linkData,
          id: newId,
          categorySlug: targetSlug,
          isEncrypted: false,
          cryptoVersion: 1,
        };
      }

      const payload = sanitizeLinkCreate(preparedInput, uid);

      const newLinkItem: LinkItem = {
        ...payload,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      pendingLinkIdsRef.current.add(newLinkItem.id);
      setLinks((prev) => {
        const next = [newLinkItem, ...prev.filter((l) => l.id !== newLinkItem.id)];
        saveCachedLinks(uid, next);
        return next;
      });

      if (targetCat?.isPrivate) {
        if (unlockedPrivateSlugs.has(targetCat.slug)) {
          setActiveCategory(targetCat.slug);
        }
      } else {
        if (
          activeCategory !== 'all' &&
          activeCategory !== 'starred' &&
          activeCategory !== newLinkItem.categorySlug
        ) {
          setActiveCategory('all');
        }
        if ((activeCategory === 'starred' || starredOnly) && !newLinkItem.isFavorite) {
          setStarredOnly(false);
          if (activeCategory === 'starred') setActiveCategory('all');
        }
      }

      if (searchQuery) {
        setSearchQuery('');
      }
      if (activeTag && !newLinkItem.tags.includes(activeTag)) {
        setActiveTag(null);
      }

      showToast(targetCat?.isPrivate ? 'Link encrypted & saved!' : 'Link saved to vault!');
      if (userProfile?.confettiEnabled !== false) {
        try {
          confetti({
            particleCount: 40,
            spread: 60,
            origin: { y: 0.8 },
            colors: ['#ff9000', '#ffa31a', '#ffffff'],
          });
        } catch {}
      }

      if (!isE2ESession) {
        try {
          await ensureUserDocumentExists(uid);
          await setDoc(doc(db, `users/${uid}/links`, payload.id), payload);
        } catch (error) {
          logFirestoreError(error, OperationType.CREATE, `users/${uid}/links/${payload.id}`);
        }
      }
    }
  };

  const handleDeleteLink = async (id: string) => {
    if (!userProfile) return;
    const linkToDelete = links.find((l) => l.id === id);
    if (!linkToDelete) return;
    playRetroClick();

    pendingLinkIdsRef.current.delete(id);
    deletedLinkIdsRef.current.add(id);

    setLinks((prev) => {
      const next = prev.filter((l) => l.id !== id);
      saveCachedLinks(userProfile.uid, next);
      return next;
    });
    showToast('Link deleted!');

    if (!isE2ESession) {
      try {
        await deleteDoc(doc(db, `users/${userProfile.uid}/links`, id));
      } catch (error) {
        logFirestoreError(error, OperationType.DELETE, `users/${userProfile.uid}/links/${id}`);
      }
    }
  };

  const handleToggleFavorite = async (id: string) => {
    if (!userProfile) return;
    const target = links.find((l) => l.id === id);
    if (!target) return;
    playRetroClick();

    const nextFav = !target.isFavorite;
    setLinks((prev) => {
      const next = prev.map((l) =>
        l.id === id ? { ...l, isFavorite: nextFav, updatedAt: Date.now() } : l
      );
      saveCachedLinks(userProfile.uid, next);
      return next;
    });

    if (!isE2ESession) {
      try {
        await updateDoc(doc(db, `users/${userProfile.uid}/links`, id), {
          isFavorite: nextFav,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        console.warn('Could not toggle favorite in Firestore:', error);
      }
    }
  };

  const handleOpenLink = async (link: LinkItem) => {
    if (!userProfile) return;
    playRetroClick();
    window.open(link.url, '_blank', 'noopener,noreferrer');

    const nextCount = (link.clickCount || 0) + 1;
    setLinks((prev) => {
      const next = prev.map((l) =>
        l.id === link.id ? { ...l, clickCount: nextCount, updatedAt: Date.now() } : l
      );
      saveCachedLinks(userProfile.uid, next);
      return next;
    });

    if (!isE2ESession) {
      try {
        await updateDoc(doc(db, `users/${userProfile.uid}/links`, link.id), {
          clickCount: nextCount,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        console.warn('Could not update clickCount in Firestore:', error);
      }
    }
  };

  const handleCopyUrl = (url: string) => {
    playRetroClick();
    navigator.clipboard.writeText(url);
    showToast('Link copied!');
  };

  const handleTagClick = (tag: string) => {
    playRetroClick();
    setActiveTag(activeTag === tag ? null : tag);
  };

  // Category CRUD operations in Firestore (with AES-256-GCM Private Category support)
  const handleSaveCategory = async (catData: Partial<Category>): Promise<boolean> => {
    if (!userProfile) return false;
    const uid = userProfile.uid;

    if (editingCategory) {
      const targetId = editingCategory.id;
      let encoded: Awaited<ReturnType<typeof encodeCategoryForStorageAsync>>;
      try {
        encoded = await encodeCategoryForStorageAsync(
          { ...editingCategory, ...catData, id: targetId },
          uid
        );
      } catch (err) {
        playRetroBeep();
        showToast(err instanceof Error ? err.message : 'Could not secure private category.', 'error');
        return false;
      }

      const sanitized = sanitizeCategoryCreate(
        {
          ...editingCategory,
          ...catData,
          id: targetId,
          name: encoded.name,
          slug: encoded.slug,
          description: encoded.description,
          isPrivate: encoded.isPrivate,
          privateVaultMeta: encoded.privateVaultMeta,
        },
        uid,
        editingCategory.order
      );

      const displayCat: Category = {
        ...decodeCategoryFromStorage(
          {
            ...sanitized,
            createdAt: editingCategory.createdAt || Date.now(),
          },
          uid
        ),
        name: encoded.name,
      };

      const prevSnapshot = categories;
      setCategories((prev) => {
        const next = prev.map((c) => (c.id === targetId ? displayCat : c));
        saveCachedCategories(uid, next);
        return next;
      });

      const newlyEncryptedLinks: LinkItem[] = [];
      if (displayCat.isPrivate) {
        setUnlockedPrivateSlugs((prev) => new Set(prev).add(displayCat.slug));
        setPrivateUnlockVersion((v) => v + 1);

        const sourceLinks = decryptedLinks.length === links.length ? decryptedLinks : links;
        const targets = sourceLinks.filter(
          (l) =>
            (l.categorySlug === displayCat.slug ||
              (l.categorySlug || '').toLowerCase().trim() ===
                (displayCat.slug || '').toLowerCase().trim()) &&
            !isLinkEncrypted(l)
        );

        for (const l of targets) {
          try {
            const enc = await encryptLinkForStorageAsync(l, uid, displayCat);
            newlyEncryptedLinks.push({
              ...l,
              title: enc.title || l.title,
              url: enc.url || l.url,
              description: enc.description || '',
              imageUrl: '',
              faviconUrl: '',
              isEncrypted: true,
              cryptoVersion: 2,
            });
          } catch (err) {
            console.warn('Could not encrypt existing link in category:', err);
          }
        }

        if (newlyEncryptedLinks.length > 0) {
          const encById = new Map(newlyEncryptedLinks.map((l) => [l.id, l]));
          setLinks((prev) => {
            const next = prev.map((l) => encById.get(l.id) || l);
            saveCachedLinks(uid, next);
            return next;
          });
        }
      }

      if (!isE2ESession) {
        const catPath = `users/${uid}/categories/${targetId}`;
        const writeCategoryUpdate = async () => {
          await ensureUserDocumentExists(uid);
          try {
            await updateDoc(doc(db, `users/${uid}/categories`, targetId), {
              name: sanitized.name,
              slug: sanitized.slug,
              color: sanitized.color,
              icon: sanitized.icon,
              description: sanitized.description,
              isPrivate: sanitized.isPrivate,
              privateVaultMeta: sanitized.privateVaultMeta,
              order: sanitized.order,
              updatedAt: serverTimestamp(),
            });
          } catch {
            await setDoc(doc(db, `users/${uid}/categories`, targetId), sanitized);
          }
        };

        try {
          await writeCategoryUpdate();
        } catch {
          try {
            await auth.currentUser?.getIdToken(true);
            await writeCategoryUpdate();
          } catch (finalErr) {
            setCategories(prevSnapshot);
            saveCachedCategories(uid, prevSnapshot);
            logFirestoreError(finalErr, OperationType.UPDATE, catPath);
            playRetroBeep();
            showToast('Could not update category in cloud vault. Please try again.', 'error');
            return false;
          }
        }

        for (const encLink of newlyEncryptedLinks) {
          const sanitizedLink = sanitizeLinkCreate(encLink, uid);
          try {
            await updateDoc(doc(db, `users/${uid}/links`, encLink.id), {
              title: sanitizedLink.title,
              url: sanitizedLink.url,
              categorySlug: sanitizedLink.categorySlug,
              description: sanitizedLink.description,
              tags: sanitizedLink.tags,
              isFavorite: sanitizedLink.isFavorite,
              imageUrl: '',
              faviconUrl: '',
              isEncrypted: true,
              cryptoVersion: 2,
              updatedAt: serverTimestamp(),
            });
          } catch {
            try {
              await setDoc(doc(db, `users/${uid}/links`, encLink.id), sanitizedLink);
            } catch (linkErr) {
              logFirestoreError(linkErr, OperationType.UPDATE, `users/${uid}/links/${encLink.id}`);
            }
          }
        }
      }

      showToast(displayCat.isPrivate ? 'Private category updated!' : 'Category updated!');
      setEditingCategory(null);
      return true;
    } else {
      const newCatId = `cat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const uniqueSlug = generateUniqueCategorySlug(
        catData.name || 'Category',
        categories.map((c) => c.slug)
      );

      let encoded: Awaited<ReturnType<typeof encodeCategoryForStorageAsync>>;
      try {
        encoded = await encodeCategoryForStorageAsync(
          {
            ...catData,
            slug: uniqueSlug,
            id: newCatId,
          },
          uid
        );
      } catch (err) {
        playRetroBeep();
        showToast(err instanceof Error ? err.message : 'Could not secure private category.', 'error');
        return false;
      }

      const payload = sanitizeCategoryCreate(
        {
          ...catData,
          id: newCatId,
          name: encoded.name,
          slug: encoded.slug,
          description: encoded.description,
          isPrivate: encoded.isPrivate,
          privateVaultMeta: encoded.privateVaultMeta,
          isDefault: false,
        },
        uid,
        categories.length
      );

      const displayCat: Category = {
        ...decodeCategoryFromStorage(
          {
            ...payload,
            createdAt: Date.now(),
          },
          uid
        ),
        name: encoded.name,
      };

      pendingCategoryIdsRef.current.add(payload.id);
      setCategories((prev) => {
        const next = [...prev, displayCat];
        saveCachedCategories(uid, next);
        return next;
      });

      if (!isE2ESession) {
        const catPath = `users/${uid}/categories/${payload.id}`;
        const createCategoryDoc = async () => {
          const parentReady = await ensureUserDocumentExists(uid);
          if (!parentReady) {
            throw new Error('Parent user vault profile could not be initialized.');
          }
          await setDoc(doc(db, `users/${uid}/categories`, payload.id), payload);
        };

        try {
          await createCategoryDoc();
        } catch {
          try {
            await auth.currentUser?.getIdToken(true);
            await createCategoryDoc();
          } catch (finalErr) {
            pendingCategoryIdsRef.current.delete(payload.id);
            setCategories((prev) => {
              const rolledBack = prev.filter((c) => c.id !== payload.id);
              saveCachedCategories(uid, rolledBack);
              return rolledBack;
            });
            logFirestoreError(finalErr, OperationType.CREATE, catPath);
            playRetroBeep();
            showToast(
              'Could not save new category to cloud vault. Please verify your session and try again.',
              'error'
            );
            return false;
          }
        }
      }

      if (displayCat.isPrivate) {
        // Keep newly created private category locked so entering it always requires its password
        clearActiveCategoryDek(uid, displayCat.slug);
        setUnlockedPrivateSlugs((prev) => {
          if (!prev.has(displayCat.slug)) return prev;
          const next = new Set(prev);
          next.delete(displayCat.slug);
          return next;
        });
        setPrivateUnlockVersion((v) => v + 1);
        showToast('Private category created! Enter your password to open it.');
      } else {
        showToast('Category created!');
      }
      return true;
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    if (!userProfile) return;
    if (categories.length <= 1) {
      playRetroBeep();
      showToast('Keep at least 1 category!');
      return;
    }
    playRetroClick();
    const uid = userProfile.uid;
    const prevCategoriesSnapshot = categories;
    const prevLinksSnapshot = links;
    const fallbackSlug = categories.find((c) => c.id !== cat.id)?.slug || 'general';

    pendingCategoryIdsRef.current.delete(cat.id);
    deletedCategoryIdsRef.current.add(cat.id);
    try {
      localStorage.setItem(`linkhub_cats_seeded_${uid}`, 'true');
    } catch {
      // Ignore storage quota errors
    }

    setCategories((prev) => {
      const next = prev.filter((c) => c.id !== cat.id);
      saveCachedCategories(uid, next);
      return next;
    });
    setLinks((prev) => {
      const next = prev.map((l) =>
        l.categorySlug === cat.slug ? { ...l, categorySlug: fallbackSlug } : l
      );
      saveCachedLinks(uid, next);
      return next;
    });

    if (activeCategory === cat.slug) {
      setActiveCategory('all');
    }

    if (isE2ESession) {
      showToast('Category deleted!');
      return;
    }

    try {
      // Delete category document directly so unrelated link migration issues can never roll back deletion
      await deleteDoc(doc(db, `users/${uid}/categories`, cat.id));
      showToast('Category deleted!');
    } catch (error) {
      deletedCategoryIdsRef.current.delete(cat.id);
      setCategories(prevCategoriesSnapshot);
      saveCachedCategories(uid, prevCategoriesSnapshot);
      setLinks(prevLinksSnapshot);
      saveCachedLinks(uid, prevLinksSnapshot);
      logFirestoreError(error, OperationType.DELETE, `users/${uid}/categories/${cat.id}`);
      showToast('Could not delete category. Please try again.', 'error');
      return;
    }

    // Reassign links that belonged to the deleted category to the fallback category
    const affectedLinks = prevLinksSnapshot.filter((l) => l.categorySlug === cat.slug);
    if (affectedLinks.length > 0) {
      const CHUNK_SIZE = 400;
      for (let i = 0; i < affectedLinks.length; i += CHUNK_SIZE) {
        const chunk = affectedLinks.slice(i, i + CHUNK_SIZE);
        const batch = writeBatch(db);
        chunk.forEach((l) => {
          batch.update(doc(db, `users/${uid}/links`, l.id), {
            categorySlug: fallbackSlug,
            updatedAt: serverTimestamp(),
          });
        });
        try {
          await batch.commit();
        } catch (error) {
          logFirestoreError(error, OperationType.UPDATE, `users/${uid}/links`);
        }
      }
    }
  };

  const handleReorderCategories = async (fromIndex: number, toIndex: number) => {
    if (!userProfile) return;
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= categories.length ||
      toIndex >= categories.length
    ) {
      return;
    }
    playRetroClick();
    const uid = userProfile.uid;

    const next = [...categories];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    const reordered = next.map((c, idx) => ({ ...c, order: idx }));
    setCategories(reordered);
    saveCachedCategories(uid, reordered);

    if (!isE2ESession) {
      await ensureUserDocumentExists(uid);
      const batch = writeBatch(db);
      reordered.forEach((cat, idx) => {
        batch.update(doc(db, `users/${uid}/categories`, cat.id), {
          order: idx,
          updatedAt: serverTimestamp(),
        });
      });
      try {
        await batch.commit();
      } catch (error) {
        logFirestoreError(error, OperationType.UPDATE, `users/${uid}/categories`);
      }
    }
  };

  const handleSaveSharedCategoryLinks = useCallback(
    async (
      sharedLinks: Array<{
        title: string;
        url: string;
        description?: string;
        tags?: string[];
      }>,
      targetCategorySlug: string,
      newCategoryMeta?: {
        name: string;
        slug: string;
        icon?: string;
        color?: string;
        description?: string;
      }
    ) => {
      const destCatName =
        newCategoryMeta?.name ||
        pendingSharedBundle?.categoryName ||
        categories.find((c) => c.slug === targetCategorySlug)?.name ||
        targetCategorySlug;

      // If the user is not logged in yet, queue their selected links and prompt them to sign in
      if (!userProfile) {
        savePendingSharedImport({
          chosenLinks: sharedLinks,
          targetCategorySlug,
          newCategoryMeta,
          bundleName: destCatName,
          savedAt: Date.now(),
        });
        setPendingSharedSummary({
          categoryName: destCatName,
          linkCount: sharedLinks.length,
        });
        showToast(
          `${sharedLinks.length} link${sharedLinks.length === 1 ? '' : 's'} queued — login to save!`
        );
        return;
      }

      const uid = userProfile.uid;
      let destinationSlug = targetCategorySlug;

      let createdCategoryPayload: ReturnType<typeof sanitizeCategoryCreate> | null = null;
      if (newCategoryMeta && !categories.some((c) => c.slug === newCategoryMeta.slug)) {
        const uniqueSlug = generateUniqueCategorySlug(
          newCategoryMeta.name || newCategoryMeta.slug,
          categories.map((c) => c.slug)
        );
        createdCategoryPayload = sanitizeCategoryCreate(
          {
            id: `cat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: newCategoryMeta.name,
            slug: uniqueSlug,
            icon: newCategoryMeta.icon || 'Sparkles',
            color: newCategoryMeta.color || '#ff9000',
            description: newCategoryMeta.description || 'Shared category collection',
            isDefault: false,
          },
          uid,
          categories.length
        );
        destinationSlug = createdCategoryPayload.slug;
        pendingCategoryIdsRef.current.add(createdCategoryPayload.id);
        setCategories((prev) => {
          const next = [
            ...prev,
            {
              ...createdCategoryPayload!,
              createdAt: Date.now(),
            },
          ];
          saveCachedCategories(uid, next);
          return next;
        });
      }

      const now = Date.now();
      const newItems: LinkItem[] = sharedLinks.map((item, idx) => {
        const payload = sanitizeLinkCreate(
          {
            id: `link-shared-${now}-${idx}`,
            title: item.title,
            url: item.url,
            description: item.description || '',
            categorySlug: destinationSlug,
            tags: item.tags && item.tags.length > 0 ? item.tags : ['shared'],
            isFavorite: false,
            clickCount: 0,
          },
          uid
        );
        return {
          ...payload,
          createdAt: now + idx,
          updatedAt: now + idx,
        };
      });

      setLinks((prev) => {
        const next = [...newItems, ...prev];
        saveCachedLinks(uid, next);
        return next;
      });
      setActiveCategory(destinationSlug);

      if (!isE2ESession) {
        await ensureUserDocumentExists(uid);
        const batch = writeBatch(db);
        if (createdCategoryPayload) {
          batch.set(
            doc(db, `users/${uid}/categories`, createdCategoryPayload.id),
            createdCategoryPayload
          );
        }
        newItems.forEach((item) => {
          const payload = sanitizeLinkCreate(item, uid);
          batch.set(doc(db, `users/${uid}/links`, payload.id), payload);
        });
        try {
          await batch.commit();
        } catch (error) {
          logFirestoreError(error, OperationType.WRITE, `users/${uid}/shared-import`);
        }
      }

      setPendingSharedBundle(null);
      setPendingSharedSummary(null);
      showToast(`Saved ${newItems.length} shared link${newItems.length === 1 ? '' : 's'}!`);
    },
    [
      userProfile,
      categories,
      pendingSharedBundle,
      isE2ESession,
      saveCachedLinks,
      saveCachedCategories,
      ensureUserDocumentExists,
      showToast,
    ]
  );

  // Automatically import any pre-login selected shared links once the user logs in
  useEffect(() => {
    if (!authReady || !userProfile) return;
    const pending = consumePendingSharedImport();
    if (pending && pending.chosenLinks.length > 0) {
      handleSaveSharedCategoryLinks(
        pending.chosenLinks,
        pending.targetCategorySlug,
        pending.newCategoryMeta
      );
    }
  }, [authReady, userProfile, handleSaveSharedCategoryLinks]);

  // Lock and PBKDF2 PIN / Recovery verification operations
  const handleLockVault = () => {
    playRetroLock();
    stopSantaFlyby();
    clearAllActiveCategoryDeks();
    setIsLocked(true);
    setUnlockedPrivateSlugs(new Set());
    setPrivateUnlockVersion((v) => v + 1);
    if (privateCategorySlugs.has(activeCategory)) {
      setActiveCategory('all');
    }
    showToast('Vault locked!');
  };

  const handleSavePin = async (
    newPin: string | null,
    recovery?: { securityQuestion: string; securityAnswerPlain: string }
  ) => {
    if (!userProfile) return;
    const uid = userProfile.uid;
    const cleanPin = sanitizePin(newPin);
    const verifier = cleanPin.length === 6 ? await createSecretVerifier(cleanPin, 'vault-pin') : '';

    let nextQuestion = userProfile.securityQuestion;
    let nextAnswerHash = userProfile.securityAnswerHash;

    if (recovery) {
      if (recovery.securityQuestion.trim().length > 0) {
        nextQuestion = recovery.securityQuestion.trim();
      }
      if (recovery.securityAnswerPlain.trim().length > 0) {
        nextAnswerHash = await createSecretVerifier(
          recovery.securityAnswerPlain.trim().toLowerCase(),
          'security-answer'
        );
      }
    }

    const nextProfileState: UserProfile = {
      ...userProfile,
      pin: '',
      pinVerifier: verifier,
      vaultVersion: 2,
      ...(nextQuestion !== undefined ? { securityQuestion: nextQuestion } : {}),
      ...(nextAnswerHash !== undefined ? { securityAnswerHash: nextAnswerHash } : {}),
    };

    saveProfileExtras(uid, nextProfileState);
    setUserProfile(nextProfileState);

    if (!isE2ESession) {
      try {
        await updateDoc(doc(db, 'users', uid), {
          pin: '',
          pinVerifier: verifier,
          vaultVersion: 2,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        console.warn('Could not sync PIN verifier to Firestore:', error);
      }

      if (recovery && (nextQuestion || nextAnswerHash)) {
        const prefRef = doc(db, `users/${uid}/preferences`, 'default');
        const prefPatch = sanitizePreferencesUpdate({
          ...(nextQuestion ? { securityQuestion: nextQuestion } : {}),
          ...(nextAnswerHash ? { securityAnswerHash: nextAnswerHash } : {}),
        });
        try {
          await updateDoc(prefRef, prefPatch);
        } catch {
          try {
            await setDoc(prefRef, sanitizePreferencesCreate(uid, nextProfileState));
          } catch {}
        }
      }
    }

    if (cleanPin.length === 6) {
      showToast('Security PIN & recovery question saved!');
    } else {
      showToast('Security PIN removed!');
    }
  };

  const handleVerifyVaultPin = useCallback(
    async (candidatePin: string): Promise<boolean> => {
      if (!userProfile) return false;
      if (userProfile.pinVerifier) {
        return verifySecretVerifier(candidatePin, userProfile.pinVerifier, 'vault-pin');
      }
      if (userProfile.pin && userProfile.pin.length === 6) {
        const matched = candidatePin === userProfile.pin;
        if (matched) {
          // Silently upgrade legacy v1 plaintext PIN to v2 PBKDF2 verifier on first successful unlock
          const upgradedVerifier = await createSecretVerifier(candidatePin, 'vault-pin');
          setUserProfile((prev) =>
            prev ? { ...prev, pin: '', pinVerifier: upgradedVerifier, vaultVersion: 2 } : prev
          );
          if (!isE2ESession) {
            updateDoc(doc(db, 'users', userProfile.uid), {
              pin: '',
              pinVerifier: upgradedVerifier,
              vaultVersion: 2,
              updatedAt: serverTimestamp(),
            }).catch(() => {});
          }
        }
        return matched;
      }
      return false;
    },
    [userProfile, isE2ESession]
  );

  const handleVerifySecurityAnswer = useCallback(
    async (answer: string): Promise<boolean> => {
      if (!userProfile?.securityAnswerHash) return false;
      const normalized = answer.trim().toLowerCase();
      if (!normalized) return false;
      return verifySecretVerifier(normalized, userProfile.securityAnswerHash, 'security-answer');
    },
    [userProfile?.securityAnswerHash]
  );

  const handleReauthenticateRecovery = useCallback(
    async (password?: string): Promise<boolean> => {
      if (isE2ESession || !auth.currentUser) return false;
      const providers = auth.currentUser.providerData.map((p) => p.providerId);
      try {
        if (providers.includes('google.com')) {
          await reauthenticateWithPopup(auth.currentUser, googleProvider);
          return true;
        }
        if (providers.includes('password') && password && auth.currentUser.email) {
          const cred = EmailAuthProvider.credential(auth.currentUser.email, password);
          await reauthenticateWithCredential(auth.currentUser, cred);
          return true;
        }
      } catch (err) {
        console.warn('Re-authentication failed:', err);
        return false;
      }
      return false;
    },
    [isE2ESession]
  );

  // Sign out handler
  const handleSignOut = async () => {
    playRetroClick();
    clearAllActiveCategoryDeks();
    setUnlockedPrivateSlugs(new Set());
    setPrivateUnlockVersion(0);
    setPendingVerificationUser(null);
    setIsSettingsOpen(false);
    if (isE2ESession) {
      setIsE2ESession(false);
      setUserProfile(null);
      setLinks([]);
      setCategories(INITIAL_CATEGORIES);
      return;
    }
    try {
      await firebaseSignOut(auth);
      showToast('Signed out!');
    } catch (err) {
      console.error('Sign out error:', err);
    }
  };

  // Profile & Preferences update handler (syncs profile fields + /users/{uid}/preferences/default)
  const handleSaveProfile = async (
    updated: Partial<UserProfile> & { securityAnswerPlain?: string },
    options?: { silent?: boolean }
  ) => {
    if (!userProfile) return;
    const uid = userProfile.uid;

    const { securityAnswerPlain, ...cleanUpdated } = updated;
    let nextAnswerHash = userProfile.securityAnswerHash;
    if (typeof securityAnswerPlain === 'string' && securityAnswerPlain.trim().length > 0) {
      nextAnswerHash = await createSecretVerifier(
        securityAnswerPlain.trim().toLowerCase(),
        'security-answer'
      );
    }

    if (cleanUpdated.soundEnabled !== undefined) {
      setSoundEnabled(cleanUpdated.soundEnabled !== false);
    }

    const nextDisplayName = (
      cleanUpdated.displayName ||
      userProfile.displayName ||
      'LINKHUB User'
    ).slice(0, 100);
    const nextEmail = (cleanUpdated.email || userProfile.email || 'user@linkhub.cloud').slice(0, 254);
    const nextPhoto = cleanUpdated.photoURL !== undefined ? cleanUpdated.photoURL : userProfile.photoURL ?? '';

    const nextProfileState: UserProfile = {
      ...userProfile,
      ...cleanUpdated,
      displayName: nextDisplayName,
      email: nextEmail,
      photoURL: nextPhoto,
      securityAnswerHash: nextAnswerHash,
    };
    saveProfileExtras(uid, nextProfileState);
    setUserProfile(nextProfileState);
    if (!options?.silent) {
      showToast('Settings saved!');
    }

    if (!isE2ESession) {
      try {
        await ensureUserDocumentExists(uid);

        if (
          cleanUpdated.displayName !== undefined ||
          cleanUpdated.email !== undefined ||
          cleanUpdated.photoURL !== undefined
        ) {
          const safePhoto =
            typeof nextPhoto === 'string' && nextPhoto.length <= 65536
              ? nextPhoto
              : userProfile.photoURL || '';
          const firestorePatch: Record<string, unknown> = {
            displayName: nextDisplayName,
            email: nextEmail,
            photoURL: safePhoto,
            updatedAt: serverTimestamp(),
          };
          try {
            await updateDoc(doc(db, 'users', uid), firestorePatch);
          } catch {
            await setDoc(
              doc(db, 'users', uid),
              sanitizeUserProfileCreate({
                uid,
                email: nextEmail,
                displayName: nextDisplayName,
                photoURL: safePhoto,
                pin: userProfile.pin,
                pinVerifier: userProfile.pinVerifier,
                vaultVersion: userProfile.vaultVersion ?? 2,
              })
            );
          }

          if (auth.currentUser) {
            const authPatch: { displayName?: string; photoURL?: string } = {};
            if (cleanUpdated.displayName !== undefined) {
              authPatch.displayName = nextDisplayName;
            }
            if (
              cleanUpdated.photoURL !== undefined &&
              (safePhoto === '' || /^https?:\/\//i.test(safePhoto))
            ) {
              authPatch.photoURL = safePhoto;
            }
            if (Object.keys(authPatch).length > 0) {
              updateProfile(auth.currentUser, authPatch).catch(() => {});
            }
          }
        }

        const hasPreferenceChange =
          cleanUpdated.firstName !== undefined ||
          cleanUpdated.lastName !== undefined ||
          cleanUpdated.countryCode !== undefined ||
          cleanUpdated.autoLockMinutes !== undefined ||
          cleanUpdated.soundEnabled !== undefined ||
          cleanUpdated.confettiEnabled !== undefined ||
          cleanUpdated.winterSnowEnabled !== undefined ||
          cleanUpdated.winterSnowIntensity !== undefined ||
          cleanUpdated.sortOption !== undefined ||
          cleanUpdated.securityQuestion !== undefined ||
          Boolean(securityAnswerPlain);

        if (hasPreferenceChange) {
          const prefRef = doc(db, `users/${uid}/preferences`, 'default');
          const prefPatch = sanitizePreferencesUpdate({
            ...cleanUpdated,
            ...(nextAnswerHash ? { securityAnswerHash: nextAnswerHash } : {}),
          });
          try {
            await updateDoc(prefRef, prefPatch);
          } catch {
            await setDoc(prefRef, sanitizePreferencesCreate(uid, nextProfileState));
          }
        }
      } catch (err) {
        logFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    }
  };

  const handleSortChange = (nextSort: SortOption) => {
    setSortOption(nextSort);
    if (userProfile) {
      void handleSaveProfile({ sortOption: nextSort }, { silent: true });
    }
  };

  const handleChangeProfilePhoto = async (nextPhotoUrl: string) => {
    await handleSaveProfile({ photoURL: nextPhotoUrl });
  };

  // Import operations synced to Firestore
  const handleImportComplete = async (
    importedLinks: LinkItem[],
    importedCategories?: Category[]
  ) => {
    if (!userProfile) return;
    const uid = userProfile.uid;

    const existingUrls = new Set(links.map((l) => l.url));
    const importNow = Date.now();
    const newItems: LinkItem[] = importedLinks
      .filter((l) => !existingUrls.has(l.url))
      .slice(0, 100)
      .map((item, idx) => {
        const payload = sanitizeLinkCreate(
          {
            ...item,
            id: item.id || `link-imp-${importNow}-${idx}`,
          },
          uid
        );
        return {
          ...payload,
          createdAt: typeof item.createdAt === 'number' && item.createdAt > 0 ? item.createdAt : importNow + idx,
          updatedAt: typeof item.updatedAt === 'number' && item.updatedAt > 0 ? item.updatedAt : importNow + idx,
        };
      });

    const existingSlugs = new Set(categories.map((c) => c.slug));
    const newCats = (importedCategories || [])
      .filter((c) => !existingSlugs.has(c.slug))
      .slice(0, 20)
      .map((c, idx) => ({
        ...c,
        id: c.id || `cat-imp-${Date.now()}-${idx}`,
        createdAt: typeof c.createdAt === 'number' ? c.createdAt : Date.now(),
      }));

    newCats.forEach((c) => pendingCategoryIdsRef.current.add(c.id));
    setCategories((prev) => {
      const next = [...prev, ...newCats];
      saveCachedCategories(uid, next);
      return next;
    });
    setLinks((prev) => {
      const next = [...newItems, ...prev];
      saveCachedLinks(uid, next);
      return next;
    });

    if (!isE2ESession) {
      await ensureUserDocumentExists(uid);
      const batch = writeBatch(db);
      newCats.forEach((cat, idx) => {
        const payload = sanitizeCategoryCreate(cat, uid, categories.length + idx);
        batch.set(doc(db, `users/${uid}/categories`, payload.id), payload);
      });
      newItems.forEach((item) => {
        const payload = sanitizeLinkCreate(item, uid);
        batch.set(doc(db, `users/${uid}/links`, payload.id), payload);
      });
      try {
        await batch.commit();
      } catch (error) {
        logFirestoreError(error, OperationType.WRITE, `users/${uid}/import`);
      }
    }

    try {
      confetti({
        particleCount: 60,
        spread: 80,
        origin: { y: 0.7 },
        colors: ['#ff9000', '#ffa31a', '#ffffff'],
      });
    } catch {}

    showToast(`Imported ${newItems.length} link${newItems.length === 1 ? '' : 's'}!`);
  };

  // 1. Auth Initialization Screen
  if (!authReady) {
    return (
      <div className="min-h-[100dvh] bg-[#0b0b0b] text-white flex flex-col items-center justify-center p-6 gap-4">
        <LinkHubLogo size="lg" />
        <div
          className="flex items-center gap-2.5 text-xs text-zinc-300 font-title font-bold tracking-wider"
          style={{ fontFamily: '"Bricolage Grotesque", sans-serif' }}
        >
          <div className="w-4 h-4 rounded-full border-2 border-[#ff9000] border-t-transparent animate-spin" />
          <span>LOADING VAULT...</span>
        </div>
      </div>
    );
  }

  // 2. Mandatory Verified Email Link Gate before Vault Hydration
  if ((pendingVerificationUser || e2ePendingVerifyEmail) && !userProfile && !isE2ESession) {
    const verificationEmail = pendingVerificationUser?.email || e2ePendingVerifyEmail || '';

    return (
      <>
        <EmailVerificationScreen
          email={verificationEmail}
          onRefreshVerification={async (silent = false) => {
            if (e2ePendingVerifyEmail && !pendingVerificationUser) {
              if (!e2eEmailVerifiedRef.current) {
                if (!silent) {
                  showToast('Email not verified yet — check your inbox.', 'warning');
                }
                return false;
              }
              setE2ePendingVerifyEmail(null);
              setIsE2ESession(true);
              setUserProfile({
                uid: 'e2e_verified_link_user',
                email: verificationEmail,
                emailVerified: true,
                displayName: verificationEmail.split('@')[0] || 'LinkHub User',
                photoURL: '',
                pin: '',
                pinVerifier: '',
                vaultVersion: 2,
              });
              setCategories(INITIAL_CATEGORIES);
              setLinks(INITIAL_LINKS);
              showToast('Email verified! Welcome to LINKHUB.', 'success');
              return true;
            }

            if (!pendingVerificationUser) return false;
            try {
              await reload(pendingVerificationUser);
              if (auth.currentUser?.emailVerified) {
                await auth.currentUser.getIdToken(true);
                await hydrateVerifiedFirebaseUser(auth.currentUser);
                showToast('Email verified! Welcome to LINKHUB.', 'success');
                return true;
              }
              if (!silent) {
                showToast('Email not verified yet — check your inbox.', 'warning');
              }
              return false;
            } catch {
              if (!silent) {
                showToast('Could not refresh verification status.', 'error');
              }
              return false;
            }
          }}
          onResendEmail={async () => {
            if (e2ePendingVerifyEmail && !pendingVerificationUser) {
              e2eEmailVerifiedRef.current = true;
              return;
            }
            if (!pendingVerificationUser) return;
            await sendEmailVerification(pendingVerificationUser);
          }}
          onSignOut={async () => {
            if (e2ePendingVerifyEmail && !pendingVerificationUser) {
              e2eEmailVerifiedRef.current = false;
              setE2ePendingVerifyEmail(null);
              return;
            }
            if (pendingVerificationUser && !pendingVerificationUser.emailVerified) {
              try {
                await deleteUser(pendingVerificationUser);
              } catch {
                // Fall back to standard signOut if recent login expired
              }
            }
            await handleSignOut();
          }}
          onShowToast={showToast}
        />

        <Toast
          toast={toast}
          onDismiss={dismissToast}
          onPause={pauseToast}
          onResume={resumeToast}
        />
      </>
    );
  }

  // 3. Mandatory Login Landing Page when Unauthenticated (with Pre-Login Shared QR Preview Support)
  if (!userProfile) {
    return (
      <>
        <LoginPage
          onOpenScanQr={() => setIsScanQrOpen(true)}
          pendingSharedSummary={pendingSharedSummary}
          onShowToast={showToast}
        />

        {isScanQrOpen && (
          <Suspense fallback={null}>
            <ScanQrModal
              isOpen={isScanQrOpen}
              onClose={() => {
                setIsScanQrOpen(false);
                setPendingShareToken(null);
              }}
              categories={categories}
              links={links}
              activeCategorySlug={activeCategory}
              initialBundle={pendingSharedBundle}
              initialShareToken={pendingShareToken}
              isAuthenticated={false}
              onSaveSharedCategoryLinks={handleSaveSharedCategoryLinks}
            />
          </Suspense>
        )}

        <Toast
          toast={toast}
          onDismiss={dismissToast}
          onPause={pauseToast}
          onResume={resumeToast}
        />
      </>
    );
  }

  // 4. Session PIN Lock Screen when Locked
  if (isLocked) {
    const providerIds = auth.currentUser?.providerData.map((p) => p.providerId) || [];
    const unlockAndCelebrate = () => {
      setIsSettingsOpen(false);
      setIsLocked(false);
      if (winterEffectsEnabled) {
        replaySantaFlyby();
      }
    };
    return (
      <>
        <LockedScreen
          onUnlock={unlockAndCelebrate}
          hasPin={Boolean(userProfile.pinVerifier || userProfile.pin)}
          onVerifyPin={handleVerifyVaultPin}
          userName={userProfile.displayName}
          securityQuestion={userProfile.securityQuestion}
          hasSecurityAnswer={Boolean(userProfile.securityAnswerHash)}
          onVerifySecurityAnswer={handleVerifySecurityAnswer}
          onReauthenticateRecovery={isE2ESession ? undefined : handleReauthenticateRecovery}
          canReauthenticatePassword={providerIds.includes('password')}
          canReauthenticateGoogle={providerIds.includes('google.com')}
          onResetPin={async (newPin, recovery) => {
            await handleSavePin(newPin, recovery);
            unlockAndCelebrate();
          }}
          onShowToast={showToast}
        />

        <Toast
          toast={toast}
          onDismiss={dismissToast}
          onPause={pauseToast}
          onResume={resumeToast}
        />
      </>
    );
  }

  // 4. Authenticated Production Cloud Vault Dashboard & Profile Settings
  return (
    <div className="min-h-[100dvh] vault-ambient-bg text-zinc-900 dark:text-white flex flex-col font-sans transition-colors relative overflow-x-clip">
      {/* Two-Column Black & Yellow Vault Shell */}
      <div className="relative z-10 flex min-h-[100dvh] w-full">
        {/* Persistent Collapsible Left Sidebar (Desktop) & Slide-Over Drawer (Tablet/Mobile) */}
        <Sidebar
          categories={categories}
          links={searchableLinks}
          subfoldersByCategory={subfoldersByCategory}
          activeCategory={activeCategory}
          activeTag={activeTag}
          activeNavSection={activeNavSection}
          isSettingsOpen={isSettingsOpen}
          categoryCounts={categoryCounts}
          totalLinksCount={publicLinks.length}
          starredCount={starredCount}
          unlockedPrivateSlugs={unlockedPrivateSlugs}
          hasPin={Boolean(userProfile.pinVerifier || userProfile.pin)}
          user={userProfile}
          isCollapsed={isSidebarCollapsed}
          sidebarWidth={sidebarWidth}
          onSetCollapsed={handleSetSidebarCollapsed}
          onResizeWidth={handleSidebarWidthChange}
          onToggleCollapse={handleToggleSidebarCollapsed}
          isMobileOpen={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
          onSelectNavSection={handleSelectNavSection}
          onSelectCategory={handleSelectCategoryWithGate}
          onSelectSubfolder={handleSelectSubfolder}
          onOpenLink={handleOpenLink}
          onNewCategory={() => {
            setEditingCategory(null);
            setIsCategoryModalOpen(true);
          }}
          onEditCategory={(cat) => {
            if (cat.isPrivate && !unlockedPrivateSlugs.has(cat.slug)) {
              setPendingPrivateUnlock({ category: cat, action: 'edit' });
              return;
            }
            setEditingCategory(cat);
            setIsCategoryModalOpen(true);
          }}
          onDeleteCategory={(cat) => {
            if (cat.isPrivate && !unlockedPrivateSlugs.has(cat.slug)) {
              setPendingPrivateUnlock({ category: cat, action: 'delete' });
              return;
            }
            handleDeleteCategory(cat);
          }}
          onShareCategoryQr={(cat) => {
            if (cat.isPrivate && !unlockedPrivateSlugs.has(cat.slug)) {
              setPendingPrivateUnlock({ category: cat, action: 'share' });
              return;
            }
            setShareCategorySlug(cat.slug);
            setIsShareCategoryQrOpen(true);
          }}
          onAddLinkInCategory={(categorySlug) => {
            setActiveCategory(categorySlug);
            setEditingLink(null);
            setIsAddModalOpen(true);
          }}
          onLockVault={handleLockVault}
          onSetPin={() => setIsPinModalOpen(true)}
          onOpenSettings={() => setIsSettingsOpen((prev) => !prev)}
          onChangePhoto={handleChangeProfilePhoto}
          onSignOut={handleSignOut}
          onShowToast={showToast}
        />

        {/* Right Workspace Column (Desktop & Tablet md+ — Preserved Unchanged) */}
        <div className="hidden md:flex flex-1 min-w-0 flex-col">
          {/* Sleek Workspace Top Bar */}
          <Navbar
            onAddLink={() => {
              setEditingLink(null);
              setIsAddModalOpen(true);
            }}
            onLockVault={handleLockVault}
            onSetPin={() => setIsPinModalOpen(true)}
            onImport={() => setIsImportOpen(true)}
            onExport={() => setIsExportOpen(true)}
            onScanQr={() => setIsScanQrOpen(true)}
            onShareCategoryQr={() => {
              setShareCategorySlug(
                activeCategory !== 'all' && activeCategory !== 'starred'
                  ? activeCategory
                  : categories[0]?.slug || ''
              );
              setIsShareCategoryQrOpen(true);
            }}
            onOpenCommandSearch={() => setIsCommandSearchOpen(true)}
            onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            hasPin={Boolean(userProfile.pinVerifier || userProfile.pin)}
            user={userProfile}
            onOpenSettings={() => setIsSettingsOpen((prev) => !prev)}
            onChangePhoto={handleChangeProfilePhoto}
            onSignOut={handleSignOut}
            onShowToast={showToast}
            searchInputRef={searchInputRef}
            links={searchableLinks}
            categories={categories}
            onOpenLink={handleOpenLink}
            onSelectCategory={(slug) => {
              setIsSettingsOpen(false);
              handleSelectCategoryWithGate(slug);
            }}
            onSelectTag={(tag) => {
              setIsSettingsOpen(false);
              handleTagClick(tag);
            }}
            notifications={notificationFeed.items}
            unreadNotificationCount={notificationFeed.unreadCount}
            readNotificationIds={notificationFeed.readSet}
            notificationNowMs={notificationNowMs}
            onRefreshNotificationClock={handleRefreshNotificationClock}
            onMarkNotificationRead={handleMarkNotificationRead}
            onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
            onDismissNotification={handleDismissNotification}
            onClearAllNotifications={handleClearAllNotifications}
          />

          {/* Main Vault Dashboard (Always Visible — Settings Opens as a Modal Overlay) */}
          <main className="max-w-[1380px] mx-auto px-3.5 sm:px-6 lg:px-8 pt-3 pb-24 md:pt-7 md:pb-10 w-full flex-1 flex flex-col gap-3.5 md:gap-5 relative z-10">
              {/* Desktop Dashboard Header Row (md+ Only — Small Screen Preserves Classic Mobile Layout) */}
              <div className="hidden md:flex flex-wrap items-center justify-between gap-4 py-1">
                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      aria-hidden="true"
                      className="text-[#ff9000] flex items-center justify-center shrink-0"
                    >
                      {dashboardHeaderInfo.iconType === 'category' ? (
                        <CategoryIcon name={dashboardHeaderInfo.categoryIcon} size={26} />
                      ) : dashboardHeaderInfo.iconType === 'starred' ? (
                        <HugeiconsIcon
                          icon={FavouriteIcon}
                          size={26}
                          strokeWidth={1.9}
                          className="[&_path]:fill-current"
                        />
                      ) : dashboardHeaderInfo.iconType === 'recent' ? (
                        <PiClockCounterClockwiseDuotone size={27} />
                      ) : dashboardHeaderInfo.iconType === 'all' ? (
                        <FolderOpen size={26} strokeWidth={2.15} />
                      ) : (
                        <HugeiconsIcon icon={Home08Icon} size={27} strokeWidth={1.9} />
                      )}
                    </span>

                    <h1 className="font-title font-extrabold text-[25px] sm:text-[28px] text-zinc-950 dark:text-white uppercase tracking-[0.03em] leading-none shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          playRetroClick();
                          handleSelectNavSection('dashboard');
                        }}
                        className="hover:text-[#d97706] dark:hover:text-[#ff9000] transition-colors cursor-pointer uppercase focus:outline-none"
                        title="Return to Dashboard"
                      >
                        Dashboard
                      </button>
                    </h1>

                    <span
                      aria-hidden="true"
                      className="font-title font-light text-[24px] sm:text-[26px] text-[#ff9000]/80 leading-none select-none shrink-0"
                    >
                      /
                    </span>

                    <span className="font-title font-bold text-[19px] sm:text-[21px] text-zinc-600 dark:text-zinc-300 uppercase tracking-[0.04em] leading-none truncate">
                      {dashboardHeaderInfo.breadcrumbLabel}
                    </span>

                    {activeTag && (
                      <>
                        <span
                          aria-hidden="true"
                          className="font-title font-light text-[20px] sm:text-[22px] text-zinc-400 dark:text-zinc-600 leading-none select-none shrink-0"
                        >
                          /
                        </span>
                        <span className="font-mono font-semibold text-[15px] sm:text-[16px] text-[#d97706] dark:text-[#ff9000] leading-none truncate">
                          #{activeTag}
                        </span>
                      </>
                    )}
                  </div>

                  <p className="text-[13.5px] text-zinc-600 dark:text-zinc-400 font-normal tracking-normal leading-snug mt-2 truncate">
                    {dashboardHeaderInfo.subtitle}
                  </p>
                </div>

                {/* Right: Segmented Grid/List Switcher + Sort Dropdown */}
                <div className="flex items-center gap-2.5 shrink-0">
                  <div
                    role="group"
                    aria-label="Bookmark view mode"
                    className="inline-flex items-center p-1 rounded-lg bg-white border border-zinc-200 dark:bg-[#131317] dark:border-white/[0.1] gap-0.5 shadow-xs dark:shadow-none"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        playRetroClick();
                        setViewMode('grid');
                      }}
                      aria-label="Grid view"
                      aria-pressed={viewMode === 'grid'}
                      title="Grid view"
                      className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                        viewMode === 'grid'
                          ? 'bg-[#ff9000]/18 text-[#d97706] border border-[#ff9000]/45 dark:bg-[#ff9000]/20 dark:text-[#ff9000]'
                          : 'text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white border border-transparent'
                      }`}
                    >
                      <PiSquaresFourDuotone size={17} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playRetroClick();
                        setViewMode('list');
                      }}
                      aria-label="List view"
                      aria-pressed={viewMode === 'list'}
                      title="List view"
                      className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                        viewMode === 'list'
                          ? 'bg-[#ff9000]/18 text-[#d97706] border border-[#ff9000]/45 dark:bg-[#ff9000]/20 dark:text-[#ff9000]'
                          : 'text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white border border-transparent'
                      }`}
                    >
                      <PiListBulletsDuotone size={17} />
                    </button>
                  </div>

                  <GlassSelect
                    size="md"
                    align="right"
                    ariaLabel="Sort bookmarks"
                    className="min-w-[116px]"
                    value={sortOption}
                    onChange={(val) => handleSortChange(val as SortOption)}
                    options={[
                      {
                        value: 'recent',
                        label: 'Newest',
                        icon: <PiClockDuotone size={14} />,
                      },
                      {
                        value: 'visits',
                        label: 'Popular',
                        icon: <PiFlameDuotone size={14} />,
                      },
                      {
                        value: 'oldest',
                        label: 'Oldest',
                        icon: <PiClockCounterClockwiseDuotone size={14} />,
                      },
                      {
                        value: 'alpha',
                        label: 'Title A–Z',
                        icon: <PiSortAscendingDuotone size={14} />,
                      },
                      {
                        value: 'alpha-desc',
                        label: 'Title Z–A',
                        icon: <PiSortDescendingDuotone size={14} />,
                      },
                    ]}
                  />
                </div>
              </div>

              {/* Clean Single-Row Category Filter Pills + More Toggle */}
              <CategoryPills
                categories={categories}
                activeCategory={activeCategory}
                onSelectCategory={handleSelectCategoryWithGate}
                onNewCategory={() => {
                  setEditingCategory(null);
                  setIsCategoryModalOpen(true);
                }}
                onEditCategory={(cat) => {
                  if (cat.isPrivate && !unlockedPrivateSlugs.has(cat.slug)) {
                    setPendingPrivateUnlock({ category: cat, action: 'edit' });
                    return;
                  }
                  setEditingCategory(cat);
                  setIsCategoryModalOpen(true);
                }}
                onDeleteCategory={(cat) => {
                  if (cat.isPrivate && !unlockedPrivateSlugs.has(cat.slug)) {
                    setPendingPrivateUnlock({ category: cat, action: 'delete' });
                    return;
                  }
                  handleDeleteCategory(cat);
                }}
                onReorderCategories={handleReorderCategories}
                onShareCategoryQr={(cat) => {
                  if (cat.isPrivate && !unlockedPrivateSlugs.has(cat.slug)) {
                    setPendingPrivateUnlock({ category: cat, action: 'share' });
                    return;
                  }
                  setShareCategorySlug(cat.slug);
                  setIsShareCategoryQrOpen(true);
                }}
                categoryCounts={categoryCounts}
                totalLinksCount={publicLinks.length}
                starredCount={starredCount}
                unlockedPrivateSlugs={unlockedPrivateSlugs}
              />

              {/* Mobile-Only Bookmarks Sub-bar (< md): Matches Reference Screenshot */}
              <div className="flex md:hidden flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-title text-[13px] font-semibold text-zinc-900 dark:text-zinc-200 whitespace-nowrap">
                    {paginationMeta.totalPages > 1
                      ? `${paginationMeta.rangeStart}–${paginationMeta.rangeEnd}`
                      : filteredLinks.length}{' '}
                    of{' '}
                    {privateCategorySlugs.has(activeCategory)
                      ? categoryCounts[activeCategory] || 0
                      : publicLinks.length}{' '}
                    bookmark
                    {(privateCategorySlugs.has(activeCategory)
                      ? categoryCounts[activeCategory] || 0
                      : publicLinks.length) === 1
                      ? ''
                      : 's'}
                  </span>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        playRetroClick();
                        setStarredOnly((prev) => !prev);
                      }}
                      aria-label={starredOnly ? 'Show all bookmarks' : 'Filter favorites only'}
                      aria-pressed={starredOnly}
                      title={starredOnly ? 'Showing favorites' : 'Filter favorites'}
                      className={`w-9.5 h-9.5 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                        starredOnly
                          ? 'bg-[#ff9000]/18 border-[#ff9000]/65 text-[#ff9000]'
                          : 'bg-white hover:bg-zinc-100 border-black/[0.1] dark:bg-[#141418] dark:hover:bg-[#1c1c22] dark:border-white/[0.12] text-[#ff9000]'
                      }`}
                    >
                      <HugeiconsIcon
                        icon={FavouriteIcon}
                        size={16}
                        strokeWidth={starredOnly ? 2 : 1.85}
                        className={starredOnly ? '[&_path]:fill-current' : ''}
                      />
                    </button>

                    <GlassSelect
                      size="sm"
                      align="right"
                      ariaLabel="Sort bookmarks"
                      className="min-w-[106px]"
                      buttonClassName="!h-9.5 !px-3 !rounded-xl !text-[12.5px] !bg-white dark:!bg-[#141418] !border-black/[0.1] dark:!border-white/[0.12]"
                      value={sortOption}
                      onChange={(val) => handleSortChange(val as SortOption)}
                      options={[
                        {
                          value: 'recent',
                          label: 'Newest',
                          icon: <PiClockDuotone size={14} />,
                        },
                        {
                          value: 'visits',
                          label: 'Popular',
                          icon: <PiFlameDuotone size={14} />,
                        },
                        {
                          value: 'oldest',
                          label: 'Oldest',
                          icon: <PiClockCounterClockwiseDuotone size={14} />,
                        },
                        {
                          value: 'alpha',
                          label: 'Title A–Z',
                          icon: <PiSortAscendingDuotone size={14} />,
                        },
                        {
                          value: 'alpha-desc',
                          label: 'Title Z–A',
                          icon: <PiSortDescendingDuotone size={14} />,
                        },
                      ]}
                    />

                    <button
                      type="button"
                      onClick={() => {
                        playRetroClick();
                        setEditingLink(null);
                        setIsAddModalOpen(true);
                      }}
                      aria-label="Add Bookmark"
                      className="h-9.5 px-3.5 rounded-xl bg-[#ff9000] hover:bg-[#ffa31a] active:scale-[0.98] text-black text-[12.5px] font-extrabold uppercase tracking-[0.04em] inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                    >
                      <BookmarkPlus size={15} strokeWidth={2.4} className="shrink-0" />
                      <span>ADD</span>
                    </button>
                  </div>
                </div>

                {(searchQuery ||
                  activeTag ||
                  starredOnly ||
                  (activeCategory !== 'all' &&
                    activeCategory !== 'starred' &&
                    privateCategorySlugs.has(activeCategory) &&
                    unlockedPrivateSlugs.has(activeCategory))) && (
                  <div className="flex items-center gap-2 flex-wrap text-xs">
                    {searchQuery && (
                      <Chip
                        size="sm"
                        variant="flat"
                        onClose={() => setSearchQuery('')}
                        className="glass-input text-[#ff9000] font-semibold"
                      >
                        Search: &quot;{searchQuery}&quot;
                      </Chip>
                    )}

                    {activeTag && (
                      <Chip
                        size="sm"
                        variant="flat"
                        onClose={() => setActiveTag(null)}
                        className="glass-input text-zinc-700 dark:text-zinc-300"
                      >
                        Tag: #{activeTag}
                      </Chip>
                    )}

                    {starredOnly && (
                      <Chip
                        size="sm"
                        variant="flat"
                        onClose={() => setStarredOnly(false)}
                        className="bg-[#ff9000]/20 text-[#d97706] dark:text-[#ff9000] border border-[#ff9000]/40 font-semibold"
                      >
                        Favorites Only
                      </Chip>
                    )}

                    {activeCategory !== 'all' &&
                      activeCategory !== 'starred' &&
                      privateCategorySlugs.has(activeCategory) &&
                      unlockedPrivateSlugs.has(activeCategory) && (
                        <button
                          type="button"
                          onClick={() => handleLockPrivateCategory(activeCategory)}
                          title="Lock Private Category"
                          aria-label="Lock Private Category"
                          className="h-7 px-2.5 rounded-lg inline-flex items-center gap-1.5 border glass-input text-[11px] text-zinc-700 dark:text-zinc-300 hover:text-[#ff9000] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors cursor-pointer shrink-0"
                        >
                          <PiLockKeyOpenFill size={13} />
                          <span>Lock Category</span>
                        </button>
                      )}

                    {(searchQuery || activeTag || starredOnly) && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setActiveTag(null);
                          setStarredOnly(false);
                          setActiveCategory('all');
                          setActiveNavSection('dashboard');
                        }}
                        className="text-[11px] text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white underline ml-1 cursor-pointer"
                      >
                        Reset filters
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Desktop Results Count & Active Filter Chips Row (md+) */}
              <div className="hidden md:flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-zinc-600 dark:text-zinc-400">
                    Showing{' '}
                    <span className="font-title font-semibold text-zinc-900 dark:text-zinc-200">
                      {paginationMeta.totalPages > 1
                        ? `${paginationMeta.rangeStart}–${paginationMeta.rangeEnd}`
                        : filteredLinks.length}
                    </span>{' '}
                    of{' '}
                    <span className="font-title font-semibold text-zinc-900 dark:text-zinc-200">
                      {privateCategorySlugs.has(activeCategory)
                        ? categoryCounts[activeCategory] || 0
                        : publicLinks.length}
                    </span>{' '}
                    bookmark
                    {(privateCategorySlugs.has(activeCategory)
                      ? categoryCounts[activeCategory] || 0
                      : publicLinks.length) === 1
                      ? ''
                      : 's'}
                  </span>

                  {searchQuery && (
                    <Chip
                      size="sm"
                      variant="flat"
                      onClose={() => setSearchQuery('')}
                      className="glass-input text-[#d97706] dark:text-[#ff9000] font-semibold"
                    >
                      Search: &quot;{searchQuery}&quot;
                    </Chip>
                  )}

                  {activeTag && (
                    <Chip
                      size="sm"
                      variant="flat"
                      onClose={() => setActiveTag(null)}
                      className="glass-input text-zinc-700 dark:text-zinc-300"
                    >
                      Tag: #{activeTag}
                    </Chip>
                  )}

                  {starredOnly && (
                    <Chip
                      size="sm"
                      variant="flat"
                      onClose={() => setStarredOnly(false)}
                      className="bg-[#ff9000]/20 text-[#b45309] dark:text-[#ff9000] border border-[#ff9000]/40 font-semibold"
                    >
                      Favorites Only
                    </Chip>
                  )}

                  {(searchQuery || activeTag || starredOnly || activeCategory !== 'all') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setActiveTag(null);
                        setStarredOnly(false);
                        setActiveCategory('all');
                        setActiveNavSection('dashboard');
                      }}
                      className="text-[11px] text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white underline ml-1 cursor-pointer"
                    >
                      Reset filters
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {activeCategory !== 'all' &&
                    activeCategory !== 'starred' &&
                    privateCategorySlugs.has(activeCategory) &&
                    unlockedPrivateSlugs.has(activeCategory) && (
                      <button
                        type="button"
                        onClick={() => handleLockPrivateCategory(activeCategory)}
                        title="Lock Private Category"
                        aria-label="Lock Private Category"
                        className="h-7 px-2.5 rounded-lg inline-flex items-center gap-1.5 border glass-input text-[11px] text-zinc-700 hover:text-[#d97706] hover:bg-zinc-900/[0.06] dark:text-zinc-300 dark:hover:text-[#ff9000] dark:hover:bg-white/[0.08] transition-colors cursor-pointer shrink-0"
                      >
                        <PiLockKeyOpenFill size={13} />
                        <span>Lock Category</span>
                      </button>
                    )}
                </div>
              </div>

          {/* Links Display (Card Format Only) */}
          {filteredLinks.length === 0 ? (
            <div className="w-full glass-panel rounded-lg p-8 sm:p-12 flex flex-col items-center justify-center text-center">
              <div className="mb-5 flex items-center justify-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-lg border border-[#ff9000]/35 bg-[#ff9000]/10 dark:border-[#ff9000]/30 dark:bg-[#151519] text-[#d97706] dark:text-[#ff9000]">
                  {searchQuery || activeTag || starredOnly ? (
                    <TbBookmarksOff size={26} strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <BsBookmarks size={24} aria-hidden="true" />
                  )}
                </div>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white tracking-tight mb-1.5">
                No Bookmarks Found
              </h3>
              <p className="text-xs sm:text-[13px] text-zinc-600 dark:text-zinc-400 max-w-sm mb-6 leading-relaxed">
                {searchQuery || activeTag || starredOnly
                  ? 'No saved bookmarks match your current search criteria or tags.'
                  : 'Your cloud vault is currently empty for this category. Add a link or import your browser bookmarks.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Button
                  variant="bordered"
                  color="default"
                  size="md"
                  radius="xl"
                  onClick={() => setIsImportOpen(true)}
                  startContent={<Upload size={14} />}
                >
                  Import Bookmarks
                </Button>
                <Button
                  color="primary"
                  variant="solid"
                  size="md"
                  radius="xl"
                  onClick={() => {
                    setEditingLink(null);
                    setIsAddModalOpen(true);
                  }}
                  startContent={<PiBookmarkSimpleDuotone size={16} />}
                >
                  Add First Link
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div
                className={
                  viewMode === 'list'
                    ? 'flex flex-col gap-3'
                    : 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5'
                }
              >
                {paginatedLinks.map((link) => {
                  const cat = categories.find((c) => c.slug === link.categorySlug);
                  return (
                    <LinkCard
                      key={link.id}
                      link={link}
                      category={cat}
                      isPrivateCategory={Boolean(cat?.isPrivate)}
                      viewMode={viewMode}
                      onOpen={handleOpenLink}
                      onToggleFavorite={handleToggleFavorite}
                      onEdit={(l) => {
                        setEditingLink(l);
                        setIsAddModalOpen(true);
                      }}
                      onDelete={handleDeleteLink}
                      onTagClick={handleTagClick}
                      onCopyUrl={handleCopyUrl}
                      onShowIncognito={(targetLink) => {
                        playRetroClick();
                        window.postMessage(
                          { type: 'LINKHUB_OPEN_INCOGNITO', url: targetLink.url },
                          window.location.origin
                        );
                        setIncognitoLink(targetLink);
                      }}
                      onShareQr={(targetLink) => {
                        playRetroClick();
                        setShareQrLink(targetLink);
                      }}
                    />
                  );
                })}
              </div>

              <PaginationBar meta={paginationMeta} onPageChange={handlePageChange} />
            </>
          )}
        </main>

      {/* Clean Minimal LINKHUB Footer (Desktop md+) */}
      <footer className="hidden md:block mt-10 relative z-10 border-t border-zinc-200 bg-white/80 text-zinc-600 dark:border-white/[0.08] dark:bg-[#0d0d10] dark:text-zinc-400 transition-colors">

        <div className="max-w-[1440px] mx-auto px-5 lg:px-7 py-5">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-white/[0.07]">
            <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 text-center sm:text-left">
              <LinkHubLogo size="sm" />
              <span className="hidden sm:inline text-zinc-300 dark:text-white/15">|</span>
              <p className="font-title text-xs text-zinc-600 dark:text-zinc-400 max-w-md">
                Encrypted personal cloud bookmark vault built for organizing, searching, and
                launching your web resources from anywhere.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {[
                {
                  icon: Github,
                  label: 'GitHub',
                  title: 'GitHub (@debapriyo007)',
                  href: 'https://github.com/debapriyo007',
                },
                {
                  icon: XBrandIcon,
                  label: 'X',
                  title: 'X (@Debapri28540147)',
                  href: 'https://x.com/Debapri28540147',
                },
                {
                  icon: Instagram,
                  label: 'Instagram',
                  title: 'Instagram (@debu_21_21)',
                  href: 'https://www.instagram.com/debu_21_21',
                },
              ].map((social) => {
                const IconComponent = social.icon;
                return (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    title={social.title}
                    className="w-8 h-8 rounded-lg bg-zinc-100 hover:bg-[#ff9000] text-zinc-600 hover:text-black border border-zinc-200 hover:border-[#ff9000] dark:bg-white/[0.04] dark:text-zinc-300 dark:border-white/[0.08] flex items-center justify-center transition-all"
                  >
                    <IconComponent size={14} />
                  </a>
                );
              })}
            </div>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-zinc-600 dark:text-zinc-400">
            <div>© 2026 LINKHUB. All rights reserved.</div>
            <div className="flex items-center gap-1.5 text-xs text-zinc-500">
              <span>Designed &amp; engineered by</span>
              <a
                href="https://github.com/debapriyo007"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-zinc-800 hover:text-[#d97706] dark:text-zinc-300 dark:hover:text-[#ff9000] transition-colors underline decoration-zinc-300 dark:decoration-white/15 underline-offset-4 hover:decoration-[#ff9000]/60"
              >
                debapriyo007
              </a>
            </div>
          </div>
        </div>
      </footer>
        </div>

        {/* Dedicated Android Mobile Interface (< md Only — Isolated from Desktop) */}
        <MobileAppShell
          user={userProfile}
          categories={categories}
          searchableLinks={searchableLinks}
          filteredLinks={filteredLinks}
          paginatedLinks={paginatedLinks}
          paginationMeta={paginationMeta}
          activeCategory={activeCategory}
          activeTag={activeTag}
          starredOnly={starredOnly}
          isSettingsOpen={isSettingsOpen}
          categoryCounts={categoryCounts}
          totalLinksCount={publicLinks.length}
          starredCount={starredCount}
          privateCategorySlugs={privateCategorySlugs}
          unlockedPrivateSlugs={unlockedPrivateSlugs}
          vaultSyncing={vaultSyncing}
          lastSyncedAt={lastSyncedAt}
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
          onSelectCategory={(slug) => {
            setIsSettingsOpen(false);
            handleSelectCategoryWithGate(slug);
          }}
          onSelectHome={() => {
            setIsSettingsOpen(false);
            setStarredOnly(false);
            setActiveTag(null);
            setActiveCategory('all');
          }}
          onSelectFavorites={() => {
            setIsSettingsOpen(false);
            handleSelectCategoryWithGate('starred');
          }}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onNewCategory={() => {
            setEditingCategory(null);
            setIsCategoryModalOpen(true);
          }}
          onEditCategory={(cat) => {
            if (cat.isPrivate && !unlockedPrivateSlugs.has(cat.slug)) {
              setPendingPrivateUnlock({ category: cat, action: 'edit' });
              return;
            }
            setEditingCategory(cat);
            setIsCategoryModalOpen(true);
          }}
          onDeleteCategory={(cat) => {
            if (cat.isPrivate && !unlockedPrivateSlugs.has(cat.slug)) {
              setPendingPrivateUnlock({ category: cat, action: 'delete' });
              return;
            }
            handleDeleteCategory(cat);
          }}
          onShareCategoryQr={(cat) => {
            if (cat.isPrivate && !unlockedPrivateSlugs.has(cat.slug)) {
              setPendingPrivateUnlock({ category: cat, action: 'share' });
              return;
            }
            setShareCategorySlug(cat.slug);
            setIsShareCategoryQrOpen(true);
          }}
          onLockPrivateCategory={handleLockPrivateCategory}
          onAddLink={() => {
            setEditingLink(null);
            setIsAddModalOpen(true);
          }}
          onOpenLink={handleOpenLink}
          onToggleFavorite={handleToggleFavorite}
          onEditLink={(l) => {
            setEditingLink(l);
            setIsAddModalOpen(true);
          }}
          onDeleteLink={handleDeleteLink}
          onTagClick={handleTagClick}
          onClearTag={() => setActiveTag(null)}
          onResetFilters={() => {
            setActiveCategory('all');
            setActiveTag(null);
            setStarredOnly(false);
            setSearchQuery('');
          }}
          onCopyUrl={handleCopyUrl}
          onShowIncognito={(targetLink) => {
            playRetroClick();
            window.postMessage(
              { type: 'LINKHUB_OPEN_INCOGNITO', url: targetLink.url },
              window.location.origin
            );
            setIncognitoLink(targetLink);
          }}
          onShareLinkQr={(targetLink) => {
            playRetroClick();
            setShareQrLink(targetLink);
          }}
          onImportClick={() => setIsImportOpen(true)}
          onOpenScanQr={() => setIsScanQrOpen(true)}
          onLockVault={handleLockVault}
          onSyncNow={handleSyncNow}
          onChangePhoto={handleChangeProfilePhoto}
          onSignOut={handleSignOut}
          onPageChange={handlePageChange}
          onShowToast={showToast}
          notifications={notificationFeed.items}
          unreadNotificationCount={notificationFeed.unreadCount}
          readNotificationIds={notificationFeed.readSet}
          notificationNowMs={notificationNowMs}
          onRefreshNotificationClock={handleRefreshNotificationClock}
          onMarkNotificationRead={handleMarkNotificationRead}
          onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
          onDismissNotification={handleDismissNotification}
          onClearAllNotifications={handleClearAllNotifications}
        />
      </div>

      {/* Industry-Standard Glass Toast Notification */}
      <Toast
        toast={toast}
        onDismiss={dismissToast}
        onPause={pauseToast}
        onResume={resumeToast}
      />

      {/* Conditionally Mounted Lazy Modals for Faster Initial Load & Zero Idle Render Overhead */}
      <Suspense fallback={null}>
      {isAddModalOpen && (
        <AddLinkModal
          isOpen={isAddModalOpen}
          onClose={() => {
            setIsAddModalOpen(false);
            setEditingLink(null);
          }}
          onSave={handleSaveLink}
          initialLink={editingLink}
          categories={categories}
          activeCategorySlug={activeCategory}
        />
      )}

      {isPinModalOpen && (
        <PinModal
          isOpen={isPinModalOpen}
          onClose={() => setIsPinModalOpen(false)}
          onSavePin={handleSavePin}
          hasPin={Boolean(userProfile.pinVerifier || userProfile.pin)}
          securityQuestion={userProfile.securityQuestion}
          hasSecurityAnswer={Boolean(userProfile.securityAnswerHash)}
          onShowToast={showToast}
        />
      )}

      {isSettingsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Settings"
          onClick={() => setIsSettingsOpen(false)}
          className="fixed inset-0 z-50 bg-[#F4F4F6] dark:bg-[#08090D] md:bg-black/50 md:dark:bg-black/75 md:backdrop-blur-sm md:flex md:items-center md:justify-center md:p-6 animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full h-[100dvh] md:h-auto md:max-w-5xl md:animate-in md:zoom-in-95 md:duration-150"
          >
            <ProfileSettingsPage
              user={userProfile}
              onClose={() => setIsSettingsOpen(false)}
              onSaveProfile={handleSaveProfile}
              onSavePin={handleSavePin}
              onLockVault={handleLockVault}
              onImportClick={() => {
                setIsSettingsOpen(false);
                setIsImportOpen(true);
              }}
              onExportClick={() => {
                setIsSettingsOpen(false);
                setIsExportOpen(true);
              }}
              onScanQrClick={() => {
                setIsSettingsOpen(false);
                setIsScanQrOpen(true);
              }}
              onSignOut={handleSignOut}
              onShowToast={showToast}
              linksCount={publicLinks.length}
              categoriesCount={categories.length}
              favoritesCount={starredCount}
            />
          </div>
        </div>
      )}

      {isImportOpen && (
        <ImportModal
          isOpen={isImportOpen}
          onClose={() => setIsImportOpen(false)}
          onImportComplete={handleImportComplete}
        />
      )}

      {isExportOpen && (
        <ExportModal
          isOpen={isExportOpen}
          onClose={() => setIsExportOpen(false)}
          links={searchableLinks}
          categories={categories}
          lockedPrivateCount={Math.max(0, links.length - searchableLinks.length)}
          onShowToast={showToast}
        />
      )}

      {isCategoryModalOpen && (
        <CategoryModal
          isOpen={isCategoryModalOpen}
          onClose={() => {
            setIsCategoryModalOpen(false);
            setEditingCategory(null);
          }}
          onSave={handleSaveCategory}
          onDelete={handleDeleteCategory}
          category={editingCategory}
          existingCategories={categories}
        />
      )}

      {isAboutOpen && <AboutModal isOpen={isAboutOpen} onClose={() => setIsAboutOpen(false)} />}

      {incognitoLink && (
        <IncognitoModal
          isOpen={Boolean(incognitoLink)}
          onClose={() => setIncognitoLink(null)}
          link={incognitoLink}
          onShowToast={showToast}
        />
      )}

      {isShareCategoryQrOpen && (
        <ShareQrModal
          isOpen={isShareCategoryQrOpen}
          onClose={() => setIsShareCategoryQrOpen(false)}
          categories={shareableCategories}
          links={searchableLinks}
          initialCategorySlug={shareCategorySlug}
          onShowToast={showToast}
        />
      )}

      {shareQrLink && (
        <ShareQrModal
          isOpen={Boolean(shareQrLink)}
          onClose={() => setShareQrLink(null)}
          categories={shareableCategories}
          links={[shareQrLink]}
          singleLink={shareQrLink}
          onShowToast={showToast}
        />
      )}

      {isScanQrOpen && (
        <ScanQrModal
          isOpen={isScanQrOpen}
          onClose={() => {
            setIsScanQrOpen(false);
            setPendingSharedBundle(null);
            setPendingShareToken(null);
          }}
          categories={categories}
          links={searchableLinks}
          activeCategorySlug={activeCategory}
          initialBundle={pendingSharedBundle}
          initialShareToken={pendingShareToken}
          isAuthenticated={true}
          onSaveSharedCategoryLinks={handleSaveSharedCategoryLinks}
        />
      )}

      {isCommandSearchOpen && (
        <CommandSearchModal
          isOpen={isCommandSearchOpen}
          onClose={() => setIsCommandSearchOpen(false)}
          links={searchableLinks}
          categories={categories}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenLink={handleOpenLink}
          onCopyUrl={handleCopyUrl}
          onSelectCategory={(slug) => {
            setIsSettingsOpen(false);
            handleSelectCategoryWithGate(slug);
          }}
        />
      )}

      {pendingPrivateUnlock && (
        <PrivateCategoryPinModal
          isOpen={Boolean(pendingPrivateUnlock)}
          userId={userProfile.uid}
          category={pendingPrivateUnlock.category}
          onClose={() => setPendingPrivateUnlock(null)}
          onUnlockSuccess={async (unlockedCat, enteredPin) => {
            const action = pendingPrivateUnlock.action;
            const uid = userProfile.uid;
            let resolvedCat = unlockedCat;

            try {
              const catLinks = links.filter(
                (l) =>
                  l.categorySlug === unlockedCat.slug ||
                  (l.categorySlug || '').toLowerCase().trim() ===
                    (unlockedCat.slug || '').toLowerCase().trim()
              );

              if (needsVaultMigration(unlockedCat, catLinks)) {
                const migrated = await migrateLegacyCategoryToV2({
                  userId: uid,
                  legacyCategory: unlockedCat,
                  categoryLinks: catLinks,
                  enteredPin,
                });
                setActiveCategoryDek(uid, unlockedCat.slug, migrated.dek);
                resolvedCat = {
                  ...migrated.upgradedCategory,
                  name: migrated.decryptedName,
                  description: migrated.decryptedDescription,
                };
                const upgradedById = new Map(migrated.upgradedLinks.map((l) => [l.id, l]));
                setCategories((prev) => {
                  const next = prev.map((c) => (c.id === unlockedCat.id ? resolvedCat : c));
                  saveCachedCategories(uid, next);
                  return next;
                });
                setLinks((prev) => {
                  const next = prev.map((l) => upgradedById.get(l.id) || l);
                  saveCachedLinks(uid, next);
                  return next;
                });

                if (!isE2ESession) {
                  await ensureUserDocumentExists(uid);
                  const batch = writeBatch(db);
                  const catPayload = sanitizeCategoryCreate(
                    migrated.upgradedCategory,
                    uid,
                    resolvedCat.order
                  );
                  batch.update(doc(db, `users/${uid}/categories`, unlockedCat.id), {
                    name: catPayload.name,
                    slug: catPayload.slug,
                    color: catPayload.color,
                    icon: catPayload.icon,
                    description: catPayload.description,
                    isPrivate: catPayload.isPrivate,
                    privateVaultMeta: catPayload.privateVaultMeta,
                    order: catPayload.order,
                    updatedAt: serverTimestamp(),
                  });
                  for (const upLink of migrated.upgradedLinks) {
                    const linkPayload = sanitizeLinkCreate(upLink, uid);
                    batch.update(doc(db, `users/${uid}/links`, upLink.id), {
                      title: linkPayload.title,
                      url: linkPayload.url,
                      categorySlug: linkPayload.categorySlug,
                      description: linkPayload.description,
                      tags: linkPayload.tags,
                      isFavorite: linkPayload.isFavorite,
                      imageUrl: linkPayload.imageUrl,
                      faviconUrl: linkPayload.faviconUrl,
                      isEncrypted: linkPayload.isEncrypted,
                      cryptoVersion: linkPayload.cryptoVersion,
                      updatedAt: serverTimestamp(),
                    });
                  }
                  await batch.commit();
                }
                clearMigrationCheckpoint(uid, unlockedCat.slug);
                showToast('Private category upgraded to AES-256-GCM encryption!', 'success');
              } else {
                const unlockedMeta = await unlockAndStoreCategoryDek(uid, unlockedCat, enteredPin);
                resolvedCat = {
                  ...unlockedCat,
                  name: unlockedMeta.name || unlockedCat.name,
                  description: unlockedMeta.description || unlockedCat.description,
                };
                setCategories((prev) =>
                  prev.map((c) => (c.id === unlockedCat.id ? resolvedCat : c))
                );
                showToast('Category unlocked!');
              }
            } catch (err) {
              playRetroBeep();
              showToast(
                err instanceof Error ? err.message : 'Failed to unlock private vault.',
                'error'
              );
              return;
            }

            setPendingPrivateUnlock(null);
            setUnlockedPrivateSlugs((prev) => new Set(prev).add(resolvedCat.slug));
            setPrivateUnlockVersion((v) => v + 1);
            if (action === 'select') {
              setActiveCategory(resolvedCat.slug);
            } else if (action === 'edit') {
              setEditingCategory(resolvedCat);
              setIsCategoryModalOpen(true);
            } else if (action === 'delete') {
              handleDeleteCategory(resolvedCat);
            } else if (action === 'share') {
              setShareCategorySlug(resolvedCat.slug);
              setIsShareCategoryQrOpen(true);
            }
          }}
        />
      )}
      </Suspense>
    </div>
  );
}

