import React, { useState, useRef, useEffect } from 'react';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import {
  Settings02Icon,
  UserCircleIcon,
  SecurityIcon,
  SecurityCheckIcon,
  PreferenceHorizontalIcon,
  Notification03Icon,
  CloudUploadIcon,
  CloudDownloadIcon,
  Logout01Icon,
  Camera01Icon,
  QrCodeIcon,
  LockSync01Icon,
  VolumeHighIcon,
  SparklesIcon,
  ArrowRight01Icon,
  EyeIcon,
  ViewOffSlashIcon,
  Key01Icon,
  PaintBoardIcon,
} from '@hugeicons/core-free-icons';
import { UserProfile } from '../types.ts';
import { playRetroClick, playRetroBeep } from '../utils/sound.ts';
import { compressAvatarFile } from '../utils/avatarUtils.ts';
import { GlassSelect } from './ui/GlassSelect.tsx';
import { ToastVariant } from './ui/Toast.tsx';
import { ThemeGalleryPanel } from './ThemeGalleryPanel.tsx';
import {
  MobileAndroidSettings,
  MobileSettingsSubView,
} from './mobile/MobileAndroidSettings.tsx';

interface ProfileSettingsPageProps {
  user: UserProfile;
  linksCount: number;
  favoritesCount: number;
  categoriesCount: number;
  onSaveProfile: (
    updated: Partial<UserProfile>,
    options?: { silent?: boolean }
  ) => Promise<void>;
  onSavePin: (newPin: string | null) => Promise<void>;
  onLockVault: () => void;
  onImportClick: () => void;
  onExportClick: () => void;
  onScanQrClick?: () => void;
  onSignOut: () => void;
  onShowToast?: (message: string, variant?: ToastVariant) => void;
  onClose: () => void;
}

type SettingsSection = 'account' | 'security' | 'themes' | 'tools' | 'notifications';

const TIMEZONES = [
  { value: 'IST (GMT+05:30)', label: 'India Standard Time — Kolkata (GMT+05:30)' },
  { value: 'UTC (GMT+00:00)', label: 'Coordinated Universal Time — London (GMT+00:00)' },
  { value: 'EST (GMT-05:00)', label: 'Eastern Time — New York (GMT-05:00)' },
  { value: 'PST (GMT-08:00)', label: 'Pacific Time — San Francisco (GMT-08:00)' },
  { value: 'CET (GMT+01:00)', label: 'Central European Time — Berlin (GMT+01:00)' },
  { value: 'JST (GMT+09:00)', label: 'Japan Standard Time — Tokyo (GMT+09:00)' },
  { value: 'AEST (GMT+10:00)', label: 'Australian Eastern Time — Melbourne (GMT+10:00)' },
];

const SECURITY_QUESTIONS = [
  'What is your signed-in account email address?',
  'What was the name of your first pet?',
  'What city were you born in?',
  'What was the name of your first school?',
  'What is your favorite childhood book or movie?',
  "What is your mother's maiden name?",
  'What was the make of your first car?',
];

export const ProfileSettingsPage: React.FC<ProfileSettingsPageProps> = React.memo(
  ({
    user,
    linksCount,
    favoritesCount,
    categoriesCount,
    onSaveProfile,
    onSavePin,
    onLockVault,
    onImportClick,
    onExportClick,
    onScanQrClick,
    onSignOut,
    onShowToast,
    onClose,
  }) => {
    const [activeSection, setActiveSection] = useState<SettingsSection>('account');
    const [mobileSubView, setMobileSubView] = useState<MobileSettingsSubView>('root');

    // Parse default first & last name from displayName
    const nameParts = (user.displayName || 'LINKHUB User').trim().split(/\s+/);
    const defaultFirst = user.firstName ?? (nameParts[0] || '');
    const defaultLast = user.lastName ?? (nameParts.slice(1).join(' ') || '');

    const [firstName, setFirstName] = useState(defaultFirst);
    const [lastName, setLastName] = useState(defaultLast);
    const [email, setEmail] = useState(user.email || '');
    const [timezone, setTimezone] = useState(user.countryCode || 'IST (GMT+05:30)');
    const [photoURL, setPhotoURL] = useState(user.photoURL || '');

    // Security & PIN state (never pre-fill or echo plaintext secrets)
    const hasConfiguredPin = Boolean(user.pinVerifier || user.pin);
    const hasConfiguredRecoveryAnswer = Boolean(user.securityAnswerHash);
    const [pinInput, setPinInput] = useState('');
    const [showPinInput, setShowPinInput] = useState(false);
    const [showRecoveryAnswer, setShowRecoveryAnswer] = useState(false);
    const initialQuestion =
      user.securityQuestion && SECURITY_QUESTIONS.includes(user.securityQuestion)
        ? user.securityQuestion
        : SECURITY_QUESTIONS[0];
    const [securityQuestion, setSecurityQuestion] = useState(initialQuestion);
    const [securityAnswer, setSecurityAnswer] = useState('');

    // Preference toggles
    const [soundEffects, setSoundEffects] = useState(user.soundEnabled !== false);
    const [autoLockOnTabSwitch, setAutoLockOnTabSwitch] = useState(
      (user.autoLockMinutes ?? 1) > 0
    );
    const [confettiOnSave, setConfettiOnSave] = useState(user.confettiEnabled !== false);

    const [saving, setSaving] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Sync local controls whenever real-time Firestore updates arrive from another device
    useEffect(() => {
      const parts = (user.displayName || 'LINKHUB User').trim().split(/\s+/);
      setFirstName(user.firstName ?? (parts[0] || ''));
      setLastName(user.lastName ?? (parts.slice(1).join(' ') || ''));
    }, [user.displayName, user.firstName, user.lastName]);

    useEffect(() => {
      setEmail(user.email || '');
    }, [user.email]);

    useEffect(() => {
      setTimezone(user.countryCode || 'IST (GMT+05:30)');
    }, [user.countryCode]);

    useEffect(() => {
      setPhotoURL(user.photoURL || '');
    }, [user.photoURL]);

    useEffect(() => {
      setSoundEffects(user.soundEnabled !== false);
    }, [user.soundEnabled]);

    useEffect(() => {
      setAutoLockOnTabSwitch((user.autoLockMinutes ?? 1) > 0);
    }, [user.autoLockMinutes]);

    useEffect(() => {
      setConfettiOnSave(user.confettiEnabled !== false);
    }, [user.confettiEnabled]);

    useEffect(() => {
      if (user.securityQuestion && SECURITY_QUESTIONS.includes(user.securityQuestion)) {
        setSecurityQuestion(user.securityQuestion);
      }
    }, [user.securityQuestion]);

    useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          if (typeof window !== 'undefined' && window.innerWidth < 768 && mobileSubView !== 'root') {
            setMobileSubView('root');
            return;
          }
          onClose();
        }
      };
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = prevOverflow;
        window.removeEventListener('keydown', handleKeyDown);
      };
    }, [onClose, mobileSubView]);

    const triggerSavedMessage = (msg: string, variant: ToastVariant = 'success') => {
      onShowToast?.(msg, variant);
    };

    const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      try {
        const compressed = await compressAvatarFile(file, 128);
        setPhotoURL(compressed);
        await onSaveProfile({ photoURL: compressed }, { silent: true });
        triggerSavedMessage('Profile photo synced across devices', 'success');
      } catch (err) {
        triggerSavedMessage(
          err instanceof Error ? err.message : 'Could not process image file',
          'error'
        );
      }
    };

    const handleRemovePhoto = async () => {
      playRetroClick();
      setPhotoURL('');
      await onSaveProfile({ photoURL: '' }, { silent: true });
      triggerSavedMessage('Profile photo removed', 'info');
    };

    const handleSaveAccount = async (e?: React.FormEvent | React.MouseEvent) => {
      if (e) e.preventDefault();
      playRetroClick();
      setSaving(true);
      const combinedName = `${firstName.trim()} ${lastName.trim()}`.trim() || 'LINKHUB User';
      try {
        await onSaveProfile(
          {
            displayName: combinedName,
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            email: email.trim(),
            countryCode: timezone,
            photoURL,
          },
          { silent: true }
        );
        triggerSavedMessage('Account settings saved', 'success');
      } finally {
        setSaving(false);
      }
    };

    const handleSaveSecurity = async (e?: React.FormEvent | React.MouseEvent) => {
      if (e) e.preventDefault();
      const cleaned = pinInput.replace(/\D/g, '');
      if (cleaned.length > 0 && cleaned.length !== 6) {
        triggerSavedMessage('Security PIN must be exactly 6 digits.', 'error');
        playRetroBeep();
        return;
      }
      if (!hasConfiguredRecoveryAnswer && !securityAnswer.trim()) {
        triggerSavedMessage('Security question answer is mandatory to set your PIN.', 'error');
        playRetroBeep();
        return;
      }
      playRetroClick();
      setSaving(true);
      try {
        if (cleaned.length === 6) {
          await onSavePin(cleaned);
          setPinInput('');
        }
        await onSaveProfile(
          {
            securityQuestion: securityQuestion.trim(),
            ...(securityAnswer.trim() ? { securityAnswerPlain: securityAnswer.trim() } : {}),
          } as Partial<UserProfile> & { securityAnswerPlain?: string },
          { silent: true }
        );
        if (securityAnswer.trim()) {
          setSecurityAnswer('');
        }
        triggerSavedMessage('Security & PIN recovery settings updated', 'success');
      } finally {
        setSaving(false);
      }
    };

    const fullName = `${firstName} ${lastName}`.trim() || user.displayName || 'LINKHUB User';
    const initials =
      fullName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p.charAt(0).toUpperCase())
        .join('') || 'LH';

    const navItems: {
      id: SettingsSection;
      label: string;
      subtitle: string;
      icon: IconSvgElement;
    }[] = [
      {
        id: 'account',
        label: 'Account',
        subtitle: 'Update your name, email, photo, and timezone.',
        icon: UserCircleIcon,
      },
      {
        id: 'security',
        label: 'Security',
        subtitle: 'Set your 6-digit PIN and recovery question.',
        icon: SecurityIcon,
      },
      {
        id: 'themes',
        label: 'Themes',
        subtitle: 'Switch between visual palettes and seasonal themes.',
        icon: PaintBoardIcon,
      },
      {
        id: 'tools',
        label: 'Backups & QR',
        subtitle: 'Import bookmarks, export backups, scan share codes, or lock.',
        icon: PreferenceHorizontalIcon,
      },
      {
        id: 'notifications',
        label: 'Preferences',
        subtitle: 'Control auto-lock, click sounds, and save confetti.',
        icon: Notification03Icon,
      },
    ];

    const activeMeta = navItems.find((item) => item.id === activeSection) || navItems[0];

    const renderToggleSwitch = (checked: boolean, onToggle: () => void, label: string) => (
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => {
          playRetroClick();
          onToggle();
        }}
        className={`w-11 h-6 rounded-full p-0.5 transition-colors duration-200 cursor-pointer shrink-0 ${
          checked
            ? 'bg-[#ff9000] shadow-[0_0_12px_rgba(255,144,0,0.35)]'
            : 'bg-zinc-800 border border-white/[0.1]'
        }`}
      >
        <div
          className={`w-5 h-5 rounded-full transition-transform duration-200 ${
            checked ? 'translate-x-5 bg-black' : 'translate-x-0 bg-zinc-400'
          }`}
        />
      </button>
    );

    const renderContentBody = () => {
      if (activeSection === 'account') {
        return (
          <form
            onSubmit={handleSaveAccount}
            className="flex-1 flex flex-col min-h-0 overflow-hidden"
            noValidate
          >
            <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-4">
              {/* Card 1: Profile Photo */}
              <div className="rounded-xl bg-[#15151a]/80 border border-white/[0.09] p-4.5 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    title="Update profile photo"
                    aria-label="Update profile photo"
                    className="relative group rounded-xl shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9000]"
                  >
                    {photoURL ? (
                      <img
                        src={photoURL}
                        alt={fullName}
                        className="w-14 h-14 rounded-xl object-cover border border-white/[0.14]"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-[#ff9000] text-black flex items-center justify-center font-title font-bold text-lg">
                        {initials}
                      </div>
                    )}
                    <span className="absolute inset-0 rounded-xl bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity">
                      <HugeiconsIcon icon={Camera01Icon} size={18} strokeWidth={1.9} />
                    </span>
                  </button>

                  <div className="min-w-0">
                    <h3 className="font-title text-[14px] font-bold text-white leading-snug">
                      Profile Photo
                    </h3>
                    <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                      Shown across your workspace sidebar and synced devices.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 h-9 px-3.5 rounded-lg bg-[#1c1c23] hover:bg-[#24242d] border border-white/[0.1] hover:border-[#ff9000]/45 text-xs font-semibold text-white transition-colors cursor-pointer"
                  >
                    <HugeiconsIcon
                      icon={Camera01Icon}
                      size={15}
                      strokeWidth={1.9}
                      className="text-[#ff9000]"
                    />
                    <span>Change Photo</span>
                  </button>
                  {photoURL && (
                    <button
                      type="button"
                      onClick={handleRemovePhoto}
                      className="h-9 px-3 rounded-lg bg-white/[0.03] hover:bg-red-500/12 border border-white/[0.08] hover:border-red-500/25 text-xs font-medium text-zinc-400 hover:text-red-400 transition-colors cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              {/* Card 2: Personal Information & Timezone */}
              <div className="rounded-xl bg-[#15151a]/80 border border-white/[0.09] p-4.5 sm:p-5 space-y-4">
                <div>
                  <h3 className="font-title text-[14px] font-bold text-white leading-snug">
                    Personal Details
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Update your display name, primary email, and local timezone.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="settings-first-name"
                      className="block text-xs font-semibold text-zinc-300 mb-1.5"
                    >
                      First Name
                    </label>
                    <input
                      id="settings-first-name"
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="First name"
                      className="w-full h-10 px-3.5 rounded-lg bg-[#0f0f13] border border-white/[0.1] focus:border-[#ff9000] text-[13px] text-white placeholder:text-zinc-500 outline-none transition-colors"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="settings-last-name"
                      className="block text-xs font-semibold text-zinc-300 mb-1.5"
                    >
                      Last Name
                    </label>
                    <input
                      id="settings-last-name"
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Last name"
                      className="w-full h-10 px-3.5 rounded-lg bg-[#0f0f13] border border-white/[0.1] focus:border-[#ff9000] text-[13px] text-white placeholder:text-zinc-500 outline-none transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="settings-email"
                    className="block text-xs font-semibold text-zinc-300 mb-1.5"
                  >
                    Email Address
                  </label>
                  <input
                    id="settings-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-10 px-3.5 rounded-lg bg-[#0f0f13] border border-white/[0.1] focus:border-[#ff9000] text-[13px] text-white placeholder:text-zinc-500 outline-none transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Regional Timezone
                  </label>
                  <GlassSelect
                    value={timezone}
                    onChange={(val) => setTimezone(val)}
                    options={TIMEZONES}
                    ariaLabel="Timezone"
                    direction="up"
                  />
                </div>
              </div>
            </div>

            <div className="px-5 sm:px-6 py-3.5 border-t border-white/[0.07] bg-[#0c0d10]/85 flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="h-9 px-4 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.09] text-xs font-semibold text-zinc-200 transition-colors cursor-pointer"
              >
                Close
              </button>
              <button
                type="submit"
                onClick={handleSaveAccount}
                disabled={saving}
                className="font-title h-9 px-5 rounded-lg bg-[#ff9000] hover:bg-[#ffa31a] active:scale-[0.98] text-black font-bold text-xs transition-all cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        );
      }

      if (activeSection === 'security') {
        return (
          <form
            onSubmit={handleSaveSecurity}
            className="flex-1 flex flex-col min-h-0 overflow-hidden"
            noValidate
          >
            <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-4">
              {/* Card 1: 6-Digit Vault Passcode */}
              <div className="rounded-xl bg-[#15151a]/80 border border-white/[0.09] p-4.5 sm:p-5 space-y-4">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 text-[#ff9000] inline-flex items-center justify-center shrink-0">
                    <HugeiconsIcon icon={Key01Icon} size={20} strokeWidth={1.85} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-title text-[14px] font-bold text-white leading-snug">
                      6-Digit Vault Passcode
                    </h3>
                    <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                      {hasConfiguredPin
                        ? 'Your passcode is active. Enter a new 6-digit code below to update it.'
                        : 'Set a 6-digit numeric passcode to lock your bookmark vault.'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                  <div className="relative flex-1 min-w-0">
                    <input
                      type={showPinInput ? 'text' : 'password'}
                      inputMode="numeric"
                      maxLength={6}
                      value={pinInput}
                      onChange={(e) =>
                        setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))
                      }
                      placeholder={
                        hasConfiguredPin
                          ? 'Enter new 6-digit PIN to replace'
                          : 'Enter 6-digit numeric PIN'
                      }
                      className="w-full h-10 pl-3.5 pr-10 rounded-lg bg-[#0f0f13] border border-white/[0.1] focus:border-[#ff9000] text-[13px] text-white font-mono tracking-[0.22em] placeholder:font-sans placeholder:tracking-normal placeholder:text-zinc-500 outline-none transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPinInput((v) => !v)}
                      aria-label={showPinInput ? 'Hide PIN' : 'Show PIN'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                    >
                      <HugeiconsIcon
                        icon={showPinInput ? ViewOffSlashIcon : EyeIcon}
                        size={16}
                      />
                    </button>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {hasConfiguredPin && (
                      <button
                        type="button"
                        onClick={async () => {
                          playRetroClick();
                          setPinInput('');
                          await onSavePin(null);
                        }}
                        className="h-10 px-3.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/25 text-red-400 text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Remove PIN
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        playRetroClick();
                        onLockVault();
                      }}
                      className="inline-flex items-center gap-2 h-10 px-3.5 rounded-lg bg-[#1c1c23] hover:bg-[#24242d] border border-white/[0.1] hover:border-[#ff9000]/45 text-xs font-semibold text-zinc-200 hover:text-[#ff9000] transition-colors cursor-pointer"
                    >
                      <HugeiconsIcon icon={LockSync01Icon} size={15} strokeWidth={1.9} />
                      <span>Lock Vault</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Card 2: PIN Recovery Challenge */}
              <div className="rounded-xl bg-[#15151a]/80 border border-white/[0.09] p-4.5 sm:p-5 space-y-4">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 text-[#ff9000] inline-flex items-center justify-center shrink-0">
                    <HugeiconsIcon icon={SecurityCheckIcon} size={20} strokeWidth={1.85} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-title text-[14px] font-bold text-white leading-snug">
                      Recovery Security Question
                    </h3>
                    <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                      {hasConfiguredRecoveryAnswer
                        ? 'Your recovery challenge is saved. Choose a new question or answer anytime.'
                        : 'Used to verify your identity if you ever forget your vault passcode.'}
                    </p>
                  </div>
                </div>

                <div className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                      Security Question <span className="text-[#ff9000]">*</span>
                    </label>
                    <GlassSelect
                      value={securityQuestion}
                      onChange={(val) => setSecurityQuestion(val)}
                      options={SECURITY_QUESTIONS.map((q) => ({ value: q, label: q }))}
                      ariaLabel="Recovery security question"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                      Recovery Answer <span className="text-[#ff9000]">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showRecoveryAnswer ? 'text' : 'password'}
                        value={securityAnswer}
                        onChange={(e) => setSecurityAnswer(e.target.value)}
                        placeholder={
                          hasConfiguredRecoveryAnswer
                            ? 'Enter a new answer to replace your saved one'
                            : 'Enter your secret recovery answer'
                        }
                        className="w-full h-10 pl-3.5 pr-10 rounded-lg bg-[#0f0f13] border border-white/[0.1] focus:border-[#ff9000] text-[13px] text-white placeholder:text-zinc-500 outline-none transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRecoveryAnswer((v) => !v)}
                        aria-label={showRecoveryAnswer ? 'Hide answer' : 'Show answer'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                      >
                        <HugeiconsIcon
                          icon={showRecoveryAnswer ? ViewOffSlashIcon : EyeIcon}
                          size={16}
                        />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-5 sm:px-6 py-3.5 border-t border-white/[0.07] bg-[#0c0d10]/85 flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="h-9 px-4 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.09] text-xs font-semibold text-zinc-200 transition-colors cursor-pointer"
              >
                Close
              </button>
              <button
                type="submit"
                onClick={handleSaveSecurity}
                disabled={saving}
                className="font-title h-9 px-5 rounded-lg bg-[#ff9000] hover:bg-[#ffa31a] active:scale-[0.98] text-black font-bold text-xs transition-all cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Security'}
              </button>
            </div>
          </form>
        );
      }

      if (activeSection === 'themes') {
        return (
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6">
              <ThemeGalleryPanel onShowToast={onShowToast} />
            </div>

            <div className="px-5 sm:px-6 py-3.5 border-t border-white/[0.07] bg-[#0c0d10]/85 flex items-center justify-end shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="h-9 px-4 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.09] text-xs font-semibold text-zinc-200 transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        );
      }

      if (activeSection === 'tools') {
        const tools = [
          {
            title: 'Import Bookmarks',
            desc: 'Bring in HTML or JSON bookmark files from Chrome, Safari, Brave, Arc, or Edge.',
            icon: CloudUploadIcon,
            actionLabel: 'Import Bookmarks',
            onClick: () => {
              playRetroClick();
              onImportClick();
            },
          },
          {
            title: 'Export Vault Backup',
            desc: `Download all ${linksCount} links and ${categoriesCount} categories as a portable backup file.`,
            icon: CloudDownloadIcon,
            actionLabel: 'Export Backup',
            onClick: () => {
              playRetroClick();
              onExportClick();
            },
          },
          ...(onScanQrClick
            ? [
                {
                  title: 'Scan or Enter Share Code',
                  desc: 'Import a shared bookmark collection using a QR image or transfer code.',
                  icon: QrCodeIcon,
                  actionLabel: 'Open Scanner',
                  onClick: () => {
                    playRetroClick();
                    onScanQrClick();
                  },
                },
              ]
            : []),
          {
            title: 'Lock Screen Now',
            desc: 'Lock this browser window right away.',
            icon: LockSync01Icon,
            actionLabel: 'Lock Now',
            onClick: () => {
              playRetroClick();
              onLockVault();
            },
          },
        ];

        return (
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {tools.map((tool) => (
                  <button
                    key={tool.title}
                    type="button"
                    onClick={tool.onClick}
                    className="group text-left rounded-xl bg-[#15151a]/80 hover:bg-[#191920] border border-white/[0.09] hover:border-[#ff9000]/45 p-4.5 sm:p-5 flex flex-col justify-between gap-4 transition-all cursor-pointer"
                  >
                    <div className="space-y-2.5">
                      <span className="text-[#ff9000] inline-flex items-center justify-center">
                        <HugeiconsIcon icon={tool.icon} size={22} strokeWidth={1.85} />
                      </span>
                      <div>
                        <div className="font-title text-[14px] font-bold text-white group-hover:text-[#ff9000] transition-colors leading-snug">
                          {tool.title}
                        </div>
                        <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                          {tool.desc}
                        </p>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-white/[0.06] flex items-center justify-between text-xs font-semibold text-zinc-200 group-hover:text-[#ff9000] transition-colors">
                      <span>{tool.actionLabel}</span>
                      <HugeiconsIcon
                        icon={ArrowRight01Icon}
                        size={15}
                        strokeWidth={2}
                        className="transition-transform group-hover:translate-x-0.5"
                      />
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="px-5 sm:px-6 py-3.5 border-t border-white/[0.07] bg-[#0c0d10]/85 flex items-center justify-end shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="h-9 px-4 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.09] text-xs font-semibold text-zinc-200 transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        );
      }

      return (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-3">
            {[
              {
                title: 'Auto-Lock When Switching Tabs',
                desc: 'Lock automatically when you switch to another browser tab.',
                icon: SecurityCheckIcon,
                checked: autoLockOnTabSwitch,
                onChange: () => {
                  const next = !autoLockOnTabSwitch;
                  setAutoLockOnTabSwitch(next);
                  void onSaveProfile({ autoLockMinutes: next ? 1 : 0 });
                },
              },
              {
                title: 'Sound Effects',
                desc: 'Play click sounds when unlocking or tapping buttons.',
                icon: VolumeHighIcon,
                checked: soundEffects,
                onChange: () => {
                  const next = !soundEffects;
                  setSoundEffects(next);
                  void onSaveProfile({ soundEnabled: next });
                },
              },
              {
                title: 'Save Confetti',
                desc: 'Show confetti when saving bookmarks or importing links.',
                icon: SparklesIcon,
                checked: confettiOnSave,
                onChange: () => {
                  const next = !confettiOnSave;
                  setConfettiOnSave(next);
                  void onSaveProfile({ confettiEnabled: next });
                },
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl bg-[#15151a]/80 border border-white/[0.09] p-4.5 flex items-center justify-between gap-5"
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <span
                    className={`mt-0.5 inline-flex items-center justify-center shrink-0 transition-colors ${
                      item.checked ? 'text-[#ff9000]' : 'text-zinc-500'
                    }`}
                  >
                    <HugeiconsIcon icon={item.icon} size={20} strokeWidth={1.85} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="font-title text-[14px] font-bold text-white leading-snug">
                      {item.title}
                    </div>
                    <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>

                {renderToggleSwitch(item.checked, item.onChange, item.title)}
              </div>
            ))}
          </div>

          <div className="px-5 sm:px-6 py-3.5 border-t border-white/[0.07] bg-[#0c0d10]/85 flex items-center justify-end shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.09] text-xs font-semibold text-zinc-200 transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      );
    };

    return (
      <div className="w-full max-w-[940px] mx-auto font-sans">
        {/* Hidden shared file input for profile photo */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handlePhotoUpload}
          className="hidden"
        />

        {/* =================================================================
            MOBILE / ANDROID SYSTEM SETTINGS VIEW (< md)
           ================================================================= */}
        <MobileAndroidSettings
          subView={mobileSubView}
          onChangeSubView={setMobileSubView}
          onClose={onClose}
          fullName={fullName}
          initials={initials}
          email={email}
          photoURL={photoURL}
          firstName={firstName}
          lastName={lastName}
          timezone={timezone}
          timezoneOptions={TIMEZONES}
          onChangeFirstName={setFirstName}
          onChangeLastName={setLastName}
          onChangeEmail={setEmail}
          onChangeTimezone={setTimezone}
          onPickPhoto={() => fileInputRef.current?.click()}
          onRemovePhoto={handleRemovePhoto}
          onSaveAccount={handleSaveAccount}
          hasConfiguredPin={hasConfiguredPin}
          hasConfiguredRecoveryAnswer={hasConfiguredRecoveryAnswer}
          pinInput={pinInput}
          onChangePinInput={setPinInput}
          showPinInput={showPinInput}
          onToggleShowPin={() => setShowPinInput((v) => !v)}
          onRemovePin={() => onSavePin(null)}
          securityQuestion={securityQuestion}
          securityQuestions={SECURITY_QUESTIONS}
          onChangeSecurityQuestion={setSecurityQuestion}
          securityAnswer={securityAnswer}
          onChangeSecurityAnswer={setSecurityAnswer}
          showRecoveryAnswer={showRecoveryAnswer}
          onToggleShowRecoveryAnswer={() => setShowRecoveryAnswer((v) => !v)}
          onSaveSecurity={handleSaveSecurity}
          autoLockOnTabSwitch={autoLockOnTabSwitch}
          onToggleAutoLock={() => {
            const next = !autoLockOnTabSwitch;
            setAutoLockOnTabSwitch(next);
            void onSaveProfile({ autoLockMinutes: next ? 1 : 0 });
          }}
          soundEffects={soundEffects}
          onToggleSound={() => {
            const next = !soundEffects;
            setSoundEffects(next);
            void onSaveProfile({ soundEnabled: next });
          }}
          confettiOnSave={confettiOnSave}
          onToggleConfetti={() => {
            const next = !confettiOnSave;
            setConfettiOnSave(next);
            void onSaveProfile({ confettiEnabled: next });
          }}
          linksCount={linksCount}
          favoritesCount={favoritesCount}
          categoriesCount={categoriesCount}
          saving={saving}
          onLockVault={onLockVault}
          onImportClick={onImportClick}
          onExportClick={onExportClick}
          onScanQrClick={onScanQrClick}
          onSignOut={onSignOut}
          onShowToast={onShowToast}
        />

        {/* =================================================================
            DESKTOP TWO-PANE SETTINGS MODAL (>= md)
           ================================================================= */}
        <div className="hidden md:flex w-full h-[640px] max-h-[88dvh] rounded-xl bg-[#121215] border border-white/[0.1] shadow-[0_28px_80px_rgba(0,0,0,0.92)] overflow-hidden">
          {/* LEFT SIDEBAR */}
          <aside className="w-[264px] bg-[#0c0c10] border-r border-white/[0.07] flex flex-col shrink-0">
            {/* Sidebar Header */}
            <div className="px-5 pt-5 pb-4 border-b border-white/[0.07]">
              <div className="flex items-center gap-2.5">
                <span className="text-[#ff9000] inline-flex items-center justify-center shrink-0">
                  <HugeiconsIcon icon={Settings02Icon} size={22} strokeWidth={1.9} />
                </span>
                <div className="min-w-0">
                  <h1 className="font-title text-[16px] font-bold text-white tracking-tight leading-tight">
                    Settings
                  </h1>
                  <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                    Account, security, and backups
                  </p>
                </div>
              </div>
            </div>

            {/* Compact Identity & Vault Metrics Card */}
            <div className="px-4 pt-4 pb-3">
              <div className="rounded-xl bg-[#15151a]/85 border border-white/[0.08] p-3.5 space-y-3">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    title="Update profile photo"
                    aria-label="Update profile photo"
                    className="relative group rounded-lg shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9000]"
                  >
                    {photoURL ? (
                      <img
                        src={photoURL}
                        alt={fullName}
                        className="w-10 h-10 rounded-lg object-cover border border-white/[0.14]"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-[#ff9000] text-black flex items-center justify-center font-title font-bold text-sm">
                        {initials}
                      </div>
                    )}
                    <span className="absolute inset-0 rounded-lg bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity">
                      <HugeiconsIcon icon={Camera01Icon} size={14} strokeWidth={2} />
                    </span>
                  </button>
                  <div className="min-w-0">
                    <div className="font-title text-[13px] font-bold text-white truncate leading-snug">
                      {fullName}
                    </div>
                    <div className="text-[11px] text-zinc-400 truncate mt-0.5">
                      {email || 'Personal Vault'}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 divide-x divide-white/[0.07] pt-2.5 border-t border-white/[0.07] text-center">
                  <div className="px-1">
                    <div className="font-mono text-[13px] font-bold text-white leading-tight">
                      {linksCount}
                    </div>
                    <div className="text-[10px] text-zinc-500 mt-0.5">Links</div>
                  </div>
                  <div className="px-1">
                    <div className="font-mono text-[13px] font-bold text-white leading-tight">
                      {categoriesCount}
                    </div>
                    <div className="text-[10px] text-zinc-500 mt-0.5">Categories</div>
                  </div>
                  <div className="px-1">
                    <div className="font-mono text-[13px] font-bold text-[#ff9000] leading-tight">
                      {favoritesCount}
                    </div>
                    <div className="text-[10px] text-zinc-500 mt-0.5">Favorites</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Sidebar Vertical Navigation */}
            <nav
              aria-label="Settings sections"
              className="flex-1 overflow-y-auto px-3 py-1 space-y-1"
            >
              {navItems.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      playRetroClick();
                      setActiveSection(item.id);
                    }}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all cursor-pointer border ${
                      isActive
                        ? 'bg-[#17171e] border-white/[0.09] text-white shadow-[0_4px_16px_rgba(0,0,0,0.35)]'
                        : 'bg-transparent border-transparent text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.035]'
                    }`}
                  >
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[#ff9000]"
                      />
                    )}
                    <span
                      className={`inline-flex items-center justify-center shrink-0 transition-colors ${
                        isActive ? 'text-[#ff9000]' : 'text-zinc-500'
                      }`}
                    >
                      <HugeiconsIcon icon={item.icon} size={18} strokeWidth={1.9} />
                    </span>
                    <span className="font-title text-[13px] font-semibold truncate">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </nav>

            {/* Sidebar Bottom Sign Out */}
            <div className="p-3.5 border-t border-white/[0.07]">
              <button
                type="button"
                onClick={() => {
                  playRetroClick();
                  onSignOut();
                }}
                className="w-full h-9.5 px-3 rounded-lg bg-white/[0.025] hover:bg-red-500/10 border border-white/[0.07] hover:border-red-500/25 flex items-center gap-2.5 text-xs font-semibold text-zinc-400 hover:text-red-400 transition-colors cursor-pointer"
              >
                <HugeiconsIcon icon={Logout01Icon} size={16} strokeWidth={1.9} />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>

          {/* RIGHT CONTENT WORKSPACE */}
          <section className="flex-1 flex flex-col min-w-0 bg-[#111115]">
            {/* Content Top Header */}
            <header className="px-6 py-4.5 border-b border-white/[0.07] bg-[#121216] flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-[#ff9000] inline-flex items-center justify-center shrink-0">
                  <HugeiconsIcon icon={activeMeta.icon} size={22} strokeWidth={1.85} />
                </span>
                <div className="min-w-0">
                  <h2 className="font-title text-[16px] font-bold text-white tracking-tight leading-tight truncate">
                    {activeMeta.label}
                  </h2>
                  <p className="text-xs text-zinc-400 mt-0.5 truncate">
                    {activeMeta.subtitle}
                  </p>
                </div>
              </div>
            </header>

            {renderContentBody()}
          </section>
        </div>
      </div>
    );
  }
);
