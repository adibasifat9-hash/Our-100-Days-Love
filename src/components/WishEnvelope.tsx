import React, { useMemo } from 'react';
import { WishLetterPage } from './WishLetterPage';

export type Stage = 'idle' | 'ribbons' | 'seal' | 'flap' | 'reveal' | 'opened';

export const ENVELOPE_ASSETS = {
  coverNoHearts: '/assets/layers/cover-no-hearts.jpg',
  cleanCover: '/assets/layers/cover-clean.jpg',
  envelopeFlap: '/assets/layers/envelope-flap.png',
  ribbonLeft: '/assets/layers/ribbon-left.png',
  ribbonRight: '/assets/layers/ribbon-right.png',
  waxSeal: '/assets/layers/wax-seal.png',
  heart1: '/assets/layers/heart-1.png',
  heart2: '/assets/layers/heart-2.png',
  heart3: '/assets/layers/heart-3.png',
  coupleWalking: '/assets/layers/couple-walking.webp',
  couplePeekFlipped: '/assets/layers/couple-peek-flipped.png',
  woodenBoard: '/assets/layers/wooden-board.png',
  coupleFirstMeet: '/assets/layers/couple-first-meet.png',
  coupleTeaTime: '/assets/layers/couple-tea-time.png',
  sifatSad: '/assets/layers/sifat-sad.png',
  coupleThreeYears: '/assets/layers/couple-three-years.png',
  coupleSpecialDay: '/assets/layers/couple-special-day.png',
  couplePostbox: '/assets/layers/couple-postbox.png',
  humayunFaridi: '/assets/layers/humayun-faridi.jpg',
  flowerLeft: '/assets/layers/flower-left.png',
  flowerRight: '/assets/layers/flower-right.png',
} as const;

interface PetalSeed {
  id: number;
  dx: string;
  dy: string;
  rot: string;
  scale: string;
  delay: string;
  dur: string;
  color: string;
  size: number;
  isHeart?: boolean;
}

interface WishEnvelopeProps {
  stage: Stage;
  onOpen: () => void;
  onClose: () => void;
  muted: boolean;
  onToggleMute: () => void;
  isPlaying: boolean;
  onTogglePlayPause: () => void;
  imagesReady: boolean;
}

export const WishEnvelope: React.FC<WishEnvelopeProps> = ({
  stage,
  onOpen,
  onClose,
  muted,
  onToggleMute,
  isPlaying,
  onTogglePlayPause,
  imagesReady,
}) => {
  const isInteractive = stage === 'idle';
  const showRibbonsMoved = stage !== 'idle';
  const isSealSpinning = stage === 'ribbons';
  const showSealLifted =
    stage === 'seal' || stage === 'flap' || stage === 'reveal' || stage === 'opened';
  const showFlapOpen = stage === 'flap' || stage === 'reveal' || stage === 'opened';
  const showLetterRising = stage === 'flap' || stage === 'reveal' || stage === 'opened';
  const showFullReveal = stage === 'reveal' || stage === 'opened';

  // Deterministic crimson & gold shimmer particles released when the wax seal lifts off
  const particles = useMemo<PetalSeed[]>(() => {
    const palette = ['#C88D2C', '#E8B85B', '#A8262E', '#D94D54', '#F5DFB0'];
    return Array.from({ length: 18 }, (_, i) => {
      const angle = (i / 18) * Math.PI * 2 + (i % 2 === 0 ? 0.14 : -0.1);
      const radius = 85 + (i % 4) * 32;
      const dx = Math.cos(angle) * radius;
      const dy = Math.sin(angle) * radius - 42;
      return {
        id: i,
        dx: `${dx.toFixed(1)}px`,
        dy: `${dy.toFixed(1)}px`,
        rot: `${(i % 2 === 0 ? 1 : -1) * (120 + (i % 5) * 45)}deg`,
        scale: `${(0.75 + (i % 3) * 0.25).toFixed(2)}`,
        delay: `${(i % 6) * 38}ms`,
        dur: `${860 + (i % 4) * 140}ms`,
        color: palette[i % palette.length],
        size: i % 3 === 0 ? 10 : 7,
        isHeart: i % 5 === 0,
      };
    });
  }, []);

  return (
    <div
      className="relative w-full h-full flex items-center justify-center"
      style={{ perspective: '1500px' }}
    >
      {/* Main ultra-crisp strict 9:16 portrait stage */}
      <div
        className={`relative overflow-hidden rounded-none sm:rounded-[28px] select-none transition-transform duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          stage === 'idle' ? 'sm:envelope-float' : ''
        }`}
        style={{
          aspectRatio: '9 / 16',
          width: 'min(100cqw, calc(100cqh * 9 / 16))',
          height: 'min(100cqh, calc(100cqw * 16 / 9))',
          backgroundColor: '#FCF2E4',
          boxShadow:
            '0 32px 80px -24px rgba(82, 22, 24, 0.28), 0 12px 28px -12px rgba(82, 22, 24, 0.16), 0 0 0 1px rgba(255, 255, 255, 0.65)',
        }}
      >
        {/* Envelope Base Scene */}
        <div
          className="absolute inset-0 w-full h-full transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            opacity: stage === 'opened' ? 0 : 1,
            transform: stage === 'reveal' ? 'scale(1.04) translate3d(0, 3%, 0)' : 'scale(1)',
            filter: stage === 'reveal' ? 'blur(2px)' : 'none',
          }}
        >
          {/* Layer 1: Clean spotless unsealed envelope base (900x1600 HD, hearts removed for live twinkling layer) */}
          <img
            src={ENVELOPE_ASSETS.cleanCover}
            alt="সিফাত ও আদিবা — ভালোবাসার একশো দিনের খাম"
            referrerPolicy="no-referrer"
            draggable={false}
            className="absolute inset-0 w-full h-full object-cover"
          />

          {/* Recessed warm envelope pocket interior (visible behind rising flap) */}
          <div
            className="absolute overflow-hidden transition-opacity duration-500"
            style={{
              left: '2.6667%',
              top: '39.125%',
              width: '94.5556%',
              height: '56.5%',
              opacity: showFlapOpen ? 1 : 0,
              borderRadius: '4.2% 4.2% 5% 5%',
              background:
                'radial-gradient(85% 65% at 50% 18%, #FAF0DE 0%, #EAD3B2 52%, #CCA87E 100%)',
              boxShadow: 'inset 0 22px 44px -18px rgba(72, 22, 18, 0.42)',
            }}
          >
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, rgba(102, 28, 22, 0.24) 0%, rgba(102, 28, 22, 0) 28%)',
              }}
            />
          </div>

          {/* Inner Keepsake Letter Card sliding gracefully out of the envelope pocket */}
          <div
            className="absolute left-1/2 pointer-events-none transition-all duration-[1150ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{
              top: '41%',
              width: '76%',
              aspectRatio: '9 / 16',
              zIndex: showLetterRising ? 16 : 8,
              opacity: showLetterRising ? 1 : 0,
              transform: showLetterRising
                ? showFullReveal
                  ? 'translate3d(-50%, -26%, 60px) scale(1.16)'
                  : 'translate3d(-50%, -18%, 24px) scale(0.95)'
                : 'translate3d(-50%, 16%, 0) scale(0.84)',
              transitionDelay: stage === 'flap' ? '320ms' : '0ms',
            }}
          >
            <div
              className="relative w-full h-full rounded-[16px] overflow-hidden p-[4px]"
              style={{
                background: 'linear-gradient(145deg, #FFF9F0 0%, #F1DFC2 100%)',
                boxShadow:
                  '0 24px 54px -18px rgba(68, 18, 20, 0.42), 0 0 0 1px rgba(200, 141, 44, 0.45)',
              }}
            >
              <div className="w-full h-full rounded-[12px] overflow-hidden">
                <WishLetterPage muted={muted} onToggleMute={onToggleMute} isPreview />
              </div>
            </div>
          </div>

          {/* Layer 2: Front envelope pocket lower mask (covers bottom of rising letter for true 3D depth) */}
          {showFlapOpen && (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                zIndex: 18,
                clipPath:
                  'polygon(2.6% 52%, 44% 70.5%, 50% 71.2%, 56% 70.5%, 97.4% 52%, 97.4% 96%, 2.6% 96%)',
                opacity: stage === 'reveal' ? 0 : 1,
                transition: 'opacity 550ms ease',
              }}
            >
              <img
                src={ENVELOPE_ASSETS.cleanCover}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                draggable={false}
                className="absolute inset-0 w-full h-full object-cover"
              />
            </div>
          )}

          {/* Layer 3: Real 3D Folding Envelope Flap */}
          <div
            className="absolute pointer-events-none"
            style={{
              left: '2.6667%',
              top: '39.125%',
              width: '94.5556%',
              height: '32.375%',
              transformOrigin: '50% 0%',
              transformStyle: 'preserve-3d',
              zIndex: showFlapOpen ? 10 : 22,
              transform: showFlapOpen
                ? 'perspective(1350px) rotateX(172deg)'
                : 'perspective(1350px) rotateX(0deg)',
              transition:
                'transform 960ms cubic-bezier(0.32, 0.06, 0.22, 1), filter 960ms ease',
              filter: showFlapOpen
                ? 'drop-shadow(0 -10px 18px rgba(72, 20, 20, 0.18))'
                : 'drop-shadow(0 6px 10px rgba(72, 20, 20, 0.08))',
            }}
          >
            <img
              src={ENVELOPE_ASSETS.envelopeFlap}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              draggable={false}
              className="absolute inset-0 w-full h-full object-fill"
              style={{
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
              }}
            />

            <div
              className="absolute inset-0"
              style={{
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                transform: 'rotateX(180deg)',
                clipPath:
                  'polygon(0% 0%, 100% 0%, 100% 31%, 66% 84%, 56% 97%, 50% 100%, 44% 97%, 34% 84%, 0% 31%)',
                background:
                  'linear-gradient(180deg, #E8CFAF 0%, #F7EAD5 48%, #FDF5E8 100%)',
                boxShadow: 'inset 0 18px 34px -18px rgba(102, 42, 28, 0.26)',
              }}
            />
          </div>

          {/* Layer 4: Left Twisted Red Ribbon sliding smoothly outward while seal spins */}
          <img
            src={ENVELOPE_ASSETS.ribbonLeft}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            draggable={false}
            className="absolute pointer-events-none"
            style={{
              left: '2.6667%',
              top: '67%',
              width: '37.3333%',
              height: '5.5%',
              zIndex: 25,
              opacity: showRibbonsMoved ? 0 : 1,
              transform: showRibbonsMoved
                ? 'translate3d(-118%, -4%, 0) rotate(-3.5deg)'
                : 'translate3d(0, 0, 0) rotate(0deg)',
              transition: showRibbonsMoved
                ? 'transform 1300ms cubic-bezier(0.28, 0.04, 0.22, 1), opacity 640ms ease 680ms'
                : 'none',
              filter: showRibbonsMoved
                ? 'drop-shadow(0 8px 10px rgba(78, 12, 16, 0.26))'
                : 'none',
            }}
          />

          {/* Layer 5: Right Twisted Red Ribbon sliding smoothly outward while seal spins */}
          <img
            src={ENVELOPE_ASSETS.ribbonRight}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            draggable={false}
            className="absolute pointer-events-none"
            style={{
              left: '60%',
              top: '67%',
              width: '37.3333%',
              height: '5.5%',
              zIndex: 25,
              opacity: showRibbonsMoved ? 0 : 1,
              transform: showRibbonsMoved
                ? 'translate3d(118%, -4%, 0) rotate(3.5deg)'
                : 'translate3d(0, 0, 0) rotate(0deg)',
              transition: showRibbonsMoved
                ? 'transform 1300ms cubic-bezier(0.28, 0.04, 0.22, 1), opacity 640ms ease 680ms'
                : 'none',
              filter: showRibbonsMoved
                ? 'drop-shadow(0 8px 10px rgba(78, 12, 16, 0.26))'
                : 'none',
            }}
          />

          {/* Layer 6: Untouched HD Original Artwork (minus the 3 hearts) for pixel-exact rest state */}
          <img
            src={ENVELOPE_ASSETS.coverNoHearts}
            alt="ভালোবাসার একশো দিনের শুভেচ্ছা — সিফাত ও আদিবা"
            referrerPolicy="no-referrer"
            draggable={false}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
            style={{
              zIndex: 26,
              opacity: stage === 'idle' ? 1 : 0,
              transition: 'opacity 120ms ease-out',
            }}
          />

          {/* Three twinkling red sketchy hearts ("টিপ টিপ এনিমেশন") at their exact original coordinates */}
          <img
            src={ENVELOPE_ASSETS.heart1}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            draggable={false}
            className="absolute pointer-events-none heart-twinkle-1"
            style={{
              left: '66%',
              top: '16.0625%',
              width: '7.3333%',
              height: '4.6875%',
              zIndex: 27,
            }}
          />
          <img
            src={ENVELOPE_ASSETS.heart2}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            draggable={false}
            className="absolute pointer-events-none heart-twinkle-2"
            style={{
              left: '74.8889%',
              top: '18.6875%',
              width: '9.5556%',
              height: '5.5625%',
              zIndex: 27,
            }}
          />
          <img
            src={ENVELOPE_ASSETS.heart3}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            draggable={false}
            className="absolute pointer-events-none heart-twinkle-3"
            style={{
              left: '82.8889%',
              top: '22.625%',
              width: '6.3333%',
              height: '3.5625%',
              zIndex: 27,
            }}
          />

          {/* Subtle golden & crimson halo ripples inviting touch on the wax seal */}
          {isInteractive && imagesReady && (
            <div
              className="absolute pointer-events-none"
              style={{
                left: '37.5556%',
                top: '64.375%',
                width: '24.8889%',
                height: '13.75%',
                zIndex: 28,
              }}
            >
              <span
                className="seal-halo block w-full h-full rounded-full"
                style={{
                  border: '2px solid rgba(200, 141, 44, 0.62)',
                  boxShadow: '0 0 22px rgba(200, 141, 44, 0.35)',
                }}
              />
              <span
                className="seal-halo-delay absolute inset-0 block w-full h-full rounded-full"
                style={{
                  border: '1.5px solid rgba(154, 30, 34, 0.45)',
                }}
              />
            </div>
          )}

          {/* Burst of golden/crimson sparkles & tiny hearts when seal lifts */}
          {showSealLifted && stage !== 'opened' && (
            <div
              className="absolute pointer-events-none flex items-center justify-center"
              style={{
                left: '50%',
                top: '71.25%',
                width: 0,
                height: 0,
                zIndex: 35,
              }}
            >
              {particles.map((p) => (
                <span
                  key={p.id}
                  className="petal-particle absolute flex items-center justify-center"
                  style={
                    {
                      '--dx': p.dx,
                      '--dy': p.dy,
                      '--rot': p.rot,
                      '--s': p.scale,
                      '--delay': p.delay,
                      '--dur': p.dur,
                      color: p.color,
                    } as React.CSSProperties
                  }
                >
                  {p.isHeart ? (
                    <svg width={p.size + 4} height={p.size + 4} viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                    </svg>
                  ) : (
                    <span
                      style={{
                        width: p.size,
                        height: p.size,
                        borderRadius: '9999px',
                        backgroundColor: p.color,
                        boxShadow: `0 0 10px ${p.color}`,
                        display: 'block',
                      }}
                    />
                  )}
                </span>
              ))}
            </div>
          )}

          {/* Layer 7: Interactive Red Wax Seal — spins smoothly IN PLACE while ribbons open, then lifts upward! */}
          <button
            type="button"
            onClick={onOpen}
            disabled={!isInteractive}
            aria-label="লাল সিল গালাতে ক্লিক করে খাম খুলুন"
            className={`absolute rounded-full focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-400/70 min-w-[68px] min-h-[68px] flex items-center justify-center ${
              isInteractive
                ? 'cursor-pointer seal-idle active:scale-95'
                : isSealSpinning
                  ? 'cursor-default seal-spinning'
                  : 'cursor-default'
            }`}
            style={{
              left: '37.5556%',
              top: '64.375%',
              width: '24.8889%',
              height: '13.75%',
              zIndex: 32,
              background: 'transparent',
              border: 'none',
              padding: 0,
              opacity: showSealLifted ? 0 : 1,
              transform: showSealLifted
                ? 'translate3d(0, -76%, 0) scale(1.26) rotate(735deg)'
                : undefined,
              transition: showSealLifted
                ? 'transform 860ms cubic-bezier(0.22, 1, 0.36, 1), opacity 580ms ease 260ms, filter 600ms ease'
                : undefined,
              filter: showSealLifted
                ? 'drop-shadow(0 28px 26px rgba(72, 12, 16, 0.42))'
                : undefined,
            }}
          >
            <img
              src={ENVELOPE_ASSETS.waxSeal}
              alt="লাল মোমের সিল"
              referrerPolicy="no-referrer"
              draggable={false}
              className="w-full h-full object-contain pointer-events-none"
              style={{
                opacity: stage === 'idle' ? 0.01 : 1,
                transition: 'opacity 90ms ease',
              }}
            />
          </button>

          {stage === 'idle' && (
            <div
              className="absolute left-1/2 -translate-x-1/2 pointer-events-none flex items-center justify-center"
              style={{
                bottom: '3.2%',
                zIndex: 34,
              }}
            >
              <div className="w-10 h-1 rounded-full bg-amber-700/20" />
            </div>
          )}
        </div>

        {/* Golden luminous aura flash during transition to second page */}
        {stage === 'reveal' && (
          <div
            className="reveal-burst absolute inset-0 pointer-events-none"
            style={{
              zIndex: 38,
              background:
                'radial-gradient(60% 50% at 50% 50%, rgba(255, 245, 224, 0.92) 0%, rgba(246, 219, 174, 0.35) 55%, rgba(255, 245, 224, 0) 100%)',
            }}
          />
        )}

        {/* Layer 8: Full Crisp Custom Second Page ("আঁচলের সুতো") — mounted only once opening starts to avoid burst image fetches on Page 1 */}
        {(stage === 'flap' || stage === 'reveal' || stage === 'opened') && (
          <div
            className="absolute inset-0 w-full h-full transition-all duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{
              zIndex: 40,
              opacity: showFullReveal ? 1 : 0,
              pointerEvents: stage === 'opened' ? 'auto' : 'none',
              transform: showFullReveal ? 'scale(1)' : 'scale(0.94)',
              transitionDelay: stage === 'reveal' ? '140ms' : '0ms',
            }}
          >
            <WishLetterPage
              onClose={onClose}
              muted={muted}
              onToggleMute={onToggleMute}
              isPlaying={isPlaying}
              onTogglePlayPause={onTogglePlayPause}
              isActive={stage === 'opened'}
            />
          </div>
        )}
      </div>
    </div>
  );
};
