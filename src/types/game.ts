export type TeamId = 'blue' | 'pink';

export type RoundPhase = 'playing' | 'round_end';

export type ConnectionStatus =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'retrying'
  | 'disconnected'
  | 'error';

export interface TikTokStatusState {
  status: ConnectionStatus;
  username?: string;
  message: string;
  retryInSeconds?: number;
}

export interface ChatMessageItem {
  id: string;
  userId: string;
  displayName: string;
  uniqueId: string;
  avatar: string;
  content: string;
  team: TeamId;
  timestamp: number;
  isSystem?: boolean;
}

export interface TopGifter {
  userId: string;
  displayName: string;
  uniqueId: string;
  avatar: string;
  totalCoins: number;
  giftCount: number;
  lastGiftName: string;
  team: TeamId;
}

export interface BigGiftBannerData {
  id: string;
  displayName: string;
  giftName: string;
  emoji: string;
  coins: number;
  repeatCount: number;
  team: TeamId;
}

export interface FloatingParticle {
  id: string;
  kind: 'heart' | 'gift';
  emoji: string;
  team: TeamId;
  leftPercent: number;
  driftX: number;
}

export interface RoundWinnerInfo {
  winner: TeamId | 'draw';
  blueForce: number;
  pinkForce: number;
  finalRope: number;
  reason: 'knockout' | 'timeout';
}

export interface IncomingChatEvent {
  id: string;
  userId: string;
  displayName: string;
  uniqueId: string;
  avatar: string;
  content: string;
}

export interface IncomingLikeEvent {
  id: string;
  userId: string;
  displayName: string;
  uniqueId: string;
  avatar: string;
  likeCount: number;
  totalLikes?: number;
}

export interface IncomingGiftEvent {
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

export interface IncomingMemberEvent {
  id: string;
  userId: string;
  displayName: string;
  uniqueId: string;
  avatar: string;
  memberCount?: number;
}
