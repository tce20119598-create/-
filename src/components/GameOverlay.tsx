import { useState } from 'react';
import { Home, Play, RotateCcw, Volume2, VolumeX, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import { SPRITE_URLS } from '../game/sprites';
import type { HudSnapshot } from '../game/types';

interface GameOverlayProps {
  hud: HudSnapshot;
  onStart: () => void;
  onResume: () => void;
  onHome: () => void;
  onToggleMute: () => void;
  onPoke: () => void;
}

export function GameOverlay({
  hud,
  onStart,
  onResume,
  onHome,
  onToggleMute,
  onPoke,
}: GameOverlayProps) {
  const [pokeAnim, setPokeAnim] = useState(0);

  const handleMascotTap = () => {
    setPokeAnim((n) => n + 1);
    onPoke();
  };

  if (hud.phase === 'TITLE') {
    return (
      <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-between px-4 py-5 sm:py-6">
        {/* Top utility row */}
        <div className="flex w-full items-center justify-between">
          <div className="font-display text-base text-[#5c4033] outline-text-sm tabular-nums">
            {hud.bestScore > 0 ? `BEST ${hud.bestScore.toLocaleString()}` : '고롱 & 친구들'}
          </div>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={hud.muted ? 'Unmute sound' : 'Mute sound'}
            className="pointer-events-auto sticker-btn-soft flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#5c4033]"
          >
            {hud.muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>
        </div>

        {/* Center Brand & Start Card */}
        <div className="pointer-events-auto flex w-full max-w-[330px] flex-col items-center gap-3 animate-fade-slide-up">
          {/* Original extracted chunky teal logo + RUN caption */}
          <div className="flex flex-col items-center">
            <img
              src={SPRITE_URLS.logo}
              alt="고롱이"
              className="h-14 w-auto object-contain drop-shadow-[0_3px_0_rgba(255,255,255,0.95)] animate-float-slow select-none"
              draggable={false}
            />
            <span className="font-display -mt-1 text-2xl tracking-wider text-[#5c4033] outline-text">
              RUN!
            </span>
          </div>

          {/* Dashed oval sticker card matching Sheet 3 */}
          <div className="sticker-card relative flex w-full flex-col items-center rounded-[34px] px-5 pb-5 pt-4">
            {/* Friends peeking playfully from corners */}
            <img
              src={SPRITE_URLS.darongi}
              alt="다롱이"
              className="pointer-events-none absolute -left-5 -top-6 h-14 w-auto -rotate-6 object-contain select-none"
              draggable={false}
            />
            <img
              src={SPRITE_URLS.urongi}
              alt="우롱이"
              className="pointer-events-none absolute -right-5 -top-7 h-15 w-auto rotate-6 object-contain select-none"
              draggable={false}
            />

            {/* Tappable live original Gorongi mascot */}
            <button
              type="button"
              onClick={handleMascotTap}
              aria-label="Tap Gorongi for a cute reaction"
              className="group relative flex h-28 w-36 items-center justify-center rounded-3xl focus:outline-none focus-visible:ring-4 focus-visible:ring-[#46848c]/40 cursor-pointer"
            >
              <img
                key={`${hud.expression}-${pokeAnim}`}
                src={SPRITE_URLS[hud.expression] || SPRITE_URLS.hero}
                alt="고롱이 캐릭터"
                className={`h-24 w-auto object-contain select-none ${pokeAnim > 0 ? 'animate-pop-bounce' : 'animate-bob-gentle'}`}
                draggable={false}
              />
              {hud.reactionLabel && (
                <span className="font-display absolute -top-2 right-1 rounded-full border-2 border-dashed border-[#c2dce4] bg-white px-2.5 py-0.5 text-sm text-[#5c4033] shadow-sm">
                  {hud.reactionLabel}
                </span>
              )}
            </button>

            <span className="font-display -mt-1 mb-3 text-sm text-[#7b5d4e]">
              고롱이를 톡톡 눌러보세요!
            </span>

            {/* Concise visual how-to-play */}
            <div className="mb-4 flex w-full flex-col items-center gap-1.5 text-xs font-bold text-[#5c4033]">
              <div className="flex items-center justify-center gap-3">
                <div className="flex items-center gap-1">
                  <span className="flex h-6.5 w-6.5 items-center justify-center rounded-full border-2 border-[#5c4033] bg-[#f5f6e6]">
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </span>
                  <span className="flex h-6.5 w-6.5 items-center justify-center rounded-full border-2 border-[#5c4033] bg-[#f5f6e6]">
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                  <span className="ml-0.5 whitespace-nowrap">레인 이동</span>
                </div>
                <span className="text-[#c6dfe6]" aria-hidden="true">·</span>
                <div className="flex items-center gap-1">
                  <span className="flex h-6.5 w-6.5 items-center justify-center rounded-full border-2 border-[#5c4033] bg-[#fbe0e0]">
                    <ArrowUp className="h-3.5 w-3.5" />
                  </span>
                  <span className="ml-0.5 whitespace-nowrap">화면 터치 2단 점프</span>
                </div>
              </div>
              <span className="text-[11px] font-bold text-[#7b5d4e]">
                하트를 먹으면 목숨이 +1 늘어나요
              </span>
            </div>

            {/* Primary Start CTA */}
            <button
              type="button"
              onClick={onStart}
              className="sticker-btn font-display flex h-13 w-full items-center justify-center gap-2 rounded-full bg-[#9ec977] text-xl tracking-wide text-[#5c4033] hover:bg-[#a9d383] cursor-pointer"
            >
              <Play className="h-5 w-5 fill-[#5c4033]" />
              <span>START</span>
            </button>
          </div>
        </div>

        {/* Quiet bottom hint keeping the viewport clean */}
        <div className="font-display text-sm text-[#6b868e]">
          장애물을 피해 클로버와 복숭아를 모아요
        </div>
      </div>
    );
  }

  if (hud.phase === 'PAUSED') {
    return (
      <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#5c4033]/25 px-6 backdrop-blur-[2px]">
        <div className="sticker-card flex w-full max-w-[300px] flex-col items-center gap-4 rounded-[32px] p-6 animate-fade-slide-up">
          <div className="font-display text-2xl text-[#5c4033]">잠시 멈춤</div>

          <button
            type="button"
            onClick={handleMascotTap}
            aria-label="Tap Gorongi"
            className="flex h-24 w-28 items-center justify-center cursor-pointer"
          >
            <img
              key={`${hud.expression}-${pokeAnim}`}
              src={SPRITE_URLS[hud.expression] || SPRITE_URLS.side45}
              alt="고롱이"
              className={`h-22 w-auto object-contain select-none ${pokeAnim > 0 ? 'animate-pop-bounce' : 'animate-bob-gentle'}`}
              draggable={false}
            />
          </button>

          <div className="flex w-full items-center justify-center gap-6 text-sm font-extrabold text-[#5c4033] tabular-nums">
            <div className="flex flex-col items-center">
              <span className="text-xs font-bold text-[#7b5d4e]">점수</span>
              <span className="font-display text-xl">{hud.score.toLocaleString()}</span>
            </div>
            <span className="h-7 w-0.5 rounded-full bg-[#e0ecee]" aria-hidden="true" />
            <div className="flex flex-col items-center">
              <span className="text-xs font-bold text-[#7b5d4e]">최고</span>
              <span className="font-display text-xl">{hud.bestScore.toLocaleString()}</span>
            </div>
          </div>

          <div className="flex w-full flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="sticker-btn font-display flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#9ec977] text-lg text-[#5c4033] hover:bg-[#a9d383] cursor-pointer"
            >
              <Play className="h-4.5 w-4.5 fill-[#5c4033]" />
              <span>계속하기</span>
            </button>
            <button
              type="button"
              onClick={onStart}
              className="sticker-btn font-display flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#fcf8ec] text-base text-[#5c4033] hover:bg-white cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>다시하기</span>
            </button>
            <button
              type="button"
              onClick={onHome}
              className="sticker-btn-soft font-display flex h-11 w-full items-center justify-center gap-2 rounded-full bg-white text-base text-[#7b5d4e] hover:bg-[#f5f6e6] cursor-pointer"
            >
              <Home className="h-4 w-4" />
              <span>처음으로</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (hud.phase === 'GAME_OVER') {
    return (
      <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#5c4033]/25 px-6 backdrop-blur-[2px]">
        <div className="sticker-card relative flex w-full max-w-[320px] flex-col items-center gap-3 rounded-[34px] p-6 animate-fade-slide-up">
          {/* Header title */}
          <div className="flex flex-col items-center">
            <div className="font-display text-2xl text-[#5c4033]">
              {hud.isNewBest ? '최고 기록 달성!' : '아야, 게임 오버'}
            </div>
            {hud.deathCause && (
              <div className="mt-0.5 text-xs font-bold text-[#7b5d4e]">{hud.deathCause}</div>
            )}
          </div>

          {/* Tappable disappointed/confused Gorongi */}
          <button
            type="button"
            onClick={handleMascotTap}
            aria-label="Tap Gorongi to cheer up"
            className="relative flex h-26 w-32 items-center justify-center cursor-pointer focus:outline-none"
          >
            <img
              key={`${hud.expression}-${pokeAnim}`}
              src={SPRITE_URLS[hud.expression] || SPRITE_URLS.pale}
              alt="고롱이"
              className={`h-23 w-auto object-contain select-none ${pokeAnim > 0 ? 'animate-pop-bounce' : ''}`}
              draggable={false}
            />
            {hud.reactionLabel && (
              <span className="font-display absolute -top-1 right-0 rounded-full border-2 border-dashed border-[#c2dce4] bg-white px-2 py-0.5 text-xs text-[#5c4033]">
                {hud.reactionLabel}
              </span>
            )}
          </button>

          {/* Clean unboxed score summary */}
          <div className="grid w-full grid-cols-2 gap-3 rounded-2xl bg-[#f5f8f9] px-4 py-3 text-center tabular-nums">
            <div className="flex flex-col items-center">
              <span className="text-xs font-bold text-[#7b5d4e]">점수</span>
              <span className="font-display text-3xl text-[#46848c]">
                {hud.score.toLocaleString()}
              </span>
            </div>
            <div className="flex flex-col items-center border-l-2 border-dashed border-[#d5e6eb]">
              <span className="text-xs font-bold text-[#7b5d4e]">최고 점수</span>
              <span className={`font-display text-3xl ${hud.isNewBest ? 'text-[#d97b7b]' : 'text-[#5c4033]'}`}>
                {hud.bestScore.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Quiet inline run stats */}
          <div className="flex items-center justify-center gap-2.5 text-xs font-extrabold text-[#7b5d4e] tabular-nums">
            <span>{hud.distanceMeters}m</span>
            <span aria-hidden="true">·</span>
            <span>클로버 {hud.clovers}</span>
            <span aria-hidden="true">·</span>
            <span>복숭아 {hud.peaches}</span>
            <span aria-hidden="true">·</span>
            <span>하트 {hud.hearts}</span>
          </div>

          {/* Restart + Home actions */}
          <div className="mt-1 flex w-full items-center gap-2.5">
            <button
              type="button"
              onClick={onHome}
              aria-label="Go to home screen"
              className="sticker-btn-soft flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-[#5c4033] hover:bg-[#f5f6e6] cursor-pointer"
            >
              <Home className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={onStart}
              className="sticker-btn font-display flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#9ec977] text-lg text-[#5c4033] hover:bg-[#a9d383] cursor-pointer"
            >
              <RotateCcw className="h-5 w-5" />
              <span>다시하기</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
