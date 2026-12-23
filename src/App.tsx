import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUp, Heart, Pause, Volume2, VolumeX } from 'lucide-react';
import { GameOverlay } from './components/GameOverlay';
import { GorongiEngine } from './game/engine';
import { loadBestScore, loadMuted } from './game/storage';
import type { HudSnapshot } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  phase: 'TITLE',
  score: 0,
  bestScore: loadBestScore(),
  isNewBest: false,
  clovers: 0,
  peaches: 0,
  hearts: 0,
  lives: 1,
  maxLives: 3,
  isInvincible: false,
  jumpsRemaining: 2,
  speedLevel: 1,
  combo: 0,
  expression: 'hero',
  reactionLabel: '',
  muted: loadMuted(),
  distanceMeters: 0,
  deathCause: '',
};

/** Decorative background star SVG matching Sheet 3's soft pastel sky motif */
function PastelStar({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <path
        d="M20 4.5l4.3 9.2 10.1 1.2-7.5 6.9 2 10-8.9-5-8.9 5 2-10-7.5-6.9 10.1-1.2z"
        fill="#cdebf2"
        stroke="#cdebf2"
        strokeWidth="4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GorongiEngine | null>(null);
  const touchStartRef = useRef<{ x: number; y: number; t: number } | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new GorongiEngine(canvas, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    engine.startLoop();

    const onResize = () => engine.handleResize();
    window.addEventListener('resize', onResize);

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        engine.moveLane(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        engine.moveLane(1);
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') {
        const curPhase = engine.getPhase();
        if (curPhase === 'TITLE' || curPhase === 'GAME_OVER') {
          engine.startGame();
        } else if (curPhase === 'PLAYING') {
          engine.jump();
        }
      } else if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        engine.togglePause();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handleStart = useCallback(() => engineRef.current?.startGame(), []);
  const handleTogglePause = useCallback(() => engineRef.current?.togglePause(), []);
  const handleHome = useCallback(() => engineRef.current?.returnToTitle(), []);
  const handleToggleMute = useCallback(() => engineRef.current?.toggleMute(), []);
  const handlePoke = useCallback(() => engineRef.current?.pokeGorongi(), []);
  const handleLeft = useCallback(() => engineRef.current?.moveLane(-1), []);
  const handleRight = useCallback(() => engineRef.current?.moveLane(1), []);
  const handleJump = useCallback(() => engineRef.current?.jump(), []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    touchStartRef.current = { x: e.clientX, y: e.clientY, t: performance.now() };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;

    if (hud.phase === 'PLAYING') {
      if (Math.abs(dx) >= 22 && Math.abs(dx) > Math.abs(dy) * 1.1) {
        engineRef.current?.moveLane(dx > 0 ? 1 : -1);
      } else {
        // Quick tap anywhere (or swipe up) jumps / double-jumps!
        engineRef.current?.handleCanvasTap(e.clientX, e.clientY);
      }
    } else {
      engineRef.current?.handleCanvasTap(e.clientX, e.clientY);
    }
  };

  return (
    <div className="sky-star-bg relative flex h-[100dvh] w-full items-center justify-center overflow-hidden">
      {/* Subtle outer desktop sky stars matching Sheet 3 */}
      <PastelStar className="pointer-events-none fixed left-[6%] top-[12%] hidden h-12 w-12 animate-star-drift sm:block" />
      <PastelStar className="pointer-events-none fixed right-[8%] top-[18%] hidden h-14 w-14 animate-star-drift sm:block" />
      <PastelStar className="pointer-events-none fixed bottom-[16%] left-[10%] hidden h-10 w-10 animate-star-drift sm:block" />
      <PastelStar className="pointer-events-none fixed bottom-[12%] right-[12%] hidden h-12 w-12 animate-star-drift sm:block" />

      {/* Strictly portrait 9:16 mobile-first game frame: full-bleed on phones, framed storybook card on desktop */}
      <main className="relative flex h-[100dvh] w-full max-w-[480px] flex-col overflow-hidden bg-[#e6f4f7] sm:h-[min(100dvh-24px,880px)] sm:w-auto sm:aspect-[9/16] sm:rounded-[34px] sm:border-[4px] sm:border-[#5c4033] sm:shadow-[0_10px_0_rgba(92,64,51,0.14),0_20px_44px_rgba(70,132,140,0.2)]">
        {/* Main 2D Game Canvas */}
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          className="h-full w-full touch-none block cursor-pointer"
        />

        {/* Minimal Playing HUD (stays completely unobstructed!) */}
        {hud.phase === 'PLAYING' && (
          <>
            <header className="pointer-events-none absolute left-0 right-0 top-0 z-10 flex items-start justify-between px-4 pt-3.5">
              {/* Score, Best & Cute Heart Lives — clean unboxed outlined typography */}
              <div className="flex flex-col leading-none">
                <div className="font-display text-4xl text-[#5c4033] outline-text tabular-nums">
                  {hud.score.toLocaleString()}
                </div>
                <div className="mt-1 flex items-center gap-2 text-xs font-extrabold text-[#6b5346] outline-text-sm tabular-nums">
                  <span>BEST {hud.bestScore.toLocaleString()}</span>
                  <span aria-hidden="true">·</span>
                  <span>Lv.{hud.speedLevel}</span>
                </div>
                <div className="mt-1.5 flex items-center gap-1" aria-label={`목숨 ${hud.lives} / ${hud.maxLives}`}>
                  {Array.from({ length: hud.maxLives }).map((_, i) => {
                    const filled = i < hud.lives;
                    return (
                      <Heart
                        key={i}
                        className={`h-5 w-5 transition-transform duration-150 ${
                          filled
                            ? 'scale-100 fill-[#ff8fa3] text-[#5c4033] stroke-[2.2] drop-shadow-[0_1.5px_0_rgba(255,255,255,0.9)]'
                            : 'scale-90 fill-white/60 text-[#5c4033]/35 stroke-[2]'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Compact right action buttons (>= 44px touch targets) */}
              <div className="pointer-events-auto flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleMute}
                  aria-label={hud.muted ? 'Unmute sound' : 'Mute sound'}
                  className="sticker-btn-soft flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-[#5c4033] cursor-pointer"
                >
                  {hud.muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
                </button>
                <button
                  type="button"
                  onClick={handleTogglePause}
                  aria-label="Pause game"
                  className="sticker-btn-soft flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-[#5c4033] cursor-pointer"
                >
                  <Pause className="h-5 w-5 fill-[#5c4033]" />
                </button>
              </div>
            </header>

            {/* Bottom thumb-friendly touch controls */}
            <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-10 flex items-end justify-between px-5 pb-[max(14px,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  handleLeft();
                }}
                aria-label="Move left"
                className="pointer-events-auto sticker-btn flex h-15 w-15 items-center justify-center rounded-full bg-[#fcf8ec]/95 text-[#5c4033] active:bg-[#eef4dc] cursor-pointer"
              >
                <ArrowLeft className="h-7 w-7 stroke-[2.8]" />
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  handleJump();
                }}
                aria-label="Jump (double jump ready)"
                className="pointer-events-auto sticker-btn font-display flex h-17 w-28 flex-col items-center justify-center gap-0.5 rounded-full bg-[#fbe0e0]/95 text-[#5c4033] active:bg-[#f7c8c8] cursor-pointer"
              >
                <ArrowUp className="h-5.5 w-5.5 stroke-[3]" />
                <div className="flex items-center gap-1.5 leading-none">
                  <span className="text-sm tracking-wide">JUMP</span>
                  <span className="flex items-center gap-0.5" aria-hidden="true">
                    <span
                      className={`h-1.5 w-1.5 rounded-full border border-[#5c4033] ${
                        hud.jumpsRemaining >= 1 ? 'bg-[#ff8fa3]' : 'bg-white/60'
                      }`}
                    />
                    <span
                      className={`h-1.5 w-1.5 rounded-full border border-[#5c4033] ${
                        hud.jumpsRemaining >= 2 ? 'bg-[#ff8fa3]' : 'bg-white/60'
                      }`}
                    />
                  </span>
                </div>
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  handleRight();
                }}
                aria-label="Move right"
                className="pointer-events-auto sticker-btn flex h-15 w-15 items-center justify-center rounded-full bg-[#fcf8ec]/95 text-[#5c4033] active:bg-[#eef4dc] cursor-pointer"
              >
                <ArrowRight className="h-7 w-7 stroke-[2.8]" />
              </button>
            </div>
          </>
        )}

        {/* Start / Pause / Game Over overlays */}
        <GameOverlay
          hud={hud}
          onStart={handleStart}
          onResume={handleTogglePause}
          onHome={handleHome}
          onToggleMute={handleToggleMute}
          onPoke={handlePoke}
        />
      </main>
    </div>
  );
}
