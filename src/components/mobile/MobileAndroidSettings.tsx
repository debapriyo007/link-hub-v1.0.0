import React, { useEffect } from 'react';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import {
  ArrowLeft02Icon,
  ArrowRight01Icon,
  Camera01Icon,
  CloudDownloadIcon,
  CloudUploadIcon,
  EyeIcon,
  Key01Icon,
  LockSync01Icon,
  Logout01Icon,
  PaintBoardIcon,
  QrCodeIcon,
  SecurityCheckIcon,
  ShieldKeyIcon,
  SparklesIcon,
  UserCircleIcon,
  ViewOffSlashIcon,
  VolumeHighIcon,
} from '@hugeicons/core-free-icons';
import { GlassSelect } from '../ui/GlassSelect.tsx';
import { ToastVariant } from '../ui/Toast.tsx';
import { ThemeGalleryPanel } from '../ThemeGalleryPanel.tsx';
import { useAppTheme } from '../AppThemeProvider.tsx';
import { getAppThemeDefinition } from '../../utils/appThemes.ts';
import { playRetroClick } from '../../utils/sound.ts';

export type MobileSettingsSubView = 'root' | 'account' | 'security' | 'themes';

interface MobileAndroidSettingsProps {
  subView: MobileSettingsSubView;
  onChangeSubView: (view: MobileSettingsSubView) => void;
  onClose: () => void;
  fullName: string;
  initials: string;
  email: string;
  photoURL: string;
  firstName: string;
  lastName: string;
  timezone: string;
  timezoneOptions: { value: string; label: string }[];
  onChangeFirstName: (val: string) => void;
  onChangeLastName: (val: string) => void;
  onChangeEmail: (val: string) => void;
  onChangeTimezone: (val: string) => void;
  onPickPhoto: () => void;
  onRemovePhoto: () => void;
  onSaveAccount: (e?: React.FormEvent | React.MouseEvent) => Promise<void>;
  hasConfiguredPin: boolean;
  hasConfiguredRecoveryAnswer: boolean;
  pinInput: string;
  onChangePinInput: (val: string) => void;
  showPinInput: boolean;
  onToggleShowPin: () => void;
  onRemovePin: () => Promise<void>;
  securityQuestion: string;
  securityQuestions: string[];
  onChangeSecurityQuestion: (val: string) => void;
  securityAnswer: string;
  onChangeSecurityAnswer: (val: string) => void;
  showRecoveryAnswer: boolean;
  onToggleShowRecoveryAnswer: () => void;
  onSaveSecurity: (e?: React.FormEvent | React.MouseEvent) => Promise<void>;
  autoLockOnTabSwitch: boolean;
  onToggleAutoLock: () => void;
  soundEffects: boolean;
  onToggleSound: () => void;
  confettiOnSave: boolean;
  onToggleConfetti: () => void;
  linksCount: number;
  favoritesCount: number;
  categoriesCount: number;
  saving: boolean;
  onLockVault: () => void;
  onImportClick: () => void;
  onExportClick: () => void;
  onScanQrClick?: () => void;
  onSignOut: () => void;
  onShowToast?: (message: string, variant?: ToastVariant) => void;
}

export const MobileAndroidSettings: React.FC<MobileAndroidSettingsProps> = ({
  subView,
  onChangeSubView,
  onClose,
  fullName,
  initials,
  email,
  photoURL,
  firstName,
  lastName,
  timezone,
  timezoneOptions,
  onChangeFirstName,
  onChangeLastName,
  onChangeEmail,
  onChangeTimezone,
  onPickPhoto,
  onRemovePhoto,
  onSaveAccount,
  hasConfiguredPin,
  hasConfiguredRecoveryAnswer,
  pinInput,
  onChangePinInput,
  showPinInput,
  onToggleShowPin,
  onRemovePin,
  securityQuestion,
  securityQuestions,
  onChangeSecurityQuestion,
  securityAnswer,
  onChangeSecurityAnswer,
  showRecoveryAnswer,
  onToggleShowRecoveryAnswer,
  onSaveSecurity,
  autoLockOnTabSwitch,
  onToggleAutoLock,
  soundEffects,
  onToggleSound,
  confettiOnSave,
  onToggleConfetti,
  linksCount,
  favoritesCount,
  categoriesCount,
  saving,
  onLockVault,
  onImportClick,
  onExportClick,
  onScanQrClick,
  onSignOut,
  onShowToast,
}) => {
  const { appTheme, themeMode } = useAppTheme();
  const activeThemeDef = getAppThemeDefinition(appTheme);

  // Support Android hardware / gesture back inside sub-pages
  useEffect(() => {
    if (subView === 'root') return;
    if (!window.history.state?.__linkhubMobileSettingsSub) {
      try {
        window.history.pushState(
          { ...(window.history.state || {}), __linkhubMobileSettingsSub: subView },
          '',
          window.location.href
        );
      } catch {}
    }

    const handlePopState = () => {
      if (!window.history.state?.__linkhubMobileSettingsSub) {
        onChangeSubView('root');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [subView, onChangeSubView]);

  const navigateBackToRoot = () => {
    playRetroClick();
    if (window.history.state?.__linkhubMobileSettingsSub) {
      window.history.back();
    }
    onChangeSubView('root');
  };

  const renderAndroidSwitch = (checked: boolean, onToggle: () => void, label: string) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        playRetroClick();
        onToggle();
      }}
      className={`relative w-[46px] h-[26px] rounded-full p-0.5 transition-colors duration-200 shrink-0 cursor-pointer ${
        checked ? 'bg-[#FF9500]' : 'bg-[#252630] border border-white/[0.14]'
      }`}
    >
      <span
        className={`block w-5 h-5 rounded-full transition-transform duration-200 ${
          checked ? 'translate-x-5 bg-[#08090D]' : 'translate-x-0 bg-zinc-400'
        }`}
      />
    </button>
  );

  const renderRowLeadingIcon = (
    icon: IconSvgElement,
    tone: 'amber' | 'neutral' | 'danger' = 'neutral'
  ) => {
    const toneClass = tone === 'danger' ? 'text-red-400' : 'text-zinc-300';
    return (
      <span className={`w-6 h-6 inline-flex items-center justify-center shrink-0 ${toneClass}`}>
        <HugeiconsIcon icon={icon} size={20} strokeWidth={1.85} />
      </span>
    );
  };

  const timezoneShort = timezone.split(' ')[0] || timezone;

  /* ======================================================================
     SUB-SCREEN: THEMES & APPEARANCE
     ====================================================================== */
  if (subView === 'themes') {
    return (
      <div
        data-mobile-settings-view="themes"
        className="md:hidden w-full h-[100dvh] flex flex-col bg-[#08090D] text-white"
      >
        <header className="h-14 px-2 pt-[env(safe-area-inset-top)] border-b border-white/[0.07] bg-[#0B0C11] flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={navigateBackToRoot}
            aria-label="Back to Settings"
            className="w-11 h-11 rounded-lg text-zinc-200 active:bg-white/[0.08] flex items-center justify-center shrink-0 touch-manipulation"
          >
            <HugeiconsIcon icon={ArrowLeft02Icon} size={21} strokeWidth={2} />
          </button>
          <h1 className="font-title text-[18px] font-bold text-white tracking-tight truncate">
            Themes
          </h1>
        </header>

        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-5 pb-10">
          <ThemeGalleryPanel compact onShowToast={onShowToast} />
        </div>
      </div>
    );
  }

  /* ======================================================================
     SUB-SCREEN 1: ACCOUNT & PROFILE
     ====================================================================== */
  if (subView === 'account') {
    return (
      <div
        data-mobile-settings-view="account"
        className="md:hidden w-full h-[100dvh] flex flex-col bg-[#08090D] text-white"
      >
        {/* Android Top App Bar */}
        <header className="h-14 px-2 pt-[env(safe-area-inset-top)] border-b border-white/[0.07] bg-[#0B0C11] flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={navigateBackToRoot}
            aria-label="Back to Settings"
            className="w-11 h-11 rounded-lg text-zinc-200 active:bg-white/[0.08] flex items-center justify-center shrink-0 touch-manipulation"
          >
            <HugeiconsIcon icon={ArrowLeft02Icon} size={21} strokeWidth={2} />
          </button>
          <h1 className="font-title text-[18px] font-bold text-white tracking-tight truncate">
            Account &amp; Profile
          </h1>
        </header>

        <form
          id="mobile-android-account-form"
          onSubmit={onSaveAccount}
          className="flex-1 flex flex-col min-h-0 overflow-hidden"
          noValidate
        >
          <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-5 space-y-5">
            {/* Avatar Section */}
            <div className="rounded-xl bg-[#13141B] border border-white/[0.08] p-4 flex items-center gap-4">
              <button
                type="button"
                onClick={onPickPhoto}
                aria-label="Change profile photo"
                className="relative shrink-0 rounded-full focus:outline-none"
              >
                {photoURL ? (
                  <img
                    src={photoURL}
                    alt={fullName}
                    className="w-16 h-16 rounded-full object-cover border border-white/[0.14]"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-[#FF9500] text-black flex items-center justify-center font-title font-bold text-xl">
                    {initials}
                  </div>
                )}
                <span className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-[#1C1D26] border border-white/[0.14] text-white flex items-center justify-center">
                  <HugeiconsIcon icon={Camera01Icon} size={14} strokeWidth={2} />
                </span>
              </button>

              <div className="min-w-0 flex-1 space-y-2">
                <div>
                  <div className="font-title text-[14.5px] font-bold text-white leading-tight">
                    Profile Photo
                  </div>
                  <div className="text-[12px] text-[#A5A5B5] mt-0.5">
                    Shown on your profile
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onPickPhoto}
                    className="h-8.5 px-3 rounded-lg bg-[#1C1D26] border border-white/[0.1] active:bg-white/[0.1] text-[12px] font-semibold text-white transition-colors"
                  >
                    Change Photo
                  </button>
                  {photoURL && (
                    <button
                      type="button"
                      onClick={onRemovePhoto}
                      className="h-8.5 px-3 rounded-lg bg-red-500/10 border border-red-500/20 text-[12px] font-medium text-red-400 active:bg-red-500/20 transition-colors"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Identity Fields */}
            <div className="rounded-xl bg-[#13141B] border border-white/[0.08] p-4 space-y-4">
              <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#FF9500]">
                Personal Details
              </div>

              <div>
                <label
                  htmlFor="mobile-settings-first-name"
                  className="block text-[12px] font-medium text-zinc-300 mb-1.5"
                >
                  First Name
                </label>
                <input
                  id="mobile-settings-first-name"
                  type="text"
                  value={firstName}
                  onChange={(e) => onChangeFirstName(e.target.value)}
                  placeholder="First name"
                  className="w-full h-12 px-3.5 rounded-lg bg-[#0B0C11] border border-white/[0.1] focus:border-[#FF9500] text-[14px] text-white placeholder:text-zinc-500 outline-none transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="mobile-settings-last-name"
                  className="block text-[12px] font-medium text-zinc-300 mb-1.5"
                >
                  Last Name
                </label>
                <input
                  id="mobile-settings-last-name"
                  type="text"
                  value={lastName}
                  onChange={(e) => onChangeLastName(e.target.value)}
                  placeholder="Last name"
                  className="w-full h-12 px-3.5 rounded-lg bg-[#0B0C11] border border-white/[0.1] focus:border-[#FF9500] text-[14px] text-white placeholder:text-zinc-500 outline-none transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="mobile-settings-email"
                  className="block text-[12px] font-medium text-zinc-300 mb-1.5"
                >
                  Email Address
                </label>
                <input
                  id="mobile-settings-email"
                  type="email"
                  value={email}
                  onChange={(e) => onChangeEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-12 px-3.5 rounded-lg bg-[#0B0C11] border border-white/[0.1] focus:border-[#FF9500] text-[14px] text-white placeholder:text-zinc-500 outline-none transition-colors"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-zinc-300 mb-1.5">
                  Regional Timezone
                </label>
                <GlassSelect
                  value={timezone}
                  onChange={onChangeTimezone}
                  options={timezoneOptions}
                  ariaLabel="Timezone"
                  direction="up"
                />
              </div>
            </div>
          </div>

          {/* Bottom Thumb-Zone Action Bar */}
          <div className="px-4 py-3 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-white/[0.07] bg-[#0B0C11] shrink-0">
            <button
              type="submit"
              disabled={saving}
              className="w-full h-12 rounded-lg bg-[#FF9500] active:bg-[#e58600] disabled:opacity-60 text-black font-semibold text-[14px] transition-all touch-manipulation"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  /* ======================================================================
     SUB-SCREEN 2: VAULT LOCK & PIN
     ====================================================================== */
  if (subView === 'security') {
    return (
      <div
        data-mobile-settings-view="security"
        className="md:hidden w-full h-[100dvh] flex flex-col bg-[#08090D] text-white"
      >
        {/* Android Top App Bar */}
        <header className="h-14 px-2 pt-[env(safe-area-inset-top)] border-b border-white/[0.07] bg-[#0B0C11] flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={navigateBackToRoot}
            aria-label="Back to Settings"
            className="w-11 h-11 rounded-lg text-zinc-200 active:bg-white/[0.08] flex items-center justify-center shrink-0 touch-manipulation"
          >
            <HugeiconsIcon icon={ArrowLeft02Icon} size={21} strokeWidth={2} />
          </button>
          <h1 className="font-title text-[18px] font-bold text-white tracking-tight truncate">
            PIN Lock &amp; Recovery
          </h1>
        </header>

        <form
          id="mobile-android-security-form"
          onSubmit={onSaveSecurity}
          className="flex-1 flex flex-col min-h-0 overflow-hidden"
          noValidate
        >
          <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-5 space-y-5">
            {/* PIN Passcode Card */}
            <div className="rounded-xl bg-[#13141B] border border-white/[0.08] p-4 space-y-3.5">
              <div className="flex items-start gap-3">
                {renderRowLeadingIcon(Key01Icon)}
                <div className="min-w-0">
                  <div className="font-title text-[14.5px] font-bold text-white">
                    6-Digit Passcode
                  </div>
                  <p className="text-[12px] text-[#A5A5B5] mt-0.5 leading-relaxed">
                    {hasConfiguredPin
                      ? 'Your passcode is set. Enter a new 6-digit PIN to change it.'
                      : 'Lock your saved bookmarks with a 6-digit PIN.'}
                  </p>
                </div>
              </div>

              <div className="relative">
                <input
                  type={showPinInput ? 'text' : 'password'}
                  inputMode="numeric"
                  maxLength={6}
                  value={pinInput}
                  onChange={(e) => onChangePinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder={
                    hasConfiguredPin ? 'Enter new 6-digit PIN' : 'Enter 6-digit numeric PIN'
                  }
                  className="w-full h-12 pl-3.5 pr-11 rounded-lg bg-[#0B0C11] border border-white/[0.1] focus:border-[#FF9500] text-[14px] text-white font-mono tracking-[0.22em] placeholder:font-sans placeholder:tracking-normal placeholder:text-zinc-500 outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={onToggleShowPin}
                  aria-label={showPinInput ? 'Hide PIN' : 'Show PIN'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 active:text-white"
                >
                  <HugeiconsIcon
                    icon={showPinInput ? ViewOffSlashIcon : EyeIcon}
                    size={17}
                  />
                </button>
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    playRetroClick();
                    onLockVault();
                  }}
                  className="flex-1 h-10 rounded-lg bg-[#1C1D26] border border-white/[0.1] active:bg-white/[0.1] text-[12.5px] font-semibold text-white inline-flex items-center justify-center gap-2"
                >
                  <HugeiconsIcon icon={LockSync01Icon} size={15} strokeWidth={1.9} />
                  <span>Lock Vault</span>
                </button>

                {hasConfiguredPin && (
                  <button
                    type="button"
                    onClick={async () => {
                      playRetroClick();
                      onChangePinInput('');
                      await onRemovePin();
                    }}
                    className="h-10 px-3.5 rounded-lg bg-red-500/10 border border-red-500/25 text-[12.5px] font-semibold text-red-400 active:bg-red-500/20"
                  >
                    Remove PIN
                  </button>
                )}
              </div>
            </div>

            {/* Recovery Question Card */}
            <div className="rounded-xl bg-[#13141B] border border-white/[0.08] p-4 space-y-3.5">
              <div className="flex items-start gap-3">
                {renderRowLeadingIcon(SecurityCheckIcon)}
                <div className="min-w-0">
                  <div className="font-title text-[14.5px] font-bold text-white">
                    Recovery Question
                  </div>
                  <p className="text-[12px] text-[#A5A5B5] mt-0.5 leading-relaxed">
                    {hasConfiguredRecoveryAnswer
                      ? 'Recovery answer saved. You can update it anytime.'
                      : 'Helps you reset your PIN if you forget it.'}
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-zinc-300 mb-1.5">
                  Security Question <span className="text-[#FF9500]">*</span>
                </label>
                <GlassSelect
                  value={securityQuestion}
                  onChange={onChangeSecurityQuestion}
                  options={securityQuestions.map((q) => ({ value: q, label: q }))}
                  ariaLabel="Recovery security question"
                />
              </div>

              <div>
                <label
                  htmlFor="mobile-settings-recovery-answer"
                  className="block text-[12px] font-medium text-zinc-300 mb-1.5"
                >
                  Recovery Answer <span className="text-[#FF9500]">*</span>
                </label>
                <div className="relative">
                  <input
                    id="mobile-settings-recovery-answer"
                    type={showRecoveryAnswer ? 'text' : 'password'}
                    value={securityAnswer}
                    onChange={(e) => onChangeSecurityAnswer(e.target.value)}
                    placeholder={
                      hasConfiguredRecoveryAnswer
                        ? 'Enter new answer to replace saved'
                        : 'Enter your secret recovery answer'
                    }
                    className="w-full h-12 pl-3.5 pr-11 rounded-lg bg-[#0B0C11] border border-white/[0.1] focus:border-[#FF9500] text-[14px] text-white placeholder:text-zinc-500 outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={onToggleShowRecoveryAnswer}
                    aria-label={showRecoveryAnswer ? 'Hide answer' : 'Show answer'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 active:text-white"
                  >
                    <HugeiconsIcon
                      icon={showRecoveryAnswer ? ViewOffSlashIcon : EyeIcon}
                      size={17}
                    />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Thumb-Zone Action Bar */}
          <div className="px-4 py-3 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-white/[0.07] bg-[#0B0C11] shrink-0">
            <button
              type="submit"
              disabled={saving}
              className="w-full h-12 rounded-lg bg-[#FF9500] active:bg-[#e58600] disabled:opacity-60 text-black font-semibold text-[14px] transition-all touch-manipulation"
            >
              {saving ? 'Saving...' : 'Save Security'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  /* ======================================================================
     ROOT SCREEN: ANDROID SYSTEM SETTINGS LIST
     ====================================================================== */
  return (
    <div
      data-mobile-settings-view="root"
      className="md:hidden w-full h-[100dvh] flex flex-col bg-[#08090D] text-white"
    >
      {/* Android Top App Bar */}
      <header className="h-14 px-2 pt-[env(safe-area-inset-top)] border-b border-white/[0.07] bg-[#0B0C11] flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => {
            playRetroClick();
            onClose();
          }}
          aria-label="Back to bookmarks"
          className="w-11 h-11 rounded-lg text-zinc-200 active:bg-white/[0.08] flex items-center justify-center shrink-0 touch-manipulation"
        >
          <HugeiconsIcon icon={ArrowLeft02Icon} size={21} strokeWidth={2} />
        </button>
        <h1 className="font-title text-[19px] font-bold text-white tracking-tight truncate">
          Settings
        </h1>
      </header>

      {/* Scrollable Android Grouped Preference Lists */}
      <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 space-y-5 pb-[max(2rem,env(safe-area-inset-bottom))]">
        {/* Account Hero Summary Card */}
        <button
          type="button"
          onClick={() => {
            playRetroClick();
            onChangeSubView('account');
          }}
          className="w-full text-left rounded-xl bg-[#13141B] border border-white/[0.08] active:bg-[#191A24] p-4 transition-colors cursor-pointer touch-manipulation"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              {photoURL ? (
                <img
                  src={photoURL}
                  alt={fullName}
                  className="w-13 h-13 rounded-full object-cover border border-white/[0.14] shrink-0"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-13 h-13 rounded-full bg-[#FF9500] text-black flex items-center justify-center font-title font-bold text-base shrink-0">
                  {initials}
                </div>
              )}
              <div className="min-w-0">
                <div className="font-title text-[15.5px] font-bold text-white truncate leading-snug">
                  {fullName}
                </div>
                <div className="text-[12.5px] text-[#A5A5B5] truncate mt-0.5">
                  {email || 'Signed-in account'}
                </div>
              </div>
            </div>

            <HugeiconsIcon
              icon={ArrowRight01Icon}
              size={18}
              strokeWidth={2}
              className="text-zinc-500 shrink-0"
            />
          </div>

          <div className="grid grid-cols-3 divide-x divide-white/[0.07] mt-3.5 pt-3 border-t border-white/[0.07] text-center">
            <div>
              <div className="text-[14px] font-bold text-white leading-tight">{linksCount}</div>
              <div className="text-[10.5px] text-[#8E8E9E] mt-0.5">Links</div>
            </div>
            <div>
              <div className="text-[14px] font-bold text-white leading-tight">
                {categoriesCount}
              </div>
              <div className="text-[10.5px] text-[#8E8E9E] mt-0.5">Categories</div>
            </div>
            <div>
              <div className="text-[14px] font-bold text-[#FF9500] leading-tight">
                {favoritesCount}
              </div>
              <div className="text-[10.5px] text-[#8E8E9E] mt-0.5">Favorites</div>
            </div>
          </div>
        </button>

        {/* Group 1: Account & Security */}
        <section>
          <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#FF9500] px-1 mb-2">
            Account &amp; Security
          </h2>
          <div className="rounded-xl bg-[#13141B] border border-white/[0.08] divide-y divide-white/[0.06] overflow-hidden">
            <button
              type="button"
              onClick={() => {
                playRetroClick();
                onChangeSubView('account');
              }}
              className="w-full px-3.5 py-3.5 flex items-center justify-between gap-3 text-left active:bg-white/[0.05] transition-colors cursor-pointer touch-manipulation"
            >
              <div className="flex items-center gap-3 min-w-0">
                {renderRowLeadingIcon(UserCircleIcon)}
                <div className="min-w-0">
                  <div className="font-title text-[14px] font-semibold text-white">
                    Personal Information
                  </div>
                  <div className="text-[12px] text-[#9A9AAA] truncate mt-0.5">
                    {fullName} &middot; {timezoneShort}
                  </div>
                </div>
              </div>
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                size={17}
                strokeWidth={2}
                className="text-zinc-500 shrink-0"
              />
            </button>

            <button
              type="button"
              onClick={() => {
                playRetroClick();
                onChangeSubView('security');
              }}
              className="w-full px-3.5 py-3.5 flex items-center justify-between gap-3 text-left active:bg-white/[0.05] transition-colors cursor-pointer touch-manipulation"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                {renderRowLeadingIcon(ShieldKeyIcon)}
                <div className="min-w-0">
                  <div className="font-title text-[14px] font-semibold text-white">
                    PIN Lock &amp; Recovery
                  </div>
                  <div className="text-[12px] text-[#9A9AAA] truncate mt-0.5">
                    {hasConfiguredPin ? '6-digit PIN enabled' : 'PIN not set'} &middot;{' '}
                    {hasConfiguredRecoveryAnswer ? 'Recovery set' : 'Recovery not set'}
                  </div>
                </div>
              </div>
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                size={17}
                strokeWidth={2}
                className="text-zinc-500 shrink-0"
              />
            </button>

            <button
              type="button"
              onClick={() => {
                playRetroClick();
                onLockVault();
              }}
              className="w-full px-3.5 py-3.5 flex items-center justify-between gap-3 text-left active:bg-white/[0.05] transition-colors cursor-pointer touch-manipulation"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                {renderRowLeadingIcon(LockSync01Icon)}
                <div className="min-w-0">
                  <div className="font-title text-[14px] font-semibold text-white">
                    Lock Screen Now
                  </div>
                  <div className="text-[12px] text-[#9A9AAA] truncate mt-0.5">
                    Require PIN to view your links
                  </div>
                </div>
              </div>
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                size={17}
                strokeWidth={2}
                className="text-zinc-500 shrink-0"
              />
            </button>
          </div>
        </section>

        {/* Group: Appearance & Themes */}
        <section>
          <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#FF9500] px-1 mb-2">
            Appearance
          </h2>
          <div className="rounded-xl bg-[#13141B] border border-white/[0.08] overflow-hidden">
            <button
              type="button"
              onClick={() => {
                playRetroClick();
                onChangeSubView('themes');
              }}
              className="w-full px-3.5 py-3.5 flex items-center justify-between gap-3 text-left active:bg-white/[0.05] transition-colors cursor-pointer touch-manipulation"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                {renderRowLeadingIcon(PaintBoardIcon)}
                <div className="min-w-0">
                  <div className="font-title text-[14px] font-semibold text-white">
                    Themes
                  </div>
                  <div className="text-[12px] text-[#9A9AAA] truncate mt-0.5 flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full inline-block shrink-0"
                      style={{ backgroundColor: activeThemeDef.accentHex }}
                    />
                    <span>
                      {activeThemeDef.name}
                      {themeMode === 'auto' ? ' · Auto' : ''}
                    </span>
                  </div>
                </div>
              </div>
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                size={17}
                strokeWidth={2}
                className="text-zinc-500 shrink-0"
              />
            </button>
          </div>
        </section>

        {/* Group 2: Preferences (Native Android Switches) */}
        <section>
          <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#FF9500] px-1 mb-2">
            Preferences
          </h2>
          <div className="rounded-xl bg-[#13141B] border border-white/[0.08] divide-y divide-white/[0.06] overflow-hidden">
            <div
              onClick={() => {
                playRetroClick();
                onToggleAutoLock();
              }}
              className="px-3.5 py-3.5 flex items-center justify-between gap-3 active:bg-white/[0.04] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                {renderRowLeadingIcon(SecurityCheckIcon)}
                <div className="min-w-0">
                  <div className="font-title text-[14px] font-semibold text-white">
                    Auto-Lock on App Switch
                  </div>
                  <div className="text-[12px] text-[#9A9AAA] mt-0.5">
                    Lock when switching tabs or leaving the app
                  </div>
                </div>
              </div>
              {renderAndroidSwitch(
                autoLockOnTabSwitch,
                onToggleAutoLock,
                'Auto-Lock on App Switch'
              )}
            </div>

            <div
              onClick={() => {
                playRetroClick();
                onToggleSound();
              }}
              className="px-3.5 py-3.5 flex items-center justify-between gap-3 active:bg-white/[0.04] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                {renderRowLeadingIcon(VolumeHighIcon)}
                <div className="min-w-0">
                  <div className="font-title text-[14px] font-semibold text-white">
                    Sound Effects
                  </div>
                  <div className="text-[12px] text-[#9A9AAA] mt-0.5">
                    Play click sounds when tapping buttons
                  </div>
                </div>
              </div>
              {renderAndroidSwitch(soundEffects, onToggleSound, 'Sound Effects')}
            </div>

            <div
              onClick={() => {
                playRetroClick();
                onToggleConfetti();
              }}
              className="px-3.5 py-3.5 flex items-center justify-between gap-3 active:bg-white/[0.04] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                {renderRowLeadingIcon(SparklesIcon)}
                <div className="min-w-0">
                  <div className="font-title text-[14px] font-semibold text-white">
                    Save Confetti
                  </div>
                  <div className="text-[12px] text-[#9A9AAA] mt-0.5">
                    Show confetti when saving a bookmark
                  </div>
                </div>
              </div>
              {renderAndroidSwitch(confettiOnSave, onToggleConfetti, 'Save Confetti')}
            </div>
          </div>
        </section>

        {/* Group 3: Bookmarks & Backups */}
        <section>
          <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#FF9500] px-1 mb-2">
            Bookmarks &amp; Backups
          </h2>
          <div className="rounded-xl bg-[#13141B] border border-white/[0.08] divide-y divide-white/[0.06] overflow-hidden">
            <button
              type="button"
              onClick={() => {
                playRetroClick();
                onImportClick();
              }}
              className="w-full px-3.5 py-3.5 flex items-center justify-between gap-3 text-left active:bg-white/[0.05] transition-colors cursor-pointer touch-manipulation"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                {renderRowLeadingIcon(CloudUploadIcon)}
                <div className="min-w-0">
                  <div className="font-title text-[14px] font-semibold text-white">
                    Import Bookmarks
                  </div>
                  <div className="text-[12px] text-[#9A9AAA] truncate mt-0.5">
                    HTML or JSON files from browsers
                  </div>
                </div>
              </div>
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                size={17}
                strokeWidth={2}
                className="text-zinc-500 shrink-0"
              />
            </button>

            <button
              type="button"
              onClick={() => {
                playRetroClick();
                onExportClick();
              }}
              className="w-full px-3.5 py-3.5 flex items-center justify-between gap-3 text-left active:bg-white/[0.05] transition-colors cursor-pointer touch-manipulation"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                {renderRowLeadingIcon(CloudDownloadIcon)}
                <div className="min-w-0">
                  <div className="font-title text-[14px] font-semibold text-white">
                    Export Bookmarks
                  </div>
                  <div className="text-[12px] text-[#9A9AAA] truncate mt-0.5">
                    Save {linksCount} links &amp; {categoriesCount} categories
                  </div>
                </div>
              </div>
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                size={17}
                strokeWidth={2}
                className="text-zinc-500 shrink-0"
              />
            </button>

            {onScanQrClick && (
              <button
                type="button"
                onClick={() => {
                  playRetroClick();
                  onScanQrClick();
                }}
                className="w-full px-3.5 py-3.5 flex items-center justify-between gap-3 text-left active:bg-white/[0.05] transition-colors cursor-pointer touch-manipulation"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {renderRowLeadingIcon(QrCodeIcon)}
                  <div className="min-w-0">
                    <div className="font-title text-[14px] font-semibold text-white">
                      Scan Share Code
                    </div>
                    <div className="text-[12px] text-[#9A9AAA] truncate mt-0.5">
                      Import shared bookmarks via QR
                    </div>
                  </div>
                </div>
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  size={17}
                  strokeWidth={2}
                  className="text-zinc-500 shrink-0"
                />
              </button>
            )}
          </div>
        </section>

        {/* Group 4: Session */}
        <section>
          <div className="rounded-xl bg-[#13141B] border border-white/[0.08] overflow-hidden">
            <button
              type="button"
              onClick={() => {
                playRetroClick();
                onSignOut();
              }}
              className="w-full px-3.5 py-3.5 flex items-center justify-between gap-3 text-left active:bg-red-500/10 transition-colors cursor-pointer touch-manipulation"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                {renderRowLeadingIcon(Logout01Icon, 'danger')}
                <div className="min-w-0">
                  <div className="font-title text-[14px] font-semibold text-red-400">Sign Out</div>
                  <div className="text-[12px] text-[#9A9AAA] truncate mt-0.5">
                    {email || 'Sign out of this device'}
                  </div>
                </div>
              </div>
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                size={17}
                strokeWidth={2}
                className="text-zinc-500 shrink-0"
              />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
