import { useCallback, useEffect, useRef, useState } from 'react';
import { ENVELOPE_ASSETS, Stage, WishEnvelope } from './components/WishEnvelope';
import {
  playPaperOpen,
  playRevealChime,
  playRibbonSlide,
  playWaxPop,
} from './utils/sound';

const BG_MUSIC_SRC =
  '/assets/aistudio/Koto_Kichu_Baki__Lyrics__by_Miftah_Jaman_l_______________3c532126.mp3';

export default function App() {
  const [stage, setStage] = useState<Stage>('idle');
  const [muted, setMuted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [imagesReady, setImagesReady] = useState(false);
  const timersRef = useRef<number[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeTimerRef = useRef<number | null>(null);

  const clearFadeTimer = useCallback(() => {
    if (fadeTimerRef.current !== null) {
      window.clearInterval(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
  }, []);

  const clearSequenceTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  // Preload only the essential Page 1 envelope-open layers so initial load stays fast and light (never bursts 21+ requests!)
  useEffect(() => {
    const essential = [
      ENVELOPE_ASSETS.cleanCover,
      ENVELOPE_ASSETS.envelopeFlap,
      ENVELOPE_ASSETS.ribbonLeft,
      ENVELOPE_ASSETS.ribbonRight,
      ENVELOPE_ASSETS.waxSeal,
    ];
    let cancelled = false;
    let loaded = 0;
    const readyTimer = window.setTimeout(() => {
      if (!cancelled) setImagesReady(true);
    }, 350);

    essential.forEach((src) => {
      const img = new Image();
      img.decoding = 'async';
      const done = () => {
        loaded += 1;
        if (!cancelled && loaded >= essential.length) {
          setImagesReady(true);
        }
      };
      img.onload = done;
      img.onerror = done;
      img.src = src;
    });

    return () => {
      cancelled = true;
      window.clearTimeout(readyTimer);
      clearSequenceTimers();
      clearFadeTimer();
    };
  }, [clearSequenceTimers, clearFadeTimer]);

  const stopBackgroundMusic = useCallback(() => {
    clearFadeTimer();
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    setIsPlaying(false);
  }, [clearFadeTimer]);

  const startBackgroundMusic = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    clearFadeTimer();
    audio.loop = true;
    audio.currentTime = 0;
    audio.volume = 0.08;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          setIsPlaying(true);
          let vol = 0.08;
          fadeTimerRef.current = window.setInterval(() => {
            vol = Math.min(0.78, vol + 0.07);
            audio.volume = vol;
            if (vol >= 0.78) clearFadeTimer();
          }, 120);
        })
        .catch(() => {
          setIsPlaying(false);
        });
    } else {
      audio.volume = 0.78;
      setIsPlaying(true);
    }
  }, [clearFadeTimer]);

  const handleOpen = useCallback(() => {
    if (stage !== 'idle') return;
    clearSequenceTimers();

    // Start the user's background song synchronously on wax-seal click so mobile browsers allow autoplay!
    startBackgroundMusic();

    // Phase 1: Ribbons glide outward while the red wax seal spins continuously in place!
    setStage('ribbons');
    playRibbonSlide(muted);

    // Phase 2: Once ribbons finish moving apart, the wax seal lifts upward gracefully
    const tSeal = window.setTimeout(() => {
      setStage('seal');
      playWaxPop(muted);
    }, 1380);

    // Phase 3: Envelope flap folds upward in 3D and custom Bengali wish page rises
    const tFlap = window.setTimeout(() => {
      setStage('flap');
      playPaperOpen(muted);
    }, 2280);

    // Phase 4: Smoothly transition keepsake card into crisp full HD view
    const tReveal = window.setTimeout(() => {
      setStage('reveal');
      playRevealChime(muted);
    }, 3650);

    // Phase 5: Settled interactive view (sound button visible on page 2 only!)
    const tOpened = window.setTimeout(() => {
      setStage('opened');
    }, 4550);

    timersRef.current = [tSeal, tFlap, tReveal, tOpened];
  }, [stage, muted, clearSequenceTimers, startBackgroundMusic]);

  const handleReplay = useCallback(() => {
    clearSequenceTimers();
    stopBackgroundMusic();
    setStage('idle');
  }, [clearSequenceTimers, stopBackgroundMusic]);

  const handleTogglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    clearFadeTimer();
    if (audio.paused) {
      audio.volume = 0.78;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          setIsPlaying(false);
        });
      }
    } else {
      audio.pause();
    }
  }, [clearFadeTimer]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => !prev);
  }, []);

  return (
    <main className="ambient-canvas relative min-h-[100dvh] w-full flex items-center justify-center overflow-hidden">
      {/* Persistent looping background audio unlocked on wax-seal click */}
      <audio
        ref={audioRef}
        src={BG_MUSIC_SRC}
        loop
        preload="metadata"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          const audio = audioRef.current;
          if (!audio) return;
          audio.currentTime = 0;
          audio.play().catch(() => setIsPlaying(false));
        }}
      />

      {/* Subtle warm ambient light orbs for depth behind glassmorphic surfaces */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-28 -left-24 w-[420px] h-[420px] rounded-full opacity-55 blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(242,193,182,0.75) 0%, transparent 70%)' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -bottom-32 -right-24 w-[480px] h-[480px] rounded-full opacity-50 blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(226,178,108,0.68) 0%, transparent 70%)' }}
      />

      {/* Mobile-Only Centered Portrait Frame on All Devices (phone, tablet, desktop) */}
      <div className="relative z-10 w-full flex items-center justify-center min-h-[100dvh] sm:py-4">
        <section
          aria-label="ভালোবাসার শুভেচ্ছা খাম"
          className="relative flex items-center justify-center w-full max-w-[430px] h-[100dvh] sm:h-[94dvh] sm:max-h-[860px] mx-auto overflow-hidden sm:rounded-[34px] sm:shadow-[0_28px_72px_-24px_rgba(78,18,24,0.38),0_0_0_1px_rgba(255,255,255,0.75)] bg-[#FCF2E4]"
          style={{
            containerType: 'size',
          }}
        >
          <WishEnvelope
            stage={stage}
            onOpen={handleOpen}
            onClose={handleReplay}
            muted={muted}
            onToggleMute={handleToggleMute}
            isPlaying={isPlaying}
            onTogglePlayPause={handleTogglePlayPause}
            imagesReady={imagesReady}
          />
        </section>
      </div>
    </main>
  );
}
