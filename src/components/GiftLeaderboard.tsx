import { Crown } from 'lucide-react';
import type { TopGifter } from '../types/game';
import { formatCompactNumber } from '../utils/gameLogic';
import { ViewerAvatar } from './ViewerAvatar';

interface GiftLeaderboardProps {
  topGifters: TopGifter[];
}

export function GiftLeaderboard({ topGifters }: GiftLeaderboardProps) {
  return (
    <section
      className="px-3.5 py-2.5 bg-[#0C1019] border-b border-white/10 shrink-0"
      aria-label="Top tặng quà"
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5">
          <Crown className="w-4 h-4 text-amber-400 shrink-0" />
          <h2 className="font-display font-bold text-xs tracking-wide text-slate-100">
            Top tặng quà
          </h2>
        </div>
        <span className="text-[11px] text-slate-400 font-mono tabular-nums">
          5 hạng đầu
        </span>
      </div>

      {topGifters.length === 0 ? (
        <p className="text-xs text-slate-500 py-2">
          Chưa có quà tặng nào. Người tặng nhiều xu nhất sẽ xuất hiện tại đây.
        </p>
      ) : (
        <ol className="space-y-1.5">
          {topGifters.map((gifter, index) => (
            <li
              key={gifter.userId}
              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#131926] border border-white/5"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-4 text-center font-mono tabular-nums text-xs font-bold shrink-0 ${
                    index === 0
                      ? 'text-amber-300'
                      : index === 1
                        ? 'text-slate-200'
                        : index === 2
                          ? 'text-amber-600'
                          : 'text-slate-500'
                  }`}
                >
                  {index + 1}
                </span>

                <ViewerAvatar
                  src={gifter.avatar}
                  name={gifter.displayName}
                  team={gifter.team}
                  size="sm"
                />

                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-100 truncate">
                    {gifter.displayName}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-xs font-mono tabular-nums shrink-0">
                <span
                  className={
                    gifter.team === 'blue' ? 'text-[#2fd8e6]' : 'text-[#ff4d79]'
                  }
                >
                  {gifter.team === 'blue' ? 'Xanh' : 'Hồng'}
                </span>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="font-bold text-amber-300">
                  {formatCompactNumber(gifter.totalCoins)} xu
                </span>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
