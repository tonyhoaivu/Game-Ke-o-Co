import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type {
  BigGiftBannerData,
  ChatMessageItem,
  FloatingParticle,
  IncomingChatEvent,
  IncomingGiftEvent,
  IncomingLikeEvent,
  IncomingMemberEvent,
  RoundPhase,
  RoundWinnerInfo,
  TeamId,
  TikTokStatusState,
  TopGifter,
} from '../types/game';
import {
  BIG_GIFT_COIN_THRESHOLD,
  COMMENT_FORCE,
  FORCE_TO_PERCENT,
  INTERMISSION_SECONDS,
  LIKE_FORCE_PER_HEART,
  ROUND_DURATION_SECONDS,
  ROPE_START,
  ROPE_WIN_BLUE,
  ROPE_WIN_PINK,
  calculateGiftForce,
  detectTeamFromComment,
  getGiftEmoji,
} from '../utils/gameLogic';
import {
  createSimulatedChat,
  createSimulatedGift,
  createSimulatedLike,
} from '../utils/simulator';
import { soundFx } from '../utils/soundFx';

const MAX_CHAT_LINES = 40;
const MAX_PARTICLES = 28;

export function useTugOfWarGame(prefersReducedMotion: boolean) {
  const [roundNumber, setRoundNumber] = useState(1);
  const [phase, setPhase] = useState<RoundPhase>('playing');
  const [roundTimeLeft, setRoundTimeLeft] = useState(ROUND_DURATION_SECONDS);
  const [intermissionLeft, setIntermissionLeft] = useState(INTERMISSION_SECONDS);

  const [ropePosition, setRopePosition] = useState(ROPE_START);
  const [blueForce, setBlueForce] = useState(0);
  const [pinkForce, setPinkForce] = useState(0);
  const [blueCount, setBlueCount] = useState(0);
  const [pinkCount, setPinkCount] = useState(0);
  const [blueWins, setBlueWins] = useState(0);
  const [pinkWins, setPinkWins] = useState(0);

  const [viewerCount, setViewerCount] = useState(0);
  const [totalLikes, setTotalLikes] = useState(0);
  const [chatMessages, setChatMessages] = useState<ChatMessageItem[]>([]);
  const [topGifters, setTopGifters] = useState<TopGifter[]>([]);
  const [bigGiftBanner, setBigGiftBanner] = useState<BigGiftBannerData | null>(null);
  const [particles, setParticles] = useState<FloatingParticle[]>([]);
  const [winnerInfo, setWinnerInfo] = useState<RoundWinnerInfo | null>(null);

  const [isSimulating, setIsSimulating] = useState(false);
  const [isMuted, setIsMuted] = useState(true);

  const [backendUrl, setBackendUrl] = useState<string>(() => {
    return (import.meta.env.VITE_SERVER_URL || '').trim().replace(/\/+$/, '');
  });
  const [backendConnected, setBackendConnected] = useState(false);

  const isVercelMissingBackend =
    typeof window !== 'undefined' &&
    window.location.hostname.endsWith('.vercel.app') &&
    !backendUrl;

  const [tiktokStatus, setTiktokStatus] = useState<TikTokStatusState>(() => {
    const envUrl = (import.meta.env.VITE_SERVER_URL || '').trim();
    const isVercel =
      typeof window !== 'undefined' && window.location.hostname.endsWith('.vercel.app');
    if (isVercel && !envUrl) {
      return {
        status: 'error',
        message:
          'Vercel chưa có địa chỉ Backend (VITE_SERVER_URL). Hãy deploy thư mục server lên Render/Railway rồi dán URL vào ô Địa chỉ Backend bên dưới hoặc đặt VITE_SERVER_URL trên Vercel.',
      };
    }
    return {
      status: 'idle',
      message: 'Chưa kết nối phòng TikTok Live.',
    };
  });

  // Mutable refs for atomic event processing without stale closures
  const socketRef = useRef<Socket | null>(null);
  const pendingConnectRef = useRef<string | null>(null);
  const phaseRef = useRef<RoundPhase>('playing');
  const ropeRef = useRef<number>(ROPE_START);
  const blueForceRef = useRef<number>(0);
  const pinkForceRef = useRef<number>(0);
  const userTeamsRef = useRef<Map<string, TeamId>>(new Map());
  const giftersMapRef = useRef<Map<string, TopGifter>>(new Map());
  const bigGiftTimerRef = useRef<number | null>(null);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const syncTeamCounts = useCallback(() => {
    let blues = 0;
    let pinks = 0;
    userTeamsRef.current.forEach((team) => {
      if (team === 'blue') blues += 1;
      else pinks += 1;
    });
    setBlueCount(blues);
    setPinkCount(pinks);
  }, []);

  const assignOrResolveTeam = useCallback(
    (userId: string, requestedTeam?: TeamId | null): TeamId => {
      const existing = userTeamsRef.current.get(userId);
      if (requestedTeam) {
        if (existing !== requestedTeam) {
          userTeamsRef.current.set(userId, requestedTeam);
          syncTeamCounts();
        }
        return requestedTeam;
      }
      if (existing) {
        return existing;
      }
      const randomTeam: TeamId = Math.random() < 0.5 ? 'blue' : 'pink';
      userTeamsRef.current.set(userId, randomTeam);
      syncTeamCounts();
      return randomTeam;
    },
    [syncTeamCounts]
  );

  const spawnParticle = useCallback(
    (kind: 'heart' | 'gift', emoji: string, team: TeamId) => {
      if (prefersReducedMotion) return;
      const id = `pt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const baseLeft = team === 'blue' ? 12 + Math.random() * 28 : 60 + Math.random() * 28;
      const driftX = Math.round((Math.random() - 0.5) * 34);

      setParticles((prev) => {
        const next = [...prev, { id, kind, emoji, team, leftPercent: baseLeft, driftX }];
        return next.length > MAX_PARTICLES ? next.slice(next.length - MAX_PARTICLES) : next;
      });

      window.setTimeout(() => {
        setParticles((prev) => prev.filter((p) => p.id !== id));
      }, 1900);
    },
    [prefersReducedMotion]
  );

  const finishRound = useCallback(
    (winner: TeamId | 'draw', reason: 'knockout' | 'timeout', finalRope: number) => {
      if (phaseRef.current !== 'playing') return;
      phaseRef.current = 'round_end';
      setPhase('round_end');
      setIntermissionLeft(INTERMISSION_SECONDS);
      setWinnerInfo({
        winner,
        blueForce: blueForceRef.current,
        pinkForce: pinkForceRef.current,
        finalRope,
        reason,
      });

      if (winner === 'blue') {
        setBlueWins((prev) => prev + 1);
      } else if (winner === 'pink') {
        setPinkWins((prev) => prev + 1);
      }
      soundFx.playVictory();
    },
    []
  );

  const applyPullForce = useCallback(
    (team: TeamId, force: number) => {
      if (phaseRef.current !== 'playing' || force <= 0) return;

      if (team === 'blue') {
        blueForceRef.current = Number((blueForceRef.current + force).toFixed(2));
        setBlueForce(blueForceRef.current);
      } else {
        pinkForceRef.current = Number((pinkForceRef.current + force).toFixed(2));
        setPinkForce(pinkForceRef.current);
      }

      const deltaPercent = force * FORCE_TO_PERCENT;
      const nextRopeRaw =
        team === 'blue' ? ropeRef.current + deltaPercent : ropeRef.current - deltaPercent;
      const clampedRope = Math.max(ROPE_WIN_PINK, Math.min(ROPE_WIN_BLUE, nextRopeRaw));

      ropeRef.current = clampedRope;
      setRopePosition(clampedRope);

      if (clampedRope >= ROPE_WIN_BLUE) {
        finishRound('blue', 'knockout', ROPE_WIN_BLUE);
      } else if (clampedRope <= ROPE_WIN_PINK) {
        finishRound('pink', 'knockout', ROPE_WIN_PINK);
      }
    },
    [finishRound]
  );

  const pushChatMessage = useCallback((item: ChatMessageItem) => {
    setChatMessages((prev) => {
      const next = [...prev, item];
      return next.length > MAX_CHAT_LINES ? next.slice(next.length - MAX_CHAT_LINES) : next;
    });
  }, []);

  const showBigGiftBanner = useCallback((banner: BigGiftBannerData) => {
    setBigGiftBanner(banner);
    if (bigGiftTimerRef.current) {
      window.clearTimeout(bigGiftTimerRef.current);
    }
    bigGiftTimerRef.current = window.setTimeout(() => {
      setBigGiftBanner(null);
      bigGiftTimerRef.current = null;
    }, 3800);
  }, []);

  const handleChatEvent = useCallback(
    (payload: IncomingChatEvent) => {
      const requested = detectTeamFromComment(payload.content);
      const team = assignOrResolveTeam(payload.userId, requested);

      pushChatMessage({
        id: payload.id,
        userId: payload.userId,
        displayName: payload.displayName,
        uniqueId: payload.uniqueId,
        avatar: payload.avatar,
        content: payload.content,
        team,
        timestamp: Date.now(),
      });

      applyPullForce(team, COMMENT_FORCE);
    },
    [applyPullForce, assignOrResolveTeam, pushChatMessage]
  );

  const handleLikeEvent = useCallback(
    (payload: IncomingLikeEvent) => {
      const team = assignOrResolveTeam(payload.userId, null);
      const count = Math.max(1, payload.likeCount);

      setTotalLikes((prev) => prev + count);
      applyPullForce(team, count * LIKE_FORCE_PER_HEART);

      const particleBurst = Math.min(3, Math.ceil(count / 4));
      for (let i = 0; i < particleBurst; i += 1) {
        spawnParticle('heart', team === 'blue' ? '🩵' : '🩷', team);
      }
    },
    [applyPullForce, assignOrResolveTeam, spawnParticle]
  );

  const handleGiftEvent = useCallback(
    (payload: IncomingGiftEvent) => {
      // Bảo vệ 2 lớp: chỉ tính lực khi không phải streak hoặc streak đã kết thúc
      if (payload.isStreak && !payload.repeatEnd) return;

      const team = assignOrResolveTeam(payload.userId, null);
      const repeatCount = Math.max(1, payload.repeatCount);
      const unitCoins = Math.max(1, payload.coins);
      const totalCoins = unitCoins * repeatCount;
      const force = calculateGiftForce(unitCoins, repeatCount);
      const emoji = getGiftEmoji(payload.giftName, totalCoins);

      // Update Top 5 gifters
      const prevGifter = giftersMapRef.current.get(payload.userId);
      const updatedGifter: TopGifter = {
        userId: payload.userId,
        displayName: payload.displayName,
        uniqueId: payload.uniqueId,
        avatar: payload.avatar || prevGifter?.avatar || '',
        totalCoins: (prevGifter?.totalCoins ?? 0) + totalCoins,
        giftCount: (prevGifter?.giftCount ?? 0) + repeatCount,
        lastGiftName: payload.giftName,
        team,
      };
      giftersMapRef.current.set(payload.userId, updatedGifter);

      const sortedTop = Array.from(giftersMapRef.current.values())
        .sort((a, b) => b.totalCoins - a.totalCoins)
        .slice(0, 5);
      setTopGifters(sortedTop);

      // Log into chat feed for visibility
      pushChatMessage({
        id: payload.id,
        userId: payload.userId,
        displayName: payload.displayName,
        uniqueId: payload.uniqueId,
        avatar: payload.avatar,
        content: `Tặng ${payload.giftName}${repeatCount > 1 ? ` x${repeatCount}` : ''} (+${force.toFixed(1)} lực)`,
        team,
        timestamp: Date.now(),
        isSystem: true,
      });

      const isBigGift = totalCoins >= BIG_GIFT_COIN_THRESHOLD;
      if (isBigGift) {
        showBigGiftBanner({
          id: payload.id,
          displayName: payload.displayName,
          giftName: payload.giftName,
          emoji,
          coins: totalCoins,
          repeatCount,
          team,
        });
      }

      soundFx.playGift(isBigGift);

      const burst = isBigGift ? 5 : 2;
      for (let i = 0; i < burst; i += 1) {
        spawnParticle('gift', emoji, team);
      }

      applyPullForce(team, force);
    },
    [applyPullForce, assignOrResolveTeam, pushChatMessage, showBigGiftBanner, spawnParticle]
  );

  const handleMemberEvent = useCallback(
    (payload: IncomingMemberEvent) => {
      if (typeof payload.memberCount === 'number' && payload.memberCount > 0) {
        setViewerCount((prev) => Math.max(prev, payload.memberCount!));
      }
      // Welcome quietly only if chat is light so it doesn't drown comments
      if (chatMessages.length < 8) {
        const existingTeam = userTeamsRef.current.get(payload.userId);
        if (existingTeam) {
          pushChatMessage({
            id: payload.id,
            userId: payload.userId,
            displayName: payload.displayName,
            uniqueId: payload.uniqueId,
            avatar: payload.avatar,
            content: 'đã vào phòng live',
            team: existingTeam,
            timestamp: Date.now(),
            isSystem: true,
          });
        }
      }
    },
    [chatMessages.length, pushChatMessage]
  );

  // Start next round automatically
  const startNextRound = useCallback((incrementRound = true) => {
    phaseRef.current = 'playing';
    ropeRef.current = ROPE_START;
    blueForceRef.current = 0;
    pinkForceRef.current = 0;

    setPhase('playing');
    setRopePosition(ROPE_START);
    setBlueForce(0);
    setPinkForce(0);
    setRoundTimeLeft(ROUND_DURATION_SECONDS);
    setIntermissionLeft(INTERMISSION_SECONDS);
    setWinnerInfo(null);
    if (incrementRound) {
      setRoundNumber((prev) => prev + 1);
    }
  }, []);

  const resetMatch = useCallback(() => {
    userTeamsRef.current.clear();
    giftersMapRef.current.clear();
    setBlueCount(0);
    setPinkCount(0);
    setBlueWins(0);
    setPinkWins(0);
    setTotalLikes(0);
    setTopGifters([]);
    setChatMessages([]);
    setBigGiftBanner(null);
    setRoundNumber(1);
    startNextRound(false);
  }, [startNextRound]);

  // Round & intermission 1s clock
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (phaseRef.current === 'playing') {
        setRoundTimeLeft((prev) => {
          if (prev <= 1) {
            const rope = ropeRef.current;
            const winner: TeamId | 'draw' =
              rope > ROPE_START ? 'blue' : rope < ROPE_START ? 'pink' : 'draw';
            finishRound(winner, 'timeout', rope);
            return 0;
          }
          return prev - 1;
        });
      } else {
        setIntermissionLeft((prev) => {
          if (prev <= 1) {
            startNextRound(true);
            return INTERMISSION_SECONDS;
          }
          return prev - 1;
        });
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [finishRound, startNextRound]);

  // Socket.IO connection lifecycle
  useEffect(() => {
    if (isVercelMissingBackend) {
      setBackendConnected(false);
      socketRef.current = null;
      return;
    }

    const socket = io(backendUrl || undefined, {
      transports: ['polling', 'websocket'],
      timeout: 20000,
      reconnection: true,
      reconnectionDelay: 2000,
      reconnectionDelayMax: 6000,
      autoConnect: true,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setBackendConnected(true);
      if (pendingConnectRef.current) {
        const queuedUsername = pendingConnectRef.current;
        pendingConnectRef.current = null;
        socket.emit('tiktok:connect', { username: queuedUsername });
      } else {
        setTiktokStatus((prev) =>
          prev.status === 'error'
            ? { status: 'idle', message: 'Đã kết nối máy chủ backend. Sẵn sàng nhập @username.' }
            : prev
        );
      }
    });

    socket.on('disconnect', () => {
      setBackendConnected(false);
    });

    socket.on('connect_error', (err) => {
      setBackendConnected(false);
      const target = backendUrl || window.location.origin;
      const errMsg = err?.message || '';
      const isCorsLikely = errMsg.toLowerCase().includes('cors');
      setTiktokStatus((prev) => {
        if (prev.status === 'idle' && !pendingConnectRef.current) return prev;
        return {
          status: 'error',
          message: isCorsLikely
            ? `Backend (${target}) chặn CORS. Hãy đặt CORS_ORIGIN=${window.location.origin} trên Render/Railway.`
            : `Không thể kết nối tới máy chủ backend (${target}). Kiểm tra backend đã chạy và bật CORS_ORIGIN=${window.location.origin} chưa.`,
        };
      });
    });

    socket.on('tiktok:status', (status: TikTokStatusState) => {
      setTiktokStatus(status);
    });

    socket.on('tiktok:chat', (data: IncomingChatEvent) => {
      handleChatEvent(data);
    });

    socket.on('tiktok:like', (data: IncomingLikeEvent) => {
      handleLikeEvent(data);
    });

    socket.on('tiktok:gift', (data: IncomingGiftEvent) => {
      handleGiftEvent(data);
    });

    socket.on('tiktok:member', (data: IncomingMemberEvent) => {
      handleMemberEvent(data);
    });

    socket.on('tiktok:roomUser', (data: { viewerCount: number }) => {
      if (typeof data?.viewerCount === 'number') {
        setViewerCount(Math.max(0, data.viewerCount));
      }
    });

    socket.on('tiktok:streamEnd', () => {
      // Status already emitted by server; no extra action needed
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
      setBackendConnected(false);
    };
  }, [
    backendUrl,
    handleChatEvent,
    handleGiftEvent,
    handleLikeEvent,
    handleMemberEvent,
    isVercelMissingBackend,
  ]);

  // Simulated audience loop
  useEffect(() => {
    if (!isSimulating) return;

    setViewerCount((prev) => (prev < 42 ? 128 : prev));

    const simInterval = window.setInterval(() => {
      const roll = Math.random();
      if (roll < 0.56) {
        handleChatEvent(createSimulatedChat());
      } else if (roll < 0.86) {
        handleLikeEvent(createSimulatedLike());
      } else {
        handleGiftEvent(createSimulatedGift(Math.random() < 0.25));
      }

      if (Math.random() < 0.3) {
        setViewerCount((prev) => Math.max(35, prev + Math.floor(Math.random() * 7) - 3));
      }
    }, 850);

    return () => window.clearInterval(simInterval);
  }, [handleChatEvent, handleGiftEvent, handleLikeEvent, isSimulating]);

  const updateBackendUrl = useCallback((rawUrl: string) => {
    const cleaned = rawUrl.trim().replace(/\/+$/, '');
    if (!cleaned) {
      setBackendUrl('');
      return;
    }
    if (!/^https?:\/\//i.test(cleaned)) {
      setTiktokStatus({
        status: 'error',
        message: 'Địa chỉ Backend phải bắt đầu bằng https:// hoặc http://',
      });
      return;
    }
    setBackendUrl(cleaned);
    setTiktokStatus({
      status: 'connecting',
      message: `Đang kết nối tới máy chủ backend ${cleaned}...`,
    });
  }, []);

  const connectTikTok = useCallback(
    (username: string) => {
      const trimmed = username.trim();
      if (!trimmed) {
        setTiktokStatus({
          status: 'error',
          message: 'Vui lòng nhập @username của host trước khi kết nối.',
        });
        return;
      }
      if (isVercelMissingBackend) {
        setTiktokStatus({
          status: 'error',
          message:
            'Chưa có địa chỉ Backend. Hãy deploy thư mục server lên Render/Railway rồi dán URL vào ô Địa chỉ Backend bên dưới (hoặc đặt VITE_SERVER_URL trên Vercel).',
        });
        return;
      }
      const cleanName = trimmed.replace(/^@+/, '');
      if (!socketRef.current || !socketRef.current.connected) {
        pendingConnectRef.current = trimmed;
        setTiktokStatus({
          status: 'connecting',
          username: cleanName,
          message: `Đang kết nối máy chủ backend và vào phòng @${cleanName}...`,
        });
        socketRef.current?.connect();
        return;
      }
      pendingConnectRef.current = null;
      setTiktokStatus({
        status: 'connecting',
        username: cleanName,
        message: `Đang kết nối tới phòng live @${cleanName}...`,
      });
      socketRef.current.emit('tiktok:connect', { username: trimmed });
    },
    [isVercelMissingBackend]
  );

  const disconnectTikTok = useCallback(() => {
    pendingConnectRef.current = null;
    socketRef.current?.emit('tiktok:disconnect');
  }, []);

  const toggleMuted = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      soundFx.setMuted(next);
      return next;
    });
  }, []);

  const triggerTestPull = useCallback(
    (team: TeamId, force = 6) => {
      const displayName = team === 'blue' ? 'Khách Đội Xanh' : 'Khách Đội Hồng';
      const userId = `manual_${team}`;
      assignOrResolveTeam(userId, team);
      applyPullForce(team, force);
      spawnParticle('heart', team === 'blue' ? '🩵' : '🩷', team);
      pushChatMessage({
        id: `manual_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        userId,
        displayName,
        uniqueId: team === 'blue' ? 'team.xanh' : 'team.hong',
        avatar: '',
        content: `Kéo thử +${force} lực cho ${team === 'blue' ? 'Đội Xanh' : 'Đội Hồng'}`,
        team,
        timestamp: Date.now(),
        isSystem: true,
      });
    },
    [applyPullForce, assignOrResolveTeam, pushChatMessage, spawnParticle]
  );

  const triggerTestBigGift = useCallback(() => {
    handleGiftEvent(createSimulatedGift(true));
  }, [handleGiftEvent]);

  return {
    roundNumber,
    phase,
    roundTimeLeft,
    intermissionLeft,
    ropePosition,
    blueForce,
    pinkForce,
    blueCount,
    pinkCount,
    blueWins,
    pinkWins,
    viewerCount,
    totalLikes,
    chatMessages,
    topGifters,
    bigGiftBanner,
    particles,
    winnerInfo,
    isSimulating,
    setIsSimulating,
    isMuted,
    toggleMuted,
    backendUrl,
    backendConnected,
    isVercelMissingBackend,
    updateBackendUrl,
    tiktokStatus,
    connectTikTok,
    disconnectTikTok,
    startNextRound,
    resetMatch,
    triggerTestPull,
    triggerTestBigGift,
  };
}
