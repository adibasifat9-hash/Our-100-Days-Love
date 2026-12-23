import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Music, Pause, PenLine, Play, Send, Volume2, VolumeX, X } from 'lucide-react';
import { playRevealChime, playWaxPop } from '../utils/sound';
import {
  ReplyMessage,
  deleteReplyFromFirebase,
  fetchRepliesFromFirebase,
  isFirebaseConfigured,
  saveReplyToFirebase,
} from '../lib/firebase';
import { SecretRepliesModal } from './SecretRepliesModal';

const REPLY_STORAGE_KEY = 'sifat_adiba_100day_replies_v1';
const REPLY_DRAFT_KEY = 'sifat_adiba_100day_reply_draft_v1';
const MAX_REPLY_CHARS = 10000;

interface WishLetterPageProps {
  onClose?: () => void;
  muted?: boolean;
  onToggleMute?: () => void;
  isPlaying?: boolean;
  onTogglePlayPause?: () => void;
  isActive?: boolean;
  isPreview?: boolean;
}

export const WishLetterPage: React.FC<WishLetterPageProps> = ({
  onClose,
  muted = false,
  isPlaying = false,
  onTogglePlayPause,
  isActive = true,
  isPreview = false,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const sectionOneRef = useRef<HTMLElement | null>(null);
  const heartWrapRef = useRef<HTMLDivElement | null>(null);
  const cardWrapRef = useRef<HTMLDivElement | null>(null);
  const heartbeatWrapRef = useRef<HTMLDivElement | null>(null);
  const heartbeatPathRef = useRef<SVGPathElement | null>(null);
  const cardTwoWrapRef = useRef<HTMLDivElement | null>(null);
  const tangledWrapRef = useRef<HTMLDivElement | null>(null);
  const tangledPathRef = useRef<SVGPathElement | null>(null);
  const failSectionRef = useRef<HTMLElement | null>(null);
  const cardThreeWrapRef = useRef<HTMLDivElement | null>(null);
  const tripleHeartWrapRef = useRef<HTMLDivElement | null>(null);
  const tripleHeartPathRef = useRef<SVGPathElement | null>(null);
  const cardFourWrapRef = useRef<HTMLDivElement | null>(null);
  const endingWrapRef = useRef<HTMLElement | null>(null);
  const sorryWrapRef = useRef<HTMLElement | null>(null);
  const promiseWrapRef = useRef<HTMLDivElement | null>(null);
  const galleryWrapRef = useRef<HTMLElement | null>(null);
  const tearTimerRef = useRef<number | null>(null);
  const heartPathRef = useRef<SVGPathElement | null>(null);

  const [heartLength, setHeartLength] = useState(1450);
  const [heartbeatLength, setHeartbeatLength] = useState(920);
  const [tangledLength, setTangledLength] = useState(1600);
  const [tripleHeartLength, setTripleHeartLength] = useState(1600);
  const [sectionOneVisible, setSectionOneVisible] = useState(true);
  const [heartVisible, setHeartVisible] = useState(false);
  const [heartbeatVisible, setHeartbeatVisible] = useState(false);
  const [tangledVisible, setTangledVisible] = useState(false);
  const [tripleHeartVisible, setTripleHeartVisible] = useState(false);
  const [cardVisible, setCardVisible] = useState(false);
  const [cardTwoVisible, setCardTwoVisible] = useState(false);
  const [failVisible, setFailVisible] = useState(false);
  const [cardThreeVisible, setCardThreeVisible] = useState(false);
  const [cardFourVisible, setCardFourVisible] = useState(false);
  const [endingVisible, setEndingVisible] = useState(false);
  const [sorryVisible, setSorryVisible] = useState(false);
  const [promiseVisible, setPromiseVisible] = useState(false);
  const [galleryVisible, setGalleryVisible] = useState(false);
  const [threadState, setThreadState] = useState<'sealed' | 'tearing' | 'torn'>('sealed');
  const [showMusicBanner, setShowMusicBanner] = useState(false);

  // Reply / Comment system (up to 10,000 chars) + keyboard-safe floating glass composer
  const [replies, setReplies] = useState<ReplyMessage[]>(() => {
    try {
      const raw = window.localStorage.getItem(REPLY_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.map((item) => ({
        id: typeof item?.id === 'string' ? item.id : `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        sender: typeof item?.sender === 'string' ? item.sender : 'আদিবা',
        text: typeof item?.text === 'string' ? item.text : '',
        createdAt: typeof item?.createdAt === 'string' ? item.createdAt : '',
        createdAtMs: typeof item?.createdAtMs === 'number' ? item.createdAtMs : Date.now(),
        synced: Boolean(item?.synced),
        firestoreId: typeof item?.firestoreId === 'string' ? item.firestoreId : undefined,
        rtdbKey: typeof item?.rtdbKey === 'string' ? item.rtdbKey : undefined,
      }));
    } catch {
      return [];
    }
  });
  const [replyDraft, setReplyDraft] = useState<string>(() => {
    try {
      return window.localStorage.getItem(REPLY_DRAFT_KEY) || '';
    } catch {
      return '';
    }
  });
  const [replySender, setReplySender] = useState('আদিবা');
  const [composerOpen, setComposerOpen] = useState(false);
  const [secretOpen, setSecretOpen] = useState(false);
  const [sentToast, setSentToast] = useState(false);
  const [keyboardOffset, setKeyboardOffset] = useState(0);
  const [sendBurstId, setSendBurstId] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const lastHeaderTapRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);

  // Persist replies & unfinished draft locally so nothing typed is ever lost
  useEffect(() => {
    try {
      window.localStorage.setItem(REPLY_STORAGE_KEY, JSON.stringify(replies));
    } catch {
      // ignore storage quota failures
    }
  }, [replies]);

  useEffect(() => {
    try {
      window.localStorage.setItem(REPLY_DRAFT_KEY, replyDraft);
    } catch {
      // ignore storage quota failures
    }
  }, [replyDraft]);

  // Track mobile virtual keyboard via VisualViewport so ONLY the glass composer dock moves up/down
  useEffect(() => {
    if (!composerOpen) {
      setKeyboardOffset(0);
      return;
    }
    const vv = window.visualViewport;
    const updateOffset = () => {
      if (!vv) {
        setKeyboardOffset(0);
        return;
      }
      const offset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      setKeyboardOffset(Math.round(offset));
    };
    updateOffset();
    vv?.addEventListener('resize', updateOffset);
    vv?.addEventListener('scroll', updateOffset);
    window.addEventListener('resize', updateOffset);
    const focusTimer = window.setTimeout(() => {
      textareaRef.current?.focus({ preventScroll: true });
    }, 60);

    return () => {
      window.clearTimeout(focusTimer);
      vv?.removeEventListener('resize', updateOffset);
      vv?.removeEventListener('scroll', updateOffset);
      window.removeEventListener('resize', updateOffset);
    };
  }, [composerOpen]);

  const handleRefreshReplies = useCallback(async () => {
    if (!isFirebaseConfigured) return;
    try {
      const remote = await fetchRepliesFromFirebase();
      setReplies((prev) => {
        const unsyncedLocal = prev.filter((item) => !item.synced);
        const merged = [...unsyncedLocal, ...remote];
        merged.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        return merged;
      });
    } catch {
      // Keep locally saved replies visible if Firebase is temporarily unreachable
    }
  }, []);

  const handleHeaderTap = () => {
    if (isPreview) return;
    const now = Date.now();
    if (now - lastHeaderTapRef.current <= 380) {
      lastHeaderTapRef.current = 0;
      playWaxPop(muted);
      setSecretOpen(true);
    } else {
      lastHeaderTapRef.current = now;
    }
  };

  const handleSubmitReply = () => {
    const trimmed = replyDraft.trim();
    if (!trimmed) return;
    const nowMs = Date.now();
    const safeSender = replySender.trim().slice(0, 28) || 'আদিবা';
    const safeText = trimmed.slice(0, MAX_REPLY_CHARS);
    const createdAt = new Date(nowMs).toLocaleString('bn-BD', {
      day: 'numeric',
      month: 'long',
      hour: 'numeric',
      minute: '2-digit',
    });
    const localId = `${nowMs}-${Math.random().toString(36).slice(2, 7)}`;
    const newReply: ReplyMessage = {
      id: localId,
      sender: safeSender,
      text: safeText,
      createdAt,
      createdAtMs: nowMs,
      synced: false,
    };

    setReplies((prev) => [newReply, ...prev]);
    setReplyDraft('');
    setSendBurstId((n) => n + 1);
    setSentToast(true);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setSentToast(false);
    }, 3600);
    playRevealChime(muted);

    if (isFirebaseConfigured) {
      void saveReplyToFirebase(safeSender, safeText, createdAt, nowMs)
        .then((result) => {
          if (!result) return;
          setReplies((prev) =>
            prev.map((item) =>
              item.id === localId
                ? {
                    ...item,
                    id: result.id,
                    firestoreId: result.firestoreId,
                    rtdbKey: result.rtdbKey,
                    synced: true,
                  }
                : item
            )
          );
        })
        .catch(() => {
          // Remains safely persisted locally until Firebase credentials/rules allow write
        });
    }

    window.setTimeout(() => {
      setComposerOpen(false);
    }, 320);
  };

  const handleDeleteReply = (id: string) => {
    playWaxPop(muted);
    const target = replies.find((item) => item.id === id);
    setReplies((prev) => prev.filter((item) => item.id !== id));
    if (isFirebaseConfigured && target?.synced) {
      void deleteReplyFromFirebase(target).catch(() => {
        // Ignore remote deletion error so UI stays responsive
      });
    }
  };

  // Reset music banner, composer & secret modal if card is closed back to the envelope cover
  useEffect(() => {
    if (!isActive && showMusicBanner) {
      setShowMusicBanner(false);
    }
    if (!isActive && composerOpen) {
      setComposerOpen(false);
    }
    if (!isActive && secretOpen) {
      setSecretOpen(false);
    }
    return () => {
      if (tearTimerRef.current !== null) {
        window.clearTimeout(tearTimerRef.current);
      }
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [isActive, showMusicBanner, composerOpen, secretOpen]);

  const handleTearThreads = () => {
    if (threadState !== 'sealed') return;
    playWaxPop(muted);
    setThreadState('tearing');
    if (tearTimerRef.current !== null) window.clearTimeout(tearTimerRef.current);
    tearTimerRef.current = window.setTimeout(() => {
      setThreadState('torn');
    }, 980);
  };

  useEffect(() => {
    if (isPreview) return;
    if (heartPathRef.current) {
      setHeartLength(heartPathRef.current.getTotalLength());
    }
    if (heartbeatPathRef.current) {
      setHeartbeatLength(heartbeatPathRef.current.getTotalLength());
    }
    if (tangledPathRef.current) {
      setTangledLength(tangledPathRef.current.getTotalLength());
    }
    if (tripleHeartPathRef.current) {
      setTripleHeartLength(tripleHeartPathRef.current.getTotalLength());
    }
  }, [isPreview]);

  // Bidirectional IntersectionObservers so scrolling down AND back up smoothly re-triggers every animation!
  useEffect(() => {
    if (isPreview) return;
    const root = scrollContainerRef.current;
    if (!root) return;

    const obsOne = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setSectionOneVisible(entry.isIntersecting);
      },
      { root, threshold: 0.22 }
    );

    const obsHeart = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setHeartVisible(entry.isIntersecting);
      },
      { root, threshold: 0.2 }
    );

    const obsHeartbeat = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setHeartbeatVisible(entry.isIntersecting);
      },
      { root, threshold: 0.2 }
    );

    const obsTangled = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setTangledVisible(entry.isIntersecting);
      },
      { root, threshold: 0.2 }
    );

    const obsCard = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setCardVisible(entry.isIntersecting);
      },
      { root, threshold: 0.1 }
    );

    const obsCardTwo = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setCardTwoVisible(entry.isIntersecting);
      },
      { root, threshold: 0.08 }
    );

    const obsFail = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setFailVisible(entry.isIntersecting);
      },
      { root, threshold: 0.08 }
    );

    const obsCardThree = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setCardThreeVisible(entry.isIntersecting);
      },
      { root, threshold: 0.08 }
    );

    const obsTripleHeart = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setTripleHeartVisible(entry.isIntersecting);
      },
      { root, threshold: 0.2 }
    );

    const obsCardFour = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setCardFourVisible(entry.isIntersecting);
      },
      { root, threshold: 0.06 }
    );

    const obsEnding = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setEndingVisible(entry.isIntersecting);
      },
      { root, threshold: 0.08 }
    );

    const obsPromise = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setPromiseVisible(entry.isIntersecting);
      },
      { root, threshold: 0.1 }
    );

    const obsSorry = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setSorryVisible(entry.isIntersecting);
      },
      { root, threshold: 0.1 }
    );

    const obsGallery = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setGalleryVisible(entry.isIntersecting);
      },
      { root, threshold: 0.08 }
    );

    if (sectionOneRef.current) obsOne.observe(sectionOneRef.current);
    if (heartWrapRef.current) obsHeart.observe(heartWrapRef.current);
    if (heartbeatWrapRef.current) obsHeartbeat.observe(heartbeatWrapRef.current);
    if (tangledWrapRef.current) obsTangled.observe(tangledWrapRef.current);
    if (cardWrapRef.current) obsCard.observe(cardWrapRef.current);
    if (cardTwoWrapRef.current) obsCardTwo.observe(cardTwoWrapRef.current);
    if (failSectionRef.current) obsFail.observe(failSectionRef.current);
    if (cardThreeWrapRef.current) obsCardThree.observe(cardThreeWrapRef.current);
    if (tripleHeartWrapRef.current) obsTripleHeart.observe(tripleHeartWrapRef.current);
    if (cardFourWrapRef.current) obsCardFour.observe(cardFourWrapRef.current);
    if (endingWrapRef.current) obsEnding.observe(endingWrapRef.current);
    if (promiseWrapRef.current) obsPromise.observe(promiseWrapRef.current);
    if (sorryWrapRef.current) obsSorry.observe(sorryWrapRef.current);
    if (galleryWrapRef.current) obsGallery.observe(galleryWrapRef.current);

    return () => {
      obsOne.disconnect();
      obsHeart.disconnect();
      obsHeartbeat.disconnect();
      obsTangled.disconnect();
      obsCard.disconnect();
      obsCardTwo.disconnect();
      obsFail.disconnect();
      obsCardThree.disconnect();
      obsTripleHeart.disconnect();
      obsCardFour.disconnect();
      obsEnding.disconnect();
      obsPromise.disconnect();
      obsSorry.disconnect();
      obsGallery.disconnect();
    };
  }, [isPreview]);

  const handleScrollDown = () => {
    heartWrapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Continuous single-thread heart looping gracefully from right edge across heart vertex to left edge
  const heartThreadPath =
    'M 600 206 C 512 200, 412 202, 300 220 C 206 168, 162 96, 212 48 C 248 14, 290 36, 300 76 C 310 36, 352 14, 388 48 C 438 96, 394 168, 300 220 C 188 202, 88 200, 0 206';

  // Continuous single-thread ECG heartbeat pulse + delicate heart peak flowing RIGHT -> LEFT
  const heartbeatThreadPath =
    'M 600 58 L 392 58 L 378 44 L 364 72 L 348 14 L 330 98 L 314 48 L 302 58 L 284 58 C 272 58, 260 46, 260 36 C 260 25, 272 22, 278 30 C 284 22, 296 25, 296 36 C 296 46, 284 58, 272 58 L 254 58 L 240 44 L 226 68 L 214 58 L 0 58';

  // Playful tangled/loopy ("খিজিবিজি / পেঁচায় পেঁচায়") continuous crimson thread divider
  const tangledThreadPath =
    'M 0 68 C 46 68, 70 20, 118 24 C 166 28, 152 108, 108 100 C 66 92, 92 32, 152 44 C 210 56, 198 114, 236 96 C 272 78, 228 16, 274 22 C 318 28, 292 114, 252 102 C 216 90, 270 46, 328 40 C 382 34, 358 110, 400 100 C 442 90, 406 16, 448 26 C 488 36, 466 106, 506 88 C 542 72, 524 60, 600 68';

  // Continuous single-thread THREE linked hearts flowing RIGHT -> LEFT (replaces heartbeat divider)
  const tripleHeartThreadPath =
    'M 600 92 C 550 88, 496 90, 444 96 C 482 70, 498 38, 474 24 C 458 14, 448 28, 444 44 C 440 28, 430 14, 414 24 C 390 38, 406 70, 444 96 C 394 102, 350 100, 300 96 C 346 66, 364 28, 336 12 C 318 2, 305 18, 300 38 C 295 18, 282 2, 264 12 C 236 28, 254 66, 300 96 C 250 100, 206 102, 156 96 C 194 70, 210 38, 186 24 C 170 14, 160 28, 156 44 C 152 28, 142 14, 126 24 C 102 38, 118 70, 156 96 C 104 90, 50 88, 0 92';

  return (
    <div
      className="relative w-full h-full overflow-hidden select-none"
      style={{
        background:
          'radial-gradient(90% 60% at 50% 35%, #FFF9F1 0%, #F9ECDB 58%, #F4E2CC 100%)',
      }}
    >
      {/* Scrollable Inner Canvas */}
      <div
        ref={scrollContainerRef}
        className={`relative w-full h-full ${
          isPreview ? 'overflow-hidden' : 'overflow-y-auto overflow-x-hidden scroll-smooth no-scrollbar'
        }`}
      >
        {/* Slim Floating Liquid-Glass Top Header (swaps smoothly into the Glassmorphic Music Banner when open) */}
        <div
          className={`${
            isPreview ? 'relative pt-2.5' : 'sticky top-0 pt-2.5'
          } z-30 px-3 sm:px-4 pointer-events-none`}
        >
          <div className="relative h-[46px]">
            {/* Default Wish Header Bar */}
            <header
              className={`liquid-glass-header absolute inset-0 flex items-center justify-between pl-4 pr-1.5 h-[46px] rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                !isPreview && showMusicBanner
                  ? 'opacity-0 scale-[0.96] pointer-events-none'
                  : 'opacity-100 scale-100 pointer-events-auto'
              }`}
            >
              <span
                onClick={handleHeaderTap}
                className="pointer-events-auto cursor-default select-none touch-manipulation font-serif-bn text-[15px] sm:text-[16px] font-semibold text-[#3D1418] tracking-tight whitespace-nowrap shrink-0"
              >
                শাসনে রাখা বউ আমার
              </span>

              {!isPreview && onClose ? (
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="খাম বন্ধ করে প্রথম পেজে ফিরে যান"
                  className="w-[36px] h-[36px] rounded-full flex items-center justify-center border border-[#8C5B42]/24 bg-white/55 text-[#3D1418] hover:bg-white/90 active:scale-[0.94] transition-all cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4 stroke-[2]" />
                </button>
              ) : (
                <div className="w-[34px] h-[34px] rounded-full border border-[#8C5B42]/22 bg-white/40 flex items-center justify-center text-[#3D1418]/70 shrink-0">
                  <X className="w-3.5 h-3.5 stroke-[2]" />
                </div>
              )}
            </header>

            {/* Glassmorphic Music Banner Bar (title only + spinning music logo + play/pause + top close X!) */}
            {!isPreview && (
              <div
                role="region"
                aria-label="মিউজিক প্লেয়ার"
                aria-hidden={!showMusicBanner}
                className={`music-banner-surface music-banner-panel absolute inset-0 flex items-center justify-between gap-2 pl-1.5 pr-1.5 h-[46px] rounded-full ${
                  showMusicBanner
                    ? 'music-banner-open pointer-events-auto'
                    : 'music-banner-closed pointer-events-none'
                }`}
              >
                {/* Rotating Music Logo Disc (tap to toggle play/pause) */}
                <button
                  type="button"
                  onClick={onTogglePlayPause}
                  aria-label={isPlaying ? 'গান থামান' : 'গান চালু করুন'}
                  className="relative w-[36px] h-[36px] rounded-full flex items-center justify-center shrink-0 cursor-pointer active:scale-[0.94] transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/70"
                >
                  <span
                    className={`music-disc-spin ${
                      isPlaying ? '' : 'music-disc-paused'
                    } w-full h-full rounded-full flex items-center justify-center shadow-[0_3px_10px_-2px_rgba(91,17,26,0.42)]`}
                    style={{
                      background:
                        'conic-gradient(from 0deg, #5B111A 0deg, #8F2530 65deg, #470D14 135deg, #C88D2C 195deg, #6E1620 265deg, #5B111A 360deg)',
                      border: '1.5px solid rgba(255, 248, 236, 0.85)',
                    }}
                  >
                    <span className="w-[18px] h-[18px] rounded-full bg-[#FDF3E3] flex items-center justify-center border border-[#C88D2C]/50">
                      <Music className="w-2.5 h-2.5 text-[#5B111A] stroke-[2.4]" />
                    </span>
                  </span>
                </button>

                {/* Song Title Only (no musician/channel name per user preference) */}
                <span className="flex-1 min-w-0 font-serif-bn text-[14.5px] sm:text-[15.5px] font-semibold text-[#3D1418] truncate text-left">
                  কত কিছু বাকি
                </span>

                {/* Play/Pause Toggle + Close Cross (moves bottom music action up to cross!) */}
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={onTogglePlayPause}
                    aria-label={isPlaying ? 'গান পজ করুন' : 'গান প্লে করুন'}
                    className="w-[34px] h-[34px] rounded-full flex items-center justify-center border border-[#8C5B42]/20 bg-white/60 text-[#5B111A] hover:bg-white/95 active:scale-[0.94] transition-all cursor-pointer"
                  >
                    {isPlaying ? (
                      <Pause className="w-3.5 h-3.5 fill-current" />
                    ) : (
                      <Play className="w-3.5 h-3.5 fill-current translate-x-[0.5px]" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowMusicBanner(false)}
                    aria-label="মিউজিক ব্যানার বন্ধ করুন"
                    className="w-[36px] h-[36px] rounded-full flex items-center justify-center border border-[#8C5B42]/26 bg-[#5B111A] text-[#FDF4E7] hover:bg-[#7A1B26] active:scale-[0.94] transition-all cursor-pointer shadow-[0_4px_12px_-4px_rgba(91,17,26,0.45)]"
                  >
                    <X className="w-4 h-4 stroke-[2.2]" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* SECTION 1: Hero Wish View with bidirectional enter/exit animation */}
        <section
          ref={sectionOneRef}
          className="relative flex flex-col items-center justify-center px-4 pt-1 pb-16"
          style={{
            minHeight: 'calc(100% - 56px)',
          }}
        >
          <div
            className={`w-full flex flex-col items-center justify-center ${
              isPreview
                ? ''
                : `scroll-reveal-item ${sectionOneVisible ? 'scroll-in' : 'scroll-out-up'}`
            }`}
          >
            {/* Animated Transparent Couple (PNG-style alpha WebP walking in place) */}
            <div className="w-full max-w-[96%] max-h-[48%] flex items-center justify-center mb-3 sm:mb-4">
              <img
                src="/assets/layers/couple-walking.webp"
                alt="সিফাত ও আদিবা — অ্যানিমেটেড চরিত্র"
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-full h-full object-contain"
              />
            </div>

            {/* Crisp Vector Bengali Heading & Dates */}
            <div className="flex flex-col items-center text-center w-full max-w-[94%] space-y-2.5 sm:space-y-3">
              <h2
                className="font-display-bn text-[#5B111A] leading-[1.22] tracking-normal"
                style={{
                  fontSize: 'clamp(1.6rem, 6.6cqw, 2.25rem)',
                  textWrap: 'balance',
                  textShadow: '0 2px 10px rgba(91, 17, 26, 0.08)',
                }}
              >
                ভালোবাসার ১০০ দিনের শুভেচ্ছা, বউ আমার
              </h2>

              <p
                className="font-serif-bn font-bold text-[#4A141A] leading-[1.24] pt-0.5"
                style={{
                  fontSize: 'clamp(1.58rem, 6.5cqw, 2.08rem)',
                  textShadow: '0 1px 6px rgba(74, 20, 26, 0.07)',
                }}
              >
                সিফাত ও আদিবা
              </p>

              {/* Highlighted/Marked Date ("২০ ডিসেম্বর ২০২৬") */}
              <div className="pt-1 flex flex-col items-center gap-1.5">
                <span
                  className="date-mark-glow relative inline-flex items-center justify-center px-4 py-1.5 rounded-full font-serif-bn font-bold text-[#4E1118]"
                  style={{
                    fontSize: 'clamp(1.06rem, 4.3cqw, 1.32rem)',
                    background:
                      'linear-gradient(135deg, rgba(200, 141, 44, 0.20) 0%, rgba(235, 192, 108, 0.30) 50%, rgba(200, 141, 44, 0.16) 100%)',
                    border: '1px solid rgba(186, 126, 36, 0.48)',
                  }}
                >
                  ২০ ডিসেম্বর ২০২৬
                </span>

                <p
                  className="font-serif-bn font-medium text-[#5A2D28]/88 tracking-[0.01em]"
                  style={{
                    fontSize: 'clamp(0.92rem, 3.6cqw, 1.08rem)',
                  }}
                >
                  ৫ পৌষ ১৪৩৩
                </p>
              </div>
            </div>
          </div>

          {/* Interactive slim white liquid-glass "Scroll Now" + 3 cascading glowing arrows */}
          {!isPreview && (
            <button
              type="button"
              onClick={handleScrollDown}
              aria-label="নিচে স্ক্রল করুন"
              className={`absolute bottom-3.5 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1 cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/70 rounded-full transition-opacity duration-500 ${
                sectionOneVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              <div className="liquid-glass-pill px-4 py-1 rounded-full flex items-center justify-center transition-transform duration-200 group-hover:scale-[1.03] group-active:scale-[0.97]">
                <span
                  className="text-[11px] font-semibold tracking-[0.08em] text-[#5B111A]/90 whitespace-nowrap"
                  style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
                >
                  Scroll Now
                </span>
              </div>

              <div className="flex flex-col items-center -space-y-2.5 pt-0.5" aria-hidden="true">
                <ChevronDown className="w-3.5 h-3.5 text-[#7A2029] stroke-[2.2] scroll-arrow-1" />
                <ChevronDown className="w-3.5 h-3.5 text-[#7A2029] stroke-[2.2] scroll-arrow-2" />
                <ChevronDown className="w-3.5 h-3.5 text-[#7A2029] stroke-[2.2] scroll-arrow-3" />
              </div>
            </button>
          )}
        </section>

        {/* SECTION 2: Slow-Motion Re-triggerable Heart Ribbon + Sitting Couple + Uploaded-Shape Glass Speech Bubble + Blank 1:1 Paper */}
        {!isPreview && (
          <section
            aria-label="ভালোবাসার চিঠির পাতা"
            className="relative flex flex-col items-center w-full pt-4 pb-20"
          >
            {/* Full-width continuous crimson thread sweeping into a heart (re-draws slowly every time it enters view!) */}
            <div
              ref={heartWrapRef}
              className="relative w-full overflow-hidden mb-3 scroll-mt-[62px]"
            >
              <svg
                viewBox="0 0 600 245"
                className="w-full h-auto block"
                aria-hidden="true"
              >
                <path
                  ref={heartPathRef}
                  d={heartThreadPath}
                  fill="none"
                  stroke="#7D141F"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={heartVisible ? 'heart-thread-path-draw' : 'heart-thread-path-reset'}
                  style={{
                    strokeDasharray: heartLength,
                    strokeDashoffset: heartVisible ? 0 : heartLength,
                  }}
                />
              </svg>
            </div>

            {/* Flipped First-Page Couple Holding Wooden Signboard + Stitched Cream Letter Card */}
            <div
              ref={cardWrapRef}
              className={`relative w-[88%] max-w-[410px] mt-4 scroll-reveal-item ${
                cardVisible ? 'scroll-in' : 'scroll-out-down'
              }`}
            >
              {/* First-Page Couple (horizontally flipped: Adiba left, Sifat right) Holding the Compact Wooden Signboard */}
              <div
                className="relative z-20 mx-auto w-[72%] pointer-events-none"
                style={{
                  marginBottom: '-21%',
                }}
              >
                {/* Layer A: Couple Body & Heads (sits directly behind the top edge of the wooden board) */}
                <img
                  src="/assets/layers/couple-peek-flipped.png"
                  alt="সিফাত ও আদিবা — গল্পটা যেখান থেকে শুরু"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="relative z-10 w-full h-auto block object-contain"
                />

                {/* Layer B: Compact Wooden Signboard Held Seamlessly Under Their Sleeves & Fingers (no glass effect!) */}
                <div
                  className={`relative z-20 mx-auto w-[100%] signboard-reveal ${
                    cardVisible ? 'signboard-visible' : 'signboard-hidden'
                  }`}
                  style={{
                    marginTop: '-10.0%',
                  }}
                >
                  <div className={cardVisible ? 'signboard-sway' : ''}>
                    {/* Soft warm contact shadow cast onto the stitched cream paper underneath */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-2.5 inset-x-[7%] h-6 rounded-full blur-md"
                      style={{
                        background:
                          'radial-gradient(50% 50% at 50% 50%, rgba(74, 24, 16, 0.36) 0%, rgba(74, 24, 16, 0) 100%)',
                      }}
                    />

                    <div className="relative w-full">
                      {/* Clean extracted horizontal 2D wooden plank ONLY (drop-shadow kept strictly on the image so text stays vector-sharp during sway!) */}
                      <img
                        src="/assets/layers/wooden-board.png"
                        alt="কাঠের সাইনবোর্ড"
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className="w-full h-auto block object-contain"
                        style={{
                          filter:
                            'drop-shadow(0 10px 16px rgba(74, 24, 16, 0.28)) drop-shadow(0 2px 5px rgba(74, 24, 16, 0.16))',
                        }}
                      />

                      {/* Bold vivid crimson Galada calligraphic text adjusted onto the wooden plank on two razor-sharp lines */}
                      <div className="absolute inset-x-[6%] top-[18%] bottom-[17%] flex flex-col items-center justify-center pointer-events-none">
                        <span
                          className="font-display-bn text-[#B80B1C] text-center leading-[1.06]"
                          style={{
                            fontSize: 'clamp(1.2rem, 5.1cqw, 1.56rem)',
                            textRendering: 'geometricPrecision',
                            textShadow:
                              '0 0 8px rgba(255, 242, 214, 0.88), 0 0 14px rgba(255, 232, 190, 0.72), 0 1.5px 0 rgba(255, 244, 222, 0.9), 0 3px 6px rgba(48, 8, 12, 0.45)',
                          }}
                        >
                          <span className="block">গল্পটা যেখান</span>
                          <span className="block">থেকে শুরু</span>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Layer C: Exact Clipped Curled Fingers Overlay (sits ON TOP of the wooden board's top rim so they genuinely hold it!) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 left-0 w-full z-30"
                  style={{ aspectRatio: '783 / 422' }}
                >
                  {/* Adiba's two curled hands */}
                  <img
                    src="/assets/layers/couple-peek-flipped.png"
                    alt=""
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="absolute inset-0 w-full h-full object-contain"
                    style={{
                      clipPath: 'inset(87.5% 58.6% 0% 19.6%)',
                    }}
                  />
                  {/* Sifat's curled hand */}
                  <img
                    src="/assets/layers/couple-peek-flipped.png"
                    alt=""
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="absolute inset-0 w-full h-full object-contain"
                    style={{
                      clipPath: 'inset(85.5% 16.5% 0% 67.6%)',
                    }}
                  />
                </div>
              </div>

              {/* Stitched Cream Paper Letter Card (natural height starting cleanly below the wooden board) */}
              <div
                className="relative z-10 w-full rounded-[26px] p-[11px]"
                style={{
                  background:
                    'radial-gradient(95% 85% at 50% 20%, #FBF0D9 0%, #F6E6C6 65%, #F2DEC0 100%)',
                  border: '1.75px solid #4A2820',
                  boxShadow:
                    '0 18px 42px -20px rgba(74, 24, 20, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.65)',
                }}
              >
                {/* Inner dashed maroon stitch border */}
                <div
                  className="w-full rounded-[17px] px-5 sm:px-6 pb-8"
                  style={{
                    border: '2px dashed #7D1B22',
                    paddingTop: '28%',
                  }}
                >
                  <article
                    aria-label="প্রথম পরিচয়ের চিঠি"
                    className="font-letter-bn text-[#3E1B16] select-text"
                  >
                    {/* Letter Salutation */}
                    <p
                      className="font-display-bn text-[#6A1019] leading-[1.3] mb-3.5"
                      style={{
                        fontSize: 'clamp(1.42rem, 5.6cqw, 1.72rem)',
                      }}
                    >
                      প্রিয়,
                    </p>

                    {/* Poetic Hand-Lettered Bengali Story Paragraphs */}
                    <div
                      className="space-y-3.5 leading-[1.92] text-left"
                      style={{
                        fontSize: 'clamp(0.9rem, 3.6cqw, 1.02rem)',
                      }}
                    >
                      <p>
                        তোমার সাথে প্রথম পরিচয়টা কিন্তু সিয়াম আমাকে করায়নি, মূলত তুমি নিজেই করিয়েছিলে। এসএসসির পর যখন আমি টিকটক অ্যাকাউন্ট ক্রিয়েট করি, তখন অনেকেই দেখতাম আমার প্রোফাইল ভিউ করত — বাট তাদের মধ্যে একটা ব্যক্তি সবচেয়ে বেশি আমার প্রোফাইলে ভিজিট করত, সেটা হলো তুমি। 👀
                      </p>

                      <p>
                        কিন্তু তখনো আমি তোমার প্রোফাইল ভিউ বা ভিজিট করিনি। হঠাৎ একদিন কেন জানি তোমার প্রোফাইলে আমি ঢুকেছিলাম। সেদিনই তোমাকে প্রথমবার দেখা এবং অজান্তেই মনের মধ্যে ভালো লাগার জন্ম নেওয়া। ✨
                      </p>

                      <p>
                        কখনো কারো প্রতি আমার এমন ফিলিংস জন্মায়নি, সেদিন তোমার প্রতি আমার যতটা ফিলিংস জন্মেছিল। বাট ওই সময় এতটা ভালো যে কেন লাগছিল তোমারে আমি বলে বোঝাতে পারবো না। 🥹 তখনও তোমাকে ভালোবেসে বলার মতো কিছুই ছিল না, শুধু কেন জানি তোমাকে ভালো লাগতে শুরু করেছিল।
                      </p>

                      <p>
                        প্রথম দিকের সেই ছোট্ট ভালো লাগাটা যে একদিন এত বড় অনুভূতিতে পরিণত হবে, সেটা কখনোই ভাবিনি। 💓 সেদিন থেকে আমিও তোমার প্রোফাইলে বারবার প্রবেশ করতাম। যখনই টিকটক ইউজ করতাম, তখনই তোমার প্রোফাইল একবার হলেও ঘুরে আসতাম আর তোমার ছবিগুলো দেখতাম। 🙈
                      </p>

                      <p>
                        এরপর হঠাৎ একদিন সিয়ামের কল। 📞 যখন সে তোমার বিষয়ে আমাকে বলতে শুরু করল, আমার এত ভালো লাগছে বলার বাইরে। তখন আমিও মনে মনে ভাবতাম তুমিও হয়তো আমাকে লাইক করো। আর এরপর থেকেই তোমাকে ভালোবাসা শুরু — মানে তখন আমারটা ছিল একতরফা ভালোবাসা। ❤️
                      </p>
                    </div>
                  </article>

                  {/* Two Embroidered Nakshi-Kantha Floral Corner Motifs from Page 1 */}
                  <div
                    aria-hidden="true"
                    className="flex items-end justify-between mt-7 -mx-2.5 -mb-5 pointer-events-none select-none"
                  >
                    <img
                      src="/assets/layers/flower-left.png"
                      alt=""
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-[29%] max-w-[96px] h-auto object-contain opacity-95"
                    />
                    <img
                      src="/assets/layers/flower-right.png"
                      alt=""
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-[29%] max-w-[96px] h-auto object-contain opacity-95"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Right-to-Left Animated Crimson Heartbeat Thread Divider (leading into "তোমার সাথে প্রথম দেখা") */}
            <div
              ref={heartbeatWrapRef}
              className="relative w-full overflow-hidden my-7 sm:my-8"
            >
              <svg
                viewBox="0 0 600 112"
                className={`w-full h-auto block ${
                  heartbeatVisible ? 'heartbeat-glow-active' : ''
                }`}
                aria-hidden="true"
              >
                <path
                  ref={heartbeatPathRef}
                  d={heartbeatThreadPath}
                  fill="none"
                  stroke="#9E1422"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={heartbeatVisible ? 'heartbeat-thread-draw' : 'heartbeat-thread-reset'}
                  style={{
                    strokeDasharray: heartbeatLength,
                    strokeDashoffset: heartbeatVisible ? 0 : heartbeatLength,
                  }}
                />
              </svg>
            </div>

            {/* SECTION 3 / CARD 2: "তোমার সাথে প্রথম দেখা" with sitting couple, ear-aimed glass speech bubble & staggered letter */}
            <div
              ref={cardTwoWrapRef}
              className={`relative w-[88%] max-w-[410px] mt-5 scroll-reveal-item ${
                cardTwoVisible ? 'scroll-in' : 'scroll-out-down'
              }`}
            >
              {/* Rounded Glass Speech Bubble ("তোমার সাথে প্রথম দেখা") raised so curved tail points cleanly to Sifat's ear/face */}
              <div
                className={`absolute z-30 pointer-events-none speech-bubble-pop ${
                  cardTwoVisible ? 'speech-bubble-visible' : 'speech-bubble-hidden'
                }`}
                style={{
                  top: '-6%',
                  right: '-1.5%',
                  width: '41%',
                  maxWidth: '154px',
                  minWidth: '118px',
                }}
              >
                <div className={cardTwoVisible ? 'bubble-float' : ''}>
                  <div className="relative w-full">
                    <svg
                      viewBox="0 0 210 118"
                      className="w-full h-auto block overflow-visible"
                      aria-hidden="true"
                      style={{
                        filter: 'drop-shadow(0 8px 16px rgba(74, 20, 26, 0.22))',
                      }}
                    >
                      <defs>
                        <linearGradient id="glassBubbleFillTwo" x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
                          <stop offset="50%" stopColor="#FFF6EB" stopOpacity="0.62" />
                          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.78" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M 68 8
                           L 146 8
                           C 184 8, 204 26, 204 53
                           C 204 80, 184 96, 146 96
                           L 66 96
                           C 56 96, 48 97, 36 108
                           C 26 116, 17 115, 22 108
                           C 29 98, 28 91, 20 84
                           C 10 75, 6 65, 6 53
                           C 6 26, 30 8, 68 8 Z"
                        fill="url(#glassBubbleFillTwo)"
                        stroke="rgba(255, 255, 255, 0.96)"
                        strokeWidth="2.8"
                      />
                    </svg>

                    <div className="absolute inset-x-0 top-[8%] bottom-[20%] px-2.5 flex items-center justify-center">
                      <span
                        className="font-sans-bn font-bold text-[#6E0E19] leading-[1.2] text-center"
                        style={{
                          fontSize: 'clamp(0.8rem, 3.35cqw, 0.96rem)',
                          textWrap: 'balance',
                          textShadow:
                            '0 1px 0 rgba(255, 255, 255, 0.96), 0 0 8px rgba(255, 255, 255, 0.88), 0 2px 5px rgba(110, 14, 25, 0.28)',
                        }}
                      >
                        তোমার সাথে প্রথম দেখা
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Tea-Time Couple Perched Flush on Top Border (w-[58%] -> 604x965, seatRatio 0.585 -> marginBottom -38.4%) */}
              <div
                className="relative z-20 mx-auto w-[58%] pointer-events-none"
                style={{
                  marginBottom: '-38.4%',
                }}
              >
                <img
                  src="/assets/layers/couple-tea-time.png"
                  alt="সিফাত ও আদিবা — চা হাতে তোমার সাথে প্রথম দেখা"
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-auto block object-contain"
                />
              </div>

              {/* Stitched Cream Paper Letter Card 2 with Unique Staggered Paragraph Reveal */}
              <div
                className="relative z-10 w-full rounded-[26px] p-[11px]"
                style={{
                  background:
                    'radial-gradient(95% 85% at 50% 25%, #FBF0D9 0%, #F6E6C6 65%, #F2DEC0 100%)',
                  border: '1.75px solid #4A2820',
                  boxShadow:
                    '0 18px 42px -20px rgba(74, 24, 20, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.65)',
                }}
              >
                <div
                  className="w-full rounded-[17px] px-5 sm:px-6 pb-8"
                  style={{
                    border: '2px dashed #7D1B22',
                    paddingTop: '43%',
                  }}
                >
                  <article
                    aria-label="তোমাকে প্রথম দেখার গল্প"
                    className="font-letter-bn text-[#3E1B16] select-text space-y-3.5 leading-[1.92] text-left"
                    style={{
                      fontSize: 'clamp(0.9rem, 3.6cqw, 1.02rem)',
                    }}
                  >
                    <p
                      className={`font-display-bn text-[#6A1019] leading-[1.35] mb-1 letter-stagger-item ${
                        cardTwoVisible ? 'letter-stagger-in' : 'letter-stagger-out'
                      }`}
                      style={{
                        fontSize: 'clamp(1.18rem, 4.7cqw, 1.42rem)',
                        transitionDelay: cardTwoVisible ? '220ms' : '0ms',
                      }}
                    >
                      তোমাকে দেখার আগে ঠিক কী ঘটেছিল, সেটা আগে বলি… ✨
                    </p>

                    <p
                      className={`letter-stagger-item ${
                        cardTwoVisible ? 'letter-stagger-in' : 'letter-stagger-out'
                      }`}
                      style={{
                        transitionDelay: cardTwoVisible ? '420ms' : '0ms',
                      }}
                    >
                      আমার বাজারের দোকানে যাওয়ার কারণটাই কিন্তু তুমি! আর দোকানে মাত্র ২ দিন থাকার পরই আম্মু বলেছিল চলে আসতে—কিন্তু ঠিক ওই দিনই তোমাকে প্রথমবার সামনাসামনি দেখেছি, তাই আর আসিনি! বাসায় অনেক বকাও খেয়েছি এটা নিয়ে… 🙈 কিন্তু প্রতিদিন তোমাকে দেখতে পারি, এতেই আমি অনেক খুশি। প্রতিদিন লুকিয়ে লুকিয়ে দেখতাম তোমাকে। 👀💓
                    </p>

                    <p
                      className={`letter-stagger-item ${
                        cardTwoVisible ? 'letter-stagger-in' : 'letter-stagger-out'
                      }`}
                      style={{
                        transitionDelay: cardTwoVisible ? '620ms' : '0ms',
                      }}
                    >
                      আর হ্যাঁ… আয়েশার (কাকাতো বোন) সেই প্র্যাকটিক্যাল খাতা চাইলে আমিই করতে পারতাম! কিন্তু তোমাকে সামনে থেকে এক পলক দেখার জন্যই তোমাকে দিয়ে খাতাটা করিয়েছি—এটা তোমাকে দেখার একটা মিষ্টি চালাকি বলতে পারো! 😏❤️
                    </p>

                    <p
                      className={`letter-stagger-item ${
                        cardTwoVisible ? 'letter-stagger-in' : 'letter-stagger-out'
                      }`}
                      style={{
                        transitionDelay: cardTwoVisible ? '820ms' : '0ms',
                      }}
                    >
                      আমার নিয়ত ছিল এটাই সুযোগ তোমাকে মনের কথা বলার। আর সেদিনই তোমার সাথে প্রথমবার কথা বলা—কিন্তু ওই দিন এত আস্তে কথা বলেছো যে কিছুই বুঝিনি! 🥹 সেদিনের পর থেকে তো আর কিছুই ভালো লাগে না তোমাকে ছাড়া… এতটাই ভালোবেসে ফেলেছি তোমাকে। ❤️‍🔥
                    </p>
                  </article>

                  {/* Two Embroidered Nakshi-Kantha Floral Corner Motifs from Page 1 */}
                  <div
                    aria-hidden="true"
                    className="flex items-end justify-between mt-7 -mx-2.5 -mb-5 pointer-events-none select-none"
                  >
                    <img
                      src="/assets/layers/flower-left.png"
                      alt=""
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-[29%] max-w-[96px] h-auto object-contain opacity-95"
                    />
                    <img
                      src="/assets/layers/flower-right.png"
                      alt=""
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-[29%] max-w-[96px] h-auto object-contain opacity-95"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Playful Tangled/Loopy ("খিজিবিজি / পেঁচায় পেঁচায়") Animated Crimson Thread Divider */}
            <div
              ref={tangledWrapRef}
              className="relative w-full overflow-hidden my-8 sm:my-10"
            >
              <svg
                viewBox="0 0 600 128"
                className="w-full h-auto block"
                aria-hidden="true"
              >
                <path
                  ref={tangledPathRef}
                  d={tangledThreadPath}
                  fill="none"
                  stroke="#8C121E"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={tangledVisible ? 'tangled-thread-draw' : 'tangled-thread-reset'}
                  style={{
                    strokeDasharray: tangledLength,
                    strokeDashoffset: tangledVisible ? 0 : tangledLength,
                  }}
                />
              </svg>
            </div>

            {/* SECTION 4: Open-Canvas Story — "তিনবার ব্যর্থ হওয়া" (NO stitched card/page box!) */}
            <section
              ref={failSectionRef}
              aria-label="তিনবার ব্যর্থ হওয়া"
              className={`relative w-full px-6 sm:px-7 pt-1 pb-10 flex flex-col items-center scroll-reveal-item ${
                failVisible ? 'scroll-in' : 'scroll-out-down'
              }`}
            >
              {/* Generated Sad Sifat Cartoon (matching first-page style!) */}
              <div className="w-[56%] max-w-[232px] mb-3 pointer-events-none select-none">
                <img
                  src="/assets/layers/sifat-sad.png"
                  alt="সিফাত — মন খারাপ করে বসে থাকা"
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className={`w-full h-auto block object-contain ${
                    failVisible ? 'sad-boy-float' : ''
                  }`}
                />
              </div>

              {/* Bold Calligraphic Section Heading */}
              <h3
                className="font-display-bn text-[#8C101C] text-center leading-[1.22] mb-5"
                style={{
                  fontSize: 'clamp(1.62rem, 6.4cqw, 2.15rem)',
                  textShadow: '0 2px 10px rgba(140, 16, 28, 0.12)',
                }}
              >
                তিনবার ব্যর্থ হওয়া
              </h3>

              {/* Open-canvas Bold Romantic Bengali Text (no card/page frame!) */}
              <article
                className="w-full max-w-[400px] font-serif-bn font-semibold text-[#3C1714] select-text space-y-4 leading-[1.92] text-left"
                style={{
                  fontSize: 'clamp(0.92rem, 3.65cqw, 1.04rem)',
                }}
              >
                <p
                  className={`letter-stagger-item ${
                    failVisible ? 'letter-stagger-in' : 'letter-stagger-out'
                  }`}
                  style={{ transitionDelay: failVisible ? '160ms' : '0ms' }}
                >
                  তোমাকে ৩ বার প্রপোজ করতে গিয়েও ব্যর্থ হয়েছি, সাহস করে বলতে পারিনি… 😔
                </p>

                <p
                  className={`letter-stagger-item ${
                    failVisible ? 'letter-stagger-in' : 'letter-stagger-out'
                  }`}
                  style={{ transitionDelay: failVisible ? '320ms' : '0ms' }}
                >
                  <span className="text-[#8C101C] font-bold">১ম বার:</span> যেদিন প্রথম এসএমএস দিয়েছিলে, সেদিনই! কিন্তু মনের কথা বলার সাহসই হচ্ছিল না। মাঝে মাঝে দেখতাম রোমান্টিক স্টোরি দিতে—ভাবতাম তোমার হয়তো বয়ফ্রেন্ড আছে, তাই বলতে পারিনি। আবার ভয়ও লাগত, যদি রাজি না হও—তোমাকে হারানোর অনেক ভয় ছিল। 🥺
                </p>

                <p
                  className={`letter-stagger-item ${
                    failVisible ? 'letter-stagger-in' : 'letter-stagger-out'
                  }`}
                  style={{ transitionDelay: failVisible ? '480ms' : '0ms' }}
                >
                  <span className="text-[#8C101C] font-bold">২য় বার:</span> সুমাইয়ার মাধ্যমে! সুমাইয়া গিয়ে জিজ্ঞেস করেছিল, “তুমি কি সিফাতকে লাইক করো?”—একদম উল্টো করে বলে ফেলেছে! আমি বলেছিলাম আমার হয়ে একটু বলে দিতে যে সিফাত তোমাকে পছন্দ করে। ওই সময় আমার থেকে অনেক বকা খেয়েছে, খুব রাগও হয়েছিল। কিন্তু যখন তুমি বললে তোমার বয়ফ্রেন্ড আছে—এতটাই মন খারাপ হয়েছিল যে মনে হচ্ছিল জীবনে অনেক বড় একটা ধাক্কা খেলাম! 💔 তবুও তোমাকে ভালোবাসা একটুও কমেনি; মন থেকে অনেক ভালোবাসতাম আর শুধু বলতাম—<em>“আল্লাহ, তুমি ওকে আমার করে দিও যেকোনো উপায়ে।”</em> 🤲❤️
                </p>

                <p
                  className={`letter-stagger-item ${
                    failVisible ? 'letter-stagger-in' : 'letter-stagger-out'
                  }`}
                  style={{ transitionDelay: failVisible ? '640ms' : '0ms' }}
                >
                  <span className="text-[#8C101C] font-bold">৩য় বার:</span> যেদিন তৃতীয়বার চেষ্টা করলাম—অনেক এক্সাইটেড ছিলাম। কিন্তু তুমি রেস্টুরেন্টের ভেতরেই যাওনি, তাই আর বলা হয়নি। সেদিন নিজেকে নিজের কাছেই অনেক বোকা মনে হচ্ছিল—সামনে পেয়েও মনের কথা বলতে পারিনি! 😔 ওই দিনটা অনেক কষ্টের ছিল… কিন্তু বাসায় গিয়ে যখন তুমি থ্যাংকস জানালে, তখন মনে হলো—<em>“যাক, একটু হলেও তো মেয়েটার মনে জায়গা করতে পারলাম!”</em> 🥹❤️
                </p>
              </article>

              {/* Unique Red Glassmorphic Nakshi-Kantha Floral Crest below Section 4 */}
              <div className="w-full max-w-[360px] mt-9">
                <div className="crimson-glass-crest rounded-full px-5 py-3 flex items-center justify-between gap-3">
                  <img
                    src="/assets/layers/flower-left.png"
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-[74px] sm:w-[82px] h-auto object-contain"
                    style={{
                      filter:
                        'brightness(0.84) saturate(2.25) hue-rotate(-14deg) drop-shadow(0 2px 6px rgba(158, 16, 30, 0.28))',
                    }}
                  />
                  <span
                    aria-hidden="true"
                    className="text-[#A81020] text-lg leading-none select-none shrink-0"
                    style={{
                      textShadow: '0 0 10px rgba(190, 22, 40, 0.42)',
                    }}
                  >
                    ❤
                  </span>
                  <img
                    src="/assets/layers/flower-right.png"
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-[74px] sm:w-[82px] h-auto object-contain"
                    style={{
                      filter:
                        'brightness(0.84) saturate(2.25) hue-rotate(-14deg) drop-shadow(0 2px 6px rgba(158, 16, 30, 0.28))',
                    }}
                  />
                </div>
              </div>
            </section>

            {/* SECTION 5 / CARD 3: "তিন বছরের একতরফা অনুভূতি" — Secret Letter Wrapped in Interactive One-Time Tearing Crimson Threads */}
            <div
              ref={cardThreeWrapRef}
              className={`relative w-[88%] max-w-[410px] mt-12 scroll-reveal-item ${
                cardThreeVisible ? 'scroll-in' : 'scroll-out-down'
              }`}
            >
              {/* Rounded Glass Speech Bubble ("তিন বছরের একতরফা অনুভূতি") beside Sifat's smiling face */}
              <div
                className={`absolute z-30 pointer-events-none speech-bubble-pop ${
                  cardThreeVisible ? 'speech-bubble-visible' : 'speech-bubble-hidden'
                }`}
                style={{
                  top: '-11%',
                  right: '-2%',
                  width: '46%',
                  maxWidth: '176px',
                  minWidth: '134px',
                }}
              >
                <div className={cardThreeVisible ? 'bubble-float' : ''}>
                  <div className="relative w-full">
                    <svg
                      viewBox="0 0 210 118"
                      className="w-full h-auto block overflow-visible"
                      aria-hidden="true"
                      style={{
                        filter: 'drop-shadow(0 8px 16px rgba(74, 20, 26, 0.22))',
                      }}
                    >
                      <defs>
                        <linearGradient id="glassBubbleFillThree" x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
                          <stop offset="50%" stopColor="#FFF6EB" stopOpacity="0.62" />
                          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.78" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M 68 8
                           L 146 8
                           C 184 8, 204 26, 204 53
                           C 204 80, 184 96, 146 96
                           L 66 96
                           C 56 96, 48 97, 36 108
                           C 26 116, 17 115, 22 108
                           C 29 98, 28 91, 20 84
                           C 10 75, 6 65, 6 53
                           C 6 26, 30 8, 68 8 Z"
                        fill="url(#glassBubbleFillThree)"
                        stroke="rgba(255, 255, 255, 0.96)"
                        strokeWidth="2.8"
                      />
                    </svg>

                    <div className="absolute inset-x-0 top-[7%] bottom-[20%] px-2.5 flex items-center justify-center">
                      <span
                        className="font-sans-bn font-bold text-[#6E0E19] leading-[1.18] text-center"
                        style={{
                          fontSize: 'clamp(0.76rem, 3.1cqw, 0.9rem)',
                          textWrap: 'balance',
                          textShadow:
                            '0 1px 0 rgba(255, 255, 255, 0.96), 0 0 8px rgba(255, 255, 255, 0.88), 0 2px 5px rgba(110, 14, 25, 0.28)',
                        }}
                      >
                        তিন বছরের একতরফা অনুভূতি
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Couple Sitting Quietly Above the Thread-Wrapped Card (w-[76%] -> 720x635) */}
              <div
                className="relative z-20 mx-auto w-[76%] pointer-events-none"
                style={{
                  marginBottom: '-1.5%',
                }}
              >
                <img
                  src="/assets/layers/couple-three-years.png"
                  alt="সিফাত ও আদিবা — তিন বছরের একতরফা অনুভূতি"
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-auto block object-contain"
                />
              </div>

              {/* Secret Stitched Cream Letter Card Completely Wrapped by One-Time Tearing Crimson Threads */}
              <div
                className="relative z-10 w-full rounded-[26px] p-[11px] overflow-hidden"
                style={{
                  background:
                    'radial-gradient(95% 85% at 50% 25%, #FBF0D9 0%, #F6E6C6 65%, #F2DEC0 100%)',
                  border: '1.75px solid #4A2820',
                  boxShadow:
                    '0 18px 42px -20px rgba(74, 24, 20, 0.26), inset 0 1px 0 rgba(255, 255, 255, 0.65)',
                }}
              >
                {/* Inner Letter Content (revealed once threads are torn open permanently!) */}
                <div
                  className="relative w-full rounded-[17px] px-5 sm:px-6 py-7"
                  style={{
                    border: '2px dashed #7D1B22',
                  }}
                >
                  <article
                    aria-label="তিন বছরের একতরফা অনুভূতির চিঠি"
                    className={`font-letter-bn text-[#3E1B16] select-text space-y-3.5 leading-[1.92] text-left transition-opacity duration-500 ${
                      threadState === 'sealed' ? 'opacity-0 pointer-events-none select-none' : 'opacity-100'
                    }`}
                    style={{
                      fontSize: 'clamp(0.9rem, 3.6cqw, 1.02rem)',
                    }}
                  >
                    <p>
                      এই তিন বছরের ভিতরে এতগুলো দিন পেরিয়ে গেলেও তোমার প্রতি ভালো লাগাটা একই রকম থেকে গেল। কত কথা বলতে ইচ্ছা করত, কত অনুভূতি ছিল—অথচ কিছুই বলা হয়ে ওঠেনি। 🥹
                    </p>

                    <p>
                      কাছে না থেকেও কাউকে এত ভালো লাগতে পারে, সেটা তোমাকে পছন্দ করার পরই বুঝেছি। এই তিন বছরের ভিতরে অনেক কিছু ঘটে গেছে, কিন্তু তোমায় নিয়ে আমার অনুভূতি একটুও পরিবর্তন হয়নি। কখন যে তুমি আমার অভ্যাস হয়ে গেলে… ✨
                    </p>

                    <p>
                      তোমাকে নিয়ে ভাবতে ভালো লাগত, নিজের অজান্তেই তোমাকে নিয়ে স্বপ্ন দেখা। তুমি ছিলে আমার মনের এক গোপন অধ্যায়। প্রতিদিনের ব্যস্ততার মাঝেও তুমি ছিলে এমন একটা অনুভূতি, যেটা কাউকে বোঝাতে পারিনি—আর তোমাকেও বলার সাহসটুকু আমার হয়নি। ❤️
                    </p>
                  </article>

                  {/* One-Time Interactive Woven Crimson Thread Wrap Overlay (permanently removed once torn!) */}
                  {threadState !== 'torn' && (
                    <button
                      type="button"
                      onClick={handleTearThreads}
                      disabled={threadState === 'tearing'}
                      aria-label="সুতার উপর ক্লিক করে গোপন লেখা পড়ুন"
                      className="absolute inset-0 z-20 rounded-[15px] overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400/70"
                    >
                      {/* Solid Woven Crimson Left Half */}
                      <div
                        className={`absolute inset-y-0 left-0 w-[54%] ${
                          threadState === 'tearing' ? 'tear-left-anim' : ''
                        }`}
                        style={
                          {
                            '--ty': '14px',
                            '--rot': '-18deg',
                            clipPath:
                              'polygon(0 0, 96% 0, 88% 9%, 99% 18%, 85% 27%, 97% 36%, 84% 46%, 98% 55%, 86% 65%, 97% 74%, 84% 83%, 96% 92%, 89% 100%, 0 100%)',
                            background:
                              'repeating-linear-gradient(12deg, #7B0D1A 0px, #7B0D1A 14px, #9B1626 14px, #9B1626 26px, #640812 26px, #640812 34px), #7B0D1A',
                            boxShadow: 'inset -6px 0 16px rgba(32, 4, 8, 0.45)',
                          } as React.CSSProperties
                        }
                      />

                      {/* Solid Woven Crimson Right Half */}
                      <div
                        className={`absolute inset-y-0 right-0 w-[54%] ${
                          threadState === 'tearing' ? 'tear-right-anim' : ''
                        }`}
                        style={
                          {
                            '--ty': '18px',
                            '--rot': '18deg',
                            clipPath:
                              'polygon(6% 0, 100% 0, 100% 100%, 10% 100%, 4% 92%, 15% 83%, 3% 74%, 14% 65%, 2% 55%, 16% 46%, 3% 36%, 15% 27%, 1% 18%, 12% 9%)',
                            background:
                              'repeating-linear-gradient(-11deg, #820E1C 0px, #820E1C 14px, #A51B2C 14px, #A51B2C 26px, #660812 26px, #660812 34px), #820E1C',
                            boxShadow: 'inset 6px 0 16px rgba(32, 4, 8, 0.45)',
                          } as React.CSSProperties
                        }
                      />

                      {/* Layered Physical Crimson Ribbons Criss-Crossing Across the Whole Page */}
                      {[
                        { top: '8%', rot: -5, color: '#B42032', ty: '-18px', rL: '-28deg', rR: '24deg' },
                        { top: '20%', rot: 4, color: '#8C1020', ty: '-8px', rL: '-22deg', rR: '28deg' },
                        { top: '32%', rot: -3, color: '#A9192A', ty: '6px', rL: '-30deg', rR: '22deg' },
                        { top: '45%', rot: 6, color: '#780A17', ty: '14px', rL: '-24deg', rR: '30deg' },
                        { top: '58%', rot: -4, color: '#BA2536', ty: '10px', rL: '-26deg', rR: '26deg' },
                        { top: '71%', rot: 3, color: '#8E1121', ty: '22px', rL: '-20deg', rR: '24deg' },
                        { top: '84%', rot: -6, color: '#A31828', ty: '28px', rL: '-32deg', rR: '28deg' },
                      ].map((band, idx) => (
                        <React.Fragment key={idx}>
                          {/* Left torn ribbon strip */}
                          <span
                            aria-hidden="true"
                            className={`absolute left-[-6%] w-[60%] h-[13px] ${
                              threadState === 'tearing' ? 'tear-left-anim' : ''
                            }`}
                            style={
                              {
                                top: band.top,
                                background: `linear-gradient(180deg, rgba(255,255,255,0.22) 0%, ${band.color} 32%, #4A050D 100%)`,
                                boxShadow: '0 3px 8px rgba(32, 4, 8, 0.42)',
                                borderTop: '1px dashed rgba(255, 224, 180, 0.35)',
                                borderBottom: '1px dashed rgba(255, 224, 180, 0.25)',
                                clipPath:
                                  'polygon(0 0, 96% 0, 91% 32%, 99% 55%, 90% 80%, 95% 100%, 0 100%)',
                                transform:
                                  threadState === 'sealed' ? `rotate(${band.rot}deg)` : undefined,
                                '--ty': band.ty,
                                '--rot': band.rL,
                              } as React.CSSProperties
                            }
                          />
                          {/* Right torn ribbon strip */}
                          <span
                            aria-hidden="true"
                            className={`absolute right-[-6%] w-[60%] h-[13px] ${
                              threadState === 'tearing' ? 'tear-right-anim' : ''
                            }`}
                            style={
                              {
                                top: band.top,
                                background: `linear-gradient(180deg, rgba(255,255,255,0.22) 0%, ${band.color} 32%, #4A050D 100%)`,
                                boxShadow: '0 3px 8px rgba(32, 4, 8, 0.42)',
                                borderTop: '1px dashed rgba(255, 224, 180, 0.35)',
                                borderBottom: '1px dashed rgba(255, 224, 180, 0.25)',
                                clipPath:
                                  'polygon(5% 0, 100% 0, 100% 100%, 4% 100%, 10% 72%, 1% 45%, 8% 22%)',
                                transform:
                                  threadState === 'sealed' ? `rotate(${band.rot}deg)` : undefined,
                                '--ty': band.ty,
                                '--rot': band.rR,
                              } as React.CSSProperties
                            }
                          />
                        </React.Fragment>
                      ))}

                      {/* Crisp White Prompt Label Sitting Directly Over the Wrapped Threads */}
                      {threadState === 'sealed' && (
                        <div
                          className="thread-prompt-btn absolute left-1/2 top-1/2 px-5 py-2.5 rounded-full flex flex-col items-center justify-center gap-0.5 pointer-events-none"
                          style={{
                            background: 'rgba(54, 6, 12, 0.72)',
                            backdropFilter: 'blur(8px)',
                            WebkitBackdropFilter: 'blur(8px)',
                            border: '1.5px solid rgba(255, 255, 255, 0.65)',
                          }}
                        >
                          <span className="font-serif-bn font-bold text-white text-[14.5px] sm:text-[15.5px] whitespace-nowrap leading-tight">
                            সুতার উপর ক্লিক করো
                          </span>
                          <span className="font-sans-bn font-medium text-white/85 text-[11.5px] whitespace-nowrap leading-tight">
                            এখানে ক্লিক করুন
                          </span>
                        </div>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Right-to-Left Animated THREE-Heart Continuous Crimson Thread Divider (leading into "অবশেষে সেই বিশেষ দিন") */}
            <div
              ref={tripleHeartWrapRef}
              className="relative w-full overflow-hidden my-8 sm:my-10"
            >
              <svg
                viewBox="0 0 600 116"
                className={`w-full h-auto block ${
                  tripleHeartVisible ? 'triple-heart-glow-active' : ''
                }`}
                aria-hidden="true"
              >
                <path
                  ref={tripleHeartPathRef}
                  d={tripleHeartThreadPath}
                  fill="none"
                  stroke="#9E1422"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={
                    tripleHeartVisible
                      ? 'triple-heart-thread-draw'
                      : 'triple-heart-thread-reset'
                  }
                  style={{
                    strokeDasharray: tripleHeartLength,
                    strokeDashoffset: tripleHeartVisible ? 0 : tripleHeartLength,
                  }}
                />
              </svg>
            </div>

            {/* SECTION 6 / CARD 4: "অবশেষে সেই বিশেষ দিন" — Sitting couple, glass popup, Humayun Faridi cartoon portrait & bracketed bold quote */}
            <div
              ref={cardFourWrapRef}
              className={`relative w-[88%] max-w-[410px] mt-4 mb-12 scroll-reveal-item ${
                cardFourVisible ? 'scroll-in' : 'scroll-out-down'
              }`}
            >
              {/* Soft drifting mini crimson hearts beside the happy couple */}
              <div
                aria-hidden="true"
                className="pointer-events-none select-none absolute inset-x-0 top-[-3%] h-[28%] z-30"
              >
                <span
                  className={`absolute left-[11%] top-[28%] text-[#B41828] text-base leading-none ${
                    cardFourVisible ? 'special-heart-1' : 'opacity-0'
                  }`}
                  style={{ '--hx': '-8px', '--hrot': '-14deg' } as React.CSSProperties}
                >
                  ❤
                </span>
                <span
                  className={`absolute left-[18%] top-[12%] text-[#D42A3C] text-xs leading-none ${
                    cardFourVisible ? 'special-heart-2' : 'opacity-0'
                  }`}
                  style={{ '--hx': '6px', '--hrot': '16deg' } as React.CSSProperties}
                >
                  ❤
                </span>
                <span
                  className={`absolute right-[10%] top-[42%] text-[#A81424] text-sm leading-none ${
                    cardFourVisible ? 'special-heart-3' : 'opacity-0'
                  }`}
                  style={{ '--hx': '10px', '--hrot': '12deg' } as React.CSSProperties}
                >
                  ❤
                </span>
              </div>

              {/* Rounded Glass Speech Bubble ("অবশেষে সেই বিশেষ দিন") beside Sifat's smiling face */}
              <div
                className={`absolute z-30 pointer-events-none speech-bubble-pop ${
                  cardFourVisible ? 'speech-bubble-visible' : 'speech-bubble-hidden'
                }`}
                style={{
                  top: '-5.5%',
                  right: '-1.5%',
                  width: '43%',
                  maxWidth: '164px',
                  minWidth: '124px',
                }}
              >
                <div className={cardFourVisible ? 'bubble-float' : ''}>
                  <div className="relative w-full">
                    <svg
                      viewBox="0 0 210 118"
                      className="w-full h-auto block overflow-visible"
                      aria-hidden="true"
                      style={{
                        filter: 'drop-shadow(0 8px 16px rgba(74, 20, 26, 0.22))',
                      }}
                    >
                      <defs>
                        <linearGradient id="glassBubbleFillFour" x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
                          <stop offset="50%" stopColor="#FFF6EB" stopOpacity="0.64" />
                          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.8" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M 68 8
                           L 146 8
                           C 184 8, 204 26, 204 53
                           C 204 80, 184 96, 146 96
                           L 66 96
                           C 56 96, 48 97, 36 108
                           C 26 116, 17 115, 22 108
                           C 29 98, 28 91, 20 84
                           C 10 75, 6 65, 6 53
                           C 6 26, 30 8, 68 8 Z"
                        fill="url(#glassBubbleFillFour)"
                        stroke="rgba(255, 255, 255, 0.96)"
                        strokeWidth="2.8"
                      />
                    </svg>

                    <div className="absolute inset-x-0 top-[7%] bottom-[20%] px-2.5 flex items-center justify-center">
                      <span
                        className="font-sans-bn font-bold text-[#6E0E19] leading-[1.18] text-center"
                        style={{
                          fontSize: 'clamp(0.78rem, 3.2cqw, 0.92rem)',
                          textWrap: 'balance',
                          textShadow:
                            '0 1px 0 rgba(255, 255, 255, 0.96), 0 0 8px rgba(255, 255, 255, 0.88), 0 2px 5px rgba(110, 14, 25, 0.28)',
                        }}
                      >
                        অবশেষে সেই বিশেষ দিন
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Unique Happy Special-Day Couple Perched Flush on Top Border (617x964, seat y=571 -> seatRatio 0.5923 -> w-[60%] marginBottom -38.2%) */}
              <div
                className="relative z-20 mx-auto w-[60%] pointer-events-none"
                style={{
                  marginBottom: '-38.2%',
                }}
              >
                <img
                  src="/assets/layers/couple-special-day.png"
                  alt="সিফাত ও আদিবা — অবশেষে সেই বিশেষ দিন"
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-auto block object-contain"
                />
              </div>

              {/* Stitched Cream Paper Letter Card 4 */}
              <div
                className="relative z-10 w-full rounded-[26px] p-[11px]"
                style={{
                  background:
                    'radial-gradient(95% 85% at 50% 25%, #FBF0D9 0%, #F6E6C6 65%, #F2DEC0 100%)',
                  border: '1.75px solid #4A2820',
                  boxShadow:
                    '0 18px 42px -20px rgba(74, 24, 20, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.65)',
                }}
              >
                <div
                  className="w-full rounded-[17px] px-5 sm:px-6 pb-8"
                  style={{
                    border: '2px dashed #7D1B22',
                    paddingTop: '44%',
                  }}
                >
                  <article
                    aria-label="অবশেষে সেই বিশেষ দিনের গল্প"
                    className="font-letter-bn text-[#3E1B16] select-text space-y-4 leading-[1.92] text-left"
                    style={{
                      fontSize: 'clamp(0.9rem, 3.6cqw, 1.02rem)',
                    }}
                  >
                    {/* Opening Paragraph */}
                    <p
                      className={`letter-stagger-item ${
                        cardFourVisible ? 'letter-stagger-in' : 'letter-stagger-out'
                      }`}
                      style={{
                        transitionDelay: cardFourVisible ? '180ms' : '0ms',
                      }}
                    >
                      প্রতিবারই তোমাকে বলবো বলবো করে বলার সাহসটা আর হয়ে ওঠেনি। তাই চিন্তা করলাম তোমার বেস্ট ফ্রেন্ড সায়মাকে দিয়ে প্রপোজ করাই—বাট ওই সময় তুমি বাসায় এসে যে টেক্সটটা দিয়েছিলে, আমি ভেবেছিলাম যে তুমি আমাকে লাইক করো না। কিন্তু হঠাৎ হুমায়ূন ফরীদির একটা কথা মনে পড়ল… 💭
                    </p>

                    {/* Humayun Faridi Matching Ink-Watercolor Cartoon Portrait & Bold Bracketed Quote */}
                    <figure
                      className={`my-5 flex flex-col items-center text-center quote-bracket-card rounded-[20px] px-4 pt-5 pb-5 border border-[#7D1B22]/22 ${
                        cardFourVisible ? 'quote-bracket-in' : 'quote-bracket-out'
                      }`}
                      style={{
                        transitionDelay: cardFourVisible ? '360ms' : '0ms',
                      }}
                    >
                      {/* Circular Cameo Portrait Frame */}
                      <div
                        className={`relative w-[112px] h-[112px] sm:w-[124px] sm:h-[124px] rounded-full p-[5px] mb-3 ${
                          cardFourVisible ? 'portrait-gentle-float' : ''
                        }`}
                        style={{
                          background:
                            'radial-gradient(circle at 35% 30%, #FFF8EC 0%, #F1DBB8 100%)',
                          border: '2px dashed #8C1420',
                          boxShadow:
                            '0 10px 24px -10px rgba(110, 14, 25, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.85)',
                        }}
                      >
                        <div className="w-full h-full rounded-full overflow-hidden flex items-center justify-center bg-white">
                          <img
                            src="/assets/layers/humayun-faridi.jpg"
                            alt="হুমায়ূন ফরীদি — কার্টুন প্রতিকৃতি"
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            draggable={false}
                            className="w-full h-full object-cover object-top scale-[1.06]"
                          />
                        </div>
                      </div>

                      <figcaption className="font-serif-bn font-bold text-[#7D111C] text-[13.5px] sm:text-[14.5px] mb-2.5 tracking-wide">
                        হুমায়ূন ফরীদি বলেছেন,
                      </figcaption>

                      {/* Bold Decorative Bracketed Quote */}
                      <blockquote className="relative w-full px-5 sm:px-6 py-2">
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1/2 -translate-y-1/2 font-serif-bn font-black text-[#8C101C]/80 leading-none select-none"
                          style={{ fontSize: 'clamp(2.35rem, 9.5cqw, 3.1rem)' }}
                        >
                          [
                        </span>
                        <p
                          className="font-serif-bn font-extrabold text-[#4E0D15] leading-[1.72]"
                          style={{
                            fontSize: 'clamp(0.95rem, 3.85cqw, 1.09rem)',
                            textShadow: '0 1px 0 rgba(255, 255, 255, 0.65)',
                          }}
                        >
                          “কাউকে ভালোবাসলে এখনই বলে দাও। তাকে হারানোর আগেই তোমার মনের কথাটা তাকে তুমি বলে ফেলো, এখনই বলো।”
                        </p>
                        <span
                          aria-hidden="true"
                          className="absolute right-0 top-1/2 -translate-y-1/2 font-serif-bn font-black text-[#8C101C]/80 leading-none select-none"
                          style={{ fontSize: 'clamp(2.35rem, 9.5cqw, 3.1rem)' }}
                        >
                          ]
                        </span>
                      </blockquote>
                    </figure>

                    {/* Courage & Late-Night SMS Paragraph */}
                    <p
                      className={`letter-stagger-item ${
                        cardFourVisible ? 'letter-stagger-in' : 'letter-stagger-out'
                      }`}
                      style={{
                        transitionDelay: cardFourVisible ? '560ms' : '0ms',
                      }}
                    >
                      অবশেষে সাহস করে ফেললাম তিন বছর ধরে মনের ভেতর লুকিয়ে রাখা কথাগুলো তোমাকে বলবো। তাই ওইদিন সারারাত টেক্সটগুলো লিখে তোমাকে আমি এসএমএস পাঠিয়েছিলাম। কথাগুলো লেখার সময় কেন জানি আমার মনে হয়েছিল—হ্যাঁ, তুমি রাজি হবে। ✨
                    </p>

                    {/* The Special Day "YES" Climax Paragraph */}
                    <p
                      className={`letter-stagger-item ${
                        cardFourVisible ? 'letter-stagger-in' : 'letter-stagger-out'
                      }`}
                      style={{
                        transitionDelay: cardFourVisible ? '740ms' : '0ms',
                      }}
                    >
                      পরের দিন সেই মুহূর্ত আমার সামনে এলো, যেটার আশায় আমি তিন বছর অপেক্ষায় ছিলাম।{' '}
                      <span
                        className={`inline-block px-2 py-0.5 rounded-md font-serif-bn font-extrabold text-[#7D0E1A] ${
                          cardFourVisible ? 'yes-moment-highlight' : ''
                        }`}
                      >
                        তুমি হ্যাঁ বললে!
                      </span>{' '}
                      আর ওই মুহূর্তটা আমার জন্য এতটাই হ্যাপি ছিল বলার বাইরে। আমি আজও সেই দিনটার কথা মনে করি। ❤️‍🔥🥹
                    </p>
                  </article>

                  {/* Two Embroidered Nakshi-Kantha Floral Corner Motifs matching Cards 1 & 2 */}
                  <div
                    aria-hidden="true"
                    className="flex items-end justify-between mt-7 -mx-2.5 -mb-5 pointer-events-none select-none"
                  >
                    <img
                      src="/assets/layers/flower-left.png"
                      alt=""
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-[29%] max-w-[96px] h-auto object-contain opacity-95"
                    />
                    <img
                      src="/assets/layers/flower-right.png"
                      alt=""
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-[29%] max-w-[96px] h-auto object-contain opacity-95"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Delicate minimal crimson connector line leading into the Ending Page */}
            <div
              aria-hidden="true"
              className="w-full flex items-center justify-center my-8 px-10 opacity-75"
            >
              <div className="flex-1 h-[1.5px] bg-gradient-to-r from-transparent via-[#9E1422]/45 to-[#9E1422]/75" />
              <span className="mx-3 text-[#A81424] text-sm leading-none ending-heart-beat select-none">
                ❤
              </span>
              <div className="flex-1 h-[1.5px] bg-gradient-to-l from-transparent via-[#9E1422]/45 to-[#9E1422]/75" />
            </div>

            {/* SECTION 7 / ENDING PAGE: "এবার শুধু আমাদের গল্প" — Uploaded Couple Sitting on Big Glossy Banner + Open Canvas Story (NO page card!) */}
            <section
              ref={endingWrapRef}
              aria-label="এবার শুধু আমাদের গল্প"
              className={`relative w-full px-6 sm:px-7 pt-2 pb-10 flex flex-col items-center scroll-reveal-item ${
                endingVisible ? 'scroll-in' : 'scroll-out-down'
              }`}
            >
              {/* Glossy Header Group: Attached Sitting Couple Perched Flush on Top of the Big Glossy "এবার শুধু আমাদের গল্প" Banner */}
              <div className="relative w-full max-w-[396px] flex flex-col items-center">
                {/* User's exact attached sitting couple (720x962, hand y=569 -> seatRatio 0.5915 -> w-[72%] marginBottom -39.3%) */}
                <div
                  className="relative z-20 mx-auto w-[72%] pointer-events-none select-none"
                  style={{
                    marginBottom: '-39.3%',
                  }}
                >
                  <img
                    src="/assets/layers/couple-first-meet.png"
                    alt="সিফাত ও আদিবা — এবার শুধু আমাদের গল্প"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-auto block object-contain"
                  />
                </div>

                {/* Big Glossy Liquid-Glass Banner (NO stitched paper card underneath!) */}
                <div
                  className="relative z-10 w-full rounded-[30px] overflow-hidden px-5 pb-6 text-center glossy-story-banner"
                  style={{
                    paddingTop: '43%',
                  }}
                >
                  {/* Sweeping diagonal glossy reflection */}
                  <div
                    aria-hidden="true"
                    className="glossy-sheen-layer pointer-events-none absolute inset-y-0 left-0 w-[42%]"
                    style={{
                      background:
                        'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.62) 50%, rgba(255,255,255,0) 100%)',
                    }}
                  />

                  <h3
                    className="relative z-10 font-display-bn leading-[1.2] text-[#7D0C18]"
                    style={{
                      fontSize: 'clamp(1.78rem, 7.2cqw, 2.38rem)',
                      textShadow:
                        '0 1px 0 rgba(255, 255, 255, 0.94), 0 0 18px rgba(255, 255, 255, 0.8), 0 5px 14px rgba(125, 12, 24, 0.22)',
                    }}
                  >
                    এবার শুধু আমাদের গল্প
                  </h3>
                </div>
              </div>

              {/* Open-Canvas Ending Message Directly on Parchment (NO page/card frame!) */}
              <article
                className="w-full max-w-[396px] mt-8 font-serif-bn font-semibold text-[#3C1714] select-text space-y-5 leading-[1.94] text-center"
                style={{
                  fontSize: 'clamp(0.95rem, 3.8cqw, 1.07rem)',
                }}
              >
                <p
                  className={`letter-stagger-item ${
                    endingVisible ? 'letter-stagger-in' : 'letter-stagger-out'
                  }`}
                  style={{ transitionDelay: endingVisible ? '180ms' : '0ms' }}
                >
                  এখন তুমি শুধু আমার ভালো লাগা নও, তুমি আমার আপনজন। তোমার সঙ্গে কাটানো প্রতিটা মুহূর্ত মৃত্যু অব্দি মনে থাকবে। আমাদের ছোট ছোট অভিমান, তোমাকে হারানোর ভয়, তোমার সঙ্গে হাজারো স্বপ্ন—আমাদের স্বপ্ন। আমাদের গল্পের পরবর্তী অধ্যায় শেষ নয়, এখান থেকে আমাদের নতুন শুরু।
                </p>

                <p
                  className={`font-display-bn text-[#8C101C] leading-[1.35] letter-stagger-item ${
                    endingVisible ? 'letter-stagger-in' : 'letter-stagger-out'
                  }`}
                  style={{
                    fontSize: 'clamp(1.42rem, 5.6cqw, 1.82rem)',
                    transitionDelay: endingVisible ? '360ms' : '0ms',
                    textShadow: '0 2px 10px rgba(140, 16, 28, 0.14)',
                  }}
                >
                  কি, থাকবে না আমার পাশে?
                </p>

                <p
                  className={`letter-stagger-item ${
                    endingVisible ? 'letter-stagger-in' : 'letter-stagger-out'
                  }`}
                  style={{ transitionDelay: endingVisible ? '520ms' : '0ms' }}
                >
                  আর কিছু গল্প হঠাৎ করে শুরু হয়, অথচ সেই গল্পগুলোই আমাদের জীবনের সবচেয়ে সুন্দর গল্প হয়। আমাদের গল্পটাও ঠিক তেমনি।
                </p>
              </article>
            </section>

            {/* Open-Canvas "সরি" Section ABOVE the Promise Envelope Card */}
            <section
              ref={sorryWrapRef}
              aria-label="সরি"
              className={`relative w-full px-6 sm:px-7 pt-2 pb-8 flex flex-col items-center scroll-reveal-item ${
                sorryVisible ? 'scroll-in' : 'scroll-out-down'
              }`}
            >
              {/* Subtle ornament hairline separating ending and sorry */}
              <div
                aria-hidden="true"
                className="w-[56%] max-w-[210px] flex items-center justify-center mb-6 opacity-65"
              >
                <div className="flex-1 h-[1.5px] bg-gradient-to-r from-transparent to-[#8C1420]/55" />
                <span className="mx-2.5 text-[#8C1420] text-xs select-none">✦</span>
                <div className="flex-1 h-[1.5px] bg-gradient-to-l from-transparent to-[#8C1420]/55" />
              </div>

              {/* Bold Calligraphic "সরি" Heading */}
              <h4
                className="font-display-bn text-[#8C101C] text-center leading-[1.2] mb-5"
                style={{
                  fontSize: 'clamp(1.85rem, 7.2cqw, 2.45rem)',
                  textShadow: '0 2px 12px rgba(140, 16, 28, 0.14)',
                }}
              >
                সরি 🥺
              </h4>

              {/* Heartfelt Open-Canvas Sorry Confession (NO page/card frame!) */}
              <article
                className="w-full max-w-[396px] font-letter-bn text-[#3E1B16] select-text space-y-4 leading-[1.94] text-center"
                style={{
                  fontSize: 'clamp(0.93rem, 3.7cqw, 1.05rem)',
                }}
              >
                <p
                  className={`letter-stagger-item ${
                    sorryVisible ? 'letter-stagger-in' : 'letter-stagger-out'
                  }`}
                  style={{ transitionDelay: sorryVisible ? '160ms' : '0ms' }}
                >
                  মাঝে মাঝে তোমাকে অনেক জ্বালাই, ডিস্টার্ব করি… কষ্ট দিই, রাগ ওঠাই—সরি। কিন্তু তুমি আমার অনেক শখের তো, তাই তোমাকেই বারবার কষ্ট দিই। 🥺
                </p>

                <p
                  className={`letter-stagger-item ${
                    sorryVisible ? 'letter-stagger-in' : 'letter-stagger-out'
                  }`}
                  style={{ transitionDelay: sorryVisible ? '340ms' : '0ms' }}
                >
                  আর শোনো, আমি কিন্তু তোমার বেলায়ই শুধু বাচ্চামি করি; না হলে অন্যদের অনেক ইগনোর করি—আমার মেসেঞ্জার দেখেই বোঝো হয়তো। তোমার বেলায় আমি সবসময় এমনই করতে চাই (বাচ্চামি), তোমার কথাই শুনতে চাই সবসময়।
                </p>

                <p
                  className={`font-serif-bn font-bold text-[#7D0E1A] pt-1 letter-stagger-item ${
                    sorryVisible ? 'letter-stagger-in' : 'letter-stagger-out'
                  }`}
                  style={{
                    fontSize: 'clamp(1.04rem, 4.1cqw, 1.18rem)',
                    transitionDelay: sorryVisible ? '520ms' : '0ms',
                  }}
                >
                  কি, রাখবে না আমাকে আগলে… তোমার করে? ❤️
                </p>
              </article>
            </section>

            {/* Stitched Envelope-Flap Promise Letter Card ("তোমাকে একটা কথা দিলাম") BELOW "সরি" */}
            <div
              ref={promiseWrapRef}
              className={`relative w-[88%] max-w-[410px] mt-2 mb-10 scroll-reveal-item ${
                promiseVisible ? 'scroll-in' : 'scroll-out-down'
              }`}
            >
              <div
                className="relative w-full rounded-[24px] p-[11px] overflow-hidden"
                style={{
                  background:
                    'radial-gradient(95% 85% at 50% 18%, #FCF2DF 0%, #F5E4C3 65%, #EFD9B4 100%)',
                  border: '1.75px solid #4A2820',
                  boxShadow:
                    '0 18px 40px -20px rgba(74, 24, 20, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.72)',
                }}
              >
                {/* Decorative Folded Envelope Flap Triangle at Top */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 400 72"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute top-0 inset-x-0 w-full h-[64px] z-10"
                >
                  <path
                    d="M 0 0 L 400 0 L 200 66 Z"
                    fill="rgba(222, 189, 144, 0.34)"
                    stroke="#7D1B22"
                    strokeWidth="1.6"
                    strokeDasharray="6 5"
                  />
                </svg>

                {/* Antique Crimson Wax-Heart Seal at Flap Tip */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-[42px] z-20 w-[40px] h-[40px] rounded-full flex items-center justify-center"
                  style={{
                    background:
                      'radial-gradient(circle at 32% 28%, #C82C3C 0%, #921422 58%, #5E0A12 100%)',
                    border: '1.5px solid rgba(255, 224, 200, 0.45)',
                    boxShadow:
                      '0 6px 14px -4px rgba(84, 10, 18, 0.55), inset 0 2px 3px rgba(255, 255, 255, 0.28)',
                  }}
                >
                  <span className="text-[#FFE8D8] text-[15px] leading-none select-none">❤</span>
                </div>

                {/* Inner Stitched Envelope Letter Area */}
                <div
                  className="relative z-10 w-full rounded-[16px] px-5 sm:px-6 pt-[94px] pb-7"
                  style={{
                    border: '2px dashed #7D1B22',
                  }}
                >
                  <article
                    aria-label="বিশ্বাস ও প্রতিশ্রুতির চিঠি"
                    className="font-letter-bn text-[#3E1B16] select-text space-y-4 leading-[1.92] text-left"
                    style={{
                      fontSize: 'clamp(0.9rem, 3.6cqw, 1.02rem)',
                    }}
                  >
                    <p
                      className={`font-display-bn text-[#7D111C] text-center leading-[1.3] mb-1 letter-stagger-item ${
                        promiseVisible ? 'letter-stagger-in' : 'letter-stagger-out'
                      }`}
                      style={{
                        fontSize: 'clamp(1.32rem, 5.2cqw, 1.62rem)',
                        transitionDelay: promiseVisible ? '160ms' : '0ms',
                      }}
                    >
                      তোমাকে একটা কথা দিলাম,
                    </p>

                    <p
                      className={`letter-stagger-item ${
                        promiseVisible ? 'letter-stagger-in' : 'letter-stagger-out'
                      }`}
                      style={{ transitionDelay: promiseVisible ? '320ms' : '0ms' }}
                    >
                      আমাকে যেমন বিশ্বাস করো, হয়তো আমার ওপর মাঝে মাঝে সন্দেহ হয়… কিন্তু এটা বিশ্বাস করো—লাস্ট তিন বছর যাবত তোমার জন্য কোনো মেয়েকে আমি আমার মনে জায়গা দিইনি,{' '}
                      <strong className="text-[#7D111C] font-bold">
                        ইনশাআল্লাহ ভবিষ্যতেও দেব না।
                      </strong>
                    </p>

                    <p
                      className={`letter-stagger-item ${
                        promiseVisible ? 'letter-stagger-in' : 'letter-stagger-out'
                      }`}
                      style={{ transitionDelay: promiseVisible ? '500ms' : '0ms' }}
                    >
                      আর যেহেতু লাস্ট তিন বছর অন্য কোনো মেয়ের সাথে আমি কথা বলিনি,{' '}
                      <strong className="text-[#7D111C] font-bold">
                        ইনশাআল্লাহ সামনেও আর বলবো না।
                      </strong>{' '}
                      এখনও তো বলিনি, সামনেও বলবো না—
                      <strong className="text-[#7D111C] font-bold">
                        এটা কথা দেওয়া থাকলো। ❤️
                      </strong>
                    </p>
                  </article>

                  {/* Delicate Corner Nakshi-Kantha Floral Accents */}
                  <div
                    aria-hidden="true"
                    className="flex items-end justify-between mt-6 -mx-2.5 -mb-4 pointer-events-none select-none"
                  >
                    <img
                      src="/assets/layers/flower-left.png"
                      alt=""
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-[26%] max-w-[84px] h-auto object-contain opacity-95"
                    />
                    <img
                      src="/assets/layers/flower-right.png"
                      alt=""
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-[26%] max-w-[84px] h-auto object-contain opacity-95"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Real Couple Scrapbook Photo Gallery — 2 per row alternating Left & Right Polaroids above Closing Signature */}
            <section
              ref={galleryWrapRef}
              aria-label="আমাদের প্রিয় কিছু মুহূর্ত"
              className={`relative w-full px-5 sm:px-6 pt-2 pb-24 flex flex-col items-center scroll-reveal-item ${
                galleryVisible ? 'scroll-in' : 'scroll-out-down'
              }`}
            >
              <div className="flex items-center justify-center gap-2.5 mb-6 w-full max-w-[340px]">
                <span className="flex-1 h-[1.5px] bg-gradient-to-r from-transparent to-[#9E1422]/45" />
                <span className="font-display-bn text-[#8C101C] text-[18px] sm:text-[20px] whitespace-nowrap">
                  আমাদের প্রিয় মুহূর্ত
                </span>
                <span className="flex-1 h-[1.5px] bg-gradient-to-l from-transparent to-[#9E1422]/45" />
              </div>

              <div className="grid grid-cols-2 gap-x-3.5 gap-y-5 sm:gap-x-4 sm:gap-y-6 w-full max-w-[404px] items-start">
                {[
                  {
                    src: '/assets/aistudio/WhatsApp_Image_2026-12-23_at_1.38.35_AM__1__2de959fc.jpeg',
                    alt: 'সিফাত ও আদিবা — একসাথে হাত ধরে',
                    tilt: '-2.6deg',
                    offset: '',
                    pos: 'object-center',
                  },
                  {
                    src: '/assets/aistudio/WhatsApp_Image_2026-12-23_at_1.38.35_AM__2__1ae1135d.jpeg',
                    alt: 'সিফাত ও আদিবা — একসাথে সেলফি',
                    tilt: '2.8deg',
                    offset: 'mt-4',
                    pos: 'object-center',
                  },
                  {
                    src: '/assets/aistudio/WhatsApp_Image_2026-12-23_at_1.54.00_AM_5d223f6f.jpeg',
                    alt: 'সিফাত — সানগ্লাস পরা ছবি',
                    tilt: '2.1deg',
                    offset: '',
                    pos: 'object-top',
                  },
                  {
                    src: '/assets/aistudio/WhatsApp_Image_2026-12-23_at_1.38.34_AM_c4efbccc.jpeg',
                    alt: 'আদিবা',
                    tilt: '-2.7deg',
                    offset: 'mt-4',
                    pos: 'object-top',
                  },
                  {
                    src: '/assets/aistudio/WhatsApp_Image_2026-12-23_at_1.38.33_AM__2__c29b2c37.jpeg',
                    alt: 'আদিবার আংটি ও হলুদ জামা',
                    tilt: '-2.2deg',
                    offset: '',
                    pos: 'object-center',
                  },
                  {
                    src: '/assets/aistudio/WhatsApp_Image_2026-12-23_at_1.38.35_AM__3__4e3732bb.jpeg',
                    alt: 'আদিবা — সরিষা ক্ষেতে',
                    tilt: '2.4deg',
                    offset: 'mt-4',
                    pos: 'object-top',
                  },
                ].map((photo, idx) => (
                  <div
                    key={photo.src}
                    className={`relative bg-[#FFFDF8] p-1.5 pb-4 rounded-[14px] border border-[#8C5B42]/20 shadow-[0_12px_24px_-12px_rgba(74,20,26,0.34)] transition-transform duration-300 hover:scale-[1.03] hover:z-20 active:scale-[0.98] letter-stagger-item ${
                      photo.offset
                    } ${galleryVisible ? 'letter-stagger-in' : 'letter-stagger-out'}`}
                    style={{
                      transform: galleryVisible ? `rotate(${photo.tilt})` : undefined,
                      transitionDelay: galleryVisible ? `${120 + idx * 90}ms` : '0ms',
                    }}
                  >
                    {/* Tiny translucent crimson-gold washi tape strip */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 w-[38px] h-[11px] rounded-[2px] opacity-75"
                      style={{
                        background:
                          idx % 2 === 0
                            ? 'linear-gradient(90deg, rgba(200,141,44,0.45), rgba(226,184,116,0.68))'
                            : 'linear-gradient(90deg, rgba(168,26,42,0.4), rgba(214,88,100,0.52))',
                        transform: `translateX(-50%) rotate(${idx % 2 === 0 ? '-4deg' : '5deg'})`,
                      }}
                    />
                    <div className="w-full aspect-[4/5] rounded-[9px] overflow-hidden bg-[#F4E6D2]">
                      <img
                        src={photo.src}
                        alt={photo.alt}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className={`w-full h-full object-cover ${photo.pos}`}
                      />
                    </div>
                  </div>
                ))}

                {/* 7th Memory Photo Centered Gracefully at Bottom */}
                <div
                  className={`col-span-2 w-[62%] max-w-[232px] mx-auto mt-2 relative bg-[#FFFDF8] p-1.5 pb-4 rounded-[14px] border border-[#8C5B42]/20 shadow-[0_14px_28px_-12px_rgba(74,20,26,0.36)] transition-transform duration-300 hover:scale-[1.03] hover:z-20 active:scale-[0.98] letter-stagger-item ${
                    galleryVisible ? 'letter-stagger-in' : 'letter-stagger-out'
                  }`}
                  style={{
                    transform: galleryVisible ? 'rotate(-1.6deg)' : undefined,
                    transitionDelay: galleryVisible ? '680ms' : '0ms',
                  }}
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 w-[18px] h-[18px] rounded-full flex items-center justify-center text-[#FFF3E6] text-[9px] shadow-md"
                    style={{
                      background: 'radial-gradient(circle at 30% 30%, #C82A3A, #7D0E1A)',
                    }}
                  >
                    ❤
                  </span>
                  <div className="w-full aspect-[4/5] rounded-[9px] overflow-hidden bg-[#F4E6D2]">
                    <img
                      src="/assets/layers/memory-story.jpg"
                      alt="আদিবার মিষ্টি স্মৃতি"
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-full h-full object-cover object-center"
                    />
                  </div>
                </div>
              </div>

              {/* Delicate Closing Couple Signature Directly Below All Photos */}
              <div
                className={`mt-12 flex flex-col items-center gap-1.5 text-center letter-stagger-item ${
                  galleryVisible ? 'letter-stagger-in' : 'letter-stagger-out'
                }`}
                style={{ transitionDelay: galleryVisible ? '800ms' : '0ms' }}
              >
                <span
                  aria-hidden="true"
                  className="text-[#A81424] text-xl leading-none ending-heart-beat select-none"
                >
                  ❤
                </span>
                <p className="font-display-bn text-[#6A1019] text-[22px] sm:text-[24px] leading-snug">
                  সিফাত ও আদিবা
                </p>
                <p className="font-sans-bn font-medium text-[#7D4B3B] text-[12.5px] tracking-wide">
                  ভালোবাসার ১০০ দিন • ২০ ডিসেম্বর ২০২৬
                </p>
              </div>

              {/* Final Heartfelt Author Note Beneath the Closing Emblem */}
              <div
                className={`mt-8 w-full max-w-[396px] flex flex-col items-center gap-3 text-center letter-stagger-item ${
                  galleryVisible ? 'letter-stagger-in' : 'letter-stagger-out'
                }`}
                style={{ transitionDelay: galleryVisible ? '920ms' : '0ms' }}
              >
                <p
                  className="font-serif-bn font-semibold text-[#6E2A22]"
                  style={{ fontSize: 'clamp(0.92rem, 3.6cqw, 1.04rem)' }}
                >
                  উপরের ছবিগুলো কিন্তু তোমারই আমার কার্টুন ছবি।
                </p>

                <p
                  className="font-display-bn text-[#8C101C] leading-[1.42]"
                  style={{
                    fontSize: 'clamp(1.42rem, 5.8cqw, 1.88rem)',
                    textShadow: '0 2px 12px rgba(140, 16, 28, 0.14)',
                  }}
                >
                  যা কথাগুলো বলেছি সব মন থেকেই বলেছি, কোথাও থেকে কালেক্ট করা না।
                </p>
              </div>

              {/* Small Red Postbox Couple Art + Glassmorphic Reply / Comment System (up to 10,000 chars) */}
              <div
                className={`mt-12 w-full max-w-[404px] flex flex-col items-center text-center letter-stagger-item ${
                  galleryVisible ? 'letter-stagger-in' : 'letter-stagger-out'
                }`}
                style={{ transitionDelay: galleryVisible ? '980ms' : '0ms' }}
              >
                {/* Small Adorable Red Postbox Couple Illustration */}
                <div className="w-[46%] max-w-[186px] mb-3 pointer-events-none select-none postbox-gentle-float">
                  <img
                    src="/assets/layers/couple-postbox.png"
                    alt="সিফাত ও আদিবা — চিঠির ডাকবাক্সে মনের কথা"
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-auto block object-contain"
                  />
                </div>

                {/* Big Calligraphic Prompt Heading */}
                <h4
                  className="font-display-bn text-[#8C101C] leading-[1.28] mb-1.5"
                  style={{
                    fontSize: 'clamp(1.56rem, 6.2cqw, 2.08rem)',
                    textShadow: '0 2px 12px rgba(140, 16, 28, 0.14)',
                  }}
                >
                  তোমার মনের কথা তুমি বলতে পারো
                </h4>
                <p className="font-sans-bn text-[12.5px] sm:text-[13.5px] text-[#7D4B3B] mb-5 leading-relaxed">
                  নিচের বক্সে লিখে পাঠিয়ে দাও — সর্বোচ্চ ১০,০০০ অক্ষরে।
                </p>

                {/* Glassmorphic Comment Box Trigger (clicking opens the floating keyboard-safe composer!) */}
                <button
                  type="button"
                  onClick={() => setComposerOpen(true)}
                  aria-label="মনের কথা লিখুন"
                  className="reply-glass-card group relative w-full rounded-[24px] p-4 sm:p-5 text-left transition-all duration-300 hover:scale-[1.012] active:scale-[0.985] cursor-pointer overflow-hidden"
                >
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="mt-0.5 w-10 h-10 rounded-full shrink-0 flex items-center justify-center text-[#FFF6EE] shadow-md transition-transform duration-300 group-hover:rotate-[-8deg]"
                      style={{
                        background:
                          'linear-gradient(135deg, #B91C2C 0%, #7D0E1A 100%)',
                      }}
                    >
                      <PenLine className="w-4 h-4" />
                    </span>

                    <div className="flex-1 min-w-0">
                      <p className="font-serif-bn font-bold text-[#6A1019] text-[14.5px] sm:text-[15px] mb-1">
                        {replyDraft.trim()
                          ? 'অসম্পূর্ণ লেখাটি শেষ করো…'
                          : 'এখানে লিখে তোমার উত্তর দাও…'}
                      </p>
                      <p className="font-letter-bn text-[13px] text-[#6E3B32]/80 line-clamp-2 leading-relaxed">
                        {replyDraft.trim()
                          ? replyDraft
                          : 'ভালো লাগা, অভিমান, বা যেকোনো মনের কথা—যা বলতে চাও সবই লিখে পাঠিয়ে দাও।'}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3.5 pt-2.5 border-t border-[#8C1420]/10 flex items-center justify-between text-[11.5px] font-sans-bn">
                    <span className="text-[#8C4B42] font-medium">
                      {replyDraft.length.toLocaleString('bn-BD')} / ১০,০০০ অক্ষর
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#8C101C]">
                      <span>লিখুন</span>
                      <Send className="w-3.5 h-3.5" />
                    </span>
                  </div>

                  {/* Floating heart burst celebration when sent */}
                  {sendBurstId > 0 && (
                    <span
                      key={sendBurstId}
                      aria-hidden="true"
                      className="sent-heart-burst pointer-events-none absolute right-8 bottom-6 text-[#C81D32] text-xl"
                      style={{ '--sx': '-10px' } as React.CSSProperties}
                    >
                      ❤
                    </span>
                  )}
                </button>

                {/* Sent confirmation only — actual comments stay private behind the header double-tap PIN page */}
                {sentToast && (
                  <p
                    role="status"
                    aria-live="polite"
                    className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-full reply-glass-card font-sans-bn font-semibold text-[13px] text-[#7D111C]"
                  >
                    <span>বার্তাটি গোপনে পাঠানো হয়েছে!</span>
                    <span aria-hidden="true">❤️</span>
                  </p>
                )}
              </div>
            </section>
          </section>
        )}
      </div>

      {/* Pinned Bottom-Right Circular Dashed Music Button (hides cleanly when banner is open at the top cross!) */}
      {!isPreview && (
        <button
          type="button"
          onClick={() => setShowMusicBanner(true)}
          aria-label="গানের বিস্তারিত দেখুন"
          aria-expanded={showMusicBanner}
          className={`absolute bottom-4 right-4 sm:bottom-5 sm:right-5 z-40 min-w-[48px] min-h-[48px] rounded-full flex items-center justify-center text-[#5B111A] bg-white/85 backdrop-blur-lg shadow-[0_8px_22px_-8px_rgba(91,17,26,0.28)] border-[1.75px] border-dashed border-[#B9917E] hover:bg-white hover:border-[#8D2932] active:scale-[0.95] transition-all duration-300 cursor-pointer ${
            showMusicBanner
              ? 'opacity-0 scale-75 translate-y-2 pointer-events-none'
              : 'opacity-100 scale-100 translate-y-0'
          }`}
        >
          {isPlaying ? (
            <Volume2 className="w-5 h-5" />
          ) : (
            <VolumeX className="w-5 h-5" />
          )}
        </button>
      )}

      {/* Keyboard-Safe Floating Glassmorphic Composer Dock (rendered in portal so ONLY the writing box rides above the mobile keyboard!) */}
      {!isPreview &&
        composerOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex flex-col justify-end pointer-events-auto">
            {/* Soft dimmed backdrop locking focus cleanly without moving the letter page */}
            <button
              type="button"
              aria-label="লেখার বক্স বন্ধ করুন"
              onClick={() => setComposerOpen(false)}
              className="absolute inset-0 bg-[#2C0B10]/28 backdrop-blur-[2px] cursor-pointer"
            />

            {/* Floating Glassmorphic Writing Box synced smoothly with visualViewport keyboard offset */}
            <div
              role="dialog"
              aria-modal="true"
              aria-label="মনের কথা লিখুন"
              className="reply-composer-dock relative z-10 w-full max-w-[430px] mx-auto rounded-t-[28px] sm:rounded-[28px] sm:mb-4 px-4 pt-3.5 pb-4 transition-[bottom] duration-150 ease-out"
              style={{
                position: 'fixed',
                left: 0,
                right: 0,
                bottom: `${keyboardOffset}px`,
              }}
            >
              {/* Drag / Decorative Header Handle */}
              <div className="w-10 h-1 rounded-full bg-[#8C1420]/22 mx-auto mb-3" />

              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-display-bn text-[#8C101C] text-[19px] leading-none whitespace-nowrap">
                    তোমার মনের কথা
                  </span>
                  <input
                    type="text"
                    value={replySender}
                    onChange={(e) => setReplySender(e.target.value.slice(0, 28))}
                    placeholder="নাম"
                    aria-label="তোমার নাম"
                    className="w-[88px] px-2.5 py-1 rounded-full text-[12px] font-sans-bn font-semibold text-[#6A1019] bg-white/75 border border-[#8C1420]/20 focus:outline-none focus:border-[#9E1422]/60"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  aria-label="বন্ধ করুন"
                  className="w-8 h-8 rounded-full flex items-center justify-center bg-white/70 border border-[#8C1420]/18 text-[#5B111A] hover:bg-white active:scale-[0.94] transition-all cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <textarea
                ref={textareaRef}
                value={replyDraft}
                onChange={(e) => setReplyDraft(e.target.value.slice(0, MAX_REPLY_CHARS))}
                maxLength={MAX_REPLY_CHARS}
                rows={4}
                placeholder="মন খুলে যা বলার আছে লিখে ফেলো…"
                className="w-full max-h-[34dvh] min-h-[104px] resize-none rounded-[18px] px-4 py-3 font-letter-bn text-[15px] leading-[1.8] text-[#3E1B16] placeholder:text-[#8C5B4D]/65 bg-white/78 border border-[#8C1420]/20 focus:outline-none focus:border-[#9E1422]/55 focus:ring-2 focus:ring-[#9E1422]/15"
              />

              {/* Subtle character progress bar */}
              <div className="w-full h-[3px] rounded-full bg-[#8C1420]/10 overflow-hidden mt-2.5 mb-2">
                <div
                  className="h-full rounded-full transition-all duration-150"
                  style={{
                    width: `${Math.min(100, (replyDraft.length / MAX_REPLY_CHARS) * 100)}%`,
                    background: 'linear-gradient(90deg, #C88D2C 0%, #9E1422 100%)',
                  }}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="font-sans-bn text-[12px] font-medium text-[#7D4B3B]">
                  {replyDraft.length.toLocaleString('bn-BD')} / ১০,০০০ অক্ষর
                </span>

                <button
                  type="button"
                  onClick={handleSubmitReply}
                  disabled={!replyDraft.trim()}
                  className="inline-flex items-center gap-2 px-5 min-h-[42px] rounded-full font-sans-bn font-semibold text-[13.5px] text-[#FFF7F0] shadow-[0_8px_20px_-8px_rgba(124,14,26,0.55)] disabled:opacity-45 disabled:shadow-none active:scale-[0.96] transition-all cursor-pointer"
                  style={{
                    background:
                      'linear-gradient(135deg, #B91C2C 0%, #7D0E1A 100%)',
                  }}
                >
                  <span>পাঠিয়ে দাও</span>
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Secret PIN-locked Glassmorphic Comments Viewer Page (triggered by double-tap on "শাসনে রাখা বউ আমার") */}
      {!isPreview && (
        <SecretRepliesModal
          open={secretOpen}
          onClose={() => setSecretOpen(false)}
          replies={replies}
          onRefresh={handleRefreshReplies}
          onDelete={handleDeleteReply}
          muted={muted}
        />
      )}
    </div>
  );
};
