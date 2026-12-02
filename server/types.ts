export type ConnectionStatus =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'retrying'
  | 'disconnected'
  | 'error';

export interface TikTokStatusPayload {
  status: ConnectionStatus;
  username?: string;
  message: string;
  retryInSeconds?: number;
}

export interface TikTokChatPayload {
  id: string;
  userId: string;
  displayName: string;
  uniqueId: string;
  avatar: string;
  content: string;
}

export interface TikTokLikePayload {
  id: string;
  userId: string;
  displayName: string;
  uniqueId: string;
  avatar: string;
  likeCount: number;
  totalLikes?: number;
}

export interface TikTokGiftPayload {
  id: string;
  userId: string;
  displayName: string;
  uniqueId: string;
  avatar: string;
  giftName: string;
  coins: number;
  repeatCount: number;
  isStreak: boolean;
  repeatEnd: boolean;
}

export interface TikTokMemberPayload {
  id: string;
  userId: string;
  displayName: string;
  uniqueId: string;
  avatar: string;
  memberCount?: number;
}

export interface TikTokRoomUserPayload {
  viewerCount: number;
}
