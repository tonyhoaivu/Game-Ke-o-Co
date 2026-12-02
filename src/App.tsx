import { useState } from 'react';
import {
  Maximize2,
  Minimize2,
  Play,
  Radio,
  SlidersHorizontal,
  Square,
  X,
} from 'lucide-react';
import { FloatingParticles } from './components/FloatingParticles';
import { GiftLeaderboard } from './components/GiftLeaderboard';
import { HostControlPanel } from './components/HostControlPanel';
import { LiveChatFeed } from './components/LiveChatFeed';
import { TopHud } from './components/TopHud';
import { TugOfWarStage } from './components/TugOfWarStage';
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion';
import { useTugOfWarGame } from './hooks/useTugOfWarGame';

export default function App() {
  const prefersReducedMotion = usePrefersReducedMotion();
  const game = useTugOfWarGame(prefersReducedMotion);

  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [broadcastMode, setBroadcastMode] = useState(false);

  const isConnected = game.tiktokStatus.status === 'connected';

  return (
    <div className="min-h-[100dvh] w-full bg-[#090B10] text-slate-100">
      <div
        className={`mx-auto w-full transition-all duration-200 ${
          broadcastMode
            ? 'max-w-[430px] lg:py-4'
            : 'lg:max-w-6xl lg:px-6 lg:py-5 lg:grid lg:grid-cols-[420px_1fr] lg:gap-6 lg:items-start'
        }`}
      >
        {/* Vertical 9:16 TikTok Live Stage */}
        <main
          className={`relative flex flex-col bg-[#090B10] overflow-hidden ${
            broadcastMode
              ? 'h-[100dvh] lg:h-[min(860px,calc(100dvh-2rem))] lg:rounded-3xl lg:border lg:border-white/15'
              : 'h-[100dvh] lg:h-[min(860px,calc(100dvh-2.5rem))] lg:rounded-3xl lg:border lg:border-white/15'
          }`}
        >
          <FloatingParticles
            particles={game.particles}
            reducedMotion={prefersReducedMotion}
          />

          <TopHud
            roundNumber={game.roundNumber}
            phase={game.phase}
            roundTimeLeft={game.roundTimeLeft}
            intermissionLeft={game.intermissionLeft}
            viewerCount={game.viewerCount}
            totalLikes={game.totalLikes}
            connectionStatus={game.tiktokStatus.status}
            isSimulating={game.isSimulating}
          />

          <TugOfWarStage
            ropePosition={game.ropePosition}
            blueForce={game.blueForce}
            pinkForce={game.pinkForce}
            blueCount={game.blueCount}
            pinkCount={game.pinkCount}
            blueWins={game.blueWins}
            pinkWins={game.pinkWins}
            phase={game.phase}
            intermissionLeft={game.intermissionLeft}
            winnerInfo={game.winnerInfo}
            bigGiftBanner={game.bigGiftBanner}
          />

          <GiftLeaderboard topGifters={game.topGifters} />

          <LiveChatFeed messages={game.chatMessages} />

          {/* Mobile Thumb-Zone Control Bar (hidden in broadcast mode) */}
          {!broadcastMode && (
            <div className="lg:hidden px-3 py-2 bg-[#10141F]/95 border-t border-white/10 flex items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setMobileSheetOpen(true)}
                className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#161D2E] hover:bg-[#1D263B] border border-white/10 flex items-center justify-center gap-2 text-xs font-semibold text-white transition-colors whitespace-nowrap"
              >
                <Radio
                  className={`w-4 h-4 shrink-0 ${
                    isConnected ? 'text-emerald-400' : 'text-[#2fd8e6]'
                  }`}
                />
                <span className="truncate">
                  {isConnected && game.tiktokStatus.username
                    ? `@${game.tiktokStatus.username}`
                    : 'Kết nối TikTok'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => game.setIsSimulating((prev) => !prev)}
                aria-pressed={game.isSimulating}
                className={`min-h-[44px] px-3.5 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  game.isSimulating
                    ? 'bg-[#ff4d79] text-white'
                    : 'bg-white/10 text-slate-200'
                }`}
              >
                {game.isSimulating ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>Tắt mô phỏng</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Mô phỏng</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setBroadcastMode(true)}
                className="min-h-[44px] min-w-[44px] rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-300 hover:text-white transition-colors shrink-0"
                title="Chế độ quay màn hình sạch"
                aria-label="Bật chế độ quay màn hình sạch"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Subtle Exit Broadcast Mode Button */}
          {broadcastMode && (
            <button
              type="button"
              onClick={() => setBroadcastMode(false)}
              className="absolute bottom-3 right-3 z-40 min-h-[44px] min-w-[44px] px-3 rounded-xl bg-[#10141F]/85 backdrop-blur-md border border-white/15 text-xs font-medium text-slate-200 flex items-center gap-1.5 hover:bg-[#192033] transition-colors"
              aria-label="Thoát chế độ quay màn hình"
            >
              <Minimize2 className="w-4 h-4" />
              <span>Điều khiển</span>
            </button>
          )}
        </main>

        {/* Desktop Studio Control Column */}
        {!broadcastMode && (
          <aside className="hidden lg:block space-y-4">
            <div className="flex items-center justify-between gap-4 pb-2 border-b border-white/10">
              <div>
                <h1 className="font-display font-extrabold text-2xl tracking-tight text-white">
                  Kéo Co Live
                </h1>
                <p className="text-xs text-slate-400">
                  Bảng điều khiển host & mô phỏng tương tác TikTok Live
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBroadcastMode(true)}
                className="min-h-[44px] px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Maximize2 className="w-4 h-4" />
                <span>Chế độ quay dọc</span>
              </button>
            </div>

            <HostControlPanel
              tiktokStatus={game.tiktokStatus}
              isSimulating={game.isSimulating}
              isMuted={game.isMuted}
              backendUrl={game.backendUrl}
              backendConnected={game.backendConnected}
              isVercelMissingBackend={game.isVercelMissingBackend}
              onUpdateBackendUrl={game.updateBackendUrl}
              onConnect={game.connectTikTok}
              onDisconnect={game.disconnectTikTok}
              onToggleSimulating={() => game.setIsSimulating((prev) => !prev)}
              onToggleMuted={game.toggleMuted}
              onTestPull={game.triggerTestPull}
              onTestBigGift={game.triggerTestBigGift}
              onNextRound={() => game.startNextRound(true)}
              onResetMatch={game.resetMatch}
            />
          </aside>
        )}
      </div>

      {/* Mobile Bottom Sheet for Host Controls */}
      {mobileSheetOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end"
          role="dialog"
          aria-modal="true"
          aria-label="Cài đặt phòng Live"
        >
          <div className="w-full max-h-[88dvh] overflow-y-auto rounded-t-3xl bg-[#0D111A] border-t border-white/15 p-4 pb-6 space-y-4">
            <div className="w-10 h-1.5 bg-slate-700 rounded-full mx-auto" />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#2fd8e6]" />
                <h2 className="font-display font-bold text-base text-white">
                  Điều khiển Kéo Co Live
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                className="min-h-[44px] min-w-[44px] rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-300"
                aria-label="Đóng bảng điều khiển"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <HostControlPanel
              tiktokStatus={game.tiktokStatus}
              isSimulating={game.isSimulating}
              isMuted={game.isMuted}
              backendUrl={game.backendUrl}
              backendConnected={game.backendConnected}
              isVercelMissingBackend={game.isVercelMissingBackend}
              onUpdateBackendUrl={game.updateBackendUrl}
              onConnect={game.connectTikTok}
              onDisconnect={game.disconnectTikTok}
              onToggleSimulating={() => game.setIsSimulating((prev) => !prev)}
              onToggleMuted={game.toggleMuted}
              onTestPull={game.triggerTestPull}
              onTestBigGift={game.triggerTestBigGift}
              onNextRound={() => game.startNextRound(true)}
              onResetMatch={game.resetMatch}
            />
          </div>
        </div>
      )}
    </div>
  );
}
