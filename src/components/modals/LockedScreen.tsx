import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Eye, EyeOff, Delete, ArrowLeft } from 'lucide-react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowLeft02Icon,
  LockSync01Icon,
  ViewIcon,
  ViewOffSlashIcon,
} from '@hugeicons/core-free-icons';
import { playRetroClick, playRetroBeep, playRetroUnlockChime } from '../../utils/sound.ts';
import { LinkHubLogo } from '../LinkHubLogo.tsx';
import { GlassSelect } from '../ui/GlassSelect.tsx';
import { ToastVariant } from '../ui/Toast.tsx';

const SECURITY_QUESTIONS = [
  'What is your signed-in account email address?',
  'What was the name of your first pet?',
  'What city were you born in?',
  'What was the name of your first school?',
  'What is your favorite childhood book or movie?',
  "What is your mother's maiden name?",
  'What was the make of your first car?',
];

const KEYPAD_KEYS: ReadonlyArray<{ digit: string; letters: string }> = [
  { digit: '1', letters: '' },
  { digit: '2', letters: 'ABC' },
  { digit: '3', letters: 'DEF' },
  { digit: '4', letters: 'GHI' },
  { digit: '5', letters: 'JKL' },
  { digit: '6', letters: 'MNO' },
  { digit: '7', letters: 'PQRS' },
  { digit: '8', letters: 'TUV' },
  { digit: '9', letters: 'WXYZ' },
];

interface LockedScreenProps {
  onUnlock: () => void;
  hasPin: boolean;
  onVerifyPin: (candidatePin: string) => Promise<boolean>;
  userName?: string;
  securityQuestion?: string;
  hasSecurityAnswer?: boolean;
  onVerifySecurityAnswer: (answer: string) => Promise<boolean>;
  onReauthenticateRecovery?: (password?: string) => Promise<boolean>;
  canReauthenticatePassword?: boolean;
  canReauthenticateGoogle?: boolean;
  onResetPin: (
    newPin: string | null,
    recovery?: { securityQuestion: string; securityAnswerPlain: string }
  ) => Promise<void> | void;
  onShowToast?: (message: string, variant?: ToastVariant) => void;
}

export const LockedScreen: React.FC<LockedScreenProps> = ({
  onUnlock,
  hasPin,
  onVerifyPin,
  userName,
  securityQuestion,
  hasSecurityAnswer = false,
  onVerifySecurityAnswer,
  onReauthenticateRecovery,
  canReauthenticatePassword = false,
  canReauthenticateGoogle = false,
  onResetPin,
  onShowToast,
}) => {
  const [pin, setPin] = useState('');
  const [pendingNewPin, setPendingNewPin] = useState('');
  const [showNumbers, setShowNumbers] = useState(false);
  const [pinError, setPinError] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [mode, setMode] = useState<
    'unlock' | 'security-question' | 'set-new-pin' | 'setup-recovery'
  >('unlock');
  const [answerInput, setAnswerInput] = useState('');
  const [reauthPassword, setReauthPassword] = useState('');
  const [setupQuestion, setSetupQuestion] = useState(
    securityQuestion && SECURITY_QUESTIONS.includes(securityQuestion)
      ? securityQuestion
      : SECURITY_QUESTIONS[0]
  );
  const [setupAnswer, setSetupAnswer] = useState('');
  const [recoveryVerified, setRecoveryVerified] = useState(false);
  const [enterCycle, setEnterCycle] = useState(1);
  const [isRevealing, setIsRevealing] = useState(
    () => typeof document === 'undefined' || document.visibilityState === 'visible'
  );
  const wasHiddenRef = useRef(
    typeof document !== 'undefined' && document.visibilityState === 'hidden'
  );

  // Replay the zoom-in entrance smoothly the moment the user switches back to this tab
  useEffect(() => {
    let rafId = 0;

    const triggerReveal = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      setIsRevealing(false);
      rafId = window.requestAnimationFrame(() => {
        setEnterCycle((c) => c + 1);
        setIsRevealing(true);
      });
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        if (rafId) window.cancelAnimationFrame(rafId);
        wasHiddenRef.current = true;
        setIsRevealing(false);
      } else if (document.visibilityState === 'visible') {
        if (wasHiddenRef.current) {
          wasHiddenRef.current = false;
          triggerReveal();
        } else {
          setIsRevealing(true);
        }
      }
    };

    const handleWindowFocus = () => {
      if (wasHiddenRef.current && document.visibilityState === 'visible') {
        wasHiddenRef.current = false;
        triggerReveal();
      }
    };

    if (wasHiddenRef.current && document.visibilityState === 'visible') {
      wasHiddenRef.current = false;
      triggerReveal();
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleWindowFocus);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, []);

  const activeQuestion =
    securityQuestion && securityQuestion.trim().length > 0
      ? securityQuestion
      : 'Verify your identity to reset your Security PIN';

  const handleDigit = useCallback(
    async (digit: string) => {
      if (verifying || pin.length >= 6) return;
      playRetroClick();
      const nextPin = pin + digit;
      setPin(nextPin);
      setPinError(false);

      if (nextPin.length === 6) {
        setVerifying(true);
        try {
          if (mode === 'set-new-pin') {
            if (hasPin && !recoveryVerified) {
              playRetroBeep();
              onShowToast?.('Verify your recovery challenge before resetting PIN.', 'error');
              setMode('security-question');
              setPin('');
              return;
            }
            if (!hasSecurityAnswer) {
              setPendingNewPin(nextPin);
              setPin('');
              setMode('setup-recovery');
              return;
            }
            playRetroUnlockChime();
            await onResetPin(nextPin);
            return;
          }

          const valid = await onVerifyPin(nextPin);
          if (valid) {
            playRetroUnlockChime();
            onUnlock();
          } else {
            playRetroBeep();
            setPinError(true);
            onShowToast?.('Incorrect PIN code. Try again!', 'error');
            setTimeout(() => {
              setPin('');
              setPinError(false);
            }, 380);
          }
        } catch {
          playRetroBeep();
          onShowToast?.('Verification failed. Please try again.', 'error');
          setPin('');
        } finally {
          setVerifying(false);
        }
      }
    },
    [
      pin,
      verifying,
      mode,
      hasPin,
      hasSecurityAnswer,
      recoveryVerified,
      onVerifyPin,
      onUnlock,
      onResetPin,
      onShowToast,
    ]
  );

  const handleCompleteRecoverySetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (verifying) return;
    const cleanAnswer = setupAnswer.trim();
    if (!cleanAnswer) {
      playRetroBeep();
      onShowToast?.('Security question answer is mandatory to set your PIN.', 'error');
      return;
    }
    if (pendingNewPin.length !== 6) {
      setMode('set-new-pin');
      return;
    }
    setVerifying(true);
    try {
      playRetroUnlockChime();
      await onResetPin(pendingNewPin, {
        securityQuestion: setupQuestion,
        securityAnswerPlain: cleanAnswer,
      });
      setPendingNewPin('');
      setSetupAnswer('');
    } finally {
      setVerifying(false);
    }
  };

  const handleClear = useCallback(() => {
    if (verifying) return;
    playRetroClick();
    setPin('');
    setPinError(false);
  }, [verifying]);

  const handleDelete = useCallback(() => {
    if (verifying || pin.length === 0) return;
    playRetroClick();
    setPin((prev) => prev.slice(0, -1));
    setPinError(false);
  }, [pin.length, verifying]);

  // Allow typing digits and Backspace on physical keyboard
  useEffect(() => {
    if (
      mode === 'security-question' ||
      mode === 'setup-recovery' ||
      (!hasPin && mode !== 'set-new-pin')
    )
      return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        void handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleDelete();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleClear();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, hasPin, handleDigit, handleDelete, handleClear]);

  const handleVerifySecurityQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (verifying) return;

    if (hasSecurityAnswer) {
      const cleanInput = answerInput.trim();
      if (!cleanInput) {
        playRetroBeep();
        onShowToast?.('Please enter your recovery answer to continue!', 'error');
        return;
      }
      setVerifying(true);
      try {
        const matched = await onVerifySecurityAnswer(cleanInput);
        if (!matched) {
          playRetroBeep();
          onShowToast?.('Incorrect recovery answer.', 'error');
          return;
        }
        playRetroUnlockChime();
        setRecoveryVerified(true);
        setAnswerInput('');
        setPin('');
        setMode('set-new-pin');
      } finally {
        setVerifying(false);
      }
      return;
    }

    if (onReauthenticateRecovery) {
      if (canReauthenticatePassword && !canReauthenticateGoogle && !reauthPassword) {
        playRetroBeep();
        onShowToast?.('Enter your account password to verify ownership.', 'error');
        return;
      }
      setVerifying(true);
      try {
        const ok = await onReauthenticateRecovery(reauthPassword || undefined);
        if (!ok) {
          playRetroBeep();
          onShowToast?.('Account re-authentication failed.', 'error');
          return;
        }
        playRetroUnlockChime();
        setRecoveryVerified(true);
        setReauthPassword('');
        setPin('');
        setMode('set-new-pin');
      } finally {
        setVerifying(false);
      }
      return;
    }

    playRetroBeep();
    onShowToast?.('Sign out and re-authenticate to reset an unconfigured recovery PIN.', 'error');
  };

  return (
    <div
      data-lock-screen="true"
      data-lock-revealed={isRevealing ? 'true' : 'false'}
      data-lock-cycle={enterCycle}
      className="min-h-[100dvh] bg-[#F4F4F6] md:bg-[#EAEAEF] dark:bg-[#08090D] dark:md:bg-[#0a0a0d] text-zinc-900 dark:text-white select-none relative overflow-hidden font-sans transition-colors"
    >
      {/* Unified Whole-Component Lock Stage with Zoom-In Entrance */}
      <div
        key={`stage-${enterCycle}`}
        data-lock-stage="true"
        className={`relative w-full min-h-[100dvh] flex flex-col items-stretch md:items-center md:justify-center md:p-4 ${
          isRevealing ? 'lock-stage-zoom-in' : 'opacity-0 scale-[0.94]'
        }`}
      >
        {/* ================================================================ */}
        {/* MOBILE (< md): Full-Screen Native Android Application Lock Screen */}
        {/* ================================================================ */}
        <div
          data-mobile-lock-screen="true"
          className="md:hidden relative w-full min-h-[100dvh] flex flex-col bg-[#F4F4F6] bg-[radial-gradient(ellipse_80%_34%_at_50%_0%,rgba(255,149,0,0.12)_0%,rgba(255,149,0,0.03)_45%,transparent_78%)] dark:bg-[#08090D] dark:bg-[radial-gradient(ellipse_80%_34%_at_50%_0%,rgba(255,149,0,0.09)_0%,rgba(255,149,0,0.025)_45%,transparent_78%)] text-zinc-900 dark:text-white overflow-y-auto transition-colors"
        >
          {mode === 'security-question' ? (
            /* Android Native Sub-Screen: Security Recovery */
            <div className="flex-1 flex flex-col justify-between px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.75rem,env(safe-area-inset-bottom))]">
              <div>
                {/* Android Top App Bar */}
                <div className="flex items-center gap-3 h-12 -ml-2 mb-6">
                  <button
                    type="button"
                    onClick={() => {
                      playRetroClick();
                      setMode('unlock');
                    }}
                    aria-label="Back to lock screen"
                    className="w-10 h-10 rounded-lg flex items-center justify-center text-zinc-600 active:bg-black/[0.06] active:text-zinc-950 dark:text-zinc-300 dark:active:bg-white/[0.08] dark:active:text-white transition-colors"
                  >
                    <HugeiconsIcon icon={ArrowLeft02Icon} size={22} strokeWidth={2} />
                  </button>
                  <span className="font-title font-semibold text-[17px] text-zinc-900 dark:text-white tracking-tight">
                    Security Recovery
                  </span>
                </div>

                <div className="mb-6">
                  <h1 className="font-title font-bold text-[22px] text-zinc-950 dark:text-white tracking-tight mb-1.5">
                    {hasSecurityAnswer ? 'Verify Recovery Answer' : 'Verify Your Account'}
                  </h1>
                  <p className="text-[13px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    {hasSecurityAnswer
                      ? 'Answer your secret recovery question to reset your 6-digit PIN.'
                      : 'Re-authenticate your signed-in account to reset your 6-digit PIN.'}
                  </p>
                </div>

                <form
                  id="mobile-recovery-form"
                  onSubmit={handleVerifySecurityQuestion}
                  className="space-y-4"
                  noValidate
                >
                  <div className="p-4 rounded-lg bg-white dark:bg-[#14151C] border border-black/[0.08] dark:border-white/[0.08] shadow-xs dark:shadow-none">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#d97706] dark:text-[#FF9500] mb-1.5">
                      {hasSecurityAnswer ? 'Security Question' : 'Account Verification'}
                    </div>
                    <p className="text-[14px] font-medium text-zinc-900 dark:text-zinc-100 leading-snug">
                      {activeQuestion}
                    </p>
                  </div>

                  {hasSecurityAnswer ? (
                    <div>
                      <label
                        htmlFor="mobile-recovery-answer"
                        className="block text-[12px] font-medium text-zinc-600 dark:text-zinc-400 mb-2"
                      >
                        Recovery Answer
                      </label>
                      <input
                        id="mobile-recovery-answer"
                        type="password"
                        value={answerInput}
                        onChange={(e) => setAnswerInput(e.target.value)}
                        placeholder="Enter your recovery answer"
                        className="w-full h-12 px-4 rounded-lg bg-white dark:bg-[#14151C] border border-black/[0.1] dark:border-white/[0.1] focus:border-[#FF9500] text-[14px] text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 outline-none transition-colors"
                      />
                    </div>
                  ) : canReauthenticatePassword && !canReauthenticateGoogle ? (
                    <div>
                      <label
                        htmlFor="mobile-reauth-password"
                        className="block text-[12px] font-medium text-zinc-600 dark:text-zinc-400 mb-2"
                      >
                        Account Password
                      </label>
                      <input
                        id="mobile-reauth-password"
                        type="password"
                        value={reauthPassword}
                        onChange={(e) => setReauthPassword(e.target.value)}
                        placeholder="Enter your account password"
                        className="w-full h-12 px-4 rounded-lg bg-white dark:bg-[#14151C] border border-black/[0.1] dark:border-white/[0.1] focus:border-[#FF9500] text-[14px] text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 outline-none transition-colors"
                      />
                    </div>
                  ) : null}
                </form>
              </div>

              {/* Android Bottom Action Bar */}
              <div className="pt-6 space-y-2.5">
                <button
                  type="submit"
                  form="mobile-recovery-form"
                  disabled={verifying}
                  className="w-full h-12 rounded-lg bg-[#FF9500] active:bg-[#e58600] disabled:opacity-60 active:scale-[0.99] text-black font-semibold text-[14px] transition-all"
                >
                  {verifying ? 'Verifying...' : 'Verify & Continue'}
                </button>
              </div>
            </div>
          ) : mode === 'setup-recovery' ? (
            /* Android Native Sub-Screen: Mandatory Recovery Question Setup */
            <div className="flex-1 flex flex-col justify-between px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.75rem,env(safe-area-inset-bottom))]">
              <div>
                {/* Android Top App Bar */}
                <div className="flex items-center gap-3 h-12 -ml-2 mb-6">
                  <button
                    type="button"
                    onClick={() => {
                      playRetroClick();
                      setPendingNewPin('');
                      setPin('');
                      setMode('set-new-pin');
                    }}
                    aria-label="Back to PIN entry"
                    className="w-10 h-10 rounded-lg flex items-center justify-center text-zinc-600 active:bg-black/[0.06] active:text-zinc-950 dark:text-zinc-300 dark:active:bg-white/[0.08] dark:active:text-white transition-colors"
                  >
                    <HugeiconsIcon icon={ArrowLeft02Icon} size={22} strokeWidth={2} />
                  </button>
                  <span className="font-title font-semibold text-[17px] text-zinc-900 dark:text-white tracking-tight">
                    Recovery Setup
                  </span>
                </div>

                <div className="mb-6">
                  <h1 className="font-title font-bold text-[22px] text-zinc-950 dark:text-white tracking-tight mb-1.5">
                    Recovery Question Required
                  </h1>
                  <p className="text-[13px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    Choose a security question so you can always recover access if you forget your PIN.
                  </p>
                </div>

                <form
                  id="mobile-setup-recovery-form"
                  onSubmit={handleCompleteRecoverySetup}
                  className="space-y-4"
                  noValidate
                >
                  <div>
                    <label className="block text-[12px] font-medium text-zinc-600 dark:text-zinc-400 mb-2">
                      Security Question <span className="text-[#FF9500]">*</span>
                    </label>
                    <GlassSelect
                      value={setupQuestion}
                      onChange={(val) => setSetupQuestion(val)}
                      options={SECURITY_QUESTIONS.map((q) => ({ value: q, label: q }))}
                      ariaLabel="Security Question"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="mobile-setup-answer"
                      className="block text-[12px] font-medium text-zinc-600 dark:text-zinc-400 mb-2"
                    >
                      Recovery Answer <span className="text-[#FF9500]">*</span>
                    </label>
                    <input
                      id="mobile-setup-answer"
                      type="password"
                      value={setupAnswer}
                      onChange={(e) => setSetupAnswer(e.target.value)}
                      placeholder="Enter your secret recovery answer"
                      className="w-full h-12 px-4 rounded-lg bg-white dark:bg-[#14151C] border border-black/[0.1] dark:border-white/[0.1] focus:border-[#FF9500] text-[14px] text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 outline-none transition-colors"
                    />
                  </div>
                </form>
              </div>

              {/* Android Bottom Action Bar */}
              <div className="pt-6">
                <button
                  type="submit"
                  form="mobile-setup-recovery-form"
                  disabled={verifying}
                  className="w-full h-12 rounded-lg bg-[#FF9500] active:bg-[#e58600] disabled:opacity-60 active:scale-[0.99] text-black font-semibold text-[14px] transition-all"
                >
                  {verifying ? 'Saving...' : 'Save PIN & Recovery'}
                </button>
              </div>
            </div>
          ) : hasPin || mode === 'set-new-pin' ? (
            /* Android Native Full-Screen PIN Lock Screen */
            <div className="flex-1 flex flex-col justify-between items-center px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
              {/* Top Section: Brand + Lock Emblem + Prompt + Passcode Indicators */}
              <div className="w-full flex flex-col items-center text-center pt-1 mt-[clamp(0.5rem,calc((100dvh-600px)*0.32),5.5rem)]">
                <div className="mb-3.5 opacity-95">
                  <LinkHubLogo size="lg" />
                </div>

                {/* Borderless Android Lock Icon */}
                <div className="mb-2.5 flex items-center justify-center">
                  <HugeiconsIcon
                    icon={LockSync01Icon}
                    size={44}
                    strokeWidth={1.65}
                    className={pinError ? 'text-red-400 transition-colors' : 'text-[#FF9500] transition-colors'}
                  />
                </div>

                <h1 className="font-title font-bold text-[20px] text-zinc-950 dark:text-white tracking-tight">
                  {mode === 'set-new-pin' ? 'Create Security PIN' : 'Enter Security PIN'}
                </h1>
                <p className="text-[12.5px] text-zinc-600 dark:text-zinc-400 mt-1">
                  {mode === 'set-new-pin'
                    ? 'Choose a 6-digit PIN to protect your vault'
                    : userName
                      ? `Locked for ${userName}`
                      : 'Enter your 6-digit PIN to unlock'}
                </p>

                {/* 6-Digit Android Passcode Indicator (Dots or Visible Numeral Tiles) */}
                <div
                  aria-label={`${pin.length} of 6 PIN digits entered`}
                  className={`mt-4 mb-2 min-h-[40px] flex items-center justify-center ${
                    showNumbers ? 'gap-2' : 'gap-3.5'
                  } ${pinError ? 'pin-shake' : ''}`}
                >
                  {Array.from({ length: 6 }).map((_, i) => {
                    const isFilled = i < pin.length;
                    if (showNumbers) {
                      return (
                        <div
                          key={i}
                          className={`w-9 h-10 rounded-lg flex items-center justify-center text-[17px] font-bold tabular-nums transition-all duration-150 ${
                            pinError
                              ? 'bg-red-500/15 border border-red-400 text-red-600 dark:text-red-300'
                              : isFilled
                                ? 'bg-white border border-[#FF9500] text-zinc-950 dark:bg-[#181922] dark:text-white shadow-xs dark:shadow-none'
                                : 'bg-white/70 border border-black/[0.12] dark:bg-[#121319] dark:border-white/[0.1] text-transparent'
                          }`}
                        >
                          {isFilled ? pin[i] : '•'}
                        </div>
                      );
                    }
                    return (
                      <div
                        key={i}
                        className={`w-3 h-3 rounded-full transition-all duration-150 ${
                          pinError
                            ? 'bg-red-500 border border-red-400 scale-110'
                            : isFilled
                              ? 'bg-[#FF9500] border border-[#FF9500] scale-110'
                              : 'bg-transparent border-[1.75px] border-black/25 dark:border-white/25'
                        }`}
                      />
                    );
                  })}
                </div>

                {/* Show / Hide PIN Numbers Toggle */}
                <button
                  type="button"
                  onClick={() => setShowNumbers(!showNumbers)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[12px] font-medium text-zinc-600 active:bg-black/[0.06] active:text-zinc-950 dark:text-zinc-400 dark:active:bg-white/[0.06] dark:active:text-white transition-colors"
                >
                  <HugeiconsIcon
                    icon={showNumbers ? ViewOffSlashIcon : ViewIcon}
                    size={15}
                    strokeWidth={1.85}
                  />
                  <span>{showNumbers ? 'Hide numbers' : 'Show numbers'}</span>
                </button>
              </div>

              {/* Lower Thumb-Zone: Native Android 3x4 Circular Keypad + Bottom Action */}
              <div className="w-full flex flex-col items-center mt-2">
                <div className="w-full max-w-[288px] grid grid-cols-3 gap-x-4 min-[360px]:gap-x-5 gap-y-3 place-items-center">
                  {KEYPAD_KEYS.map(({ digit, letters }) => (
                    <button
                      key={digit}
                      type="button"
                      onClick={() => handleDigit(digit)}
                      aria-label={`Digit ${digit}`}
                      className="group w-[72px] h-[72px] min-[375px]:w-[74px] min-[375px]:h-[74px] rounded-full bg-white border border-black/[0.08] shadow-xs text-zinc-900 dark:bg-[#15161D] dark:border-white/[0.07] dark:shadow-none dark:text-white active:bg-[#FF9500] active:border-[#FF9500] active:text-black active:scale-95 transition-all duration-100 flex flex-col items-center justify-center touch-manipulation"
                    >
                      <span className="text-[24px] min-[375px]:text-[25px] font-semibold leading-none tracking-tight">
                        {digit}
                      </span>
                      <span
                        aria-hidden={!letters}
                        className={`mt-1 pl-[0.2em] text-[8.5px] min-[375px]:text-[9px] font-medium uppercase tracking-[0.2em] leading-none transition-colors ${
                          letters
                            ? 'text-zinc-400 dark:text-white/35 group-active:text-black/65'
                            : 'opacity-0 select-none'
                        }`}
                      >
                        {letters || '\u00A0'}
                      </span>
                    </button>
                  ))}

                  {/* Bottom Left: Clear */}
                  <button
                    type="button"
                    onClick={handleClear}
                    disabled={pin.length === 0}
                    className="w-[72px] h-[72px] min-[375px]:w-[74px] min-[375px]:h-[74px] rounded-full text-[13.5px] font-medium text-zinc-700 disabled:text-zinc-400 active:bg-black/[0.06] active:text-zinc-950 dark:text-zinc-300 dark:disabled:text-zinc-600 dark:active:bg-white/[0.07] dark:active:text-white transition-all flex items-center justify-center touch-manipulation"
                  >
                    Clear
                  </button>

                  {/* Bottom Center: 0 */}
                  <button
                    type="button"
                    onClick={() => handleDigit('0')}
                    aria-label="Digit 0"
                    className="group w-[72px] h-[72px] min-[375px]:w-[74px] min-[375px]:h-[74px] rounded-full bg-white border border-black/[0.08] shadow-xs text-zinc-900 dark:bg-[#15161D] dark:border-white/[0.07] dark:shadow-none dark:text-white active:bg-[#FF9500] active:border-[#FF9500] active:text-black active:scale-95 transition-all duration-100 flex flex-col items-center justify-center touch-manipulation"
                  >
                    <span className="text-[24px] min-[375px]:text-[25px] font-semibold leading-none tracking-tight">
                      0
                    </span>
                  </button>

                  {/* Bottom Right: Backspace */}
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={pin.length === 0}
                    aria-label="Backspace"
                    className="w-[72px] h-[72px] min-[375px]:w-[74px] min-[375px]:h-[74px] rounded-full text-zinc-700 disabled:text-zinc-400 active:bg-black/[0.06] active:text-zinc-950 dark:text-zinc-200 dark:disabled:text-zinc-600 dark:active:bg-white/[0.08] dark:active:text-white transition-all flex items-center justify-center touch-manipulation"
                  >
                    <Delete className="w-[23px] h-[23px]" />
                  </button>
                </div>

                {/* Native Android Footer Action */}
                <div className="mt-3">
                  {mode === 'set-new-pin' ? (
                    <button
                      type="button"
                      onClick={() => {
                        playRetroClick();
                        setPin('');
                        setMode('unlock');
                      }}
                      className="px-5 py-2 rounded-lg text-[13px] font-medium text-zinc-700 active:bg-black/[0.06] active:text-zinc-950 dark:text-zinc-300 dark:active:bg-white/[0.06] dark:active:text-white transition-colors"
                    >
                      Cancel
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        playRetroClick();
                        setPinError(false);
                        setPin('');
                        setMode('security-question');
                      }}
                      className="px-5 py-2 rounded-lg text-[13px] font-medium text-zinc-700 active:bg-black/[0.06] active:text-[#d97706] dark:text-zinc-300 dark:active:bg-white/[0.06] dark:active:text-[#FF9500] transition-colors"
                    >
                      Forgot PIN?
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* Android Native Full-Screen Session Lock (No PIN Set Yet) */
            <div className="flex-1 flex flex-col justify-between items-center px-6 pt-[max(2.75rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
              {/* Top Brand Mark */}
              <div className="pt-2">
                <LinkHubLogo size="lg" />
              </div>

              {/* Center Lock Emblem & Copy */}
              <div className="flex flex-col items-center text-center my-auto py-8">
                <div className="mb-6 flex items-center justify-center">
                  <HugeiconsIcon
                    icon={LockSync01Icon}
                    size={92}
                    strokeWidth={1.45}
                    className="text-[#FF9500]"
                  />
                </div>

                <h1 className="font-title font-bold text-[24px] text-zinc-950 dark:text-white tracking-tight mb-2">
                  Vault Locked
                </h1>
                <p className="text-[13.5px] text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-[270px]">
                  Your LinkHub vault is locked for privacy. Tap below to unlock or add a 6-digit PIN.
                </p>
                {userName ? (
                  <p className="mt-4 text-[12px] font-medium text-zinc-500">
                    Signed in as <span className="text-zinc-800 dark:text-zinc-300">{userName}</span>
                  </p>
                ) : null}
              </div>

              {/* Bottom Thumb-Zone Native Android CTAs */}
              <div className="w-full max-w-[340px] space-y-3">
                <button
                  type="button"
                  onClick={() => {
                    playRetroUnlockChime();
                    onUnlock();
                  }}
                  className="w-full h-12 rounded-lg bg-[#FF9500] active:bg-[#e58600] active:scale-[0.99] text-black font-semibold text-[14px] flex items-center justify-center transition-all touch-manipulation"
                >
                  <span>Unlock Vault</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playRetroClick();
                    setPin('');
                    setMode('set-new-pin');
                  }}
                  className="w-full h-12 rounded-lg bg-white border border-black/[0.1] active:bg-zinc-100 text-zinc-900 dark:bg-[#15161D] dark:border-white/[0.1] dark:active:bg-white/[0.09] dark:text-zinc-100 text-[14px] font-medium flex items-center justify-center shadow-xs dark:shadow-none transition-colors touch-manipulation"
                >
                  <span>Set PIN</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ================================================================ */}
        {/* DESKTOP (>= md): Dual-Theme Web Lock Card */}
        {/* ================================================================ */}
        <div
          data-lock-card="true"
          className={`hidden md:flex w-full rounded-lg bg-white border border-black/[0.08] shadow-[0_24px_60px_rgba(15,23,42,0.1)] dark:bg-[#121215] dark:border-white/[0.08] dark:shadow-[0_24px_64px_rgba(0,0,0,0.85)] flex-col items-center text-center relative z-10 overflow-visible transition-colors ${
            !hasPin && mode === 'unlock'
              ? 'max-w-[360px] px-6 py-8'
              : 'max-w-[372px] sm:max-w-[340px] px-6 py-7 sm:px-5 sm:py-6'
          }`}
        >
          {/* Raw LINKHUB Site Logo */}
          <div className={!hasPin && mode === 'unlock' ? 'mb-6' : 'mb-5 sm:mb-4'}>
            <LinkHubLogo size="md" />
          </div>

          {/* Mode 1: Verified Recovery Challenge */}
          {mode === 'security-question' ? (
            <div className="w-full flex flex-col items-center">
              <h1 className="font-title font-bold text-base text-zinc-950 dark:text-white tracking-tight mb-1">
                Security Recovery
              </h1>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-400 mb-4">
                {hasSecurityAnswer
                  ? 'Verify your secret recovery answer to reset your PIN'
                  : 'Re-authenticate your signed-in account to reset your PIN'}
              </p>

              <form
                onSubmit={handleVerifySecurityQuestion}
                className="w-full space-y-3 text-left"
                noValidate
              >
                <div className="p-3.5 rounded-xl bg-zinc-50 border border-black/[0.08] dark:bg-white/[0.03] dark:border-white/[0.07]">
                  <div className="text-[11px] font-semibold text-[#d97706] dark:text-[#ff9000] mb-1">
                    <span>{hasSecurityAnswer ? 'Security Question' : 'Account Verification'}</span>
                  </div>
                  <p className="text-xs font-medium text-zinc-900 dark:text-zinc-200">{activeQuestion}</p>
                </div>

                {hasSecurityAnswer ? (
                  <div>
                    <input
                      type="password"
                      value={answerInput}
                      onChange={(e) => setAnswerInput(e.target.value)}
                      placeholder="Enter your recovery answer..."
                      autoFocus
                      className="w-full h-10 px-3.5 rounded-xl bg-zinc-50 border border-black/[0.1] dark:bg-white/[0.03] dark:border-white/[0.08] focus:border-[#ff9000] text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 outline-none transition-all"
                    />
                  </div>
                ) : canReauthenticatePassword && !canReauthenticateGoogle ? (
                  <div>
                    <input
                      type="password"
                      value={reauthPassword}
                      onChange={(e) => setReauthPassword(e.target.value)}
                      placeholder="Enter your account password..."
                      autoFocus
                      className="w-full h-10 px-3.5 rounded-xl bg-zinc-50 border border-black/[0.1] dark:bg-white/[0.03] dark:border-white/[0.08] focus:border-[#ff9000] text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 outline-none transition-all"
                    />
                  </div>
                ) : null}

                <button
                  type="submit"
                  disabled={verifying}
                  className="w-full h-10 rounded-xl bg-[#ff9000] hover:bg-[#ffa31a] disabled:opacity-60 active:scale-[0.99] text-black font-semibold text-xs shadow-[0_8px_20px_rgba(255,144,0,0.25)] transition-all cursor-pointer"
                >
                  {verifying ? 'Verifying...' : 'Verify'}
                </button>
              </form>

              <button
                type="button"
                onClick={() => {
                  playRetroClick();
                  setMode('unlock');
                }}
                className="mt-4 text-[11px] text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ArrowLeft size={12} />
                <span>Back</span>
              </button>
            </div>
          ) : mode === 'setup-recovery' ? (
            /* Mode 1B: Mandatory Security Question Setup Before Saving PIN */
            <div className="w-full flex flex-col items-center">
              <h1 className="font-title font-bold text-base text-zinc-950 dark:text-white tracking-tight mb-1">
                Recovery Question Required
              </h1>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-400 mb-4">
                Set a mandatory security question in case you forget your PIN
              </p>

              <form
                onSubmit={handleCompleteRecoverySetup}
                className="w-full space-y-3 text-left"
                noValidate
              >
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                    Security Question <span className="text-[#ff9000]">*</span>
                  </label>
                  <GlassSelect
                    value={setupQuestion}
                    onChange={(val) => setSetupQuestion(val)}
                    options={SECURITY_QUESTIONS.map((q) => ({ value: q, label: q }))}
                    ariaLabel="Security Question"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                    Recovery Answer <span className="text-[#ff9000]">*</span>
                  </label>
                  <input
                    type="password"
                    value={setupAnswer}
                    onChange={(e) => setSetupAnswer(e.target.value)}
                    placeholder="Enter your secret recovery answer..."
                    autoFocus
                    className="w-full h-10 px-3.5 rounded-xl bg-zinc-50 border border-black/[0.1] dark:bg-white/[0.03] dark:border-white/[0.08] focus:border-[#ff9000] text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 outline-none transition-all"
                  />
                </div>

                <button
                  type="submit"
                  disabled={verifying}
                  className="w-full h-10 rounded-xl bg-[#ff9000] hover:bg-[#ffa31a] disabled:opacity-60 active:scale-[0.99] text-black font-semibold text-xs shadow-[0_8px_20px_rgba(255,144,0,0.25)] transition-all cursor-pointer"
                >
                  {verifying ? 'Saving...' : 'Save PIN & Recovery'}
                </button>
              </form>

              <button
                type="button"
                onClick={() => {
                  playRetroClick();
                  setPendingNewPin('');
                  setPin('');
                  setMode('set-new-pin');
                }}
                className="mt-4 text-[11px] text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ArrowLeft size={12} />
                <span>Back</span>
              </button>
            </div>
          ) : hasPin || mode === 'set-new-pin' ? (
            /* Mode 2: Enter Security PIN / Set New PIN */
            <div className="w-full flex flex-col items-center">
              <h1 className="font-title font-bold text-lg sm:text-base text-zinc-950 dark:text-white tracking-tight mb-1">
                {mode === 'set-new-pin' ? 'Create New Security PIN' : 'Enter Security PIN'}
              </h1>
              <p className="text-xs sm:text-[11px] text-zinc-600 dark:text-zinc-400 mb-6 sm:mb-4">
                {mode === 'set-new-pin'
                  ? 'Choose a new 6-digit PIN to protect your vault'
                  : 'Enter 6-digit PIN to access'}
              </p>

              {/* 6 Compact Circular Passcode Dots */}
              <div className="flex items-center justify-center gap-3 sm:gap-2.5 mb-3.5 sm:mb-2.5">
                {Array.from({ length: 6 }).map((_, i) => {
                  const isFilled = i < pin.length;
                  return (
                    <div
                      key={i}
                      className={`w-4 h-4 sm:w-3.5 sm:h-3.5 rounded-full flex items-center justify-center text-[10px] sm:text-[9px] font-bold tabular-nums transition-colors duration-150 ${
                        pinError
                          ? 'bg-red-500 border border-red-400 text-white'
                          : isFilled
                            ? 'bg-[#ff9000] border border-[#ff9000] text-black'
                            : 'bg-zinc-100 border border-black/15 dark:bg-white/[0.04] dark:border-white/[0.15]'
                      }`}
                    >
                      {isFilled && showNumbers ? pin[i] : ''}
                    </div>
                  );
                })}
              </div>

              {/* Show numbers toggle */}
              <button
                type="button"
                onClick={() => setShowNumbers(!showNumbers)}
                className="text-xs sm:text-[11px] text-zinc-600 hover:text-[#d97706] dark:text-zinc-400 dark:hover:text-[#ff9000] flex items-center gap-1.5 sm:gap-1 mb-6 sm:mb-4 transition-colors cursor-pointer"
              >
                {showNumbers ? (
                  <EyeOff className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                ) : (
                  <Eye className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                )}
                <span>{showNumbers ? 'Hide numbers' : 'Show numbers'}</span>
              </button>

              {/* Responsive 3x4 Subtle Glass Keypad Grid with Phone Lock-Screen Sub-Labels */}
              <div className="font-keypad grid grid-cols-3 gap-2.5 sm:gap-2 w-full max-w-[290px] sm:max-w-[240px]">
                {KEYPAD_KEYS.map(({ digit, letters }) => (
                  <button
                    key={digit}
                    type="button"
                    onClick={() => handleDigit(digit)}
                    className="group h-13 sm:h-11 rounded-2xl sm:rounded-xl bg-zinc-50 hover:bg-zinc-100 border border-black/[0.08] hover:border-black/[0.15] text-zinc-900 dark:bg-white/[0.03] dark:hover:bg-white/[0.08] dark:border-white/[0.07] dark:hover:border-white/[0.14] dark:text-white active:bg-[#ff9000] active:border-[#ff9000] active:text-black transition-colors flex flex-col items-center justify-center cursor-pointer"
                  >
                    <span className="text-[17px] sm:text-[15px] font-semibold leading-none tracking-tight">
                      {digit}
                    </span>
                    <span
                      aria-hidden={!letters}
                      className={`mt-1 pl-[0.22em] text-[7.5px] sm:text-[7px] font-medium uppercase tracking-[0.22em] leading-none transition-colors ${
                        letters
                          ? 'text-zinc-400 group-hover:text-zinc-600 dark:text-white/35 dark:group-hover:text-white/50 group-active:text-black/60'
                          : 'opacity-0 select-none'
                      }`}
                    >
                      {letters || '\u00A0'}
                    </span>
                  </button>
                ))}

                {/* Bottom Left: Clear */}
                <button
                  type="button"
                  onClick={handleClear}
                  className="h-13 sm:h-11 rounded-2xl sm:rounded-xl text-xs sm:text-[11px] font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition-colors flex items-center justify-center cursor-pointer"
                >
                  Clear
                </button>

                {/* Bottom Center: 0 */}
                <button
                  type="button"
                  onClick={() => handleDigit('0')}
                  className="group h-13 sm:h-11 rounded-2xl sm:rounded-xl bg-zinc-50 hover:bg-zinc-100 border border-black/[0.08] hover:border-black/[0.15] text-zinc-900 dark:bg-white/[0.03] dark:hover:bg-white/[0.08] dark:border-white/[0.07] dark:hover:border-white/[0.14] dark:text-white active:bg-[#ff9000] active:border-[#ff9000] active:text-black transition-colors flex flex-col items-center justify-center cursor-pointer"
                >
                  <span className="text-[17px] sm:text-[15px] font-semibold leading-none tracking-tight">
                    0
                  </span>
                </button>

                {/* Bottom Right: Backspace Icon */}
                <button
                  type="button"
                  onClick={handleDelete}
                  aria-label="Backspace"
                  className="h-13 sm:h-11 rounded-2xl sm:rounded-xl text-zinc-600 hover:text-zinc-950 hover:bg-black/[0.05] dark:text-zinc-400 dark:hover:text-white dark:hover:bg-white/[0.05] transition-colors flex items-center justify-center cursor-pointer"
                >
                  <Delete className="w-[17px] h-[17px] sm:w-[15px] sm:h-[15px]" />
                </button>
              </div>

              {/* Centered Forgot PIN? */}
              {mode === 'set-new-pin' ? (
                <button
                  type="button"
                  onClick={() => {
                    playRetroClick();
                    setPin('');
                    setMode('unlock');
                  }}
                  className="mt-4 text-[11px] text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer mx-auto"
                >
                  <span>Cancel</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    playRetroClick();
                    setPinError(false);
                    setPin('');
                    setMode('security-question');
                  }}
                  className="mt-4 text-[11px] font-medium text-zinc-700 hover:text-[#d97706] dark:text-zinc-300 dark:hover:text-[#ff9000] flex items-center justify-center transition-colors cursor-pointer mx-auto"
                >
                  <span>Forgot PIN?</span>
                </button>
              )}
            </div>
          ) : (
            /* Mode 3: Session Locked without a PIN set */
            <div className="w-full flex flex-col items-center">
              {/* Clean Phosphor Duotone Vault Lock Icon */}
              <div className="my-3 flex items-center justify-center">
                <HugeiconsIcon
                  icon={LockSync01Icon}
                  size={46}
                  strokeWidth={1.85}
                  className="text-[#ff9000] drop-shadow-[0_0_18px_rgba(255,144,0,0.32)]"
                />
              </div>

              <h1 className="font-title font-bold text-lg sm:text-xl text-zinc-950 dark:text-white tracking-tight mt-2 mb-2">
                Vault Session Locked
              </h1>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-[260px] mb-7">
                Your session was automatically locked when switching tabs.
              </p>

              <div className="w-full space-y-3">
                <button
                  type="button"
                  onClick={() => {
                    playRetroUnlockChime();
                    onUnlock();
                  }}
                  className="w-full h-11 rounded-xl bg-[#ff9000] hover:bg-[#ffa31a] active:scale-[0.98] text-black font-semibold text-xs flex items-center justify-center shadow-[0_10px_24px_rgba(255,144,0,0.28)] transition-all cursor-pointer"
                >
                  <span>Unlock Vault</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playRetroClick();
                    setPin('');
                    setMode('set-new-pin');
                  }}
                  className="w-full h-10 rounded-xl bg-zinc-100 hover:bg-zinc-200/80 text-zinc-800 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] dark:text-zinc-300 dark:hover:text-white text-xs font-medium flex items-center justify-center transition-colors cursor-pointer"
                >
                  <span>Set PIN</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
