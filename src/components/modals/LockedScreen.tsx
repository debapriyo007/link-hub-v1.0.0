import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Eye, EyeOff, Delete, ArrowLeft } from 'lucide-react';
import { HugeiconsIcon } from '@hugeicons/react';
import { LockSync01Icon } from '@hugeicons/core-free-icons';
import { playRetroClick, playRetroBeep, playRetroUnlockChime } from '../../utils/sound.ts';
import { LinkHubLogo } from '../LinkHubLogo.tsx';
import { GlassSelect } from '../ui/GlassSelect.tsx';
import { ToastVariant } from '../ui/Toast.tsx';
import { useAppTheme } from '../AppThemeProvider.tsx';
import { NavbarFairyLights } from '../NavbarFairyLights.tsx';
import { CardSnowCap } from '../CardSnowCap.tsx';

const LOCK_SNOW_FLAKES = Array.from({ length: 16 }, (_, i) => ({
  left: Number((((i * 6.4) + (i % 3) * 1.9) % 97).toFixed(1)),
  size: Number((2.2 + (i % 4) * 1.1).toFixed(1)),
  dur: Number((10 + (i % 5) * 3.1).toFixed(1)),
  delay: Number((-(i * 1.4)).toFixed(1)),
  drift: (i % 2 === 0 ? 1 : -1) * (14 + (i % 3) * 8),
  op: Number((0.28 + (i % 4) * 0.12).toFixed(2)),
}));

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

  const { appTheme, winterEffectsEnabled } = useAppTheme();
  const isWinter = appTheme === 'winter';
  const hasFestiveEffects = winterEffectsEnabled;
  const [lockIceBroken, setLockIceBroken] = useState(false);
  const [lockBreakKey, setLockBreakKey] = useState(0);
  const lockIceTimerRef = useRef<number | null>(null);

  const triggerLockIceBreak = (autoResetMs?: number) => {
    if (!hasFestiveEffects) return;
    if (lockIceTimerRef.current !== null) {
      window.clearTimeout(lockIceTimerRef.current);
      lockIceTimerRef.current = null;
    }
    setLockIceBroken((prev) => {
      if (!prev) setLockBreakKey((k) => k + 1);
      return true;
    });
    if (autoResetMs) {
      lockIceTimerRef.current = window.setTimeout(() => {
        setLockIceBroken(false);
      }, autoResetMs);
    }
  };

  useEffect(() => {
    return () => {
      if (lockIceTimerRef.current !== null) {
        window.clearTimeout(lockIceTimerRef.current);
      }
    };
  }, []);

  return (
    <div
      data-lock-screen="true"
      data-lock-revealed={isRevealing ? 'true' : 'false'}
      data-lock-cycle={enterCycle}
      className={`fixed inset-0 z-50 text-zinc-900 dark:text-white select-none overflow-y-auto overflow-x-hidden overscroll-contain font-sans transition-colors ${
        isWinter
          ? 'bg-[#040a14]'
          : 'bg-[#F4F4F6] md:bg-[#EAEAEF] dark:bg-[#08090D] dark:md:bg-[#0a0a0d]'
      }`}
    >
      {/* Festive Christmas Lock Screen Atmosphere (static radial glow + 14 GPU flakes + smooth fairy string) */}
      {hasFestiveEffects && (
        <div
          aria-hidden="true"
          data-lock-christmas="true"
          className="pointer-events-none select-none fixed inset-0 overflow-hidden z-0"
        >
          <div
            className="absolute inset-0"
            style={{
              background: isWinter
                ? 'radial-gradient(ellipse 68% 42% at 50% 0%, rgba(56, 189, 248, 0.16) 0%, transparent 72%), radial-gradient(ellipse 46% 36% at 14% 8%, rgba(244, 63, 94, 0.08) 0%, transparent 70%), radial-gradient(ellipse 44% 36% at 86% 12%, rgba(251, 191, 36, 0.08) 0%, transparent 70%)'
                : 'radial-gradient(ellipse 68% 42% at 50% 0%, rgba(255, 144, 0, 0.14) 0%, transparent 72%), radial-gradient(ellipse 46% 36% at 14% 8%, rgba(244, 63, 94, 0.08) 0%, transparent 70%), radial-gradient(ellipse 44% 36% at 86% 12%, rgba(251, 191, 36, 0.09) 0%, transparent 70%)',
            }}
          />
          {LOCK_SNOW_FLAKES.slice(0, 14).map((f, idx) => (
            <span
              key={idx}
              className="winter-snowflake"
              style={
                {
                  left: `${f.left}%`,
                  width: `${f.size}px`,
                  height: `${f.size}px`,
                  opacity: f.op,
                  animationDuration: `${f.dur}s`,
                  animationDelay: `${f.delay}s`,
                  '--snow-drift': `${f.drift}px`,
                } as React.CSSProperties
              }
            />
          ))}
          <NavbarFairyLights variant="lock" className="hidden md:block" />
          <NavbarFairyLights variant="mobile" className="md:hidden top-0 bottom-auto" />
        </div>
      )}

      {/* Unified Responsive Web Lock Stage — Scroll-Safe for Mobile Keyboards & Short Screens */}
      <div
        key={`stage-${enterCycle}`}
        data-lock-stage="true"
        className={`relative z-10 w-full min-h-[100dvh] flex flex-col items-center justify-center px-4 pt-[max(3.25rem,calc(env(safe-area-inset-top)+2.25rem))] pb-[max(2rem,env(safe-area-inset-bottom))] md:p-6 ${
          isRevealing ? 'lock-stage-zoom-in' : 'opacity-0 scale-[0.94]'
        }`}
      >
        {/* Unified Web Lock Card (Same sleek card look on both Mobile & Desktop) */}
        <div
          data-lock-card="true"
          onMouseEnter={() => triggerLockIceBreak()}
          onMouseLeave={() => {
            if (!hasFestiveEffects) return;
            if (lockIceTimerRef.current !== null) {
              window.clearTimeout(lockIceTimerRef.current);
            }
            lockIceTimerRef.current = window.setTimeout(() => {
              setLockIceBroken(false);
            }, 2600);
          }}
          onPointerDown={() => triggerLockIceBreak(3200)}
          className={`w-full my-auto rounded-lg flex flex-col items-center text-center relative z-10 overflow-visible transition-colors ${
            isWinter
              ? 'bg-[#091426]/95 border border-[#bae6fd]/20 shadow-[0_24px_64px_rgba(2,8,20,0.86)]'
              : 'bg-white border border-black/[0.08] shadow-[0_24px_60px_rgba(15,23,42,0.1)] dark:bg-[#121215] dark:border-white/[0.08] dark:shadow-[0_24px_64px_rgba(0,0,0,0.85)]'
          } ${
            !hasPin && mode === 'unlock'
              ? 'max-w-[360px] px-6 py-8'
              : 'max-w-[360px] sm:max-w-[344px] px-5 py-7 sm:px-5 sm:py-6'
          }`}
        >
          <CardSnowCap isBroken={lockIceBroken} breakKey={lockBreakKey} variant="lock" seed="lock-card" />

          {/* Raw LINKHUB Site Logo */}
          <div className={!hasPin && mode === 'unlock' ? 'mb-5 flex flex-col items-center gap-1.5' : 'mb-4 flex flex-col items-center gap-1.5'}>
            <LinkHubLogo size="md" />
            {hasFestiveEffects && (
              <span
                className={`text-[10.5px] font-semibold tracking-[0.14em] uppercase ${
                  isWinter ? 'text-[#bae6fd]/85' : 'text-[#fbbf24]/85'
                }`}
              >
                Merry Christmas
              </span>
            )}
          </div>

          {/* Mode 1: Verified Recovery Challenge */}
          {mode === 'security-question' ? (
            <div className="w-full flex flex-col items-center">
              <h1 className="font-title font-bold text-lg sm:text-base text-zinc-950 dark:text-white tracking-tight mb-1">
                Security Recovery
              </h1>
              <p className="text-xs sm:text-[11px] text-zinc-600 dark:text-zinc-400 mb-4">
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
                  <p className="text-[13px] sm:text-xs font-medium text-zinc-900 dark:text-zinc-200 leading-snug">
                    {activeQuestion}
                  </p>
                </div>

                {hasSecurityAnswer ? (
                  <div>
                    <label htmlFor="lock-recovery-answer" className="sr-only">
                      Recovery Answer
                    </label>
                    <input
                      id="lock-recovery-answer"
                      type="password"
                      value={answerInput}
                      onChange={(e) => setAnswerInput(e.target.value)}
                      placeholder="Enter your recovery answer..."
                      autoComplete="off"
                      enterKeyHint="done"
                      className="w-full h-11 sm:h-10 px-3.5 rounded-xl bg-zinc-50 border border-black/[0.1] dark:bg-white/[0.03] dark:border-white/[0.08] focus:border-[#ff9000] text-base sm:text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 outline-none transition-colors"
                    />
                  </div>
                ) : canReauthenticatePassword && !canReauthenticateGoogle ? (
                  <div>
                    <label htmlFor="lock-reauth-password" className="sr-only">
                      Account Password
                    </label>
                    <input
                      id="lock-reauth-password"
                      type="password"
                      value={reauthPassword}
                      onChange={(e) => setReauthPassword(e.target.value)}
                      placeholder="Enter your account password..."
                      autoComplete="current-password"
                      enterKeyHint="done"
                      className="w-full h-11 sm:h-10 px-3.5 rounded-xl bg-zinc-50 border border-black/[0.1] dark:bg-white/[0.03] dark:border-white/[0.08] focus:border-[#ff9000] text-base sm:text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 outline-none transition-colors"
                    />
                  </div>
                ) : null}

                <button
                  type="submit"
                  disabled={verifying}
                  className="w-full h-11 sm:h-10 rounded-xl bg-[#ff9000] hover:bg-[#ffa31a] disabled:opacity-60 active:scale-[0.99] text-black font-semibold text-sm sm:text-xs shadow-[0_8px_20px_rgba(255,144,0,0.25)] transition-all cursor-pointer touch-manipulation"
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
                className="mt-4 py-1.5 px-3 text-xs sm:text-[11px] text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer touch-manipulation"
              >
                <ArrowLeft size={13} />
                <span>Back</span>
              </button>
            </div>
          ) : mode === 'setup-recovery' ? (
            /* Mode 1B: Mandatory Security Question Setup Before Saving PIN */
            <div className="w-full flex flex-col items-center">
              <h1 className="font-title font-bold text-lg sm:text-base text-zinc-950 dark:text-white tracking-tight mb-1">
                Recovery Question Required
              </h1>
              <p className="text-xs sm:text-[11px] text-zinc-600 dark:text-zinc-400 mb-4">
                Set a mandatory security question in case you forget your PIN
              </p>

              <form
                onSubmit={handleCompleteRecoverySetup}
                className="w-full space-y-3 text-left"
                noValidate
              >
                <div>
                  <label className="block text-xs sm:text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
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
                  <label
                    htmlFor="lock-setup-answer"
                    className="block text-xs sm:text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1.5"
                  >
                    Recovery Answer <span className="text-[#ff9000]">*</span>
                  </label>
                  <input
                    id="lock-setup-answer"
                    type="password"
                    value={setupAnswer}
                    onChange={(e) => setSetupAnswer(e.target.value)}
                    placeholder="Enter your secret recovery answer..."
                    autoComplete="off"
                    enterKeyHint="done"
                    className="w-full h-11 sm:h-10 px-3.5 rounded-xl bg-zinc-50 border border-black/[0.1] dark:bg-white/[0.03] dark:border-white/[0.08] focus:border-[#ff9000] text-base sm:text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 outline-none transition-colors"
                  />
                </div>

                <button
                  type="submit"
                  disabled={verifying}
                  className="w-full h-11 sm:h-10 rounded-xl bg-[#ff9000] hover:bg-[#ffa31a] disabled:opacity-60 active:scale-[0.99] text-black font-semibold text-sm sm:text-xs shadow-[0_8px_20px_rgba(255,144,0,0.25)] transition-all cursor-pointer touch-manipulation"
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
                className="mt-4 py-1.5 px-3 text-xs sm:text-[11px] text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer touch-manipulation"
              >
                <ArrowLeft size={13} />
                <span>Back</span>
              </button>
            </div>
          ) : hasPin || mode === 'set-new-pin' ? (
            /* Mode 2: Enter Security PIN / Set New PIN */
            <div className="w-full flex flex-col items-center">
              <h1 className="font-title font-bold text-lg sm:text-base text-zinc-950 dark:text-white tracking-tight mb-1">
                {mode === 'set-new-pin' ? 'Create New Security PIN' : 'Enter Security PIN'}
              </h1>
              <p className="text-xs sm:text-[11px] text-zinc-600 dark:text-zinc-400 mb-5 sm:mb-4">
                {mode === 'set-new-pin'
                  ? 'Choose a new 6-digit PIN to protect your vault'
                  : 'Enter 6-digit PIN to access'}
              </p>

              {/* 6 Compact Circular Passcode Dots */}
              <div
                aria-label={`${pin.length} of 6 PIN digits entered`}
                className={`flex items-center justify-center gap-3 sm:gap-2.5 mb-3 sm:mb-2.5 ${
                  pinError ? 'pin-shake' : ''
                }`}
              >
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
                className="text-xs sm:text-[11px] text-zinc-600 hover:text-[#d97706] dark:text-zinc-400 dark:hover:text-[#ff9000] flex items-center gap-1.5 sm:gap-1 mb-5 sm:mb-4 py-1 px-2 transition-colors cursor-pointer touch-manipulation"
              >
                {showNumbers ? (
                  <EyeOff className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                ) : (
                  <Eye className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                )}
                <span>{showNumbers ? 'Hide numbers' : 'Show numbers'}</span>
              </button>

              {/* Responsive 3x4 Subtle Glass Keypad Grid with Phone Lock-Screen Sub-Labels */}
              <div className="font-keypad grid grid-cols-3 gap-2.5 sm:gap-2 w-full max-w-[288px] sm:max-w-[244px]">
                {KEYPAD_KEYS.map(({ digit, letters }) => (
                  <button
                    key={digit}
                    type="button"
                    onClick={() => handleDigit(digit)}
                    aria-label={`Digit ${digit}`}
                    className="group h-12 sm:h-11 rounded-2xl sm:rounded-xl bg-zinc-50 hover:bg-zinc-100 border border-black/[0.08] hover:border-black/[0.15] text-zinc-900 dark:bg-white/[0.03] dark:hover:bg-white/[0.08] dark:border-white/[0.07] dark:hover:border-white/[0.14] dark:text-white active:bg-[#ff9000] active:border-[#ff9000] active:text-black transition-colors flex flex-col items-center justify-center cursor-pointer touch-manipulation"
                  >
                    <span className="text-[18px] sm:text-[15px] font-semibold leading-none tracking-tight">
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
                  disabled={pin.length === 0}
                  className="h-12 sm:h-11 rounded-2xl sm:rounded-xl text-xs sm:text-[11px] font-medium text-zinc-600 disabled:text-zinc-400 hover:text-zinc-950 dark:text-zinc-400 dark:disabled:text-zinc-600 dark:hover:text-white transition-colors flex items-center justify-center cursor-pointer touch-manipulation"
                >
                  Clear
                </button>

                {/* Bottom Center: 0 */}
                <button
                  type="button"
                  onClick={() => handleDigit('0')}
                  aria-label="Digit 0"
                  className="group h-12 sm:h-11 rounded-2xl sm:rounded-xl bg-zinc-50 hover:bg-zinc-100 border border-black/[0.08] hover:border-black/[0.15] text-zinc-900 dark:bg-white/[0.03] dark:hover:bg-white/[0.08] dark:border-white/[0.07] dark:hover:border-white/[0.14] dark:text-white active:bg-[#ff9000] active:border-[#ff9000] active:text-black transition-colors flex flex-col items-center justify-center cursor-pointer touch-manipulation"
                >
                  <span className="text-[18px] sm:text-[15px] font-semibold leading-none tracking-tight">
                    0
                  </span>
                </button>

                {/* Bottom Right: Backspace Icon */}
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={pin.length === 0}
                  aria-label="Backspace"
                  className="h-12 sm:h-11 rounded-2xl sm:rounded-xl text-zinc-600 disabled:text-zinc-400 hover:text-zinc-950 hover:bg-black/[0.05] dark:text-zinc-400 dark:disabled:text-zinc-600 dark:hover:text-white dark:hover:bg-white/[0.05] transition-colors flex items-center justify-center cursor-pointer touch-manipulation"
                >
                  <Delete className="w-[18px] h-[18px] sm:w-[15px] sm:h-[15px]" />
                </button>
              </div>

              {/* Centered Forgot PIN? / Cancel */}
              {mode === 'set-new-pin' ? (
                <button
                  type="button"
                  onClick={() => {
                    playRetroClick();
                    setPin('');
                    setMode('unlock');
                  }}
                  className="mt-4 py-1.5 px-3 text-xs sm:text-[11px] text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer mx-auto touch-manipulation"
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
                  className="mt-4 py-1.5 px-3 text-xs sm:text-[11px] font-medium text-zinc-700 hover:text-[#d97706] dark:text-zinc-300 dark:hover:text-[#ff9000] flex items-center justify-center transition-colors cursor-pointer mx-auto touch-manipulation"
                >
                  <span>Forgot PIN?</span>
                </button>
              )}
            </div>
          ) : (
            /* Mode 3: Session Locked without a PIN set */
            <div className="w-full flex flex-col items-center">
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
                  className="w-full h-11 rounded-xl bg-[#ff9000] hover:bg-[#ffa31a] active:scale-[0.98] text-black font-semibold text-xs flex items-center justify-center shadow-[0_10px_24px_rgba(255,144,0,0.28)] transition-all cursor-pointer touch-manipulation"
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
                  className="w-full h-10 rounded-xl bg-zinc-100 hover:bg-zinc-200/80 text-zinc-800 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] dark:text-zinc-300 dark:hover:text-white text-xs font-medium flex items-center justify-center transition-colors cursor-pointer touch-manipulation"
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
