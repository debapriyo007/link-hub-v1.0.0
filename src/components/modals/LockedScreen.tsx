import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Eye, EyeOff, Delete, ArrowLeft } from 'lucide-react';
import { BsPersonLock } from 'react-icons/bs';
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
      className="min-h-[100dvh] bg-[#0a0a0d] text-white select-none relative overflow-hidden font-sans"
    >
      {/* Unified Whole-Component Lock Stage with Zoom-In Entrance */}
      <div
        key={`stage-${enterCycle}`}
        data-lock-stage="true"
        className={`relative w-full min-h-[100dvh] flex flex-col items-center justify-center p-4 ${
          isRevealing ? 'lock-stage-zoom-in' : 'opacity-0 scale-[0.94]'
        }`}
      >
        {/* Subtle Industry-Standard Ambient Glow (Zero Blur Filter Overhead) */}
        <div
          className="pointer-events-none fixed inset-0 z-0"
          style={{
            background:
              'radial-gradient(540px circle at 50% 50%, rgba(255, 144, 0, 0.085), transparent 70%)',
          }}
        />

        {/* Refined Industry-Standard Dark Glass Lock Card (Zero Blur Repaint Lag) */}
        <div
          data-lock-card="true"
          className={`w-full rounded-2xl bg-[#121318]/96 border border-white/[0.08] shadow-[0_24px_64px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.08)] flex flex-col items-center text-center relative z-10 overflow-visible ${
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
              <h1 className="font-title font-bold text-base text-white tracking-tight mb-1">
                Security Recovery
              </h1>
              <p className="text-[11px] text-zinc-400 mb-4">
                {hasSecurityAnswer
                  ? 'Verify your secret recovery answer to reset your PIN'
                  : 'Re-authenticate your signed-in account to reset your PIN'}
              </p>

              <form
                onSubmit={handleVerifySecurityQuestion}
                className="w-full space-y-3 text-left"
                noValidate
              >
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.07]">
                  <div className="text-[11px] font-semibold text-[#ff9000] mb-1">
                    <span>{hasSecurityAnswer ? 'Security Question' : 'Account Verification'}</span>
                  </div>
                  <p className="text-xs font-medium text-zinc-200">{activeQuestion}</p>
                </div>

                {hasSecurityAnswer ? (
                  <div>
                    <input
                      type="password"
                      value={answerInput}
                      onChange={(e) => setAnswerInput(e.target.value)}
                      placeholder="Enter your recovery answer..."
                      autoFocus
                      className="w-full h-10 px-3.5 rounded-xl bg-white/[0.03] border border-white/[0.08] focus:border-[#ff9000] text-xs text-white placeholder:text-zinc-500 outline-none transition-all"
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
                      className="w-full h-10 px-3.5 rounded-xl bg-white/[0.03] border border-white/[0.08] focus:border-[#ff9000] text-xs text-white placeholder:text-zinc-500 outline-none transition-all"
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
                className="mt-4 text-[11px] text-zinc-400 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ArrowLeft size={12} />
                <span>Back</span>
              </button>
            </div>
          ) : mode === 'setup-recovery' ? (
            /* Mode 1B: Mandatory Security Question Setup Before Saving PIN */
            <div className="w-full flex flex-col items-center">
              <h1 className="font-title font-bold text-base text-white tracking-tight mb-1">
                Recovery Question Required
              </h1>
              <p className="text-[11px] text-zinc-400 mb-4">
                Set a mandatory security question in case you forget your PIN
              </p>

              <form
                onSubmit={handleCompleteRecoverySetup}
                className="w-full space-y-3 text-left"
                noValidate
              >
                <div>
                  <label className="block text-[11px] font-medium text-zinc-400 mb-1.5">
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
                  <label className="block text-[11px] font-medium text-zinc-400 mb-1.5">
                    Recovery Answer <span className="text-[#ff9000]">*</span>
                  </label>
                  <input
                    type="password"
                    value={setupAnswer}
                    onChange={(e) => setSetupAnswer(e.target.value)}
                    placeholder="Enter your secret recovery answer..."
                    autoFocus
                    className="w-full h-10 px-3.5 rounded-xl bg-white/[0.03] border border-white/[0.08] focus:border-[#ff9000] text-xs text-white placeholder:text-zinc-500 outline-none transition-all"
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
                className="mt-4 text-[11px] text-zinc-400 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ArrowLeft size={12} />
                <span>Back</span>
              </button>
            </div>
          ) : hasPin || mode === 'set-new-pin' ? (
          /* Mode 2: Enter Security PIN / Set New PIN */
          <div className="w-full flex flex-col items-center">
            <h1 className="font-title font-bold text-lg sm:text-base text-white tracking-tight mb-1">
              {mode === 'set-new-pin' ? 'Create New Security PIN' : 'Enter Security PIN'}
            </h1>
            <p className="text-xs sm:text-[11px] text-zinc-400 mb-6 sm:mb-4">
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
                          : 'bg-white/[0.04] border border-white/[0.15]'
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
              className="text-xs sm:text-[11px] text-zinc-400 hover:text-[#ff9000] flex items-center gap-1.5 sm:gap-1 mb-6 sm:mb-4 transition-colors cursor-pointer"
            >
              {showNumbers ? (
                <EyeOff className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
              ) : (
                <Eye className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
              )}
              <span>{showNumbers ? 'Hide numbers' : 'Show numbers'}</span>
            </button>

            {/* Responsive 3x4 Subtle Glass Keypad Grid with Phone Lock-Screen Sub-Labels */}
            <div className="font-keypad grid grid-cols-3 gap-2.5 sm:gap-2 w-full max-w-[290px] sm:max-w-[248px]">
              {KEYPAD_KEYS.map(({ digit, letters }) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => handleDigit(digit)}
                  className="group h-14 sm:h-12 rounded-2xl sm:rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.07] hover:border-white/[0.14] active:bg-[#ff9000] active:border-[#ff9000] active:text-black text-white transition-colors flex flex-col items-center justify-center cursor-pointer"
                >
                  <span className="text-[20px] sm:text-[18px] font-bold leading-none tracking-tight">
                    {digit}
                  </span>
                  <span
                    aria-hidden={!letters}
                    className={`mt-1 pl-[0.16em] text-[10px] sm:text-[9px] font-bold uppercase tracking-[0.16em] leading-none transition-colors ${
                      letters
                        ? 'text-zinc-300 group-hover:text-white group-active:text-black/80'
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
                className="h-14 sm:h-12 rounded-2xl sm:rounded-xl text-xs sm:text-[11px] font-semibold text-zinc-300 hover:text-white transition-colors flex items-center justify-center cursor-pointer"
              >
                Clear
              </button>

              {/* Bottom Center: 0 */}
              <button
                type="button"
                onClick={() => handleDigit('0')}
                className="group h-14 sm:h-12 rounded-2xl sm:rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.07] hover:border-white/[0.14] active:bg-[#ff9000] active:border-[#ff9000] active:text-black text-white transition-colors flex flex-col items-center justify-center cursor-pointer"
              >
                <span className="text-[20px] sm:text-[18px] font-bold leading-none tracking-tight">
                  0
                </span>
              </button>

              {/* Bottom Right: Backspace Icon */}
              <button
                type="button"
                onClick={handleDelete}
                aria-label="Backspace"
                className="h-14 sm:h-12 rounded-2xl sm:rounded-xl text-zinc-300 hover:text-white hover:bg-white/[0.05] transition-colors flex items-center justify-center cursor-pointer"
              >
                <Delete className="w-[18px] h-[18px] sm:w-[16px] sm:h-[16px]" />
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
                className="mt-4 text-[11px] text-zinc-300 hover:text-white flex items-center gap-1 transition-colors cursor-pointer mx-auto"
              >
                <ArrowLeft size={12} />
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
                className="mt-4 text-[11px] font-medium text-zinc-300 hover:text-[#ff9000] flex items-center justify-center transition-colors cursor-pointer mx-auto"
              >
                <span>Forgot PIN?</span>
              </button>
            )}
          </div>
        ) : (
          /* Mode 3: Session Locked without a PIN set */
          <div className="w-full flex flex-col items-center">
            {/* Clean Minimalist Person Lock Icon */}
            <div className="my-3 flex items-center justify-center">
              <BsPersonLock
                size={42}
                aria-hidden="true"
                className="text-[#ff9000] drop-shadow-[0_0_18px_rgba(255,144,0,0.35)]"
              />
            </div>

            <h1 className="font-title font-bold text-lg sm:text-xl text-white tracking-tight mt-2 mb-2">
              Vault Session Locked
            </h1>
            <p className="text-xs text-zinc-400 leading-relaxed max-w-[260px] mb-7">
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
                className="w-full h-10 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-zinc-300 hover:text-white text-xs font-medium flex items-center justify-center transition-colors cursor-pointer"
              >
                <span>Set 6-Digit Security PIN</span>
              </button>
            </div>
          </div>
        )}
        </div>
      </div>
    </div>
  );
};
