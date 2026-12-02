import { Flame, Trophy, Users } from 'lucide-react';
import type {
  BigGiftBannerData,
  RoundPhase,
  RoundWinnerInfo,
} from '../types/game';
import {
  ROPE_WIN_BLUE,
  ROPE_WIN_PINK,
  formatForce,
} from '../utils/gameLogic';

interface TugOfWarStageProps {
  ropePosition: number;
  blueForce: number;
  pinkForce: number;
  blueCount: number;
  pinkCount: number;
  blueWins: number;
  pinkWins: number;
  phase: RoundPhase;
  intermissionLeft: number;
  winnerInfo: RoundWinnerInfo | null;
  bigGiftBanner: BigGiftBannerData | null;
}

export function TugOfWarStage({
  ropePosition,
  blueForce,
  pinkForce,
  blueCount,
  pinkCount,
  blueWins,
  pinkWins,
  phase,
  intermissionLeft,
  winnerInfo,
  bigGiftBanner,
}: TugOfWarStageProps) {
  const bluePercentDisplay = ropePosition.toFixed(1);
  const pinkPercentDisplay = (100 - ropePosition).toFixed(1);

  return (
    <section
      className="relative px-3.5 pt-3 pb-3.5 bg-[#0E131E] border-b border-white/10 shrink-0"
      aria-label="Sân đấu kéo co"
    >
      {/* Big Gift Banner */}
      {bigGiftBanner && (
        <div
          role="status"
          aria-live="polite"
          className={`mb-2.5 px-3 py-2 rounded-xl border flex items-center justify-between gap-2 transition-opacity duration-200 ${
            bigGiftBanner.team === 'blue'
              ? 'bg-[#2fd8e6]/15 border-[#2fd8e6]/50 text-white'
              : 'bg-[#ff4d79]/15 border-[#ff4d79]/50 text-white'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xl shrink-0" aria-hidden="true">
              {bigGiftBanner.emoji}
            </span>
            <p className="text-xs font-semibold truncate">
              <span
                className={
                  bigGiftBanner.team === 'blue' ? 'text-[#2fd8e6]' : 'text-[#ff4d79]'
                }
              >
                {bigGiftBanner.displayName}
              </span>{' '}
              tặng{' '}
              <span className="text-amber-300 font-bold">
                {bigGiftBanner.giftName}
                {bigGiftBanner.repeatCount > 1 ? ` x${bigGiftBanner.repeatCount}` : ''}
              </span>
            </p>
          </div>
          <span className="text-[11px] font-mono tabular-nums font-bold text-amber-300 shrink-0">
            +{bigGiftBanner.coins} xu
          </span>
        </div>
      )}

      {/* Team Scoreboard */}
      <div className="grid grid-cols-2 gap-2.5 mb-3">
        {/* Đội Xanh */}
        <div className="rounded-xl bg-[#131A29] border border-[#2fd8e6]/30 p-2.5">
          <div className="flex items-center justify-between gap-1 mb-1">
            <span className="font-display font-extrabold text-sm tracking-tight text-[#2fd8e6] truncate">
              ĐỘI XANH
            </span>
            <span className="text-[11px] font-mono tabular-nums text-slate-400">
              {blueWins} thắng
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1">
              <span className="font-mono tabular-nums text-xl font-bold text-white leading-none">
                {formatForce(blueForce)}
              </span>
              <span className="text-[11px] text-slate-400">lực</span>
            </div>
            <div className="flex items-center gap-1 text-xs font-mono tabular-nums text-slate-300">
              <Users className="w-3.5 h-3.5 text-[#2fd8e6]" />
              <span>{blueCount}</span>
            </div>
          </div>
        </div>

        {/* Đội Hồng */}
        <div className="rounded-xl bg-[#131A29] border border-[#ff4d79]/30 p-2.5 text-right">
          <div className="flex items-center justify-between gap-1 mb-1">
            <span className="text-[11px] font-mono tabular-nums text-slate-400">
              {pinkWins} thắng
            </span>
            <span className="font-display font-extrabold text-sm tracking-tight text-[#ff4d79] truncate">
              ĐỘI HỒNG
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-center gap-1 text-xs font-mono tabular-nums text-slate-300">
              <span>{pinkCount}</span>
              <Users className="w-3.5 h-3.5 text-[#ff4d79]" />
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-[11px] text-slate-400">lực</span>
              <span className="font-mono tabular-nums text-xl font-bold text-white leading-none">
                {formatForce(pinkForce)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tug of War Rope Track */}
      <div className="relative pt-2 pb-1">
        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400 mb-1.5">
          <span className="text-[#2fd8e6] font-semibold">
            Xanh {bluePercentDisplay}% · Mục tiêu {ROPE_WIN_BLUE}%
          </span>
          <span className="text-[#ff4d79] font-semibold">
            Mục tiêu {ROPE_WIN_PINK}% · Hồng {pinkPercentDisplay}%
          </span>
        </div>

        <div className="relative h-10 w-full rounded-xl bg-[#192133] border border-white/15 overflow-hidden">
          {/* Đội Xanh Bar (Left -> Right, scaleX compositor-only) */}
          <div
            className="absolute inset-0 origin-left bg-[#2fd8e6] transition-transform duration-300 ease-out"
            style={{ transform: `scaleX(${ropePosition / 100})` }}
          />

          {/* Đội Hồng Bar (Right -> Left, scaleX compositor-only) */}
          <div
            className="absolute inset-0 origin-right bg-[#ff4d79] transition-transform duration-300 ease-out"
            style={{ transform: `scaleX(${(100 - ropePosition) / 100})` }}
          />

          {/* Subtle rope braid texture overlay */}
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'repeating-linear-gradient(125deg, transparent, transparent 8px, rgba(9,11,16,0.6) 8px, rgba(9,11,16,0.6) 11px)',
            }}
          />

          {/* 8% Pink Win Marker */}
          <div
            aria-hidden="true"
            className="absolute inset-y-0 w-0.5 bg-white/50 z-10"
            style={{ left: `${ROPE_WIN_PINK}%` }}
          />

          {/* 50% Center Reference Marker */}
          <div
            aria-hidden="true"
            className="absolute inset-y-0 w-px bg-white/40 z-10"
            style={{ left: '50%' }}
          />

          {/* 92% Blue Win Marker */}
          <div
            aria-hidden="true"
            className="absolute inset-y-0 w-0.5 bg-white/50 z-10"
            style={{ left: `${ROPE_WIN_BLUE}%` }}
          />
        </div>

        {/* Yellow Center Knot (compositor-only translateX) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 right-0 top-[26px] h-12 overflow-visible z-20"
        >
          <div
            className="w-full h-full transition-transform duration-300 ease-out"
            style={{ transform: `translateX(${ropePosition}%)` }}
          >
            <div className="-translate-x-1/2 w-6 h-12 flex flex-col items-center justify-center">
              <div className="w-5 h-11 rounded-lg bg-amber-400 border-2 border-[#090B10] shadow-lg flex items-center justify-center">
                <Flame className="w-3.5 h-3.5 text-[#090B10] fill-[#090B10]" />
              </div>
            </div>
          </div>
        </div>

        {/* Join prompt */}
        <p className="mt-2.5 text-center text-xs text-slate-300">
          Bình luận <span className="font-bold text-[#2fd8e6]">xanh</span> hoặc{' '}
          <span className="font-bold text-[#ff4d79]">hồng</span> để chọn đội · Thả tim & tặng quà để kéo!
        </p>
      </div>

      {/* Round Winner Announcement Overlay */}
      {phase === 'round_end' && winnerInfo && (
        <div
          role="dialog"
          aria-live="assertive"
          className="absolute inset-0 z-30 bg-[#090B10]/90 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center"
        >
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-2 ${
              winnerInfo.winner === 'blue'
                ? 'bg-[#2fd8e6]/20 text-[#2fd8e6]'
                : winnerInfo.winner === 'pink'
                  ? 'bg-[#ff4d79]/20 text-[#ff4d79]'
                  : 'bg-amber-400/20 text-amber-300'
            }`}
          >
            <Trophy className="w-7 h-7" />
          </div>

          <h2
            className={`font-display font-extrabold text-2xl sm:text-3xl tracking-tight mb-1 ${
              winnerInfo.winner === 'blue'
                ? 'text-[#2fd8e6]'
                : winnerInfo.winner === 'pink'
                  ? 'text-[#ff4d79]'
                  : 'text-amber-300'
            }`}
          >
            {winnerInfo.winner === 'blue'
              ? 'ĐỘI XANH THẮNG!'
              : winnerInfo.winner === 'pink'
                ? 'ĐỘI HỒNG THẮNG!'
                : 'HÒA NHAU!'}
          </h2>

          <p className="text-xs text-slate-300 mb-2">
            {winnerInfo.reason === 'knockout'
              ? 'Kéo chạm vạch chiến thắng!'
              : 'Hết 60 giây thi đấu'}
          </p>

          <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-slate-200 mb-3">
            <span className="text-[#2fd8e6]">
              Xanh: {formatForce(winnerInfo.blueForce)} lực
            </span>
            <span className="text-slate-600">·</span>
            <span className="text-[#ff4d79]">
              Hồng: {formatForce(winnerInfo.pinkForce)} lực
            </span>
          </div>

          <p className="text-sm font-semibold text-amber-300 font-mono tabular-nums">
            Hiệp mới tự động bắt đầu sau {intermissionLeft}s...
          </p>
        </div>
      )}
    </section>
  );
}
