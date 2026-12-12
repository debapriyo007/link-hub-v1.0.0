import React, { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, Delete } from 'lucide-react';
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

interface PinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSavePin: (
    pin: string | null,
    recovery?: { securityQuestion: string; securityAnswerPlain: string }
  ) => Promise<void> | void;
  hasPin: boolean;
  securityQuestion?: string;
  hasSecurityAnswer?: boolean;
  onShowToast?: (message: string, variant?: ToastVariant) => void;
}

export const PinModal: React.FC<PinModalProps> = ({
  isOpen,
  onClose,
  onSavePin,
  hasPin,
  securityQuestion,
  hasSecurityAnswer = false,
  onShowToast,
}) => {
  const [pin, setPin] = useState('');
  const [step, setStep] = useState<'pin' | 'recovery'>('pin');
  const [showNumbers, setShowNumbers] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedQuestion, setSelectedQuestion] = useState(
    securityQuestion && SECURITY_QUESTIONS.includes(securityQuestion)
      ? securityQuestion
      : SECURITY_QUESTIONS[0]
  );
  const [recoveryAnswer, setRecoveryAnswer] = useState('');

  useEffect(() => {
    if (isOpen) {
      setPin('');
      setStep('pin');
      setShowNumbers(false);
      setSaving(false);
      setSelectedQuestion(
        securityQuestion && SECURITY_QUESTIONS.includes(securityQuestion)
          ? securityQuestion
          : SECURITY_QUESTIONS[0]
      );
      setRecoveryAnswer('');
    }
  }, [isOpen, securityQuestion]);

  const handleDigit = useCallback(
    (digit: string) => {
      if (saving || step !== 'pin' || pin.length >= 6) return;
      playRetroClick();
      const nextPin = pin + digit;
      setPin(nextPin);

      if (nextPin.length === 6) {
        setTimeout(() => {
          setStep('recovery');
        }, 120);
      }
    },
    [pin, saving, step]
  );

  const handleDelete = useCallback(() => {
    if (saving || step !== 'pin' || pin.length === 0) return;
    playRetroClick();
    setPin((prev) => prev.slice(0, -1));
  }, [pin.length, saving, step]);

  const handleClear = useCallback(() => {
    if (saving || step !== 'pin') return;
    playRetroClick();
    setPin('');
  }, [saving, step]);

  useEffect(() => {
    if (!isOpen || step !== 'pin') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleDelete();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, step, handleDigit, handleDelete, onClose]);

  if (!isOpen) return null;

  const handleCompletePinAndRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const cleanAnswer = recoveryAnswer.trim();
    if (!hasSecurityAnswer && !cleanAnswer) {
      playRetroBeep();
      onShowToast?.('Security question answer is mandatory to set your PIN.', 'error');
      return;
    }
    if (pin.length !== 6) {
      setStep('pin');
      return;
    }

    playRetroClick();
    setSaving(true);
    try {
      playRetroUnlockChime();
      await onSavePin(pin, {
        securityQuestion: selectedQuestion.trim(),
        securityAnswerPlain: cleanAnswer,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleRemovePin = async () => {
    if (saving) return;
    playRetroClick();
    setSaving(true);
    try {
      await onSavePin(null);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 select-none font-sans"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Frosted Dark Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-md transition-opacity animate-in fade-in duration-150"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Home-Screen-Lock Style Minimal Dark Glass Card */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={hasPin ? 'Change Security PIN' : 'Set Security PIN'}
        className="w-full max-w-[372px] sm:max-w-[340px] rounded-2xl bg-[#121318]/92 backdrop-blur-xl border border-white/[0.08] shadow-[0_24px_64px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.08)] px-6 py-7 sm:px-5 sm:py-6 flex flex-col items-center text-center relative z-10 animate-in zoom-in-95 duration-150"
      >
        {/* Brand Logo */}
        <div className="mb-5 sm:mb-4">
          <LinkHubLogo size="md" />
        </div>

        {step === 'pin' ? (
          <>
            {/* Minimal Title & Subtitle */}
            <h2 className="font-title font-bold text-lg sm:text-base text-white tracking-tight mb-1">
              {hasPin ? 'Change Security PIN' : 'Set Security PIN'}
            </h2>
            <p className="text-xs sm:text-[11px] text-zinc-400 mb-6 sm:mb-4">
              Enter 6-digit PIN to continue
            </p>

            {/* 6 Compact Circular Passcode Dots (Matching Home Lock Screen) */}
            <div className="flex items-center justify-center gap-3 sm:gap-2.5 mb-3.5 sm:mb-2.5">
              {Array.from({ length: 6 }).map((_, i) => {
                const isFilled = i < pin.length;
                return (
                  <div
                    key={i}
                    className={`w-4 h-4 sm:w-3.5 sm:h-3.5 rounded-full flex items-center justify-center text-[10px] sm:text-[9px] font-bold tabular-nums transition-colors duration-150 ${
                      isFilled
                        ? 'bg-[#ff9000] border border-[#ff9000] text-black'
                        : 'bg-white/[0.04] border border-white/[0.15]'
                    }`}
                  >
                    {isFilled && showNumbers ? pin[i] : ''}
                  </div>
                );
              })}
            </div>

            {/* Minimal Text Show/Hide Numbers Toggle */}
            <button
              type="button"
              onClick={() => setShowNumbers(!showNumbers)}
              className="text-xs sm:text-[11px] text-zinc-400 hover:text-white mb-6 sm:mb-4 transition-colors cursor-pointer"
            >
              {showNumbers ? 'Hide numbers' : 'Show numbers'}
            </button>

            {/* Responsive 3x4 Subtle Glass Keypad Grid with Phone Lock-Screen Sub-Labels */}
            <div className="font-keypad grid grid-cols-3 gap-2.5 sm:gap-2 w-full max-w-[290px] sm:max-w-[240px]">
              {KEYPAD_KEYS.map(({ digit, letters }) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => handleDigit(digit)}
                  className="group h-13 sm:h-11 rounded-2xl sm:rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.07] hover:border-white/[0.14] active:bg-[#ff9000] active:border-[#ff9000] active:text-black text-white transition-colors flex flex-col items-center justify-center cursor-pointer"
                >
                  <span className="text-[17px] sm:text-[15px] font-semibold leading-none tracking-tight">
                    {digit}
                  </span>
                  <span
                    aria-hidden={!letters}
                    className={`mt-1 pl-[0.22em] text-[7.5px] sm:text-[7px] font-medium uppercase tracking-[0.22em] leading-none transition-colors ${
                      letters
                        ? 'text-white/35 group-hover:text-white/50 group-active:text-black/60'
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
                className="h-13 sm:h-11 rounded-2xl sm:rounded-xl text-xs sm:text-[11px] font-medium text-zinc-400 hover:text-white transition-colors flex items-center justify-center cursor-pointer"
              >
                Clear
              </button>

              {/* Bottom Center: 0 */}
              <button
                type="button"
                onClick={() => handleDigit('0')}
                className="group h-13 sm:h-11 rounded-2xl sm:rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.07] hover:border-white/[0.14] active:bg-[#ff9000] active:border-[#ff9000] active:text-black text-white transition-colors flex flex-col items-center justify-center cursor-pointer"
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
                className="h-13 sm:h-11 rounded-2xl sm:rounded-xl text-zinc-400 hover:text-white hover:bg-white/[0.05] transition-colors flex items-center justify-center cursor-pointer"
              >
                <Delete className="w-[17px] h-[17px] sm:w-[15px] sm:h-[15px]" />
              </button>
            </div>

            {/* Minimal Bottom Text Actions */}
            <div className="mt-4 flex items-center justify-center gap-4 text-[11px] font-medium text-zinc-400">
              <button
                type="button"
                onClick={onClose}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Cancel
              </button>
              {hasPin && (
                <>
                  <span className="text-white/15">•</span>
                  <button
                    type="button"
                    onClick={handleRemovePin}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Remove PIN
                  </button>
                </>
              )}
            </div>
          </>
        ) : (
          /* Step 2: Mandatory Security Question & Recovery Answer */
          <div className="w-full flex flex-col items-center">
            <h2 className="font-title font-bold text-base text-white tracking-tight mb-1">
              Security Recovery Question
            </h2>
            <p className="text-[11px] text-zinc-400 mb-4">
              Required to recover access if you ever forget your 6-digit PIN
            </p>

            <form
              onSubmit={handleCompletePinAndRecovery}
              className="w-full space-y-3 text-left"
              noValidate
            >
              <div>
                <label className="block text-[11px] font-medium text-zinc-400 mb-1.5">
                  Security Question <span className="text-[#ff9000]">*</span>
                </label>
                <GlassSelect
                  value={selectedQuestion}
                  onChange={(val) => setSelectedQuestion(val)}
                  options={SECURITY_QUESTIONS.map((q) => ({ value: q, label: q }))}
                  ariaLabel="Recovery security question"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-zinc-400 mb-1.5">
                  Recovery Answer <span className="text-[#ff9000]">*</span>
                </label>
                <input
                  type="password"
                  value={recoveryAnswer}
                  onChange={(e) => setRecoveryAnswer(e.target.value)}
                  placeholder={
                    hasSecurityAnswer
                      ? 'Recovery answer configured (enter new answer to update)'
                      : 'Enter a secret recovery answer...'
                  }
                  autoFocus
                  className="w-full h-10 px-3.5 rounded-xl bg-white/[0.03] border border-white/[0.08] focus:border-[#ff9000] text-xs text-white placeholder:text-zinc-500 outline-none transition-all"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full h-10 rounded-xl bg-[#ff9000] hover:bg-[#ffa31a] disabled:opacity-60 active:scale-[0.99] text-black font-semibold text-xs shadow-[0_8px_20px_rgba(255,144,0,0.25)] transition-all cursor-pointer"
              >
                {saving ? 'Securing PIN...' : 'Save PIN & Recovery'}
              </button>
            </form>

            <button
              type="button"
              onClick={() => {
                playRetroClick();
                setPin('');
                setStep('pin');
              }}
              className="mt-4 text-[11px] text-zinc-400 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft size={12} />
              <span>Back</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
