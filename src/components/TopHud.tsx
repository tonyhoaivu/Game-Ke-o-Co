import { Eye, Heart, Timer } from 'lucide-react';
import type { ConnectionStatus, RoundPhase } from '../types/game';
import { formatCompactNumber } from '../utils/gameLogic';

interface TopHudProps {
  roundNumber: number;
  phase: RoundPhase;
  roundTimeLeft: number;
  intermissionLeft: number;
  viewerCount: number;
  totalLikes: number;
  connectionStatus: ConnectionStatus;
  isSimulating: boolean;
}

export function TopHud({
  roundNumber,
  phase,
  roundTimeLeft,
  intermissionLeft,
  viewerCount,
  totalLikes,
  connectionStatus,
  isSimulating,
}: TopHudProps) {
  const isLiveActive = connectionStatus === 'connected' || isSimulating;
  const displaySeconds = phase === 'playing' ? roundTimeLeft : intermissionLeft;
  const isUrgent = phase === 'playing' && roundTimeLeft <= 10;

  return (
    <header className="w-full px-3.5 py-2.5 bg-[#10141F]/95 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
      <div className="flex items-center gap-2 min-w-0">
        <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-red-600 text-white shrink-0">
          {isLiveActive && (
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
          )}
          <span className="font-display font-extrabold text-[11px] tracking-wider leading-none">
            LIVE
          </span>
        </div>

        <span className="text-xs font-medium text-slate-400 whitespace-nowrap">
          Hiệp {roundNumber}
        </span>
      </div>

      <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-slate-200">
        <div
          className="flex items-center gap-1 whitespace-nowrap"
          title="Số người đang xem"
        >
          <Eye className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span>{formatCompactNumber(viewerCount)}</span>
        </div>

        <span className="text-slate-600" aria-hidden="true">
          ·
        </span>

        <div
          className="flex items-center gap-1 whitespace-nowrap"
          title="Tổng lượt thả tim"
        >
          <Heart className="w-3.5 h-3.5 text-[#ff4d79] fill-[#ff4d79] shrink-0" />
          <span>{formatCompactNumber(totalLikes)}</span>
        </div>
      </div>

      <div
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-mono tabular-nums text-xs font-bold whitespace-nowrap shrink-0 ${
          phase === 'round_end'
            ? 'bg-amber-500/15 border-amber-400/40 text-amber-300'
            : isUrgent
              ? 'bg-red-500/15 border-red-400/40 text-red-300'
              : 'bg-white/5 border-white/10 text-white'
        }`}
        aria-label={
          phase === 'playing'
            ? `Thời gian còn lại ${displaySeconds} giây`
            : `Hiệp mới sau ${displaySeconds} giây`
        }
      >
        <Timer className="w-3.5 h-3.5 shrink-0" />
        <span>
          {phase === 'playing' ? `${displaySeconds}s` : `Mới ${displaySeconds}s`}
        </span>
      </div>
    </header>
  );
}
