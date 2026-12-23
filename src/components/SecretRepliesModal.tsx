import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Delete, Lock, MessageSquareHeart, RefreshCw, ShieldCheck, Trash2, X } from 'lucide-react';
import { ReplyMessage, isFirebaseConfigured } from '../lib/firebase';
import { playRevealChime, playWaxPop } from '../utils/sound';

// SHA-256 hash of the user's configured 6-digit English PIN (compared without storing raw digits in UI)
const TARGET_PIN_SHA256 = '0febf9b1c9c057fe2e8db92b75a2c5d24f0d5a94463c8c0a5eabef04422a3a48';
const PIN_LENGTH = 6;

async function sha256Hex(value: string): Promise<string> {
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const bytes = new TextEncoder().encode(value);
    const digest = await window.crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Minimal deterministic fallback only for insecure non-HTTPS dev contexts lacking crypto.subtle
  let h1 = 0xdeadbeef ^ value.length;
  for (let i = 0; i < value.length; i += 1) {
    h1 = Math.imul(h1 ^ value.charCodeAt(i), 2654435761);
  }
  return (h1 >>> 0).toString(16);
}

interface SecretRepliesModalProps {
  open: boolean;
  onClose: () => void;
  replies: ReplyMessage[];
  onRefresh: () => Promise<void> | void;
  onDelete: (id: string) => void;
  muted?: boolean;
}

export const SecretRepliesModal: React.FC<SecretRepliesModalProps> = ({
  open,
  onClose,
  replies,
  onRefresh,
  onDelete,
  muted = false,
}) => {
  const [pin, setPin] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [shaking, setShaking] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Reset lock every time the modal closes so replies always stay private behind the PIN
  useEffect(() => {
    if (!open) {
      setPin('');
      setUnlocked(false);
      setErrorMsg('');
      setShaking(false);
      setVerifying(false);
    }
  }, [open]);

  const verifyPin = useCallback(
    async (candidate: string) => {
      if (verifying) return;
      setVerifying(true);
      try {
        const hash = await sha256Hex(candidate);
        const matches = hash === TARGET_PIN_SHA256;
        if (matches) {
          playRevealChime(muted);
          setErrorMsg('');
          setUnlocked(true);
          void onRefresh();
        } else {
          playWaxPop(muted);
          setErrorMsg('ভুল পিন — আবার চেষ্টা করুন');
          setShaking(true);
          window.setTimeout(() => {
            setShaking(false);
            setPin('');
          }, 420);
        }
      } finally {
        setVerifying(false);
      }
    },
    [verifying, muted, onRefresh]
  );

  const appendDigit = useCallback(
    (digit: string) => {
      if (unlocked || verifying || pin.length >= PIN_LENGTH) return;
      const next = pin + digit;
      setErrorMsg('');
      setPin(next);
      if (next.length === PIN_LENGTH) {
        void verifyPin(next);
      }
    },
    [unlocked, verifying, pin, verifyPin]
  );

  const handleBackspace = useCallback(() => {
    if (unlocked || verifying) return;
    setErrorMsg('');
    setPin((prev) => prev.slice(0, -1));
  }, [unlocked, verifying]);

  // Support physical English keyboard digits while PIN screen is open
  useEffect(() => {
    if (!open || unlocked) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        appendDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, unlocked, appendDigit, handleBackspace, onClose]);

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      window.setTimeout(() => setRefreshing(false), 380);
    }
  };

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={unlocked ? 'গোপন কমেন্ট পেজ' : 'গোপন পিন লক'}
    >
      {/* Dimmed romantic backdrop */}
      <button
        type="button"
        aria-label="বন্ধ করুন"
        onClick={onClose}
        className="absolute inset-0 bg-[#26080E]/48 backdrop-blur-sm cursor-pointer"
      />

      {/* Confined Mobile-Size Glassmorphic Page */}
      <div
        className="relative z-10 w-full max-w-[430px] h-[100dvh] sm:h-[90dvh] sm:max-h-[820px] sm:rounded-[32px] overflow-hidden flex flex-col secret-glass-page"
      >
        {/* Top Glassmorphic Bar */}
        <header className="flex items-center justify-between px-4 py-3.5 border-b border-white/60 bg-white/45 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              aria-hidden="true"
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#FFF6EE] shrink-0 shadow-sm"
              style={{
                background: 'linear-gradient(135deg, #B91C2C 0%, #7D0E1A 100%)',
              }}
            >
              {unlocked ? (
                <MessageSquareHeart className="w-4 h-4" />
              ) : (
                <Lock className="w-4 h-4" />
              )}
            </span>
            <div className="min-w-0">
              <h2 className="font-display-bn text-[#6A1019] text-[19px] leading-tight truncate">
                {unlocked ? 'মনের কথা • কমেন্টস' : 'গোপন পিন দিন'}
              </h2>
              {unlocked && (
                <p className="font-sans-bn text-[11px] font-medium text-[#7D4B3B] flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-[#9E1422]" />
                  <span>
                    {replies.length.toLocaleString('bn-BD')}টি বার্তা •{' '}
                    {isFirebaseConfigured ? 'Firebase যুক্ত' : 'লোকাল সংরক্ষণ'}
                  </span>
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {unlocked && (
              <button
                type="button"
                onClick={handleRefresh}
                aria-label="নতুন করে লোড করুন"
                className="w-9 h-9 rounded-full flex items-center justify-center bg-white/70 border border-white/90 text-[#6A1019] hover:bg-white active:scale-[0.94] transition-all cursor-pointer"
              >
                <RefreshCw
                  className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`}
                />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="বন্ধ করে লক করুন"
              className="w-9 h-9 rounded-full flex items-center justify-center bg-white/70 border border-white/90 text-[#5B111A] hover:bg-white active:scale-[0.94] transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Body: Either 6-Digit PIN Pad or Unlocked Glass Comment List */}
        {!unlocked ? (
          <div className="flex-1 flex flex-col items-center justify-center px-6 py-8">
            <p className="font-serif-bn text-[14px] text-[#5E221B] text-center mb-6 leading-relaxed">
              কমেন্টগুলো দেখতে ৬ সংখ্যার গোপন পিন লিখুন (ইংরেজি সংখ্যায়)
            </p>

            {/* 6 PIN Dots */}
            <div
              className={`flex items-center justify-center gap-3 mb-3 ${
                shaking ? 'pin-shake' : ''
              }`}
              aria-label={`পিন ইনপুট: ${pin.length} এর মধ্যে ${PIN_LENGTH} সংখ্যা`}
            >
              {Array.from({ length: PIN_LENGTH }).map((_, i) => {
                const filled = i < pin.length;
                return (
                  <span
                    key={i}
                    className={`w-4 h-4 rounded-full border transition-all duration-200 ${
                      filled
                        ? 'bg-[#9E1422] border-[#9E1422] scale-110 shadow-[0_0_12px_rgba(158,20,34,0.45)]'
                        : 'bg-white/65 border-[#8C1420]/30'
                    }`}
                  />
                );
              })}
            </div>

            <div className="h-6 flex items-center justify-center mb-6">
              {errorMsg && (
                <p className="font-sans-bn text-[13px] font-semibold text-[#B41424]">
                  {errorMsg}
                </p>
              )}
            </div>

            {/* Clean Mobile Numeric Keypad (>= 52px tap targets) */}
            <div className="grid grid-cols-3 gap-3 w-full max-w-[268px]">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => appendDigit(digit)}
                  className="h-[58px] rounded-2xl bg-white/72 hover:bg-white active:scale-[0.94] border border-white/95 shadow-[0_8px_18px_-10px_rgba(92,16,26,0.28)] font-sans-bn font-bold text-[22px] text-[#5B111A] transition-all cursor-pointer touch-manipulation"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setPin('');
                  setErrorMsg('');
                }}
                aria-label="পিন মুছে ফেলুন"
                className="h-[58px] rounded-2xl bg-white/48 hover:bg-white/80 active:scale-[0.94] border border-white/80 font-sans-bn font-semibold text-[13px] text-[#7D4B3B] transition-all cursor-pointer touch-manipulation"
              >
                ক্লিয়ার
              </button>
              <button
                type="button"
                onClick={() => appendDigit('0')}
                className="h-[58px] rounded-2xl bg-white/72 hover:bg-white active:scale-[0.94] border border-white/95 shadow-[0_8px_18px_-10px_rgba(92,16,26,0.28)] font-sans-bn font-bold text-[22px] text-[#5B111A] transition-all cursor-pointer touch-manipulation"
              >
                0
              </button>
              <button
                type="button"
                onClick={handleBackspace}
                aria-label="একটি সংখ্যা মুছুন"
                className="h-[58px] rounded-2xl bg-white/48 hover:bg-white/80 active:scale-[0.94] border border-white/80 flex items-center justify-center text-[#5B111A] transition-all cursor-pointer touch-manipulation"
              >
                <Delete className="w-5 h-5" />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-4 space-y-3.5 no-scrollbar">
            {replies.length === 0 ? (
              <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center px-6">
                <span
                  aria-hidden="true"
                  className="text-[#A81424]/45 text-4xl mb-3 select-none"
                >
                  ❤
                </span>
                <p className="font-display-bn text-[#7D111C] text-[22px] mb-1">
                  এখনো কোনো বার্তা আসেনি
                </p>
                <p className="font-sans-bn text-[13px] text-[#7D4B3B] leading-relaxed">
                  নিচের ডাকবাক্সে কেউ কিছু লিখলে এখানে সুন্দরভাবে দেখা যাবে।
                </p>
              </div>
            ) : (
              replies.map((item) => (
                <article
                  key={item.id}
                  className="reply-glass-card rounded-[22px] p-4"
                >
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        aria-hidden="true"
                        className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] text-[#FFF4E8] shrink-0"
                        style={{
                          background:
                            'radial-gradient(circle at 30% 30%, #C82A3A, #7D0E1A)',
                        }}
                      >
                        ❤
                      </span>
                      <div className="min-w-0">
                        <p className="font-serif-bn font-bold text-[#6A1019] text-[14px] leading-tight truncate">
                          {item.sender}
                        </p>
                        <p className="font-sans-bn text-[11px] text-[#8A5A4A]">
                          {item.createdAt}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      aria-label="মন্তব্যটি মুছে ফেলুন"
                      className="w-8 h-8 rounded-full flex items-center justify-center text-[#8A4A42]/70 hover:text-[#9E1422] hover:bg-white/65 transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="font-letter-bn text-[#3E1B16] text-[14.5px] leading-[1.88] whitespace-pre-wrap break-words select-text">
                    {item.text}
                  </p>
                </article>
              ))
            )}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};
