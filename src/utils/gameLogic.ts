import type { TeamId } from '../types/game';

export const ROUND_DURATION_SECONDS = 60;
export const INTERMISSION_SECONDS = 8;
export const ROPE_WIN_BLUE = 92;
export const ROPE_WIN_PINK = 8;
export const ROPE_START = 50;

export const COMMENT_FORCE = 1.2;
export const LIKE_FORCE_PER_HEART = 0.8;
export const FORCE_TO_PERCENT = 0.6;
export const MIN_GIFT_FORCE = 3;
export const BIG_GIFT_COIN_THRESHOLD = 10;

export function normalizeVietnamese(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function detectTeamFromComment(content: string): TeamId | null {
  const normalized = normalizeVietnamese(content);
  if (!normalized) return null;

  const blueMatch = normalized.match(/\bxanh\b/);
  const pinkMatch = normalized.match(/\bhong\b/);

  if (blueMatch && pinkMatch) {
    const blueIdx = blueMatch.index ?? 0;
    const pinkIdx = pinkMatch.index ?? 0;
    return blueIdx <= pinkIdx ? 'blue' : 'pink';
  }
  if (blueMatch) return 'blue';
  if (pinkMatch) return 'pink';
  return null;
}

export function calculateGiftForce(coins: number, repeatCount: number): number {
  const safeCoins = Math.max(1, coins);
  const safeRepeat = Math.max(1, repeatCount);
  const totalCoins = safeCoins * safeRepeat;
  return Math.max(MIN_GIFT_FORCE, Number((totalCoins * 0.5).toFixed(2)));
}

export function getGiftEmoji(giftName: string, coins: number): string {
  const name = normalizeVietnamese(giftName);
  if (name.includes('hoa') || name.includes('rose')) return '🌹';
  if (name.includes('tim') || name.includes('heart')) return '💖';
  if (name.includes('ten lua') || name.includes('rocket')) return '🚀';
  if (name.includes('vuong mien') || name.includes('crown')) return '👑';
  if (name.includes('su tu') || name.includes('lion')) return '🦁';
  if (name.includes('vu tru') || name.includes('universe') || name.includes('hanh tinh')) return '🪐';
  if (name.includes('kim cuong') || name.includes('diamond')) return '💎';
  if (name.includes('gau') || name.includes('bear')) return '🧸';
  if (name.includes('phao') || name.includes('firework')) return '🎆';
  if (name.includes('xe') || name.includes('car')) return '🏎️';
  if (coins >= 500) return '👑';
  if (coins >= 100) return '🚀';
  if (coins >= 10) return '💎';
  return '🎁';
}

export function formatCompactNumber(num: number): string {
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}Tr`;
  }
  if (num >= 10_000) {
    return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}N`;
  }
  return num.toLocaleString('vi-VN');
}

export function formatForce(force: number): string {
  return force.toFixed(1);
}
