import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Play,
  Power,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import type { TeamId, TikTokStatusState } from '../types/game';

interface HostControlPanelProps {
  tiktokStatus: TikTokStatusState;
  isSimulating: boolean;
  isMuted: boolean;
  backendUrl: string;
  backendConnected: boolean;
  isVercelMissingBackend: boolean;
  onUpdateBackendUrl: (url: string) => void;
  onConnect: (username: string) => void;
  onDisconnect: () => void;
  onToggleSimulating: () => void;
  onToggleMuted: () => void;
  onTestPull: (team: TeamId, force?: number) => void;
  onTestBigGift: () => void;
  onNextRound: () => void;
  onResetMatch: () => void;
}

export function HostControlPanel({
  tiktokStatus,
  isSimulating,
  isMuted,
  backendUrl,
  backendConnected,
  isVercelMissingBackend,
  onUpdateBackendUrl,
  onConnect,
  onDisconnect,
  onToggleSimulating,
  onToggleMuted,
  onTestPull,
  onTestBigGift,
  onNextRound,
  onResetMatch,
}: HostControlPanelProps) {
  const [usernameInput, setUsernameInput] = useState('');
  const [showBackendConfig, setShowBackendConfig] = useState(isVercelMissingBackend);
  const [backendDraft, setBackendDraft] = useState(backendUrl);

  const isConnected = tiktokStatus.status === 'connected';
  const isConnecting = tiktokStatus.status === 'connecting';
  const isRetrying = tiktokStatus.status === 'retrying';
  const isActiveConnection = isConnected || isConnecting || isRetrying;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isActiveConnection) {
      onDisconnect();
    } else {
      onConnect(usernameInput);
    }
  };

  return (
    <div className="space-y-4">
      {/* TikTok Live Connection Form */}
      <div className="rounded-2xl bg-[#111622] border border-white/10 p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="font-display font-bold text-base text-white">
            Kết nối TikTok Live
          </h2>
          <button
            type="button"
            onClick={onToggleMuted}
            className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center gap-1.5 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
            aria-label={isMuted ? 'Bật âm thanh hiệu ứng' : 'Tắt âm thanh hiệu ứng'}
          >
            {isMuted ? (
              <>
                <VolumeX className="w-4 h-4 text-slate-400" />
                <span>Tắt tiếng</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4 text-[#2fd8e6]" />
                <span>Có tiếng</span>
              </>
            )}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-2.5">
          <label htmlFor="tiktok-username" className="block text-xs text-slate-400">
            Nhập @username của host đang phát trực tiếp
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              id="tiktok-username"
              type="text"
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              disabled={isActiveConnection}
              placeholder="Ví dụ: @ten_kenh_tiktok"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#090B10] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#2fd8e6] disabled:opacity-60"
            />
            <button
              type="submit"
              className={`min-h-[44px] px-5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                isActiveConnection
                  ? 'bg-red-600 hover:bg-red-500 text-white'
                  : 'bg-[#2fd8e6] hover:bg-[#24c5d3] text-[#090B10]'
              }`}
            >
              {isConnecting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Hủy kết nối</span>
                </>
              ) : isActiveConnection ? (
                <>
                  <Power className="w-4 h-4" />
                  <span>Ngắt kết nối</span>
                </>
              ) : (
                <span>Kết nối</span>
              )}
            </button>
          </div>
        </form>

        {/* Connection Status Box */}
        <div
          role="status"
          aria-live="polite"
          className={`mt-3 px-3 py-2.5 rounded-xl border text-xs flex items-start gap-2 ${
            tiktokStatus.status === 'connected'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : tiktokStatus.status === 'error'
                ? 'bg-red-500/10 border-red-500/30 text-red-300'
                : tiktokStatus.status === 'retrying'
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                  : tiktokStatus.status === 'connecting'
                    ? 'bg-[#2fd8e6]/10 border-[#2fd8e6]/30 text-[#2fd8e6]'
                    : 'bg-white/5 border-white/10 text-slate-300'
          }`}
        >
          {tiktokStatus.status === 'connected' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : tiktokStatus.status === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          ) : tiktokStatus.status === 'retrying' ? (
            <RefreshCw className="w-4 h-4 shrink-0 mt-0.5 animate-spin" />
          ) : tiktokStatus.status === 'connecting' ? (
            <Loader2 className="w-4 h-4 shrink-0 mt-0.5 animate-spin" />
          ) : (
            <WifiOff className="w-4 h-4 shrink-0 mt-0.5 text-slate-400" />
          )}
          <span className="leading-relaxed">{tiktokStatus.message}</span>
        </div>

        {/* Backend URL Configuration */}
        <div className="mt-3 pt-3 border-t border-white/10">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-slate-400">
              Máy chủ Backend:{' '}
              <span
                className={
                  backendConnected ? 'text-emerald-400 font-medium' : 'text-amber-300 font-medium'
                }
              >
                {backendConnected
                  ? 'Đã sẵn sàng'
                  : isVercelMissingBackend
                    ? 'Chưa cấu hình'
                    : 'Đang chờ kết nối'}
              </span>
            </span>
            <button
              type="button"
              onClick={() => setShowBackendConfig((prev) => !prev)}
              className="text-xs font-medium text-[#2fd8e6] hover:underline py-1"
            >
              {showBackendConfig ? 'Ẩn cấu hình' : 'Đổi URL Backend'}
            </button>
          </div>

          {showBackendConfig && (
            <div className="mt-2 space-y-2">
              <div className="flex gap-2">
                <input
                  type="url"
                  value={backendDraft}
                  onChange={(e) => setBackendDraft(e.target.value)}
                  placeholder="https://keo-co-server.onrender.com"
                  className="flex-1 min-h-[44px] px-3 rounded-xl bg-[#090B10] border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#2fd8e6]"
                />
                <button
                  type="button"
                  onClick={() => onUpdateBackendUrl(backendDraft)}
                  className="min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white whitespace-nowrap shrink-0"
                >
                  Lưu URL
                </button>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Deploy thư mục <span className="text-slate-200 font-mono">server</span> lên Render hoặc Railway, bật{' '}
                <span className="text-slate-200 font-mono">CORS_ORIGIN</span> đúng domain hiện tại rồi dán URL backend vào đây (hoặc đặt biến <span className="text-slate-200 font-mono">VITE_SERVER_URL</span> trên Vercel).
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Simulator & Quick Test Controls */}
      <div className="rounded-2xl bg-[#111622] border border-white/10 p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-sm text-white">
              Khán giả mô phỏng
            </h3>
            <p className="text-xs text-slate-400">
              Thử nghiệm bình luận, thả tim và quà tặng khi chưa live.
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleSimulating}
            aria-pressed={isSimulating}
            className={`min-h-[44px] px-4 rounded-xl font-semibold text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              isSimulating
                ? 'bg-[#ff4d79] hover:bg-[#eb3d68] text-white'
                : 'bg-white/10 hover:bg-white/15 text-white'
            }`}
          >
            {isSimulating ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Đang bật · Tắt</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Bật mô phỏng</span>
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
          <button
            type="button"
            onClick={() => onTestPull('blue', 6)}
            className="min-h-[44px] px-3 rounded-xl bg-[#2fd8e6]/15 hover:bg-[#2fd8e6]/25 border border-[#2fd8e6]/35 text-[#2fd8e6] text-xs font-semibold transition-colors whitespace-nowrap"
          >
            + Kéo Xanh
          </button>
          <button
            type="button"
            onClick={() => onTestPull('pink', 6)}
            className="min-h-[44px] px-3 rounded-xl bg-[#ff4d79]/15 hover:bg-[#ff4d79]/25 border border-[#ff4d79]/35 text-[#ff4d79] text-xs font-semibold transition-colors whitespace-nowrap"
          >
            + Kéo Hồng
          </button>
          <button
            type="button"
            onClick={onTestBigGift}
            className="min-h-[44px] px-3 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/35 text-amber-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Thử quà lớn</span>
          </button>
          <button
            type="button"
            onClick={() => onNextRound()}
            className="min-h-[44px] px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Hiệp mới</span>
          </button>
          <button
            type="button"
            onClick={onResetMatch}
            className="col-span-2 sm:col-span-2 min-h-[44px] px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Đặt lại toàn bộ điểm & đội</span>
          </button>
        </div>
      </div>

      {/* Game Rules Summary */}
      <div className="rounded-2xl bg-[#111622] border border-white/10 p-4">
        <h3 className="font-display font-bold text-sm text-white mb-2">
          Luật chơi nhanh
        </h3>
        <ul className="space-y-1.5 text-xs text-slate-300 leading-relaxed">
          <li>
            • Bình luận <span className="text-[#2fd8e6] font-semibold">xanh</span> hoặc{' '}
            <span className="text-[#ff4d79] font-semibold">hồng</span> để chọn đội (chưa chọn sẽ chia ngẫu nhiên).
          </li>
          <li>• Mỗi bình luận: +1.2 lực · Mỗi lượt thả tim: +0.8 lực/tim.</li>
          <li>• Quà tặng: xu × 0.5 lực (tối thiểu 3 lực; streak tính khi kết thúc).</li>
          <li>• Mỗi 1 lực kéo dây dịch 0.6%. Chạm 92% (Xanh) hoặc 8% (Hồng) thắng ngay, hết 60s đội hơn thắng.</li>
        </ul>
      </div>
    </div>
  );
}
