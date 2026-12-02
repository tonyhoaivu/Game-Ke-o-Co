import {
  ControlEvent,
  ConnectTimeoutError,
  InvalidUniqueIdError,
  SignAPIError,
  SignatureRateLimitError,
  TikTokLiveConnection,
  UserOfflineError,
  WebcastEvent,
  validateAndNormalizeUniqueId,
  type WebcastChatMessage,
  type WebcastGiftMessage,
  type WebcastLikeMessage,
  type WebcastMemberMessage,
  type WebcastRoomUserSeqMessage,
} from 'tiktok-live-connector';
import type { EventEmitter } from 'node:events';
import type { Socket } from 'socket.io';
import type {
  TikTokChatPayload,
  TikTokGiftPayload,
  TikTokLikePayload,
  TikTokMemberPayload,
  TikTokRoomUserPayload,
  TikTokStatusPayload,
} from './types.js';

const RETRY_DELAY_MS = 5000;
const USERNAME_PATTERN = /^[a-zA-Z0-9._]{2,24}$/;

function extractUserInfo(user: any): {
  userId: string;
  displayName: string;
  uniqueId: string;
  avatar: string;
} {
  const uniqueId = String(user?.displayId || user?.uniqueId || user?.id || 'viewer');
  const displayName = String(user?.nickname || uniqueId || 'Người xem');
  const userId = String(user?.id || uniqueId);
  const avatar =
    user?.avatarThumb?.urlList?.[0] ||
    user?.avatarMedium?.urlList?.[0] ||
    user?.avatarLarge?.urlList?.[0] ||
    '';

  return {
    userId,
    displayName,
    uniqueId,
    avatar: typeof avatar === 'string' && avatar.startsWith('http') ? avatar : '',
  };
}

function makeEventId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function normalizeTikTokUsername(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error('EMPTY_USERNAME');
  }
  const normalized = validateAndNormalizeUniqueId(trimmed).replace(/^@+/, '').trim();
  if (!USERNAME_PATTERN.test(normalized)) {
    throw new Error('INVALID_USERNAME');
  }
  return normalized;
}

function translateTikTokError(err: unknown, username: string): {
  message: string;
  shouldRetry: boolean;
} {
  if (err instanceof InvalidUniqueIdError || (err instanceof Error && err.message === 'INVALID_USERNAME')) {
    return {
      message: `Sai @username ("${username}"). Tên tài khoản TikTok không hợp lệ.`,
      shouldRetry: false,
    };
  }
  if (err instanceof Error && err.message === 'EMPTY_USERNAME') {
    return {
      message: 'Vui lòng nhập @username của host trước khi kết nối.',
      shouldRetry: false,
    };
  }
  if (err instanceof UserOfflineError) {
    return {
      message: `Host @${username} hiện không đang phát trực tiếp (Offline).`,
      shouldRetry: false,
    };
  }
  if (err instanceof SignatureRateLimitError) {
    return {
      message: 'Bị giới hạn tần suất kết nối tới TikTok. Vui lòng đợi một lát rồi thử lại.',
      shouldRetry: false,
    };
  }
  if (err instanceof ConnectTimeoutError) {
    return {
      message: `Kết nối tới phòng live @${username} bị quá thời gian. Tự thử lại sau 5 giây...`,
      shouldRetry: true,
    };
  }
  if (err instanceof SignAPIError) {
    const rawMsg = err.message.toLowerCase();
    if (rawMsg.includes('rate') || rawMsg.includes('429')) {
      return {
        message: 'Bị giới hạn tần suất từ máy chủ ký TikTok. Vui lòng thử lại sau.',
        shouldRetry: false,
      };
    }
    return {
      message: `Không thể xác thực phiên kết nối tới @${username}. Tự thử lại sau 5 giây...`,
      shouldRetry: true,
    };
  }

  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  if (msg.includes('offline') || msg.includes('not live') || msg.includes('ended') || msg.includes('status 4')) {
    return {
      message: `Host @${username} hiện không đang phát trực tiếp.`,
      shouldRetry: false,
    };
  }
  if (msg.includes('rate') || msg.includes('429') || msg.includes('too many')) {
    return {
      message: 'Bị giới hạn tần suất từ TikTok. Vui lòng thử lại sau.',
      shouldRetry: false,
    };
  }
  if (msg.includes('not found') || msg.includes('404') || msg.includes('invalid uniqueid')) {
    return {
      message: `Không tìm thấy tài khoản TikTok @${username}. Vui lòng kiểm tra lại.`,
      shouldRetry: false,
    };
  }

  return {
    message: `Lỗi kết nối tới @${username}. Tự thử lại sau 5 giây...`,
    shouldRetry: true,
  };
}

export class ClientTikTokSession {
  private socket: Socket;
  private connection: TikTokLiveConnection | null = null;
  private activeUsername: string | null = null;
  private manualDisconnect = false;
  private retryTimer: NodeJS.Timeout | null = null;
  private processedGiftKeys = new Set<string>();

  constructor(socket: Socket) {
    this.socket = socket;
  }

  private emitStatus(payload: TikTokStatusPayload): void {
    this.socket.emit('tiktok:status', payload);
  }

  private clearRetryTimer(): void {
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
  }

  private async cleanupConnection(): Promise<void> {
    if (this.connection) {
      const conn = this.connection;
      this.connection = null;
      (conn as unknown as EventEmitter).removeAllListeners();
      try {
        await conn.disconnect();
      } catch {
        // Ignore cleanup errors on already closed sockets
      }
    }
  }

  private scheduleRetry(username: string, message: string): void {
    if (this.manualDisconnect || this.activeUsername !== username) {
      return;
    }
    this.clearRetryTimer();
    this.emitStatus({
      status: 'retrying',
      username,
      message,
      retryInSeconds: 5,
    });
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      if (!this.manualDisconnect && this.activeUsername === username && this.socket.connected) {
        void this.startConnection(username);
      }
    }, RETRY_DELAY_MS);
  }

  public async connect(rawUsername: string): Promise<void> {
    this.clearRetryTimer();
    this.manualDisconnect = false;

    let username: string;
    try {
      username = normalizeTikTokUsername(rawUsername);
    } catch (err) {
      const translated = translateTikTokError(err, rawUsername.trim());
      this.activeUsername = null;
      await this.cleanupConnection();
      this.emitStatus({
        status: 'error',
        message: translated.message,
      });
      return;
    }

    this.activeUsername = username;
    this.processedGiftKeys.clear();
    await this.startConnection(username);
  }

  private async startConnection(username: string): Promise<void> {
    await this.cleanupConnection();
    if (this.manualDisconnect || this.activeUsername !== username) {
      return;
    }

    this.emitStatus({
      status: 'connecting',
      username,
      message: `Đang kết nối tới phòng live @${username}...`,
    });

    const signApiKey = process.env.TIKTOK_SIGN_API_KEY?.trim() || undefined;
    const sessionId = process.env.TIKTOK_SESSION_ID?.trim() || undefined;
    const ttTargetIdc = process.env.TIKTOK_TT_TARGET_IDC?.trim() || undefined;

    const baseOptions = {
      processInitialData: false,
      fetchRoomInfoOnConnect: true,
      enableExtendedGiftInfo: true,
      ...(signApiKey ? { signApiKey } : {}),
    };

    const conn =
      sessionId && ttTargetIdc
        ? new TikTokLiveConnection(username, {
            ...baseOptions,
            session: {
              cookie: {
                type: 'cookie',
                value: {
                  sessionId,
                  ttTargetIdc,
                },
              },
            },
            authenticateWs: true,
          })
        : new TikTokLiveConnection(username, baseOptions);
    this.connection = conn;
    const emitter = conn as unknown as EventEmitter;

    emitter.on(ControlEvent.CONNECTED, () => {
      if (this.connection !== conn || this.manualDisconnect) return;
      this.emitStatus({
        status: 'connected',
        username,
        message: `Đã kết nối phòng live @${username}`,
      });
    });

    emitter.on(ControlEvent.DISCONNECTED, () => {
      if (this.connection !== conn) return;
      if (this.manualDisconnect) {
        this.emitStatus({
          status: 'disconnected',
          username,
          message: `Đã ngắt kết nối khỏi @${username}.`,
        });
        return;
      }
      this.scheduleRetry(
        username,
        `Mất kết nối khỏi @${username}. Tự thử lại sau 5 giây...`
      );
    });

    emitter.on(ControlEvent.ERROR, (err: unknown) => {
      if (this.connection !== conn || this.manualDisconnect) return;
      const translated = translateTikTokError(err, username);
      if (translated.shouldRetry) {
        this.scheduleRetry(username, translated.message);
      }
    });

    emitter.on(WebcastEvent.CHAT, (data: WebcastChatMessage) => {
      if (this.connection !== conn) return;
      const user = extractUserInfo(data.user);
      const content = String(data.content || (data as any).comment || '').trim();
      if (!content) return;

      const payload: TikTokChatPayload = {
        id: makeEventId('chat'),
        ...user,
        content,
      };
      this.socket.emit('tiktok:chat', payload);
    });

    emitter.on(WebcastEvent.LIKE, (data: WebcastLikeMessage) => {
      if (this.connection !== conn) return;
      const user = extractUserInfo(data.user);
      const likeCount = Math.max(1, Number(data.count ?? (data as any).likeCount ?? 1));
      const rawTotal = data.total ?? (data as any).totalLikeCount;
      const totalLikes = rawTotal !== undefined ? Number(rawTotal) : undefined;

      const payload: TikTokLikePayload = {
        id: makeEventId('like'),
        ...user,
        likeCount,
        ...(Number.isFinite(totalLikes) ? { totalLikes } : {}),
      };
      this.socket.emit('tiktok:like', payload);
    });

    emitter.on(WebcastEvent.GIFT, (data: WebcastGiftMessage) => {
      if (this.connection !== conn) return;

      const giftType = Number(data.gift?.type ?? (data as any).giftType ?? 0);
      const isStreak = giftType === 1 || Boolean(data.gift?.combo);
      const repeatEnd = Number(data.repeatEnd) === 1 || (data.repeatEnd as any) === true;

      // Chỉ tính lực khi streak kết thúc (hoặc quà không phải streak) để tránh cộng lặp
      if (isStreak && !repeatEnd) {
        return;
      }

      const repeatCount = Math.max(1, Number(data.repeatCount || 1));
      const dedupeKey = `${data.groupId || data.orderId || data.giftId}:${data.user?.id || ''}:${repeatCount}`;
      if (this.processedGiftKeys.has(dedupeKey)) {
        return;
      }
      this.processedGiftKeys.add(dedupeKey);
      if (this.processedGiftKeys.size > 500) {
        const firstKey = this.processedGiftKeys.values().next().value;
        if (firstKey) this.processedGiftKeys.delete(firstKey);
      }

      const user = extractUserInfo(data.user);
      const giftName = String(
        data.gift?.name || (data as any).extendedGiftInfo?.name || 'Quà tặng'
      );
      const coins = Math.max(
        1,
        Number(data.gift?.diamondCount ?? (data as any).extendedGiftInfo?.diamond_count ?? 1)
      );

      const payload: TikTokGiftPayload = {
        id: makeEventId('gift'),
        ...user,
        giftName,
        coins,
        repeatCount,
        isStreak,
        repeatEnd: true,
      };
      this.socket.emit('tiktok:gift', payload);
    });

    emitter.on(WebcastEvent.MEMBER, (data: WebcastMemberMessage) => {
      if (this.connection !== conn) return;
      const user = extractUserInfo(data.user);
      const memberCount = data.memberCount ? Number(data.memberCount) : undefined;

      const payload: TikTokMemberPayload = {
        id: makeEventId('member'),
        ...user,
        ...(Number.isFinite(memberCount) ? { memberCount } : {}),
      };
      this.socket.emit('tiktok:member', payload);
    });

    emitter.on(WebcastEvent.ROOM_USER, (data: WebcastRoomUserSeqMessage) => {
      if (this.connection !== conn) return;
      const viewerCount = Math.max(0, Number(data.total ?? (data as any).viewerCount ?? 0));
      const payload: TikTokRoomUserPayload = { viewerCount };
      this.socket.emit('tiktok:roomUser', payload);
    });

    emitter.on(WebcastEvent.STREAM_END, async () => {
      if (this.connection !== conn) return;
      this.manualDisconnect = true;
      this.clearRetryTimer();
      await this.cleanupConnection();
      this.socket.emit('tiktok:streamEnd', { username });
      this.emitStatus({
        status: 'disconnected',
        username,
        message: `Phiên live của @${username} đã kết thúc.`,
      });
    });

    try {
      await conn.connect();
    } catch (err) {
      if (this.connection !== conn || this.manualDisconnect) return;
      await this.cleanupConnection();
      const translated = translateTikTokError(err, username);
      if (translated.shouldRetry) {
        this.scheduleRetry(username, translated.message);
      } else {
        this.activeUsername = null;
        this.emitStatus({
          status: 'error',
          username,
          message: translated.message,
        });
      }
    }
  }

  public async disconnect(): Promise<void> {
    this.manualDisconnect = true;
    this.clearRetryTimer();
    const prevUser = this.activeUsername;
    this.activeUsername = null;
    await this.cleanupConnection();
    this.emitStatus({
      status: 'disconnected',
      ...(prevUser ? { username: prevUser } : {}),
      message: prevUser
        ? `Đã ngắt kết nối khỏi @${prevUser}.`
        : 'Đã ngắt kết nối.',
    });
  }

  public async destroy(): Promise<void> {
    this.manualDisconnect = true;
    this.clearRetryTimer();
    this.activeUsername = null;
    await this.cleanupConnection();
  }
}
